import { publicAnnouncements } from "@/lib/announcementStore";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { unavailableService, rows, current, can } from "@/lib/store";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const { id } = await params;
  let visible = false;
  let image: { mime: string; body: Uint8Array } | undefined;
  const path = "/api/media/" + id;
  if (/^[a-f0-9-]{36}\.(webp|pdf)$/.test(id)) {
    const active = (await publicAnnouncements()).some(a => a.attachment === path);
    if (!active && !(await getCurrentStaffActor())?.permissions.includes("events.manage"))
      return new Response(null, { status: 404 });
  } else {
    if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
    const { libraryImage } = await import("@/lib/mediaVisibility");
    const result = await libraryImage(id);
    if (!result) return new Response(null, { status: 404 });
    ({ image, visible } = result);
    if (!visible) {
      const { readShared, mediaPointer } = await import("@/lib/sharedMedia");
      const pointer = mediaPointer(id, image.body);
      if (pointer) readShared.evict(pointer.key);
      const actor = await current();
      if (!actor || !can(actor, "cms.media")) {
        const staff = await getCurrentStaffActor();
        if (!staff || staff.mustChangePassword || !staff.permissions.includes("cms.media"))
          return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
      }
    }
  }
  image ??= (
    await rows<{ mime: string; body: Uint8Array }>(
      "SELECT mime,body FROM hms.media WHERE id=?",
      id,
    )
  )[0];
  if (!image) return new Response(null, { status: 404 });
  const { mediaPointer, mediaBytes, imagePolicy } = await import("@/lib/sharedMedia");
  const shared = mediaPointer(id, image.body);
  const body = await mediaBytes(id, image.body, visible).catch(() => null);
  if (!body) return new Response(null, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": image.mime,
      ...(image.mime === "application/pdf" ? { "Content-Disposition": 'attachment; filename="announcement.pdf"' } : {}),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": imagePolicy(!!shared && visible),
    },
  });
}
