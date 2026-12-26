import "server-only";
import type { Attempt, Snapshot } from "./whatsappTests";
import { createHash } from "node:crypto";

export function normalizeWhatsApp(value: string) {
  const digits = value.replace(/[\s()-]/g, "").replace(/^\+/, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
}

export function testProvider(env: NodeJS.ProcessEnv) {
  return provider(env);
}

export function productionAlertProvider(
  env: NodeJS.ProcessEnv,
  destination: string,
) {
  return provider(env, { destination });
}

function provider(
  env: NodeJS.ProcessEnv,
  production?: { destination: string },
) {
  const read = (key: string, legacy = key) =>
    env["WHATSAPP_" + key]?.trim() || env["META_" + legacy]?.trim() || "";
  const token = read("ACCESS_TOKEN"),
    phone = read("PHONE_NUMBER_ID"),
    business = read("BUSINESS_ACCOUNT_ID", "WABA_ID"),
    version = read("GRAPH_API_VERSION", "API_VERSION");
  const to = normalizeWhatsApp(
    production ? production.destination : env.WHATSAPP_TEST_RECIPIENT || "",
  );
  const template = production
    ? env.WHATSAPP_EMERGENCY_TEMPLATE || ""
    : "hello_world";
  const language = production
    ? env.WHATSAPP_EMERGENCY_LANGUAGE || "en_US"
    : "en_US";
  const valid = (v: string) => /^\d{1,25}$/.test(v);
  const recipientOk = /^[1-9]\d{7,14}$/.test(to);
  const issue =
    (production
      ? env.NODE_ENV !== "production" ||
        env.WHATSAPP_TEST_MODE !== "false" ||
        env.WHATSAPP_AUTO_SEND !== "true" ||
        template === "hello_world" ||
        !/^[a-z0-9_]{1,100}$/.test(template) ||
        !/^[a-z]{2,3}(_[A-Z]{2})?$/.test(language)
      : env.NODE_ENV !== "development" ||
        env.WHATSAPP_TEST_MODE !== "true" ||
        (env.WHATSAPP_AUTO_SEND || "false") !== "false") ||
    env.WHATSAPP_ENABLED !== "true" ||
    !["meta", "meta-cloud"].includes(env.WHATSAPP_PROVIDER || "")
      ? production ? "Check production messaging, template and language settings." : "Enable Meta development test mode and set WHATSAPP_AUTO_SEND=false."
      : !token || /\s/.test(token)
        ? "Check access token configuration."
        : !valid(phone) || !valid(business) || !/^v\d{1,3}\.\d+$/.test(version)
          ? "Check phone ID, business ID and Graph version (vNN.0)."
          : !recipientOk
            ? "Use an international test recipient with country code."
            : !production && ((env.WHATSAPP_TEST_TEMPLATE || "hello_world") !== "hello_world" ||
                (env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US") !== "en_US")
              ? "Only hello_world in en_US is supported."
              : "";
  const state: Snapshot = {
    issue,
    token: token ? "Configured" : "Missing",
    connection: "Unchecked",
    sender: "Test connection to retrieve",
    phone: valid(phone) ? phone : "Invalid",
    business: valid(business) ? business : "Invalid",
    recipient: recipientOk ? "••••" + to.slice(-4) : "Invalid",
  };
  const history: Attempt[] = [];
  const keys = new Set<string>();
  let busy = false,
    calls: number[] = [],
    lastSend = 0;
  return {
    state,
    history,
    async run(event: string, key: string, emergencyText?: string) {
      if (
        emergencyText !== undefined &&
        (production ||
          !event ||
          env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND !== "true" ||
          !emergencyText.trim() ||
          emergencyText.length > 4096)
      )
        return { error: "Invalid emergency text configuration.", status: 400 };
      const now = Date.now(),
        send = !!event;
      if (issue) return { error: issue, status: 400 };
      calls = calls.filter((t) => now - t < 60000);
      if (busy || keys.has(key))
        return { error: "Duplicate or active request.", status: 409 };
      if (calls.length >= 6 || (send && now - lastSend < 15000))
        return { error: "Please wait before retrying.", status: 429 };
      calls.push(now);
      if (send) lastSend = now;
      if (keys.size >= 500) keys.delete(keys.values().next().value!);
      keys.add(key);
      busy = true;
      const item: Attempt = {
        time: new Date(now).toISOString(),
        event: event || "Connection",
        status: "Checking",
      };
      const signal = AbortSignal.timeout(10000);
      function fail(error: string) {
        state.lastError = item.error = error;
        state.connection = item.status = "Failed";
        return { error, status: 502 };
      }
      try {
        const response = await fetch(
          "https://graph.facebook.com/" +
            version +
            "/" +
            phone +
            (send ? "/messages" : "?fields=display_phone_number"),
          {
            method: send ? "POST" : "GET",
            signal,
            cache: "no-store",
            redirect: "error",
            headers: {
              Authorization: "Bearer " + token,
              "Content-Type": "application/json",
            },
            body: send
              ? JSON.stringify(
                  emergencyText !== undefined
                    ? {
                        messaging_product: "whatsapp",
                        to,
                        type: "text",
                        text: { preview_url: false, body: emergencyText },
                      }
                    : {
                        messaging_product: "whatsapp",
                        to,
                        type: "template",
                        template: {
                          name: template,
                          language: { code: language },
                        },
                      },
                )
              : undefined,
          },
        );
        const data = await response.json();
        if (!response.ok || data?.error) {
          const code = data?.error?.code;
          if (Number(code) === 131047)
            return {
              ...fail("The 24-hour messaging window is closed."),
              windowClosed: true,
            };
          if (code === 190 || response.status === 401) {
            state.token = "Expired or invalid";
            return fail(
              "Replace the expired or invalid token and restart development.",
            );
          }
          return fail(
            code === 131030
              ? "Verify the test recipient in Meta."
              : "Meta rejected the request (HTTP " + response.status + ").",
          );
        }
        if (send) {
          const id = data?.messages?.[0]?.id;
          if (typeof id !== "string" || !/^wamid\.[\w+/=-]{1,500}$/.test(id))
            return fail("Acceptance unknown. Check Meta before retrying.");
          item.id = id;
          item.status = "Accepted";
        } else {
          const number = data?.display_phone_number;
          if (typeof number !== "string" || !/^[+\d ()-]{5,32}$/.test(number))
            return fail("Sender could not be verified.");
          state.sender = number;
          item.status = "Connected";
        }
        state.connection = "Connected";
        state.token = "Valid at last success";
        state.lastSuccess = new Date().toISOString();
        return { status: 200, id: item.id };
      } catch {
        return fail(
          (signal.aborted ? "Timeout." : "Request failed.") +
            " Check Meta before retrying.",
        );
      } finally {
        busy = false;
        history.unshift(item);
        history.length = Math.min(history.length, 100);
      }
    },
  };
}
const shared = globalThis as typeof globalThis & {
  metaSession?: { hash: string; provider: ReturnType<typeof testProvider> };
};
export function currentProvider() {
  const hash = createHash("sha256")
    .update(
      JSON.stringify(
        Object.entries(process.env).filter(([k]) =>
          /^(META_|WHATSAPP_)/.test(k),
        ),
      ),
    )
    .digest("hex");
  if (shared.metaSession?.hash !== hash)
    shared.metaSession = { hash, provider: testProvider(process.env) };
  return shared.metaSession.provider;
}
