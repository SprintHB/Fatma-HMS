import "server-only";

import type ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { StaffActor } from "@/lib/adminAuth";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPE_LABELS } from "@/lib/contactEnquiries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { EnquiryType } from "@/types/adminSchema";

export type FootfallDataset = "all" | "bookings" | "enquiries" | "labs";
export type FootfallPreset = "today" | "7d" | "month" | "30d" | "all" | "custom";
export type FootfallExportFormat = "xlsx" | "pdf" | "csv" | "json";
export type PermittedFootfallDataset = "bookings" | "enquiries" | "labs";

export interface FootfallQueryParams {
  dataset: FootfallDataset;
  preset: FootfallPreset;
  from: string;
  to: string;
  status: string;
  departmentId: string;
  search: string;
  page: number;
  pageSize: number;
}

export interface FootfallSummary {
  totalFootfall: number;
  bookingsTotal: number;
  bookingsPending: number;
  bookingsConfirmed: number;
  bookingsCompleted: number;
  bookingsWebsiteCount: number;
  enquiriesTotal: number;
  enquiriesNew: number;
  enquiriesResolved: number;
  labsTotal: number;
  labsDelivered: number;
}

export interface FootfallDailyRow {
  dateIst: string;
  total: number;
  bookings: number;
  enquiries: number;
  labs: number;
}

export interface FootfallListItem {
  id: string;
  dataset: PermittedFootfallDataset;
  reference: string;
  typeLabel: string;
  personName: string;
  phone: string;
  email: string;
  departmentId: string;
  topic: string;
  submittedAt: string;
  submittedIst: string;
  sourceLabel: string;
  status: string;
  statusLabel: string;
  assignedStaffName: string;
  notes: string;
}

export interface ExportBookingRow {
  reference: string;
  submittedIst: string;
  patientName: string;
  phone: string;
  email: string;
  department: string;
  doctor: string;
  preferredDate: string;
  preferredSlot: string;
  confirmedDate: string;
  confirmedSlot: string;
  source: string;
  status: string;
  assignedStaff: string;
  patientNotes: string;
  staffRemarks: string;
}

export interface ExportEnquiryRow {
  reference: string;
  submittedIst: string;
  type: string;
  senderName: string;
  phone: string;
  email: string;
  callbackTime: string;
  department: string;
  status: string;
  assignedStaff: string;
  message: string;
  internalNotes: string;
  resolvedAtIst: string;
}

export interface ExportLabRow {
  reference: string;
  submittedIst: string;
  patientName: string;
  phone: string;
  testDate: string;
  testService: string;
  patientReference: string;
  status: string;
  assignedStaff: string;
  verifiedBy: string;
  verifiedAtIst: string;
  deliveredAtIst: string;
  staffRemarks: string;
}

export interface FootfallReportData {
  filters: {
    dataset: FootfallDataset;
    preset: FootfallPreset;
    from: string;
    to: string;
    status: string;
    departmentId: string;
    search: string;
  };
  allowedDatasets: PermittedFootfallDataset[];
  departments: { id: string; name: string }[];
  summary: FootfallSummary;
  dailyBreakdown: FootfallDailyRow[];
  items: FootfallListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  truncated: boolean;
  bookings: ExportBookingRow[];
  enquiries: ExportEnquiryRow[];
  labs: ExportLabRow[];
}

export const MAX_FOOTFALL_EXPORT_ROWS = 5000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

const istDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const istYmdFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return istDateTimeFormatter.format(date).replace(/\b(am|pm)\b/gi, m => m.toUpperCase());
}

export function getIstYmd(isoOrDate: string | Date = new Date()): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "";
  return istYmdFormatter.format(date);
}

function shiftYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function resolveIstRange(
  preset: FootfallPreset,
  fromInput: string,
  toInput: string,
): { from: string; to: string; startIso: string | null; endIso: string | null } {
  const todayIst = getIstYmd(new Date());
  let from = "";
  let to = "";

  if (preset === "today") {
    from = todayIst;
    to = todayIst;
  } else if (preset === "7d") {
    from = shiftYmd(todayIst, -6);
    to = todayIst;
  } else if (preset === "month") {
    from = `${todayIst.slice(0, 8)}01`;
    to = todayIst;
  } else if (preset === "30d") {
    from = shiftYmd(todayIst, -29);
    to = todayIst;
  } else if (preset === "custom") {
    const validFrom = YMD_RE.test(fromInput) ? fromInput : "";
    const validTo = YMD_RE.test(toInput) ? toInput : "";
    if (validFrom && validTo && validFrom > validTo) {
      from = validTo;
      to = validFrom;
    } else {
      from = validFrom;
      to = validTo;
    }
  }

  return {
    from,
    to,
    startIso: from ? new Date(`${from}T00:00:00.000+05:30`).toISOString() : null,
    endIso: to ? new Date(`${to}T23:59:59.999+05:30`).toISOString() : null,
  };
}

