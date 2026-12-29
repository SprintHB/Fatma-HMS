import { NextResponse } from "next/server";
import { DOCTOR_IMAGE_API_PREFIX, extractDoctorPortraitFilename, readDoctorPortraitFile } from "@/lib/doctorImageStorage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const url = DOCTOR_IMAGE_API_PREFIX + filename;
  if (!extractDoctorPortraitFilename(url)) return new NextResponse(null, { status: 404 });

  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { data, error } = await supabaseAdmin.from("doctors").select("id")
    .eq("portrait_url", url).eq("is_active", true)
    .neq("id", "dr-sumit-kumar").limit(1);
  const { doctorKey, readShared, imagePolicy } = await import("@/lib/sharedMedia");
  const key = doctorKey(filename);
  const visible = !error && !!data?.length;
  if (!visible) {
    if (key) readShared.evict(key);
    const { getCurrentStaffActor } = await import("@/lib/adminAuth");
    const actor = await getCurrentStaffActor();
    if (!actor || actor.mustChangePassword ||
        !actor.permissions.some(code => code === "doctors.view" || code === "doctors.manage"))
      return new NextResponse(null, { status: 404 });
  }

  let asset;
  try {
    asset = key ? { buffer: await readShared(key, visible), contentType: "image/webp" } : await readDoctorPortraitFile(filename);
  } catch {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }

  if (!asset) {
    return NextResponse.json({ error: "Doctor portrait not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(asset.buffer), {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": imagePolicy(!!key && visible),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
