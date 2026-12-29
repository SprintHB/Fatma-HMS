import { emergencyFields, uuidPattern } from "@/lib/emergency";
import { emergencyBody, failure, reply } from "@/lib/emergencyApi";
import { developmentWritesEnabled, localReview } from "@/lib/localReview";
import { after } from "next/server";
import { findOrCreatePatient } from "@/lib/patientRegistry";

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
    const idempotencyKey =
      typeof body.idempotency_key === "string" ? body.idempotency_key : body.key;
    if (invalid || typeof idempotencyKey !== "string" || !uuidPattern.test(idempotencyKey)) throw 400;
    body.key = idempotencyKey;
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
    const patient = await findOrCreatePatient({ fullName: data.n, phone: data.m, age: data.a });
    const savedRecord = async (referenceNumber: string) => {
      const { data: record, error } = await supabaseAdmin
        .from("emergency_requests")
        .select("reference_number,is_possible_duplicate")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (error || !record || record.reference_number !== referenceNumber) throw error || new Error("Emergency request unavailable.");
      return record;
    };
    const formTest = !test && localReview && process.env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND === "true";
    if (formTest || test || (!localReview && process.env.WHATSAPP_AUTO_SEND === "true")) {
      try {
        const { alertConfig, dispatchAlerts, dummyEnabled } = await import("@/lib/emergencyAlerts");
        const cfg = alertConfig();
        if (cfg && (formTest ? dummyEnabled(req) : cfg.mode === (test ? "test" : "production"))) {
          const params = { k: body.key, ...data, p_patient_id: patient.id, verified: cfg.verified };
          const { data: saved, error } = formTest
            ? await supabaseAdmin.rpc("emergency_submit_form_test", params)
            : await supabaseAdmin.rpc("emergency_submit_alert", {
                ...params, alert_kind: cfg.mode, template: cfg.template,
              });
          if (!error && /^EMG-[A-F0-9]{32}$/.test(saved?.reference)) {
            const record = await savedRecord(saved.reference);
            after(async () => {
              try { await dispatchAlerts(saved.source, cfg); }
              catch { console.warn("Emergency alert dispatch unavailable"); }
            });
            return reply({
              success: true,
              referenceNumber: saved.reference,
              possibleDuplicate: record.is_possible_duplicate,
            }, 201);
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
      p_patient_id: patient.id,
    });
    if (error || typeof referenceNumber !== "string" || !/^EMG-[A-F0-9]{32}$/.test(referenceNumber))
      throw error;
    const record = await savedRecord(referenceNumber);
    return reply({
      success: true,
      referenceNumber,
      possibleDuplicate: record.is_possible_duplicate,
    }, 201);
  } catch (e) {
    return failure(e);
  }
}
