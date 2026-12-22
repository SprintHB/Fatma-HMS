import { NextResponse } from "next/server";
import { readDoctorPortraitFile } from "@/lib/doctorImageStorage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const decoded = decodeURIComponent(filename || "").trim();
  const managed = decoded.startsWith("managed-");
  if (managed) {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { data, error } = await supabaseAdmin.from("doctors").select("id")
      .eq("portrait_url", "/api/doctor-images/" + decoded).eq("is_active", true)
      .neq("id","dr-sumit-kumar").limit(1);
    if (error || !data?.length) {
      const { getCurrentStaffActor } = await import("@/lib/adminAuth");
      const actor = await getCurrentStaffActor();
      if (!actor?.permissions.some(code=>code==="doctors.view" || code==="doctors.manage"))
        return new NextResponse(null, { status: 404 });
    }
  }
  const asset = await readDoctorPortraitFile(decoded);

  if (!asset) {
    return NextResponse.json({ error: "Doctor portrait not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(asset.buffer), {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": managed ? "private, no-store" : "public, max-age=31536000, immutable",
    },
  });
}
