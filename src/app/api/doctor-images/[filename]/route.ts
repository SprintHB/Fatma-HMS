import { NextResponse } from "next/server";
import { readDoctorPortraitFile } from "@/lib/doctorImageStorage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const decoded = decodeURIComponent(filename || "").trim();
  const asset = await readDoctorPortraitFile(decoded);

  if (!asset) {
    return NextResponse.json({ error: "Doctor portrait not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(asset.buffer), {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
