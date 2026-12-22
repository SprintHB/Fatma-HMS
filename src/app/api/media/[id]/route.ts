import { publicAnnouncements } from "@/lib/announcementStore";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { unavailableService, rows, current, can, site } from "@/lib/store";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const { id } = await params;
  const path = "/api/media/" + id;
  if (/^[a-f0-9-]{36}\.(webp|pdf)$/.test(id)) {
    const active = (await publicAnnouncements()).some(a => a.attachment === path);
    if (!active && !(await getCurrentStaffActor())?.permissions.includes("events.manage"))
      return new Response(null, { status: 404 });
  } else {
    if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
    const catalog = await site();
    const visible = [catalog.awards, catalog.DOCTORS, catalog.clinicalStaff, catalog.management,
      catalog.hospitalImages, catalog.BLOG_POSTS, catalog.testimonials, catalog.ivf]
      .some(group => JSON.stringify(group).includes(JSON.stringify(path)));
    if (!visible) {
      const actor = await current();
      if (!actor || !can(actor, "cms.media")) return new Response(null, { status: 404 });
    }
  }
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
      "Cache-Control": "private,no-store",
    },
  });
}
