import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { localReview } from "@/lib/localReview";
import { validatePartnerEnquiryInput } from "@/lib/partnerEnquiries";
import { intakeUnavailable } from "@/lib/requestIntake";

export const dynamic = "force-dynamic";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function generatePartnerReferenceCode(): string {
  const istDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/-/g, "");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `FH-PTR-${istDate}-${suffix}`;
}

export async function POST(request: Request) {
  if (request.headers.has("x-team-preview") && !localReview) {
    return new NextResponse(null, { status: 403, headers: PRIVATE_HEADERS });
  }

  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = !!origin && new URL(origin).host === request.headers.get("host");
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }

  if (request.headers.has("x-team-preview") || intakeUnavailable(request)) {
    return NextResponse.json(
      { error: "Partnership submissions are unavailable in preview mode. No request was saved." },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  if (Number(request.headers.get("content-length") || 0) > 20_000) {
    return NextResponse.json(
      { error: "Request payload is too large." },
      { status: 413, headers: PRIVATE_HEADERS },
    );
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Partnership submissions are temporarily unavailable. Please contact the hospital desk." },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Expected a valid JSON submission." },
      { status: 400, headers: PRIVATE_HEADERS },
    );
  }

  const validation = validatePartnerEnquiryInput(rawBody);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: PRIVATE_HEADERS },
    );
  }

  try {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const referenceCode = generatePartnerReferenceCode();
    const { data, error } = await supabaseAdmin
      .from("partner_enquiries")
      .insert({
        ...validation.data,
        reference_code: referenceCode,
        status: "new",
      })
      .select("reference_code")
      .single();

    if (error || !data?.reference_code) {
      console.error("Failed to save partner enquiry to Supabase:", error?.message);
      return NextResponse.json(
        { error: "We could not save your partnership request right now. Please try again later." },
        { status: 503, headers: PRIVATE_HEADERS },
      );
    }

    return NextResponse.json(
      { id: data.reference_code, reference_code: data.reference_code },
      { status: 201, headers: PRIVATE_HEADERS },
    );
  } catch (error) {
    console.error("Partner enquiry submission failed:", error);
    return NextResponse.json(
      { error: "We could not save your partnership request right now. Please try again later." },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }
}
