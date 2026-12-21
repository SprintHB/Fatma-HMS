import { manageRequests } from "@/lib/requestRepository";
export async function POST(req: Request) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
  const origin = req.headers.get("origin");
  if (!origin || !["https://", "http://"].some((s) => origin === s + req.headers.get("host")))
    return reply({}, 403);
  if (Number(req.headers.get("content-length")) > 12000) return reply({}, 413);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !["labs", "bookings"].includes(body.queue)) return reply({}, 400);
  try {
    return reply(await manageRequests(body));
  } catch (e) {
    return reply({ error: "Request unavailable" }, typeof e === "number" ? e : 503);
  }
}
