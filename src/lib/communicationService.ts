import "server-only";
import { supabaseAdmin as db } from "./supabase/admin";
import { choices, recipient, type Preview } from "./communication";
import { provider } from "./communicationProviders";
import { published } from "./store";
import { publicOnly } from "./database";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
type Body = Record<string, unknown>;
function manualAdapter() {
  return provider(["meta", "meta-cloud"].includes(process.env.WHATSAPP_PROVIDER || "")
    ? { ...process.env, WHATSAPP_PROVIDER: "click-to-chat" } : process.env);
}
function configuration() {
  const { provider: name, mode, enabled } = manualAdapter();
  return { provider: name, mode, enabled };
}
export async function communicationHistory(lab: boolean, user: string, all: boolean) {
  const parent = lab ? "lab_report_requests" : "patient_bookings";
  let query = db
    .from("communication_history")
    .select("*, " + parent + "!inner(id)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (!all) query = query.eq(parent + ".assigned_to_staff_id", user);
  const result = await query;
  if (result.error) throw 503;
  return { ...configuration(), items: result.data };
}
export async function communicate(b: Body, user: string, row: Record<string, unknown>, canConfirm: boolean) {
  const lab = b.queue === "labs",
    foreign = lab ? "lab_id" : "booking_id";
  const config = configuration(),
    adapter = manualAdapter();
  const value = (k: string) => String(row[k] ?? "");
  const options = choices(lab, value("status"), value("confirmed_date"), value("confirmed_slot"));
  const contactAllowed = row.consent_at && (lab || row.dpdp_consent);
  const history = db.from("communication_history");
  if (b.action === "messageStatus") {
    const next = String(b.status),
      from = next === "manually_sent" ? ["opened"] : next === "cancelled" ? ["draft", "opened"] : ["draft"];
    if (!["opened", "manually_sent", "cancelled"].includes(next) || typeof b.messageId !== "string")
      throw 400;
    let q = history
      .update({ status: next, updated_at: new Date().toISOString() })
      .eq("id", b.messageId)
      .eq(foreign, row.id)
      .eq("initiated_by", user)
      .in("status", from);
    if (next !== "cancelled") q = q.eq("provider", "click-to-chat");
    if (next === "opened") {
      if (config.provider !== "click-to-chat" || !contactAllowed) throw 403;
      q = q.eq("request_revision", row.updated_revision);
    }
    const result = await q.select("id,status").maybeSingle();
    if (result.error) throw 503;
    if (!result.data) throw 409;
    return result.data;
  }
  if (!contactAllowed) throw 403;
  const phone = recipient(value("patient_phone"));
  if (b.action === "messagePreview") {
    const hospital = publicOnly ? HOSPITAL_CONFIG : (await published()).HOSPITAL_CONFIG;
    return {
      ...config,
      phone,
      name: value("patient_name")
        .replace(/[^\p{L}\p{M} .'-]/gu, "")
        .trim()
        .slice(0, 60),
      reference: value("booking_ref"),
      schedule:
        canConfirm && ["pending", "contacted", "confirmed", "rescheduled"].includes(value("status"))
          ? {
              action: ["pending", "contacted"].includes(value("status")) ? "confirmed" : "rescheduled",
              preferred: [value("preferred_date"), value("preferred_slot")].filter(Boolean).join(" · "),
              date: value("confirmed_date"),
              time: value("confirmed_slot"),
            }
          : undefined,
      slot: options.includes("reminder")
        ? value("confirmed_date") + " " + value("confirmed_slot") + " IST"
        : "",
      hospital: hospital.name,
      contact: hospital.phone,
      options,
      language: row.preferred_language === "hi" ? "hi" : "en",
      revision: Number(row.updated_revision),
    } satisfies Preview;
  }
  if (!config.enabled) return { ...config, error: "provider-not-configured" };
  if (b.revision !== row.updated_revision || b.provider !== config.provider) throw 409;
  const template = options.find((k) => k === b.template),
    language = b.language;
  if (!template || (language !== "hi" && language !== "en")) throw 400;
  const outcome = await adapter.process({
    kind: "utility",
    template,
    language,
    requestId: value("id"),
    attempt: 0,
    dueAt: new Date().toISOString(),
    deduplicationKey: crypto.randomUUID(),
  });
  if (outcome !== "manual" && outcome !== "simulated") throw 409;
  const result = await history
    .insert({
      [foreign]: row.id,
      recipient_ref: row.booking_ref,
      template,
      language,
      provider: config.provider,
      initiated_by: user,
      request_revision: row.updated_revision,
      status: outcome === "manual" ? "draft" : "simulated",
    })
    .select("id,status")
    .single();
  if (result.error) throw 503;
  return result.data;
}
