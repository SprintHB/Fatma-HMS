import "server-only";
import { supabaseAdmin as db } from "./supabase/admin";
import { developmentWritesEnabled } from "./localReview";
import {
  normalizeWhatsApp,
  productionAlertProvider,
  testProvider,
} from "./metaTest";
import { emergencyDummy, uuidPattern } from "./emergency";
import {
  defaultEmergencyText,
  renderEmergencyText,
  wordingError,
} from "./emergencyText";

export function alertConfig(env = process.env) {
  if (
    env.WHATSAPP_ENABLED !== "true" ||
    !["meta", "meta-cloud"].includes(env.WHATSAPP_PROVIDER || "")
  )
    return null;
  if (
    env.NODE_ENV === "development" &&
    developmentWritesEnabled &&
    env.WHATSAPP_TEST_MODE === "true" &&
    env.WHATSAPP_AUTO_SEND === "false"
  ) {
    const verified = normalizeWhatsApp(env.WHATSAPP_TEST_RECIPIENT || "");
    if (verified)
      return { mode: "test", verified, template: "hello_world" } as const;
  }
  const template = env.WHATSAPP_EMERGENCY_TEMPLATE || "";
  if (
    env.NODE_ENV === "production" &&
    env.WHATSAPP_TEST_MODE === "false" &&
    env.WHATSAPP_AUTO_SEND === "true" &&
    template !== "hello_world" &&
    /^[a-z0-9_]{1,100}$/.test(template)
  )
    return { mode: "production", verified: null, template } as const;
  return null;
}
type Config = NonNullable<ReturnType<typeof alertConfig>>;
function productionChecks(env = process.env) {
  const issues: string[] = [];
  if (env.NODE_ENV !== "production") issues.push("This server is running in development.");
  if (env.WHATSAPP_TEST_MODE !== "false") issues.push("WhatsApp test mode is active or unset.");
  if (env.WHATSAPP_AUTO_SEND !== "true") issues.push("Automatic patient booking alerts are off.");
  if (env.WHATSAPP_ENABLED !== "true" || !["meta", "meta-cloud"].includes(env.WHATSAPP_PROVIDER || ""))
    issues.push("The Meta provider is disabled.");
  if (!/^[a-z0-9_]{1,100}$/.test(env.WHATSAPP_EMERGENCY_TEMPLATE || "") || env.WHATSAPP_EMERGENCY_TEMPLATE === "hello_world")
    issues.push("Configure an approved emergency template.");
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(env.WHATSAPP_EMERGENCY_LANGUAGE || "en_US"))
    issues.push("Check the emergency template language.");
  if (!(env.WHATSAPP_ACCESS_TOKEN || env.META_ACCESS_TOKEN)?.trim() ||
      !/^\d{1,25}$/.test(env.WHATSAPP_PHONE_NUMBER_ID || env.META_PHONE_NUMBER_ID || "") ||
      !/^\d{1,25}$/.test(env.WHATSAPP_BUSINESS_ACCOUNT_ID || env.META_WABA_ID || "") ||
      !/^v\d{1,3}\.\d+$/.test(env.WHATSAPP_GRAPH_API_VERSION || env.META_API_VERSION || ""))
    issues.push("Check sender credentials and Graph API version.");
  return issues;
}
export function localTest(req: Request) {
  return (
    !req.headers.has("x-team-preview") &&
    /^(localhost|127\.0\.0\.1):3000$/.test(req.headers.get("host") || "") &&
    alertConfig()?.mode === "test"
  );
}
export function dummyEnabled(req: Request) {
  return (
    localTest(req) && process.env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND === "true"
  );
}
export function isDummy(body: Record<string, unknown>) {
  return (
    body.alertTest === true &&
    Object.entries(emergencyDummy).every(([k, v]) => body[k] === v)
  );
}

