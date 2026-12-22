import "server-only";

export function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function emergencyBody(req: Request) {
  if (
    !["https://", "http://"].some((prefix) => req.headers.get("origin") === prefix + req.headers.get("host"))
  )
    throw 403;
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") throw 415;
  const reader = req.body?.getReader();
  if (!reader) throw 400;
  let size = 0,
    text = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 12000) {
      await reader.cancel();
      throw 413;
    }
    text += decoder.decode(value, { stream: true });
  }
  const body = JSON.parse(text + decoder.decode());
  if (!body || typeof body !== "object" || Array.isArray(body)) throw 400;
  return body as Record<string, unknown>;
}

export function failure(e: unknown) {
  const code = typeof e === "object" && e && "code" in e ? String(e.code) : "";
  const status =
    typeof e === "number"
      ? e
      : e instanceof SyntaxError
        ? 400
        : /^PT(403|404|409|429)$/.test(code)
          ? Number(code.slice(2))
          : 503;
  return reply({ success: false }, status);
}
