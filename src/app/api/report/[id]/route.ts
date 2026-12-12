import { unavailableService, current, rows, visible, type Entry } from "@/lib/store";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const { id } = await params;
  const a = await current();
  if (!a) return new Response(null, { status: 404 });
  const e = (
    await rows<Entry & { file: Uint8Array }>(
      "SELECT * FROM hms.records WHERE id=? AND kind='reports'",
      id,
    )
  )[0];
  if (!e || !visible(a, e)) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(e.file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=report.pdf",
      "Cache-Control": "private,no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
