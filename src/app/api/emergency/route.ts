import { emergencyFields, uuidPattern } from "@/lib/emergency";
import { emergencyBody, failure, reply } from "@/lib/emergencyApi";
import { developmentWritesEnabled, localReview } from "@/lib/localReview";
import { after } from "next/server";

const attempts = new Map<string, { until: number; count: number }>();
export async function POST(req: Request) {
  try {
    if (req.headers.has("x-team-preview") && !localReview) throw 403;
    const address =
      req.headers.get("x-nf-client-connection-ip") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0];
    if (address) {
      const now = Date.now();
      if (attempts.size >= 4096) {
        for (const [key, record] of attempts) if (record.until <= now) attempts.delete(key);
      }
      const previous = attempts.get(address);
      const record = previous && previous.until > now ? previous : { until: now + 60000, count: 0 };
      if (attempts.size < 4096 || previous) attempts.set(address, record);
      if (++record.count > 30) throw 429;
    }
    const body = await emergencyBody(req);
    const { invalid, data } = emergencyFields(body);
    if (invalid || typeof body.key !== "string" || !uuidPattern.test(body.key)) throw 400;
    const test = body.alertTest !== undefined;
    if (test) {
      const { dummyEnabled, isDummy } = await import("@/lib/emergencyAlerts");
      if (!dummyEnabled(req) || !isDummy(body)) throw 403;
      const { getCurrentStaffActor } = await import("@/lib/adminAuth");
      const user = await getCurrentStaffActor();
      if (!user || user.mustChangePassword ||
        !["emergency.view", "emergency.settings"].every(p => user.permissions.includes(p))) throw 403;
    }
    if (!test && localReview && (req.headers.has("x-team-preview") || !developmentWritesEnabled))
      return reply({ simulated: true });
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const formTest = !test && localReview && process.env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND === "true";
    if (formTest || test || (!localReview && process.env.WHATSAPP_AUTO_SEND === "true")) {
      try {
        const { alertConfig, dispatchAlerts, dummyEnabled } = await import("@/lib/emergencyAlerts");
        const cfg = alertConfig();
        if (cfg && (formTest ? dummyEnabled(req) : cfg.mode === (test ? "test" : "production"))) {
          const params = { k: body.key, ...data, verified: cfg.verified };
          const { data: saved, error } = formTest
            ? await supabaseAdmin.rpc("emergency_submit_form_test", params)
            : await supabaseAdmin.rpc("emergency_submit_alert", {
                ...params, alert_kind: cfg.mode, template: cfg.template,
              });
          if (!error && /^EMG-[A-F0-9]{32}$/.test(saved?.reference)) {
            after(async () => {
              try { await dispatchAlerts(saved.source, cfg); }
              catch { console.warn("Emergency alert dispatch unavailable"); }
            });
            return reply({ success: true, referenceNumber: saved.reference }, 201);
          }
          if (error?.code?.startsWith("PT")) throw error;
        }
      } catch (e) {
        if (typeof e === "object" && e && "code" in e && String(e.code).startsWith("PT")) throw e;
        // The original RPC can safely recover an ambiguous save using the same key.
      }
    }
    const { data: referenceNumber, error } = await supabaseAdmin.rpc("emergency_submit", {
      k: body.key,
      ...data,
    });
    if (error || typeof referenceNumber !== "string" || !/^EMG-[A-F0-9]{32}$/.test(referenceNumber))
      throw error;
    return reply({ success: true, referenceNumber }, 201);
  } catch (e) {
    return failure(e);
  }
}