export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value: unknown): string {
  const sanitized = sanitizeSpreadsheetCell(value);
  if (/[",\r\n]/.test(sanitized)) {
    return `"${sanitized.replaceAll('"', '""')}"`;
  }
  return sanitized;
}

function formatReadableStatus(status: string): string {
  if (!status) return "Unknown";
  if (status in ENQUIRY_STATUS_LABELS) {
    return ENQUIRY_STATUS_LABELS[status as keyof typeof ENQUIRY_STATUS_LABELS];
  }
  return status
    .split("_")
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatBookingSource(source: string): string {
  if (source === "website") return "Website";
  if (source === "front_desk") return "Front Desk";
  if (source === "phone") return "Phone";
  if (source === "whatsapp") return "WhatsApp";
  return formatReadableStatus(source || "website");
}

export function hasAnyFootfallAccess(actor: StaffActor): boolean {
  const required = [
    "dashboard.view",
    "bookings.view",
    "bookings.assigned",
    "enquiries.view",
    "enquiries.manage",
    "labs.view",
    "labs.assigned",
  ];
  return required.some(code => actor.permissions.includes(code));
}

export function getAllowedFootfallDatasets(actor: StaffActor): {
  allowedDatasets: PermittedFootfallDataset[];
  hasAllBookings: boolean;
  hasAssignedBookings: boolean;
  hasEnquiries: boolean;
  hasAllLabs: boolean;
  hasAssignedLabs: boolean;
} {
  const hasAllBookings = actor.permissions.includes("bookings.view");
  const hasAssignedBookings = actor.permissions.includes("bookings.assigned");
  const hasEnquiries =
    actor.permissions.includes("enquiries.view") || actor.permissions.includes("enquiries.manage");
  const hasAllLabs = actor.permissions.includes("labs.view");
  const hasAssignedLabs = actor.permissions.includes("labs.assigned");

  const allowedDatasets: PermittedFootfallDataset[] = [];
  if (hasAllBookings || hasAssignedBookings) allowedDatasets.push("bookings");
  if (hasEnquiries) allowedDatasets.push("enquiries");
  if (hasAllLabs || hasAssignedLabs) allowedDatasets.push("labs");

  return {
    allowedDatasets,
    hasAllBookings,
    hasAssignedBookings,
    hasEnquiries,
    hasAllLabs,
    hasAssignedLabs,
  };
}

export function parseFootfallParams(searchParams: URLSearchParams): FootfallQueryParams {
  const datasetRaw = (searchParams.get("dataset") || "all").trim();
  const dataset: FootfallDataset = ["all", "bookings", "enquiries", "labs"].includes(datasetRaw)
    ? (datasetRaw as FootfallDataset)
    : "all";

  const presetRaw = (searchParams.get("preset") || "7d").trim();
  const preset: FootfallPreset = ["today", "7d", "month", "30d", "all", "custom"].includes(presetRaw)
    ? (presetRaw as FootfallPreset)
    : "7d";

  const from = (searchParams.get("from") || "").trim();
  const to = (searchParams.get("to") || "").trim();
  const status = (searchParams.get("status") || "all").trim();
  const departmentId = (searchParams.get("departmentId") || "all").trim();
  const search = (searchParams.get("search") || "").trim().slice(0, 120);
  const page = Math.max(1, Math.trunc(Number(searchParams.get("page") || 1) || 1));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(Number(searchParams.get("pageSize") || 20) || 20)));

  return { dataset, preset, from, to, status, departmentId, search, page, pageSize };
}

type RawBookingRow = {
  id: string;
  booking_ref: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  department_id: string | null;
  doctor_id: string | null;
  requested_doctor_id: string | null;
  service_name: string | null;
  preferred_date: string | null;
  preferred_slot: string | null;
  confirmed_date: string | null;
  confirmed_slot: string | null;
  booking_source: string;
  status: string;
  patient_notes: string;
  staff_remarks: string;
  assigned_to_staff_id: string | null;
  created_at: string;
};

type RawEnquiryRow = {
  id: string;
  reference_code: string;
  enquiry_type: EnquiryType;
  sender_name: string;
  sender_phone: string;
  sender_email: string;
  preferred_callback_time: string;
  department_id: string | null;
  message: string;
  status: string;
  assigned_to_staff_id: string | null;
  internal_notes: string;
  resolved_at: string | null;
  created_at: string;
};

type RawLabRow = {
  id: string;
  booking_ref: string;
  patient_name: string;
  patient_phone: string;
  test_date: string;
  service_id: string;
  service_name: string;
  other_test: string | null;
  patient_reference: string | null;
  patient_notes: string | null;
  status: string;
  verified_at: string | null;
  verified_by: string | null;
  delivered_at: string | null;
  assigned_to_staff_id: string | null;
  staff_remarks: string;
  created_at: string;
};

