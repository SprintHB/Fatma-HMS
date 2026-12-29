import { intake, publicOptions, intakeUnavailable } from "@/lib/requestIntake";
import { NextResponse } from "next/server";
import { attribution } from "@/lib/ayushman";
import { createPublicCareerApplication, createPublicEnquiry } from "@/lib/adminRepository";
import { publicCampaign } from "@/lib/campaignStore";
import { contactCategory } from "@/lib/contactEnquiries";
import { ivfLabel } from "@/lib/ivf";
import { localReview } from "@/lib/localReview";
import { site } from "@/lib/store";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findOrCreatePatient, normalizeIndianPhone } from "@/lib/patientRegistry";

const allowedTypes = new Set([
  "Admission",
  "Callback",
  "Contact",
  "HealthPackage",
  "Feedback",
  "CareerApplication",
  "TalentPool",
  "IVFConsultation",
  "AyushmanBharat",
]);

const text = (form: FormData, key: string, max = 500) =>
  String(form.get(key) ?? "").trim().slice(0, max);
const idempotencyPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function GET(request: Request){
  if (request.headers.has("x-team-preview") && !localReview) return new Response(null, { status: 403 });
  try {
    const unavailable = intakeUnavailable(request);
    const catalog = await publicOptions(unavailable);
    return Response.json({ ...catalog, unavailable }, {headers:{"Cache-Control":"private, no-store"}});
  }
  catch { return Response.json({error:"Catalog unavailable"},{status:503}) }
}
export async function POST(request: Request) {
  if (request.headers.has("x-team-preview") && !localReview) {
    return new Response(null, { status: 403 });
  }

  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = !!origin && new URL(origin).host === request.headers.get("host");
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (intakeUnavailable(request)) {
    return NextResponse.json(
      { error: "Submissions are disabled in this preview. No request was saved." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 20_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected form data." }, { status: 400 });
  }

  const submittedSource = text(form, "source", 40);
  if (submittedSource === "Appointment" || submittedSource === "LabReport") {
    try {
      return await intake(form, submittedSource === "LabReport", request);
    } catch {
      return Response.json({ error: "Request unavailable" }, { status: 503 });
    }
  }
  const contact = submittedSource === "Contact" ? contactCategory(text(form, "enquiryType", 80)) : undefined;
  const isCallbackContact = !!contact && ["IVFConsultation", "AyushmanBharat"].includes(contact.source);
  if (
    submittedSource === "Contact" &&
    (!contact ||
      form.get("consent") !== "on" ||
      !/^\d{10}$/.test(String(form.get("mobile") ?? "").trim()) ||
      (!isCallbackContact && !text(form, "message", 1000)))
  ) {
    return NextResponse.json({ error: "Check the enquiry details and consent." }, { status: 400 });
  }

  const source = contact?.source ?? submittedSource;
  const name = text(form, "name", 120);
  const phone = contact ? text(form, "mobile", 10) : text(form, "phone", 20) || text(form, "mobile", 20);
  const email = text(form, "email", 254);

  if (
    !allowedTypes.has(source) ||
    !name ||
    !/^\+?[0-9 ()-]{7,20}$/.test(phone) ||
    !normalizeIndianPhone(phone) ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    return NextResponse.json({ error: "Please check the submitted contact details." }, { status: 400 });
  }

  try {
    if (source === "CareerApplication" || source === "TalentPool") {
      const openingId = text(form, "opening", 100);
      if (source === "CareerApplication") {
        if (!openingId) return NextResponse.json({ error: "Choose an open position." }, { status: 400 });
        const opening = await supabaseAdmin
          .from("career_openings")
          .select("id")
          .eq("id", openingId)
          .eq("status", "open")
          .maybeSingle();
        if (opening.error) throw new Error(opening.error.message);
        if (!opening.data) {
          return NextResponse.json({ error: "This position is no longer accepting applications." }, { status: 409 });
        }
      }
      const id = await createPublicCareerApplication({
        opening_id: source === "CareerApplication" ? openingId : null,
        is_talent_pool: source === "TalentPool",
        applicant_name: name,
        applicant_phone: phone,
        applicant_email: email,
        current_role: text(form, "qualification", 200) || text(form, "track", 200),
        experience_years: Number(text(form, "experience", 20).replace(/[^0-9]/g, "")) || null,
        resume_url: text(form, "resume", 1000) || text(form, "cvLink", 1000),
        cover_note: text(form, "summary", 2000) || text(form, "availability", 500),
      });
      return NextResponse.json({ id }, { status: 201 });
    }
    const idempotencyKey = text(form, "idempotency_key", 36);
    if (!idempotencyPattern.test(idempotencyKey)) {
      return NextResponse.json({ error: "Please retry your enquiry." }, { status: 400 });
    }
    const departmentId = contact ? "" : text(form, "department", 120);
    if (source === "AyushmanBharat") {
      if (form.get("consent") !== "on" || !/^[6-9]\d{9}$/.test(phone) || !(await publicCampaign())) {
        return NextResponse.json({ error: "Request unavailable." }, { status: 400 });
      }
      const tags = attribution(form).toString();
      const patient = await findOrCreatePatient({ fullName: name, phone });
      const reference_code = await createPublicEnquiry({
        enquiry_type: "callback",
        sender_name: name,
        sender_phone: phone,
        phone_normalized: normalizeIndianPhone(phone),
        patient_id: patient.id,
        idempotency_key: idempotencyKey,
        sender_email: "",
        preferred_callback_time: "",
        department_id: null,
        dpdp_consent: true,
        message: tags ? `Ayushman Bharat · ${tags}` : "Ayushman Bharat",
      });
      return NextResponse.json({ id: reference_code, reference_code }, { status: 201 });
    }

    const fertility = source === "IVFConsultation";
    if (fertility && (!(await site()).ivf.published || text(form, "consent") !== "on")) {
      return NextResponse.json({ error: "Consultation request unavailable or consent missing." }, { status: 400 });
    }

    const enquiryType = contact
      ? contact.enquiryType
      : source === "Admission"
        ? "admission"
        : source === "Callback" || fertility
          ? "callback"
          : source === "HealthPackage"
            ? "health_package"
            : source === "Feedback"
              ? "feedback"
              : "general";

    const department =
      !fertility && departmentId
        ? await supabaseAdmin.from("departments").select("id").eq("id", departmentId).maybeSingle()
        : null;
    if (department?.error) throw new Error(department.error.message);

    const callbackTime = text(form, "callbackTime", 200) || text(form, "time", 200);
    const composedMessage = fertility
      ? ivfLabel
      : contact
        ? text(form, "message", 1000)
        : [text(form, "message", 3000), text(form, "type", 200), text(form, "package", 200)]
            .filter(Boolean)
            .join("\n") || (source === "Callback" ? "Callback request" : "Admission enquiry");

    if (submittedSource === "Contact" && !isCallbackContact && !composedMessage) {
      return NextResponse.json({ error: "Please enter a short message." }, { status: 400 });
    }

    const patient = await findOrCreatePatient({
      fullName: name,
      phone,
      email: fertility ? "" : email,
    });
    const reference_code = await createPublicEnquiry({
      enquiry_type: enquiryType,
      sender_name: name,
      sender_phone: phone,
      phone_normalized: normalizeIndianPhone(phone),
      patient_id: patient.id,
      idempotency_key: idempotencyKey,
      sender_email: contact && fertility ? "" : email,
      preferred_callback_time: callbackTime,
      department_id: department?.data?.id ?? null,
      message: composedMessage,
      dpdp_consent: form.has("consent"),
    });

    return NextResponse.json({ id: reference_code, reference_code }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not save your request. Please call the hospital." }, { status: 503 });
  }
}
