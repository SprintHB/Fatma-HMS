import { unavailableService, rows } from "@/lib/store";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const { id } = await params;
  const image = (
    await rows<{ mime: string; body: Uint8Array }>(
      "SELECT mime,body FROM hms.media WHERE id=?",
      id,
    )
  )[0];
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.body), {
    headers: {
      "Content-Type": image.mime,
      ...(image.mime === "application/pdf" ? { "Content-Disposition": 'attachment; filename="announcement.pdf"' } : {}),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public,max-age=86400",
    },
  });
}
