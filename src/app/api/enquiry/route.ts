import { NextResponse } from "next/server";
import { attribution } from "@/lib/ayushman";
import { createPublicBooking, createPublicCareerApplication, createPublicEnquiry } from "@/lib/adminRepository";
import { publicCampaign } from "@/lib/campaignStore";
import { contactCategory } from "@/lib/contactEnquiries";
import { ivfLabel } from "@/lib/ivf";
import { localReview } from "@/lib/localReview";
import { site } from "@/lib/store";
import { supabaseAdmin } from "@/lib/supabase/admin";

const allowedTypes = new Set([
  "Appointment",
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

const isDateOnly = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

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
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    return NextResponse.json({ error: "Please check the submitted contact details." }, { status: 400 });
  }

  // Run normal validation, then stop before any remote lookup or write.
  const simulated = () => NextResponse.json({ id: "FH-LOCAL-REVIEW", simulated: true });
  try {
    if (source === "CareerApplication" || source === "TalentPool") {
      const openingId = text(form, "opening", 100);
      if (source === "CareerApplication") {
        if (!openingId) return NextResponse.json({ error: "Choose an open position." }, { status: 400 });
        if (localReview) {
          return (await site()).CAREER_OPENINGS.some(job => job.id === openingId)
            ? simulated()
            : NextResponse.json({ error: "Unknown opening." }, { status: 409 });
        }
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
      if (localReview) return simulated();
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

    const departmentId = contact ? "" : text(form, "department", 120);
    if (source === "Appointment") {
      const doctorId = text(form, "doctor", 120);
      const preferredDate = text(form, "date", 20);
      const preferredSlot = text(form, "time", 80);
      if (!departmentId || !doctorId || !isDateOnly(preferredDate) || !preferredSlot) {
        return NextResponse.json({ error: "Select a department, doctor, date and time." }, { status: 400 });
      }
      if (localReview) {
        const { DOCTORS, departments } = await site();
        return departments.some(d => d.id === departmentId) &&
          DOCTORS.some(d => d.id === doctorId && d.departmentId === departmentId && d.onlineBooking)
          ? simulated()
          : NextResponse.json({ error: "Unavailable appointment." }, { status: 400 });
      }
      const [department, doctor] = await Promise.all([
        supabaseAdmin
          .from("departments")
          .select("id")
          .eq("id", departmentId)
          .eq("is_active", true)
          .eq("is_bookable", true)
          .maybeSingle(),
        supabaseAdmin
          .from("doctors")
          .select("id")
          .eq("id", doctorId)
          .eq("department_id", departmentId)
          .eq("is_active", true)
          .eq("online_booking_enabled", true)
          .maybeSingle(),
      ]);
      if (department.error) throw new Error(department.error.message);
      if (doctor.error) throw new Error(doctor.error.message);
      if (!department.data || !doctor.data) {
        return NextResponse.json(
          { error: "That department or doctor is not available for online booking." },
          { status: 400 },
        );
      }
      const id = await createPublicBooking({
        patient_name: name,
        patient_phone: phone,
        patient_email: email,
        department_id: departmentId,
        doctor_id: doctorId,
        preferred_date: preferredDate,
        preferred_slot: preferredSlot,
        patient_notes: text(form, "notes", 1000) || text(form, "package", 150),
        dpdp_consent: form.has("consent"),
        consent_at: form.has("consent") ? new Date().toISOString() : null,
      });
      return NextResponse.json({ id }, { status: 201 });
    }

    if (source === "AyushmanBharat") {
      if (form.get("consent") !== "on" || !/^[6-9]\d{9}$/.test(phone) || !(await publicCampaign())) {
        return NextResponse.json({ error: "Request unavailable." }, { status: 400 });
      }
      if (localReview) return simulated();
      const tags = attribution(form).toString();
      const reference_code = await createPublicEnquiry({
        enquiry_type: "callback",
        sender_name: name,
        sender_phone: phone,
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
    if (localReview) return simulated();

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

    const reference_code = await createPublicEnquiry({
      enquiry_type: enquiryType,
      sender_name: name,
      sender_phone: phone,
      sender_email: contact && fertility ? "" : email,
      preferred_callback_time: callbackTime,
      department_id: department?.data?.id ?? null,
      message: composedMessage,
      dpdp_consent: form.has("consent"),
    });

    return NextResponse.json({ id: reference_code, reference_code }, { status: 201 });
  } catch (error) {
    console.error("Could not save public hospital enquiry.", error);
    return NextResponse.json({ error: "We could not save your request. Please call the hospital." }, { status: 503 });
  }
}