export async function queryFootfallReport(
  actor: StaffActor,
  params: FootfallQueryParams,
): Promise<FootfallReportData> {
  const access = getAllowedFootfallDatasets(actor);
  const { from, to, startIso, endIso } = resolveIstRange(params.preset, params.from, params.to);

  const includeBookings =
    access.allowedDatasets.includes("bookings") &&
    (params.dataset === "all" || params.dataset === "bookings");
  const includeEnquiries =
    access.allowedDatasets.includes("enquiries") &&
    (params.dataset === "all" || params.dataset === "enquiries");
  const includeLabs =
    access.allowedDatasets.includes("labs") &&
    (params.dataset === "all" || params.dataset === "labs");

  const [deptRes, doctorRes, staffRes] = await Promise.all([
    supabaseAdmin.from("departments").select("id, name").order("display_order", { ascending: true }),
    supabaseAdmin.from("doctors").select("id, full_name"),
    supabaseAdmin.from("staff_users").select("id, full_name"),
  ]);

  if (deptRes.error) throw new Error(deptRes.error.message);
  if (doctorRes.error) throw new Error(doctorRes.error.message);
  if (staffRes.error) throw new Error(staffRes.error.message);

  const departments = (deptRes.data ?? []) as { id: string; name: string }[];
  const departmentMap = new Map(departments.map(d => [d.id, d.name]));
  const doctorMap = new Map(((doctorRes.data ?? []) as { id: string; full_name: string }[]).map(d => [d.id, d.full_name]));
  const staffMap = new Map(((staffRes.data ?? []) as { id: string; full_name: string }[]).map(s => [s.id, s.full_name]));

  const buildBookingsQuery = () => {
    let q = supabaseAdmin
      .from("patient_bookings")
      .select(
        "id, booking_ref, patient_name, patient_phone, patient_email, department_id, doctor_id, requested_doctor_id, service_name, preferred_date, preferred_slot, confirmed_date, confirmed_slot, booking_source, status, patient_notes, staff_remarks, assigned_to_staff_id, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(MAX_FOOTFALL_EXPORT_ROWS);
    if (!access.hasAllBookings && access.hasAssignedBookings) {
      q = q.eq("assigned_to_staff_id", actor.staffUser.id);
    }
    if (startIso) q = q.gte("created_at", startIso);
    if (endIso) q = q.lte("created_at", endIso);
    if (params.status && params.status !== "all") q = q.eq("status", params.status);
    if (params.departmentId && params.departmentId !== "all") q = q.eq("department_id", params.departmentId);
    return q;
  };

  const buildEnquiriesQuery = () => {
    let q = supabaseAdmin
      .from("enquiry_messages")
      .select(
        "id, reference_code, enquiry_type, sender_name, sender_phone, sender_email, preferred_callback_time, department_id, message, status, assigned_to_staff_id, internal_notes, resolved_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(MAX_FOOTFALL_EXPORT_ROWS);
    if (startIso) q = q.gte("created_at", startIso);
    if (endIso) q = q.lte("created_at", endIso);
    if (params.status && params.status !== "all") q = q.eq("status", params.status);
    if (params.departmentId && params.departmentId !== "all") q = q.eq("department_id", params.departmentId);
    return q;
  };

  const buildLabsQuery = () => {
    let q = supabaseAdmin
      .from("lab_report_requests")
      .select(
        "id, booking_ref, patient_name, patient_phone, test_date, service_id, service_name, other_test, patient_reference, patient_notes, status, verified_at, verified_by, delivered_at, assigned_to_staff_id, staff_remarks, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(MAX_FOOTFALL_EXPORT_ROWS);
    if (!access.hasAllLabs && access.hasAssignedLabs) {
      q = q.eq("assigned_to_staff_id", actor.staffUser.id);
    }
    if (startIso) q = q.gte("created_at", startIso);
    if (endIso) q = q.lte("created_at", endIso);
    if (params.status && params.status !== "all") q = q.eq("status", params.status);
    return q;
  };

  const [bookingsRes, enquiriesRes, labsRes] = await Promise.all([
    includeBookings ? buildBookingsQuery() : Promise.resolve({ data: [], error: null }),
    includeEnquiries ? buildEnquiriesQuery() : Promise.resolve({ data: [], error: null }),
    includeLabs && (params.departmentId === "all" || !params.departmentId)
      ? buildLabsQuery()
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (bookingsRes.error) throw new Error(bookingsRes.error.message);
  if (enquiriesRes.error) throw new Error(enquiriesRes.error.message);
  if (labsRes.error) throw new Error(labsRes.error.message);

  const rawBookings = (bookingsRes.data ?? []) as RawBookingRow[];
  const rawEnquiries = (enquiriesRes.data ?? []) as RawEnquiryRow[];
  const rawLabs = (labsRes.data ?? []) as RawLabRow[];

  const truncated =
    rawBookings.length >= MAX_FOOTFALL_EXPORT_ROWS ||
    rawEnquiries.length >= MAX_FOOTFALL_EXPORT_ROWS ||
    rawLabs.length >= MAX_FOOTFALL_EXPORT_ROWS;

  const q = params.search.toLowerCase();

  const resolvedBookings = rawBookings
    .map(row => {
      const department =
        (row.department_id && departmentMap.get(row.department_id)) || row.service_name || "General";
      const doctor =
        (row.doctor_id && doctorMap.get(row.doctor_id)) ||
        (row.requested_doctor_id && doctorMap.get(row.requested_doctor_id)) ||
        "";
      const assignedStaff = row.assigned_to_staff_id
        ? staffMap.get(row.assigned_to_staff_id) || "Assigned Staff"
        : "Unassigned";
      const submittedIst = formatIstDateTime(row.created_at);
      const sourceLabel = formatBookingSource(row.booking_source);
      const statusLabel = formatReadableStatus(row.status);
      const topic = [department, doctor].filter(Boolean).join(" · ");

      return {
        raw: row,
        exportRow: {
          reference: row.booking_ref,
          submittedIst,
          patientName: row.patient_name,
          phone: row.patient_phone,
          email: row.patient_email || "",
          department,
          doctor,
          preferredDate: row.preferred_date || "",
          preferredSlot: row.preferred_slot || "",
          confirmedDate: row.confirmed_date || "",
          confirmedSlot: row.confirmed_slot || "",
          source: sourceLabel,
          status: statusLabel,
          assignedStaff,
          patientNotes: row.patient_notes || "",
          staffRemarks: row.staff_remarks || "",
        } satisfies ExportBookingRow,
        listItem: {
          id: row.id,
          dataset: "bookings" as const,
          reference: row.booking_ref,
          typeLabel: "Booking",
          personName: row.patient_name,
          phone: row.patient_phone,
          email: row.patient_email || "",
          departmentId: row.department_id || "",
          topic,
          submittedAt: row.created_at,
          submittedIst,
          sourceLabel,
          status: row.status,
          statusLabel,
          assignedStaffName: assignedStaff,
          notes: row.patient_notes || row.staff_remarks || "",
        } satisfies FootfallListItem,
      };
    })
    .filter(({ exportRow, listItem }) => {
      if (!q) return true;
      return [
        exportRow.reference,
        exportRow.patientName,
        exportRow.phone,
        exportRow.email,
        exportRow.department,
        exportRow.doctor,
        exportRow.patientNotes,
        exportRow.staffRemarks,
        listItem.statusLabel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

  const resolvedEnquiries = rawEnquiries
    .map(row => {
      const department = row.department_id ? departmentMap.get(row.department_id) || "General" : "General";
      const typeLabel = ENQUIRY_TYPE_LABELS[row.enquiry_type] ?? formatReadableStatus(row.enquiry_type);
      const assignedStaff = row.assigned_to_staff_id
        ? staffMap.get(row.assigned_to_staff_id) || "Assigned Staff"
        : "Unassigned";
      const submittedIst = formatIstDateTime(row.created_at);
      const statusLabel = formatReadableStatus(row.status);
      const topic = row.department_id ? `${typeLabel} · ${department}` : typeLabel;

      return {
        raw: row,
        exportRow: {
          reference: row.reference_code,
          submittedIst,
          type: typeLabel,
          senderName: row.sender_name,
          phone: row.sender_phone,
          email: row.sender_email || "",
          callbackTime: row.preferred_callback_time || "",
          department,
          status: statusLabel,
          assignedStaff,
          message: row.message || "",
          internalNotes: row.internal_notes || "",
          resolvedAtIst: formatIstDateTime(row.resolved_at),
        } satisfies ExportEnquiryRow,
        listItem: {
          id: row.id,
          dataset: "enquiries" as const,
          reference: row.reference_code,
          typeLabel,
          personName: row.sender_name,
          phone: row.sender_phone,
          email: row.sender_email || "",
          departmentId: row.department_id || "",
          topic,
          submittedAt: row.created_at,
          submittedIst,
          sourceLabel: row.enquiry_type === "callback" ? "Callback" : "Website Contact",
          status: row.status,
          statusLabel,
          assignedStaffName: assignedStaff,
          notes: row.message || row.internal_notes || "",
        } satisfies FootfallListItem,
      };
    })
    .filter(({ exportRow, listItem }) => {
      if (!q) return true;
      return [
        exportRow.reference,
        exportRow.senderName,
        exportRow.phone,
        exportRow.email,
        exportRow.type,
        exportRow.department,
        exportRow.message,
        exportRow.internalNotes,
        listItem.statusLabel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

  const resolvedLabs = rawLabs
    .map(row => {
      const testService = row.other_test?.trim()
        ? `${row.service_name} (${row.other_test.trim()})`
        : row.service_name;
      const assignedStaff = row.assigned_to_staff_id
        ? staffMap.get(row.assigned_to_staff_id) || "Assigned Staff"
        : "Unassigned";
      const verifiedBy = row.verified_by
        ? staffMap.get(row.verified_by) || (UUID_RE.test(row.verified_by) ? "Lab Staff" : row.verified_by)
        : "";
      const submittedIst = formatIstDateTime(row.created_at);
      const statusLabel = formatReadableStatus(row.status);

      return {
        raw: row,
        exportRow: {
          reference: row.booking_ref,
          submittedIst,
          patientName: row.patient_name,
          phone: row.patient_phone,
          testDate: row.test_date || "",
          testService,
          patientReference: row.patient_reference || "",
          status: statusLabel,
          assignedStaff,
          verifiedBy,
          verifiedAtIst: formatIstDateTime(row.verified_at),
          deliveredAtIst: formatIstDateTime(row.delivered_at),
          staffRemarks: row.staff_remarks || "",
        } satisfies ExportLabRow,
        listItem: {
          id: row.id,
          dataset: "labs" as const,
          reference: row.booking_ref,
          typeLabel: "Lab Request",
          personName: row.patient_name,
          phone: row.patient_phone,
          email: "",
          departmentId: "",
          topic: testService,
          submittedAt: row.created_at,
          submittedIst,
          sourceLabel: "Online Lab Portal",
          status: row.status,
          statusLabel,
          assignedStaffName: assignedStaff,
          notes: row.patient_notes || row.staff_remarks || "",
        } satisfies FootfallListItem,
      };
    })
    .filter(({ exportRow, listItem }) => {
      if (!q) return true;
      return [
        exportRow.reference,
        exportRow.patientName,
        exportRow.phone,
        exportRow.testService,
        exportRow.patientReference,
        exportRow.staffRemarks,
        listItem.statusLabel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

  const summary: FootfallSummary = {
    totalFootfall: resolvedBookings.length + resolvedEnquiries.length + resolvedLabs.length,
    bookingsTotal: resolvedBookings.length,
    bookingsPending: resolvedBookings.filter(b => b.raw.status === "pending").length,
    bookingsConfirmed: resolvedBookings.filter(b => ["confirmed", "rescheduled"].includes(b.raw.status)).length,
    bookingsCompleted: resolvedBookings.filter(b => b.raw.status === "completed").length,
    bookingsWebsiteCount: resolvedBookings.filter(b => b.raw.booking_source === "website").length,
    enquiriesTotal: resolvedEnquiries.length,
    enquiriesNew: resolvedEnquiries.filter(e => e.raw.status === "new").length,
    enquiriesResolved: resolvedEnquiries.filter(e => e.raw.status === "resolved").length,
    labsTotal: resolvedLabs.length,
    labsDelivered: resolvedLabs.filter(l => l.raw.status === "delivered").length,
  };

  const dailyMap = new Map<string, FootfallDailyRow>();
  const bumpDay = (iso: string, key: "bookings" | "enquiries" | "labs") => {
    const day = getIstYmd(iso);
    if (!day) return;
    const row = dailyMap.get(day) ?? { dateIst: day, total: 0, bookings: 0, enquiries: 0, labs: 0 };
    row[key] += 1;
    row.total += 1;
    dailyMap.set(day, row);
  };

  for (const b of resolvedBookings) bumpDay(b.raw.created_at, "bookings");
  for (const e of resolvedEnquiries) bumpDay(e.raw.created_at, "enquiries");
  for (const l of resolvedLabs) bumpDay(l.raw.created_at, "labs");

  const dailyBreakdown = Array.from(dailyMap.values()).sort((a, b) => b.dateIst.localeCompare(a.dateIst));

  const unified = [
    ...resolvedBookings.map(b => b.listItem),
    ...resolvedEnquiries.map(e => e.listItem),
    ...resolvedLabs.map(l => l.listItem),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const totalCount = unified.length;
  const startIndex = (params.page - 1) * params.pageSize;
  const items = unified.slice(startIndex, startIndex + params.pageSize);

  return {
    filters: {
      dataset: params.dataset,
      preset: params.preset,
      from,
      to,
      status: params.status,
      departmentId: params.departmentId,
      search: params.search,
    },
    allowedDatasets: access.allowedDatasets,
    departments,
    summary,
    dailyBreakdown,
    items,
    totalCount,
    page: params.page,
    pageSize: params.pageSize,
    truncated,
    bookings: resolvedBookings.map(b => b.exportRow),
    enquiries: resolvedEnquiries.map(e => e.exportRow),
    labs: resolvedLabs.map(l => l.exportRow),
  };
}

function describeDateWindow(report: FootfallReportData): string {
  const { preset, from, to } = report.filters;
  if (preset === "all") return "All Time";
  if (from && to) return from === to ? `${from} (IST)` : `${from} to ${to} (IST)`;
  if (from) return `From ${from} (IST)`;
  if (to) return `Up to ${to} (IST)`;
  return preset.toUpperCase();
}

function styleExcelHeaderRow(row: ExcelJS.Row, fillArgb: string) {
  row.height = 24;
  row.eachCell(cell => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillArgb } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFE2E8F0" } },
      bottom: { style: "thin", color: { argb: "FF0F172A" } },
      left: { style: "thin", color: { argb: "FFE2E8F0" } },
      right: { style: "thin", color: { argb: "FFE2E8F0" } },
    };
  });
}

function addStyledSheet(
  workbook: ExcelJS.Workbook,
  title: string,
  columns: { header: string; key: string; width: number }[],
  rowsData: Record<string, unknown>[],
  headerArgb: string,
) {
  const sheet = workbook.addWorksheet(title, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = columns;
  styleExcelHeaderRow(sheet.getRow(1), headerArgb);
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  rowsData.forEach((rawRow, idx) => {
    const safeRow: Record<string, unknown> = {};
    for (const col of columns) {
      const value = rawRow[col.key];
      safeRow[col.key] = typeof value === "number" ? value : sanitizeSpreadsheetCell(value);
    }
    const row = sheet.addRow(safeRow);
    row.eachCell(cell => {
      cell.font = { size: 10, color: { argb: "FF0F172A" } };
      cell.alignment = { vertical: "top", wrapText: true };
      if (idx % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      }
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });
  });
}

export async function generateFootfallXlsx(
  report: FootfallReportData,
  exportedBy: string,
): Promise<Uint8Array> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fatma Hospital Admin";
  workbook.created = new Date();

  const generatedIst = formatIstDateTime(new Date().toISOString());
  const dateWindow = describeDateWindow(report);

  // Sheet 1: Footfall Summary
  const summarySheet = workbook.addWorksheet("Footfall Summary");
  summarySheet.columns = [
    { width: 28 },
    { width: 20 },
    { width: 20 },
    { width: 18 },
    { width: 18 },
  ];

  const titleRow = summarySheet.addRow(["Fatma Hospital, Purnea — Website Footfall & Activity Summary"]);
  summarySheet.mergeCells("A1:E1");
  titleRow.height = 28;
  titleRow.getCell(1).font = { bold: true, size: 13, color: { argb: "FFFFFFFF" } };
  titleRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

  summarySheet.addRow(["Generated At (IST)", sanitizeSpreadsheetCell(generatedIst)]);
  summarySheet.addRow(["Exported By", sanitizeSpreadsheetCell(exportedBy)]);
  summarySheet.addRow(["Date Range", sanitizeSpreadsheetCell(dateWindow)]);
  summarySheet.addRow([
    "Active Filters",
    sanitizeSpreadsheetCell(
      `Dataset: ${report.filters.dataset}, Status: ${report.filters.status || "all"}${
        report.filters.search ? `, Search: ${report.filters.search}` : ""
      }${report.truncated ? ` (Capped at ${MAX_FOOTFALL_EXPORT_ROWS} rows per module)` : ""}`,
    ),
  ]);
  summarySheet.addRow([]);

  const kpiHeader = summarySheet.addRow(["Metric", "Count", "Notes"]);
  styleExcelHeaderRow(kpiHeader, "FF0F766E");
  const kpiRows: [string, number, string][] = [
    ["Total Footfall (Permitted Modules)", report.summary.totalFootfall, dateWindow],
    ...(report.allowedDatasets.includes("bookings")
      ? ([
          ["Patient Bookings (Total)", report.summary.bookingsTotal, `Website: ${report.summary.bookingsWebsiteCount}`],
          ["Bookings Confirmed / Rescheduled", report.summary.bookingsConfirmed, `Pending: ${report.summary.bookingsPending}`],
          ["Bookings Completed", report.summary.bookingsCompleted, "Completed OPD visits"],
        ] as [string, number, string][])
      : []),
    ...(report.allowedDatasets.includes("enquiries")
      ? ([
          ["Enquiry Messages (Total)", report.summary.enquiriesTotal, `New: ${report.summary.enquiriesNew}`],
          ["Enquiries Resolved", report.summary.enquiriesResolved, "Marked resolved"],
        ] as [string, number, string][])
      : []),
    ...(report.allowedDatasets.includes("labs")
      ? ([
          ["Lab Report Requests (Total)", report.summary.labsTotal, `Delivered: ${report.summary.labsDelivered}`],
        ] as [string, number, string][])
      : []),
  ];
  for (const [metric, count, notes] of kpiRows) {
    summarySheet.addRow([metric, count, sanitizeSpreadsheetCell(notes)]);
  }

  summarySheet.addRow([]);
  const dailyHeader = summarySheet.addRow([
    "IST Date",
    "Total Footfall",
    "Patient Bookings",
    "Enquiry Messages",
    "Lab Requests",
  ]);
  styleExcelHeaderRow(dailyHeader, "FF0F172A");
  for (const day of report.dailyBreakdown) {
    summarySheet.addRow([day.dateIst, day.total, day.bookings, day.enquiries, day.labs]);
  }

  if (
    report.allowedDatasets.includes("bookings") &&
    (report.filters.dataset === "all" || report.filters.dataset === "bookings")
  ) {
    addStyledSheet(
      workbook,
      "Patient Bookings",
      [
        { header: "Reference", key: "reference", width: 20 },
        { header: "Submitted (IST)", key: "submittedIst", width: 22 },
        { header: "Patient Name", key: "patientName", width: 22 },
        { header: "Phone", key: "phone", width: 16 },
        { header: "Email", key: "email", width: 24 },
        { header: "Department", key: "department", width: 24 },
        { header: "Doctor", key: "doctor", width: 24 },
        { header: "Preferred Date", key: "preferredDate", width: 14 },
        { header: "Preferred Slot", key: "preferredSlot", width: 14 },
        { header: "Confirmed Date", key: "confirmedDate", width: 14 },
        { header: "Confirmed Slot", key: "confirmedSlot", width: 14 },
        { header: "Source", key: "source", width: 14 },
        { header: "Status", key: "status", width: 14 },
        { header: "Assigned Staff", key: "assignedStaff", width: 20 },
        { header: "Patient Notes", key: "patientNotes", width: 32 },
        { header: "Staff Remarks", key: "staffRemarks", width: 28 },
      ],
      report.bookings as unknown as Record<string, unknown>[],
      "FF0F766E",
    );
  }

  if (
    report.allowedDatasets.includes("enquiries") &&
    (report.filters.dataset === "all" || report.filters.dataset === "enquiries")
  ) {
    addStyledSheet(
      workbook,
      "Enquiry Messages",
      [
        { header: "Reference", key: "reference", width: 22 },
        { header: "Submitted (IST)", key: "submittedIst", width: 22 },
        { header: "Type", key: "type", width: 18 },
        { header: "Sender Name", key: "senderName", width: 22 },
        { header: "Phone", key: "phone", width: 16 },
        { header: "Email", key: "email", width: 24 },
        { header: "Callback Time", key: "callbackTime", width: 18 },
        { header: "Department", key: "department", width: 22 },
        { header: "Status", key: "status", width: 14 },
        { header: "Assigned Staff", key: "assignedStaff", width: 20 },
        { header: "Message", key: "message", width: 36 },
        { header: "Internal Notes", key: "internalNotes", width: 28 },
        { header: "Resolved At (IST)", key: "resolvedAtIst", width: 22 },
      ],
      report.enquiries as unknown as Record<string, unknown>[],
      "FF0F172A",
    );
  }

  if (
    report.allowedDatasets.includes("labs") &&
    (report.filters.dataset === "all" || report.filters.dataset === "labs")
  ) {
    addStyledSheet(
      workbook,
      "Lab Report Requests",
      [
        { header: "Reference", key: "reference", width: 20 },
        { header: "Submitted (IST)", key: "submittedIst", width: 22 },
        { header: "Patient Name", key: "patientName", width: 22 },
        { header: "Phone", key: "phone", width: 16 },
        { header: "Test Date", key: "testDate", width: 14 },
        { header: "Test / Service", key: "testService", width: 28 },
        { header: "Patient Ref", key: "patientReference", width: 18 },
        { header: "Status", key: "status", width: 18 },
        { header: "Assigned Staff", key: "assignedStaff", width: 20 },
        { header: "Verified By", key: "verifiedBy", width: 20 },
        { header: "Verified At (IST)", key: "verifiedAtIst", width: 22 },
        { header: "Delivered At (IST)", key: "deliveredAtIst", width: 22 },
        { header: "Staff Remarks", key: "staffRemarks", width: 28 },
      ],
      report.labs as unknown as Record<string, unknown>[],
      "FF115E59",
    );
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}

export function generateFootfallPdf(report: FootfallReportData, exportedBy: string): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedIst = formatIstDateTime(new Date().toISOString());
  const dateWindow = describeDateWindow(report);

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 64, "F");
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 64, pageWidth, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Fatma Hospital, Purnea — Website Footfall & Activity Report", 32, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `Range: ${dateWindow}   |   Generated (IST): ${generatedIst}   |   Exported By: ${exportedBy}`,
    32,
    48,
  );

  // KPI strip
  autoTable(doc, {
    startY: 82,
    margin: { left: 32, right: 32 },
    head: [["Total Footfall", "Patient Bookings", "Bookings Confirmed", "Enquiries", "Enquiries Resolved", "Lab Requests"]],
    body: [[
      String(report.summary.totalFootfall),
      String(report.summary.bookingsTotal),
      String(report.summary.bookingsConfirmed),
      String(report.summary.enquiriesTotal),
      String(report.summary.enquiriesResolved),
      String(report.summary.labsTotal),
    ]],
    theme: "grid",
    headStyles: { fillColor: [248, 250, 252], textColor: [71, 85, 105], fontSize: 8, fontStyle: "bold" },
    bodyStyles: { textColor: [15, 23, 42], fontSize: 11, fontStyle: "bold" },
  });

  const getNextStartY = () => {
    const docWithAuto = doc as unknown as { lastAutoTable?: { finalY?: number } };
    return (docWithAuto.lastAutoTable?.finalY ?? 130) + 18;
  };

  if (
    report.allowedDatasets.includes("bookings") &&
    (report.filters.dataset === "all" || report.filters.dataset === "bookings")
  ) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Patient Bookings (${report.bookings.length})`, 32, getNextStartY());

    autoTable(doc, {
      startY: getNextStartY() + 6,
      margin: { left: 32, right: 32 },
      head: [["Ref", "Submitted (IST)", "Patient", "Phone", "Department", "Doctor", "Slot", "Source", "Status"]],
      body: report.bookings.length
        ? report.bookings.map(b => [
            b.reference,
            b.submittedIst,
            b.patientName,
            b.phone,
            b.department,
            b.doctor || "-",
            [b.confirmedDate || b.preferredDate, b.confirmedSlot || b.preferredSlot].filter(Boolean).join(" ") || "-",
            b.source,
            b.status,
          ])
        : [["No matching patient bookings for the selected range.", "", "", "", "", "", "", "", ""]],
      styles: { fontSize: 8, cellPadding: 4, textColor: [15, 23, 42] },
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  if (
    report.allowedDatasets.includes("enquiries") &&
    (report.filters.dataset === "all" || report.filters.dataset === "enquiries")
  ) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Enquiry Messages (${report.enquiries.length})`, 32, getNextStartY());

    autoTable(doc, {
      startY: getNextStartY() + 6,
      margin: { left: 32, right: 32 },
      head: [["Ref", "Submitted (IST)", "Type", "Sender", "Phone", "Department", "Assigned", "Status", "Message"]],
      body: report.enquiries.length
        ? report.enquiries.map(e => [
            e.reference,
            e.submittedIst,
            e.type,
            e.senderName,
            e.phone,
            e.department,
            e.assignedStaff,
            e.status,
            e.message.slice(0, 120),
          ])
        : [["No matching enquiry messages for the selected range.", "", "", "", "", "", "", "", ""]],
      styles: { fontSize: 8, cellPadding: 4, textColor: [15, 23, 42] },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  if (
    report.allowedDatasets.includes("labs") &&
    (report.filters.dataset === "all" || report.filters.dataset === "labs")
  ) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Lab Report Requests (${report.labs.length})`, 32, getNextStartY());

    autoTable(doc, {
      startY: getNextStartY() + 6,
      margin: { left: 32, right: 32 },
      head: [["Ref", "Submitted (IST)", "Patient", "Phone", "Test Date", "Test / Service", "Assigned", "Verified By", "Status"]],
      body: report.labs.length
        ? report.labs.map(l => [
            l.reference,
            l.submittedIst,
            l.patientName,
            l.phone,
            l.testDate,
            l.testService,
            l.assignedStaff,
            l.verifiedBy || "-",
            l.status,
          ])
        : [["No matching lab requests for the selected range.", "", "", "", "", "", "", "", ""]],
      styles: { fontSize: 8, cellPadding: 4, textColor: [15, 23, 42] },
      headStyles: { fillColor: [17, 94, 89], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Confidential hospital operations export · Times shown in IST (Asia/Kolkata)",
      32,
      pageHeight - 18,
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 32, pageHeight - 18, { align: "right" });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}

export function generateFootfallCsv(report: FootfallReportData): string {
  const headers = [
    "Reference",
    "Module",
    "Type",
    "Patient / Sender",
    "Phone",
    "Email",
    "Department / Topic",
    "Submitted (IST)",
    "Source",
    "Status",
    "Assigned Staff",
    "Details / Notes",
  ];

  const allItems = [
    ...report.bookings.map(b => [
      b.reference,
      "Patient Booking",
      "OPD Appointment",
      b.patientName,
      b.phone,
      b.email,
      [b.department, b.doctor].filter(Boolean).join(" · "),
      b.submittedIst,
      b.source,
      b.status,
      b.assignedStaff,
      [b.patientNotes, b.staffRemarks].filter(Boolean).join(" | "),
    ]),
    ...report.enquiries.map(e => [
      e.reference,
      "Enquiry Message",
      e.type,
      e.senderName,
      e.phone,
      e.email,
      e.department,
      e.submittedIst,
      e.type === "Callback Request" ? "Callback" : "Website Contact",
      e.status,
      e.assignedStaff,
      [e.message, e.internalNotes].filter(Boolean).join(" | "),
    ]),
    ...report.labs.map(l => [
      l.reference,
      "Lab Request",
      l.testService,
      l.patientName,
      l.phone,
      "",
      l.testService,
      l.submittedIst,
      "Online Lab Portal",
      l.status,
      l.assignedStaff,
      l.staffRemarks,
    ]),
  ];

  const lines = [headers, ...allItems].map(row => row.map(escapeCsvCell).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}

export function generateFootfallJson(report: FootfallReportData, exportedBy: string): string {
  return JSON.stringify(
    {
      exportedAtIst: formatIstDateTime(new Date().toISOString()),
      exportedBy,
      filters: report.filters,
      truncated: report.truncated,
      summary: report.summary,
      dailyBreakdown: report.dailyBreakdown,
      ...(report.allowedDatasets.includes("bookings") ? { bookings: report.bookings } : {}),
      ...(report.allowedDatasets.includes("enquiries") ? { enquiries: report.enquiries } : {}),
      ...(report.allowedDatasets.includes("labs") ? { labs: report.labs } : {}),
    },
    null,
    2,
  );
}
