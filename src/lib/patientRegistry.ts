import "server-only";

import { supabaseAdmin } from "./supabase/admin";
import type { PatientRequestHistory, PatientRequestHistoryItem } from "@/types/adminSchema";

export type PatientDetails = {
  fullName: string;
  phone: string;
  email?: string;
  age?: number | null;
  gender?: string;
};

export type PatientRequest = {
  id: string;
  patient_id?: string | null;
  phone_normalized?: string | null;
  is_possible_duplicate?: boolean;
  repeat_count?: number;
};

type RequestTable =
  | "patient_bookings"
  | "emergency_requests"
  | "enquiry_messages"
  | "lab_report_requests";
type RequestView = "unique" | "duplicates" | "returning";

export function normalizeIndianPhone(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
  return /^[6-9]\d{9}$/.test(normalized) ? normalized : "";
}

export async function findOrCreatePatient(details: PatientDetails) {
  const fullName = details.fullName.trim();
  const phoneNormalized = normalizeIndianPhone(details.phone);
  if (!fullName || !phoneNormalized) throw new Error("Valid patient name and Indian phone are required.");

  const lookup = () =>
    supabaseAdmin
      .from("patients")
      .select("id,uhid")
      .eq("phone_normalized", phoneNormalized)
      .eq("full_name_normalized", fullName.toLowerCase())
      .maybeSingle();

  const existing = await lookup();
  if (existing.error) throw new Error("Patient registry unavailable.");
  if (existing.data) return existing.data;

  const inserted = await supabaseAdmin
    .from("patients")
    .insert({
      full_name: fullName,
      phone: details.phone.trim(),
      phone_display: details.phone.trim(),
      phone_normalized: phoneNormalized,
      email: details.email?.trim() || "",
      age: details.age ?? null,
      gender: details.gender?.trim() || "",
    })
    .select("id,uhid")
    .single();
  if (!inserted.error && inserted.data) return inserted.data;

  if (inserted.error?.code === "23505") {
    const concurrent = await lookup();
    if (concurrent.error) throw new Error("Patient registry unavailable.");
    if (concurrent.data) return concurrent.data;
  }
  throw new Error("Patient registry unavailable.");
}

function accessFor(permissions: string[]) {
  const tables: RequestTable[] = [];
  const assignedOnly: RequestTable[] = [];
  if (permissions.includes("bookings.view")) tables.push("patient_bookings");
  else if (permissions.includes("bookings.assigned")) {
    tables.push("patient_bookings");
    assignedOnly.push("patient_bookings");
  }
  if (permissions.includes("emergency.view")) tables.push("emergency_requests");
  if (permissions.includes("enquiries.view")) tables.push("enquiry_messages");
  if (permissions.includes("labs.view")) tables.push("lab_report_requests");
  else if (permissions.includes("labs.assigned")) {
    tables.push("lab_report_requests");
    assignedOnly.push("lab_report_requests");
  }
  return { tables, assignedOnly };
}

export async function patientRequestViewIds(
  queue: RequestTable,
  view: RequestView,
  permissions: string[],
  ownerId: string,
) {
  const access = accessFor(permissions);
  const { data, error } = await supabaseAdmin.rpc("patient_request_view_ids", {
    p_queue: queue,
    p_view: view,
    p_allowed_tables: access.tables,
    p_assigned_only: access.assignedOnly,
    p_owner: ownerId,
  });
  if (error) throw new Error("Patient request filter unavailable.");
  return (data ?? []).map((row: { id: string } | string) => (typeof row === "string" ? row : row.id));
}

export async function patientRequestSummaries(
  requests: PatientRequest[],
  permissions: string[],
  ownerId: string,
) {
  if (!requests.length) return new Map<string, { repeat_count: number; uhid: string | null }>();
  const access = accessFor(permissions);
  const { data, error } = await supabaseAdmin.rpc("patient_request_repeat_counts", {
    p_refs: requests.map(({ id, patient_id, phone_normalized }) => ({
      id,
      patient_id: patient_id ?? null,
      phone_normalized: phone_normalized ?? null,
    })),
    p_allowed_tables: access.tables,
    p_assigned_only: access.assignedOnly,
    p_owner: ownerId,
  });
  if (error) throw new Error("Patient request summary unavailable.");
  return new Map<string, { repeat_count: number; uhid: string | null }>(
    (data ?? []).map(
      (row: { request_id: string; repeat_count: number; uhid: string | null }) => [
        row.request_id,
        { repeat_count: Number(row.repeat_count), uhid: row.uhid },
      ],
    ),
  );
}

export async function patientRequestHistory(
  patientId: string,
  permissions: string[],
  ownerId: string,
  current?: { table: RequestTable; id: string },
): Promise<PatientRequestHistory> {
  const access = accessFor(permissions);
  let bookings = supabaseAdmin
    .from("patient_bookings")
    .select("id,booking_ref,status,created_at")
    .eq("patient_id", patientId);
  if (access.assignedOnly.includes("patient_bookings"))
    bookings = bookings.eq("assigned_to_staff_id", ownerId);
  const emergencies = supabaseAdmin
    .from("emergency_requests")
    .select("id,reference_number,status,created_at")
    .eq("patient_id", patientId);
  const enquiries = supabaseAdmin
    .from("enquiry_messages")
    .select("id,reference_code,status,created_at")
    .eq("patient_id", patientId);
  let labs = supabaseAdmin
    .from("lab_report_requests")
    .select("id,booking_ref,status,created_at")
    .eq("patient_id", patientId);
  if (access.assignedOnly.includes("lab_report_requests"))
    labs = labs.eq("assigned_to_staff_id", ownerId);
  const [patient, bookingRows, emergencyRows, enquiryRows, labRows] = await Promise.all([
    supabaseAdmin.from("patients").select("uhid").eq("id", patientId).maybeSingle(),
    access.tables.includes("patient_bookings") ? bookings : Promise.resolve({ data: [], error: null }),
    access.tables.includes("emergency_requests") ? emergencies : Promise.resolve({ data: [], error: null }),
    access.tables.includes("enquiry_messages") ? enquiries : Promise.resolve({ data: [], error: null }),
    access.tables.includes("lab_report_requests") ? labs : Promise.resolve({ data: [], error: null }),
  ]);
  if (patient.error || !patient.data) throw new Error("Patient history unavailable.");
  for (const result of [bookingRows, emergencyRows, enquiryRows, labRows])
    if (result.error) throw new Error("Patient history unavailable.");

  const history: PatientRequestHistory = {
    uhid: patient.data.uhid,
    bookings: [],
    emergencies: [],
    enquiries: [],
    labs: [],
  };
  const append = <T extends { id: string; status: string; created_at: string }>(
    target: PatientRequestHistoryItem[],
    rows: T[],
    table: RequestTable,
    type: PatientRequestHistoryItem["type"],
    reference: (row: T) => string,
  ) => {
    for (const row of rows) {
      if (current?.table === table && current.id === row.id) continue;
      target.push({ reference: reference(row), type, status: row.status, created_at: row.created_at });
    }
  };
  append(history.bookings, bookingRows.data ?? [], "patient_bookings", "Booking", (row) => row.booking_ref);
  append(history.emergencies, emergencyRows.data ?? [], "emergency_requests", "Emergency", (row) => row.reference_number);
  append(history.enquiries, enquiryRows.data ?? [], "enquiry_messages", "Enquiry", (row) => row.reference_code);
  append(history.labs, labRows.data ?? [], "lab_report_requests", "Lab request", (row) => row.booking_ref);
  return history;
}
