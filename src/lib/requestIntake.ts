import "server-only";
import { supabaseAdmin as db } from "./supabase/admin";
import { published, site } from "./store";
import { developmentWritesEnabled, localReview } from "./localReview";
import { mobile, requestCatalog, slots, today, validDate } from "./requests";
import { findOrCreatePatient, normalizeIndianPhone } from "./patientRegistry";
export async function currentCatalog() {
  return requestCatalog(localReview ? await site() : await published());
}
export async function hiddenTests() {
  const flags = await db.from("diagnostic_visibility").select("test_id").eq("visible", false);
  if (flags.error) throw new Error("Catalog unavailable");
  return flags.data.map((r) => r.test_id as string);
}
export function intakeUnavailable(request: Request) {
  return request.headers.has("x-team-preview") ||
    (process.env.NODE_ENV === "development" && !developmentWritesEnabled);
}
export async function publicOptions(unavailable = false) {
  if (unavailable) return requestCatalog(await site());
  const [catalog, hidden, depts, doctors] = await Promise.all([
    currentCatalog(),
    hiddenTests(),
    db.from("departments").select("id").eq("is_active", true).eq("is_bookable", true),
    db.from("doctors").select("id,department_id").eq("is_active", true).eq("online_booking_enabled", true),
  ]);
  if (depts.error || doctors.error) throw new Error("Catalog unavailable");
  const active = catalog.doctors.filter((d) =>
    doctors.data.some((row) => row.id === d.id && row.department_id === d.departmentId),
  );
  const services = catalog.services.filter((s) => {
    if (s.category !== "department") return !hidden.includes(s.id);
    if (!depts.data.some((d) => d.id === s.id)) return false;
    return (
      !catalog.doctors.some((d) => d.departmentId === s.id) || active.some((d) => d.departmentId === s.id)
    );
  });
  return {
    ...catalog,
    services,
    tests: catalog.tests.filter((t) => !hidden.includes(t.id)),
    doctors: active.filter((d) => services.some((s) => s.id === d.departmentId)),
  };
}
const attempts = new Map<string, { until: number; count: number }>();
function allowed(key: string, max: number) {
  const now = Date.now();
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
  let entry = attempts.get(key);
  if (!entry || entry.until < now) {
    if (attempts.size > 10000) return false;
    entry = { count: 0, until: now + 60000 };
    attempts.set(key, entry);
  }
  return ++entry.count <= max;
}
export async function eligible(dept: string, doctor: string) {
  const d = await db
    .from("departments")
    .select("id")
    .eq("id", dept)
    .eq("is_active", true)
    .eq("is_bookable", true)
    .maybeSingle();
  if (d.error) throw new Error("Storage");
  if (!d.data || !doctor) return !!d.data;
  const r = await db
    .from("doctors")
    .select("id")
    .eq("id", doctor)
    .eq("department_id", dept)
    .eq("is_active", true)
    .eq("online_booking_enabled", true)
    .maybeSingle();
  if (r.error) throw new Error("Storage");
  return !!r.data;
}
export async function intake(form: FormData, lab: boolean, request: Request) {
  const fail = (status = 400, message?: string) =>
    Response.json(
      {
        error:
          message ||
          (status === 400
            ? "Invalid details or service not available"
            : "Request unavailable"),
      },
      { status },
    );
  const read = (k: string) => {
    const value = form.get(k);
    return typeof value === "string" ? value.trim() : "";
  };
  const phone = mobile(read("phone")),
    name = read("name"),
    date = read("date"),
    slot = read("time"),
    doctor = read("doctor"),
    problem = read("problem"),
    language = read("language"),
    key = read("idempotency_key") || read("submission");
  if (
    !allowed(
      "ip:" +
        (request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-real-ip") || "local"),
      100,
    )
  )
    return fail(429);
  if (
    read("phone").length > 20 ||
    !phone ||
    !name ||
    name.length > 120 ||
    form.get("consent") !== "on" ||
    read("website") ||
    !["hi", "en"].includes(language) ||
    !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(key) ||
    (!lab && (!problem || String(form.get("problem") ?? "").length > 1000))
  )
    return fail();
  if (!lab && !["selected", "general", ""].includes(read("context"))) return fail();
  const contextual = form.get("context") === "selected";
  if (
    lab
      ? !validDate(date) ||
        date > today() ||
        read("reference").length > 100 ||
        String(form.get("other") ?? "").length > 150 ||
        form.getAll("department").length !== 1 ||
        form.getAll("other").length > 1
      : contextual
        ? date || slot
        : !validDate(date) || date < today() || !slots.includes(slot)
  )
    return fail();
  const catalog = await currentCatalog();
  const service = (lab ? catalog.tests : catalog.services).find((o) => o.id === read("department"));
  if (!service || (lab && (service.id === "other") !== !!read("other"))) return fail();
  if (service.category === "test" && (await hiddenTests()).includes(service.id)) return fail();
  const dept = service.category === "department" ? service.id : null;
  const doctors = catalog.doctors.filter((d) => d.departmentId === dept);
  if (
    !lab &&
    ((doctor && !doctors.some((d) => d.id === doctor)) ||
      (!contextual && doctors.length && !doctor) ||
      (contextual && service.id === "other"))
  )
    return fail();
  if (dept && !(await eligible(dept, doctor))) return fail();
  if (dept && !doctor && doctors.length && !(await publicOptions()).services.some((s) => s.id === dept))
    return fail();
  const table = lab ? "lab_report_requests" : "patient_bookings";
  const existing = await db.from(table).select("booking_ref").eq("idempotency_key", key).maybeSingle();
  if (existing.error) return fail(503);
  if (existing.data?.booking_ref) return Response.json({ id: existing.data.booking_ref }, { status: 201 });
  if (!allowed("phone:" + phone, 6)) return fail(429);
  const patient = await findOrCreatePatient({ fullName: name, phone });
  let duplicateOf: string | null = null;
  if (lab) {
    const recent = await db
      .from("lab_report_requests")
      .select("id,patient_name,service_id,test_date,patient_reference")
      .eq("phone_normalized", normalizeIndianPhone(phone))
      .gte("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString());
    if (recent.error) return fail(503);
    const match = recent.data.find(
      (row) =>
        row.patient_name.trim().toLowerCase() === name.toLowerCase() &&
        row.service_id === service.id &&
        row.test_date === date &&
        (row.patient_reference || "") === read("reference"),
    );
    duplicateOf = match?.id ?? null;
  }
  const suffix = crypto.randomUUID().slice(0, 8).toUpperCase();
  const ref = lab ? "FH-LAB-" + today().replaceAll("-", "") + "-" + suffix : "FH-OPD-" + suffix;
  const common = {
    submission_id: key,
    idempotency_key: key,
    booking_ref: ref,
    patient_name: name,
    patient_phone: phone,
    phone_normalized: normalizeIndianPhone(phone),
    patient_id: patient.id,
    preferred_language: language,
    consent_at: new Date().toISOString(),
    service_id: service.id,
    service_name: service.name,
  };
  const page = read("page");
  const payload: Record<string, unknown> = lab
    ? {
        ...common,
        test_date: date,
        other_test: service.id === "other" ? read("other") : null,
        patient_reference: read("reference"),
        status: "new",
        is_possible_duplicate: duplicateOf !== null,
        duplicate_of_id: duplicateOf,
      }
    : {
        ...common,
        patient_notes: problem,
        booking_source: "website",
        department_id: dept,
        doctor_id: doctor || null,
        requested_doctor_id: doctor || null,
        preferred_date: date || null,
        preferred_slot: slot || null,
        dpdp_consent: true,
        status: "pending",
        source_page: page.length <= 160 && /^\/(?:[a-z0-9-]+\/?){0,3}$/.test(page) ? page : null,
        source_section: [
          "navigation",
          "hero",
          "page-hero",
          "doctor",
          "contact",
          "ivf",
          "packages",
          "specialities",
        ].includes(read("section"))
          ? read("section")
          : contextual
            ? service.category
            : "general",
      };
  const result = await db
    .from(table)
    .insert(payload)
    .select("booking_ref")
    .single();
  if (result.error?.code === "P0429") return fail(429);
  if (result.error?.code === "23505") {
    const detail = [result.error.message, result.error.details, result.error.hint].join(" ");
    if (detail.includes("uq_active_patient_doctor_date")) {
      return fail(409, "An active booking request already exists for this doctor and date.");
    }
    if (detail.includes("uq_" + table + "_idempotency_key")) {
      const duplicate = await db.from(table).select("booking_ref").eq("idempotency_key", key).maybeSingle();
      if (duplicate.error) return fail(503);
      if (duplicate.data?.booking_ref)
        return Response.json({ id: duplicate.data.booking_ref }, { status: 201 });
    }
    return fail(409);
  }
  if (result.error || !result.data?.booking_ref) return fail(503);
  return Response.json({ id: result.data.booking_ref }, { status: 201 });
}
