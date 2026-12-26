import type { Provider, Template, Language } from "./communication";
export type UtilityJob = {
  kind: "utility";
  template: Template;
  language: Language;
  requestId: string;
  dueAt: string;
  attempt: number;
  deduplicationKey: string;
};
export type AuthJob = { kind: "authentication"; phone: string; otp: string; language: Language };
// Future worker input. Resolve recipients and templates server-side.
export type EmergencyJob = {
  kind: "emergency.created";
  emergency_request_id: string;
  channel: "whatsapp";
  id: string;
};
export type VerifiedEvent = {
  providerId: string;
  status: "sent" | "delivered" | "read" | "failed";
  at: string;
};
// Utility jobs hold references only. Resolve parameters after a fresh consent and schedule check.
export interface CloudTransport {
  enqueue(job: UtilityJob): Promise<void>;
  retry(job: UtilityJob, nextAttemptAt: string): Promise<void>;
  submit(
    to: string,
    template: ApprovedTemplate,
    parameters: readonly string[],
  ): Promise<{ providerId: string }>;
  verifyWebhook(raw: Uint8Array, signature: string): Promise<VerifiedEvent[]>;
  verifySmsHook(raw: Uint8Array, headers: Headers): Promise<AuthJob>;
}
type ApprovedTemplate = { name: string; code: string };
export function approvedTemplate(
  env: NodeJS.ProcessEnv,
  key: Template | "authentication",
  language: Language,
): ApprovedTemplate | null {
  try {
    const name = JSON.parse(env.META_TEMPLATES_JSON || "{}")[key];
    const code = JSON.parse(env.META_LANGUAGES_JSON || "{}")[language];
    if (
      typeof name === "string" &&
      /^[a-z0-9_]+$/.test(name) &&
      typeof code === "string" &&
      /^[a-z]{2,3}(_[A-Z]{2})?$/.test(code)
    )
      return { name, code };
  } catch {
    /* Missing or invalid maps keep the adapter disabled. */
  }
  return null;
}
export interface Adapter {
  provider: Provider;
  mode: string;
  enabled: boolean;
  process: (
    job: UtilityJob | AuthJob | EmergencyJob,
  ) => Promise<"manual" | "simulated" | "provider-not-configured" | "integration-disabled">;
}
export function provider(env: NodeJS.ProcessEnv): Adapter {
  const selected = env.WHATSAPP_PROVIDER || "click-to-chat";
  if (selected === "click-to-chat")
    return {
      provider: selected,
      mode: "Development Mode — Manual WhatsApp Messaging",
      enabled: true,
      process: async (job) => (job.kind === "utility" ? "manual" : "integration-disabled"),
    };
  if (selected === "mock") {
    const enabled = env.NODE_ENV !== "production";
    return {
      provider: selected,
      mode: enabled ? "Mock simulation" : "Mock disabled in production",
      enabled,
      process: async () => (enabled ? "simulated" : "integration-disabled"),
    };
  }
  const configured =
    selected === "meta-cloud" &&
    [
      "ACCESS_TOKEN",
      "PHONE_NUMBER_ID",
      "WABA_ID",
      "API_VERSION",
      "TEMPLATES_JSON",
      "LANGUAGES_JSON",
      "WEBHOOK_VERIFY_TOKEN",
      "APP_SECRET",
    ].every((k) => {
      const name = k === "WABA_ID" ? "BUSINESS_ACCOUNT_ID" : k === "API_VERSION" ? "GRAPH_API_VERSION" : k;
      return env["WHATSAPP_" + name]?.trim() || env["META_" + k]?.trim();
    });
  return {
    provider: "meta-cloud",
    mode: configured ? "Meta Cloud integration disabled" : "Provider not configured",
    enabled: false,
    process: async (job) =>
      job.kind === "emergency.created" ? "integration-disabled" :
      configured &&
      approvedTemplate(env, job.kind === "authentication" ? "authentication" : job.template, job.language)
        ? "integration-disabled"
        : "provider-not-configured",
  };
}
