import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (
    !token ||
    q.get("hub.mode") !== "subscribe" ||
    q.get("hub.verify_token") !== token
  )
    return new Response(null, { status: 403 });
  return new Response(q.get("hub.challenge"), {
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
}
export async function POST(req: Request) {
  const secret = process.env.META_APP_SECRET;
  const signature = req.headers.get("x-hub-signature-256") || "";
  if (!secret || !/^sha256=[a-f0-9]{64}$/.test(signature))
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length") || Infinity) > 1048576)
    return new Response(null, { status: 413 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (
    !timingSafeEqual(
      createHmac("sha256", secret).update(raw).digest(),
      Buffer.from(signature.slice(7), "hex"),
    )
  )
    return new Response(null, { status: 403 });
  try {
    const body = JSON.parse(raw.toString("utf8"));
    const business =
      process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || process.env.META_WABA_ID;
    const phone =
      process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_PHONE_NUMBER_ID;
    if (!business || !phone || body.object !== "whatsapp_business_account")
      return new Response(null, { status: 400 });
    for (const entry of body.entry || []) {
      if (entry.id !== business) continue;
      for (const change of entry.changes || []) {
        if (
          change.field !== "messages" ||
          change.value?.metadata?.phone_number_id !== phone
        )
          continue;
        for (const item of change.value.statuses || []) {
          if (
            !["delivered", "read", "failed"].includes(item.status) ||
            typeof item.id !== "string" ||
            !item.id.startsWith("wamid.")
          )
            continue;
          const failed = item.status === "failed";
          const closed =
            failed &&
            Array.isArray(item.errors) &&
            item.errors.some(
              (error: { code?: number }) => Number(error?.code) === 131047,
            );
          const { error } = await supabaseAdmin
            .from("whatsapp_outbox")
            .update({
              status: failed ? "failed" : "delivered",
              error_code: closed
                ? "WINDOW_CLOSED"
                : failed
                  ? "DELIVERY_FAILED"
                  : null,
              updated_at: new Date().toISOString(),
            })
            .eq("provider_message_id", item.id)
            .eq("status", "accepted")
            .in("event_type", ["emergency.alert", "emergency.test"]);
          if (error) throw error;
        }
      }
    }
    return new Response(null, { status: 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
