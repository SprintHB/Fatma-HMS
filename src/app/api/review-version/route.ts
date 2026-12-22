import { reviewVersion } from "@/lib/reviewVersion";

export const dynamic = "force-dynamic";
export async function GET() {
  const version = await reviewVersion();
  if (!version) return new Response(null, { status: 404 });
  return new Response(version, { headers: { "Cache-Control": "no-store" } });
}
