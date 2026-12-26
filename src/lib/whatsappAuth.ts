import "server-only";
import type { CloudTransport, AuthJob } from "./communicationProviders";

// Reserved for a signed Supabase Send SMS Hook. No route or transport is registered.
export interface AuthenticationTransport extends Pick<CloudTransport, "verifySmsHook"> {
  sendApprovedAuthenticationTemplate(job: AuthJob): Promise<void>;
  sendSms(job: AuthJob): Promise<void>;
}
export function authenticationHook(
  transport: AuthenticationTransport,
  mode: "disabled" | "whatsapp" | "whatsapp-with-sms-fallback" = "disabled",
) {
  return async (raw: Uint8Array, headers: Headers) => {
    if (mode === "disabled") throw Error("Authentication delivery disabled");
    const job = await transport.verifySmsHook(raw, headers);
    try {
      await transport.sendApprovedAuthenticationTemplate(job);
    } catch {
      if (mode !== "whatsapp-with-sms-fallback") throw Error("Authentication delivery failed");
      await transport.sendSms(job);
    }
  };
}
