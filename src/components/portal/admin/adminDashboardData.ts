import { CASHLESS_PARTNERS, DOCTORS, departments, HOSPITAL_CONFIG } from "@/data/hospitalData";
import type { AdminRole } from "./permissions";

export type DutyStatus = "On Duty" | "OPD Active" | "On Leave";
export type LeadType = "Callback" | "Admission Enquiry" | "Contact Form";
export type LeadStatus = "New" | "Contacted" | "Closed";

export interface DoctorRosterEntry {
  id: string;
  name: string;
  title: string;
  departmentId: string;
  dutyStatus: DutyStatus;
  opdStart: string;
  opdEnd: string;
  consultationFee: number;
}

export interface WebsiteLead {
  id: string;
  name: string;
  type: LeadType;
  submittedAt: string;
  status: LeadStatus;
  summary: string;
}

export interface DemoStaffMember {
  id: string;
  name: string;
  department: string;
  roleId: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  category: "RBAC" | "NABH" | "Operations";
}

export interface BedUnitSnapshot {
  label: string;
  occupied: number;
  capacity: number;
}

export const hospitalDepartments = departments;
export const hospitalDoctors = DOCTORS;
export const hospitalCashlessPartners = CASHLESS_PARTNERS;
export const hospitalConfig = HOSPITAL_CONFIG;

export const demoBedSnapshot: readonly BedUnitSnapshot[] = [
  { label: "General Ward", occupied: 64, capacity: 80 },
  { label: "Private Rooms", occupied: 22, capacity: 30 },
  { label: "ICU", occupied: 12, capacity: 15 },
  { label: "NICU", occupied: 8, capacity: 12 },
  { label: "HDU", occupied: 6, capacity: 8 },
];

export const initialDoctorRoster: DoctorRosterEntry[] = DOCTORS.map((doctor, index) => ({
  id: doctor.id,
  name: doctor.name,
  title: doctor.title,
  departmentId: doctor.departmentId,
  dutyStatus: index % 5 === 4 ? "On Leave" : index % 3 === 0 ? "OPD Active" : "On Duty",
  opdStart: index % 2 === 0 ? "09:00" : "11:00",
  opdEnd: index % 2 === 0 ? "13:00" : "15:00",
  consultationFee: 500 + (index % 4) * 100,
}));

export const initialWebsiteLeads: WebsiteLead[] = [
  {
    id: "lead-demo-01",
    name: "Demo visitor 01",
    type: "Callback",
    submittedAt: "2026-12-12T10:20:00+05:30",
    status: "New",
    summary: "Requested a callback about OPD availability.",
  },
  {
    id: "lead-demo-02",
    name: "Demo visitor 02",
    type: "Admission Enquiry",
    submittedAt: "2026-12-12T09:45:00+05:30",
    status: "Contacted",
    summary: "Asked about planned admission and required documents.",
  },
  {
    id: "lead-demo-03",
    name: "Demo visitor 03",
    type: "Contact Form",
    submittedAt: "2026-12-11T16:10:00+05:30",
    status: "New",
    summary: "Submitted a general service enquiry.",
  },
  {
    id: "lead-demo-04",
    name: "Demo visitor 04",
    type: "Callback",
    submittedAt: "2026-12-11T13:32:00+05:30",
    status: "Closed",
    summary: "Callback request marked complete in demo state.",
  },
  {
    id: "lead-demo-05",
    name: "Demo visitor 05",
    type: "Admission Enquiry",
    submittedAt: "2026-12-10T11:05:00+05:30",
    status: "New",
    summary: "Requested information about inpatient services.",
  },
];

export const initialDemoStaff: DemoStaffMember[] = [
  { id: "staff-demo-01", name: "Demo staff 01", department: "Hospital Operations", roleId: "role-hospital-admin" },
  { id: "staff-demo-02", name: "Demo staff 02", department: "Outpatient Department", roleId: "role-opd-coordinator" },
  { id: "staff-demo-03", name: "Demo staff 03", department: "Clinical Services", roleId: "role-doctor" },
  { id: "staff-demo-04", name: "Demo staff 04", department: "Insurance & TPA Desk", roleId: "role-tpa-executive" },
  { id: "staff-demo-05", name: "Demo staff 05", department: "Front Desk", roleId: "role-receptionist" },
];

export const initialAuditEntries: AuditEntry[] = [
  {
    id: "audit-demo-01",
    timestamp: "2026-12-12T09:10:00+05:30",
    actor: "Demo admin",
    action: "Reviewed role permissions",
    target: "Hospital Administrator",
    category: "RBAC",
  },
  {
    id: "audit-demo-02",
    timestamp: "2026-12-12T08:42:00+05:30",
    actor: "Demo admin",
    action: "Reviewed occupancy snapshot",
    target: "Critical Care Units",
    category: "NABH",
  },
  {
    id: "audit-demo-03",
    timestamp: "2026-12-11T17:15:00+05:30",
    actor: "Demo admin",
    action: "Updated lead status",
    target: "Demo visitor 04",
    category: "Operations",
  },
];

export function makeAuditEntry(action: string, target: string, category: AuditEntry["category"]): AuditEntry {
  return {
    id: `audit-local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor: "Demo admin (local)",
    action,
    target,
    category,
  };
}

export function getRoleName(roles: readonly AdminRole[], roleId: string): string {
  return roles.find((role) => role.id === roleId)?.name ?? "Unassigned";
}

export function formatAdminDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