async function sendJob(id: string, cfg: Config, individualTest = false) {
  const automaticTest = cfg.mode === "test" && !individualTest;
  if (automaticTest && process.env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND !== "true")
    return false;
  const args = { job_id: id, verified: cfg.verified };
  const claim = automaticTest
    ? await db.rpc("emergency_developer_claim", args)
    : await db.rpc("emergency_alert_claim", {
        job_id: id,
        kind: cfg.mode,
        verified: cfg.verified,
        template: cfg.template,
      });
  // Older development databases still support the authorized dummy text flow.
  const { data, error } = automaticTest && claim.error?.code === "PGRST202"
    ? await db.rpc("emergency_text_claim", args)
    : claim;
  if (error || !data) return false;
  const templateTest = automaticTest && data.template === "hello_world";
  const phone = automaticTest ? (templateTest ? data.phone : cfg.verified) : data;
  let text: string | undefined;
  if (automaticTest && !templateTest) {
    const wording = data.wording ?? defaultEmergencyText;
    text =
      typeof wording === "string" &&
      !wordingError(wording) &&
      /^EMG-[A-F0-9]{32}$/.test(data.reference) &&
      Number.isFinite(Date.parse(data.created))
        ? renderEmergencyText(wording, data.reference, data.created)
        : "";
  }
  const provider =
    cfg.mode === "test"
      ? testProvider(process.env)
      : productionAlertProvider(process.env, phone);
  const result =
    cfg.mode === "test" && phone !== cfg.verified
      ? { status: 403 }
      : await provider.run("Emergency booking alert", id, text);
  const messageId = "id" in result ? result.id : undefined;
  const uncertain = provider.state.lastError?.includes(
    "Check Meta before retrying",
  );
  const { error: saveError } = await db
    .from("whatsapp_outbox")
    .update({
      status: messageId ? "accepted" : "failed",
      provider_message_id: messageId || null,
      updated_at: new Date().toISOString(),
      error_code: messageId
        ? null
        : "windowClosed" in result && result.windowClosed
          ? "WINDOW_CLOSED"
          : text === ""
            ? "INVALID_WORDING"
            : uncertain
              ? "OUTCOME_UNKNOWN"
              : provider.state.token === "Expired or invalid"
                ? "TOKEN_INVALID"
                : provider.state.issue
                  ? "CONFIGURATION"
                  : "PROVIDER_REJECTED",
    })
    .eq("id", id)
    .eq("status", "processing");
  return !!messageId && !saveError;
}
export async function dispatchAlerts(source: string, cfg: Config) {
  const { data } = await db
    .from("whatsapp_outbox")
    .select("id")
    .eq("source_id", source)
    .eq("event_type", "emergency.alert")
    .eq("status", "pending")
    .eq("alert_mode", cfg.mode);
  if (!data) return;
  for (let i = 0; i < data.length; i += 5)
    await Promise.allSettled(
      data.slice(i, i + 5).map((row) => sendJob(row.id, cfg)),
    );
}

export async function alertAction(
  req: Request,
  body: Record<string, unknown>,
  actor: string,
  settings: boolean,
) {
  const op = String(body.action);
  const id = String(body.id || "");
  if (op === "history") {
    if (!uuidPattern.test(id)) throw 400;
    const { data, error } = await db
      .from("whatsapp_outbox")
      .select(
        "id,recipient_name,phone_suffix,status,updated_at,error_code,retry_count",
      )
      .eq("event_type", "emergency.alert")
      .eq("source_id", id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return { items: data, liveConfigured: productionChecks().length === 0 };
  }
  if (!settings) throw 403;
  if (op === "capability") return { enabled: dummyEnabled(req) };
  const cfg = alertConfig();
  if (op === "contacts") {
    const { data, error } = await db
      .from("emergency_alert_contacts")
      .select("id,name,phone,designation,enabled,consent_at,revision")
      .is("removed_at", null)
      .order("name");
    if (error) throw error;
    const { data: jobs, error: jobError } = await db
      .from("whatsapp_outbox")
      .select("contact_id,status,error_code")
      .not("contact_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(500);
    if (jobError) throw jobError;
    const issues = productionChecks();
    if (!data.some(c => c.enabled && c.consent_at))
      issues.push("Enable at least one consenting emergency contact.");
    return {
      issues,
      mode: cfg?.mode || "disabled",
      receiptsConfigured: !!process.env.META_APP_SECRET && !!process.env.META_WEBHOOK_VERIFY_TOKEN,
      automatic: dummyEnabled(req) || cfg?.mode === "production",
      items: data.map((c) => ({
        ...c,
        matched: localTest(req) && c.phone === cfg?.verified,
        last: jobs.find((j) => j.contact_id === c.id),
      })),
    };
  }
  if (!["add", "edit", "delete", "test", "retry"].includes(op)) throw 400;
  if (
    op !== "add" &&
    (!uuidPattern.test(id) ||
      (op !== "retry" && !Number.isSafeInteger(body.revision)))
  )
    throw 400;
  const p: Record<string, unknown> = { id, revision: body.revision };
  if (op === "add" || op === "edit") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const designation =
      typeof body.designation === "string" ? body.designation.trim() : "";
    const phone = normalizeWhatsApp(
      typeof body.phone === "string" ? body.phone : "",
    );
    if (
      !name ||
      name.length > 100 ||
      designation.length > 100 ||
      !phone ||
      typeof body.enabled !== "boolean" ||
      typeof body.consent !== "boolean" ||
      (body.enabled && !body.consent)
    )
      throw 400;
    Object.assign(p, {
      name,
      designation,
      enabled: body.enabled,
      consent: body.consent,
      phone,
    });
  }
  if (op === "test" || op === "retry") {
    if (
      !cfg ||
      (op === "test" &&
        (!localTest(req) || !uuidPattern.test(String(body.key)))) ||
      (op === "retry" && cfg.mode === "test" && !dummyEnabled(req))
    )
      throw 403;
    Object.assign(p, { mode: cfg.mode, verified: cfg.verified, key: body.key });
  }
  const { data, error } = await db.rpc("emergency_alert_manage", {
    actor,
    op,
    p,
  });
  if (error) throw error;
  if ((op === "test" || op === "retry") && cfg)
    return { accepted: await sendJob(data, cfg, op === "test") };
  return { success: true };
}
