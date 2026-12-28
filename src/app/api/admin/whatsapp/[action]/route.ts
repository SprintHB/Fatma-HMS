import { getCurrentStaffActor } from "@/lib/adminAuth";
import { localReview } from "@/lib/localReview";
import { currentProvider } from "@/lib/metaTest";
import { canTest, previews } from "@/lib/whatsappTests";
import { defaultEmergencyText, wordingError } from "@/lib/emergencyText";

async function handle(
  req: Request,
  ctx: { params: Promise<{ action: string }> },
) {
  const reply = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const host = req.headers.get("host");
  if (
    !localReview ||
    req.headers.has("x-team-preview") ||
    !host ||
    !/^(localhost|127\.0\.0\.1):3000$/.test(host)
  )
    return reply({}, 403);
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({}, 401);
    if (actor.mustChangePassword || !canTest(actor.permissions))
      return reply({}, 403);
    const { action } = await ctx.params;
    if (action === "wording") {
      const { supabaseAdmin } = await import("@/lib/supabase/admin");
      const table = supabaseAdmin.from("emergency_settings");
      const unavailable = () =>
        reply(
          {
            error:
              "Emergency text settings unavailable. Check the emergency text migration.",
          },
          503,
        );
      if (req.method === "GET") {
        const { data, error } = await table
          .select("test_alert_wording")
          .eq("singleton", true)
          .single();
        if (error || !data) return unavailable();
        return reply({
          wording: data.test_alert_wording ?? defaultEmergencyText,
        });
      }
      if (req.headers.get("origin") !== "http://" + host) return reply({}, 403);
      if (
        req.headers.get("content-type") !== "application/json" ||
        Number(req.headers.get("content-length") || Infinity) > 12000
      )
        return reply({}, 400);
      const body = await req.json().catch(() => null);
      if (typeof body?.wording !== "string" || Object.keys(body).length !== 1)
        return reply({}, 400);
      const errorMessage = wordingError(body.wording);
      if (errorMessage) return reply({ error: errorMessage }, 400);
      const { error } = await table
        .update({ test_alert_wording: body.wording })
        .eq("singleton", true)
        .select("singleton")
        .single();
      return error ? unavailable() : reply({ success: true });
    }
    const api = currentProvider();
    if (req.method === "GET") {
      if (action === "status") {
        const env = process.env;
        const configured = !!(
          env.META_APP_SECRET && env.META_WEBHOOK_VERIFY_TOKEN &&
          (env.WHATSAPP_PHONE_NUMBER_ID || env.META_PHONE_NUMBER_ID) &&
          (env.WHATSAPP_BUSINESS_ACCOUNT_ID || env.META_WABA_ID)
        );
        const { supabaseAdmin } = await import("@/lib/supabase/admin");
        const [events, jobs] = await Promise.all([
          supabaseAdmin.from("whatsapp_webhook_events").select("received_at,kind")
            .order("received_at", { ascending: false }).limit(1),
          supabaseAdmin.from("whatsapp_outbox").select("status")
            .in("event_type", ["emergency.alert", "emergency.test"])
            .order("updated_at", { ascending: false }).limit(1),
        ]);
        return reply({
          ...api.state,
          webhook: !configured ? "Missing credentials or sender IDs"
            : events.error ? "Credentials present. Check webhook migrations."
            : "Configured locally",
          lastWebhook: events.error ? "History unavailable" : events.data?.[0] ?? null,
          delivery: jobs.error ? "Unavailable" : jobs.data?.[0]?.status ?? "No alerts",
        });
      }
      if (action === "history") return reply(api.history);
      return reply({}, 405);
    }
    if (action !== "test" || req.headers.get("origin") !== "http://" + host)
      return reply({}, 403);
    if (
      req.headers.get("content-type") !== "application/json" ||
      Number(req.headers.get("content-length") || Infinity) > 512
    )
      return reply({}, 400);
    const body = await req.json().catch(() => null);
    if (
      !body ||
      Object.keys(body).sort().join() !== "event,key" ||
      typeof body.key !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(body.key) ||
      typeof body.event !== "string" ||
      !["", "Test message", ...Object.keys(previews)].includes(body.event)
    )
      return reply({}, 400);
    const result = await api.run(body.event, body.key);
    return reply(result, result.status);
  } catch {
    return reply({ error: "Service unavailable." }, 503);
  }
}
export { handle as GET, handle as POST };
