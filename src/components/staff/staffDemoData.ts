import { initialRoles, type AdminRole } from "@/components/portal/admin/permissions";
import { DOCTORS } from "@/data/hospitalData";
import type { PermissionGrant } from "@/components/portal/admin/permissions";

export type QueueStatus = "Waiting" | "In consultation" | "Complete";
export type EnquiryStatus = "New" | "Contacted" | "Closed";
export type DiagnosticCategory = "Pathology" | "Radiology";

export interface StaffOpdToken {
  id: string;
  token: string;
  departmentId: string;
  doctorId: string;
  status: QueueStatus;
  issuedAt: string;
}

export interface StaffEnquiry {
  id: string;
  type: "Callback" | "Admission Enquiry" | "Contact Form";
  status: EnquiryStatus;
  receivedAt: string;
  summary: string;
}

export interface StaffDiagnosticReport {
  id: string;
  document: string;
  category: DiagnosticCategory;
  demoReference: string;
  issuedAt: string;
}

export interface StaffTpaCase {
  id: string;
  demoReference: string;
  partnerId: string;
  status: "Pending" | "Verified";
}

const assignedGrant = (permission: PermissionGrant["permission"]): PermissionGrant => ({
  permission,
  dataScope: "assigned",
});

export const staffRoleOptions: AdminRole[] = [
  ...initialRoles,
  {
    id: "staff-preview-custom-lab",
    slug: "staff-preview-lab-coordinator",
    name: "Custom preview · Lab Coordinator",
    description: "A local custom-role fixture for testing report permissions.",
    isSystem: false,
    permissions: [
      assignedGrant("lab_reports.read_patient"),
      assignedGrant("lab_reports.upload"),
      { permission: "doctors.read", dataScope: "department" },
    ],
  },
  {
    id: "staff-preview-no-permissions",
    slug: "staff-preview-no-permissions",
    name: "No permissions · test",
    description: "Verifies the no-access state in the shared staff workspace.",
    isSystem: false,
    permissions: [],
  },
];

export const staffOpdQueue: StaffOpdToken[] = [
  {
    id: "opd-demo-1042",
    token: "FH-OPD-1042",
    departmentId: "general-surgery-urology",
    doctorId: DOCTORS[0].id,
    status: "Waiting",
    issuedAt: "10:20 AM",
  },
  {
    id: "opd-demo-1043",
    token: "FH-OPD-1043",
    departmentId: "nephrology",
    doctorId: "dr-manoj-gupta",
    status: "In consultation",
    issuedAt: "10:24 AM",
  },
  {
    id: "opd-demo-1044",
    token: "FH-OPD-1044",
    departmentId: "paediatrics",
    doctorId: "dr-nishit-anand",
    status: "Waiting",
    issuedAt: "10:31 AM",
  },
  {
    id: "opd-demo-1045",
    token: "FH-OPD-1045",
    departmentId: "obstetrics-gynaecology",
    doctorId: "dr-nikhat-fatma",
    status: "Complete",
    issuedAt: "10:36 AM",
  },
];

export const staffEnquiries: StaffEnquiry[] = [
  {
    id: "enquiry-demo-01",
    type: "Callback",
    status: "New",
    receivedAt: "12 Dec · 10:20 AM",
    summary: "Demo visitor requested an OPD callback.",
  },
  {
    id: "enquiry-demo-02",
    type: "Admission Enquiry",
    status: "Contacted",
    receivedAt: "12 Dec · 09:45 AM",
    summary: "Demo visitor asked about planned admission.",
  },
  {
    id: "enquiry-demo-03",
    type: "Contact Form",
    status: "New",
    receivedAt: "11 Dec · 04:10 PM",
    summary: "Demo visitor submitted a general enquiry.",
  },
];

export const staffDiagnosticReports: StaffDiagnosticReport[] = [
  {
    id: "lab-demo-01",
    document: "Complete Blood Count",
    category: "Pathology",
    demoReference: "DEMO-LAB-0842",
    issuedAt: "12 Dec 2026",
  },
  {
    id: "lab-demo-02",
    document: "Renal Function Panel",
    category: "Pathology",
    demoReference: "DEMO-LAB-0843",
    issuedAt: "11 Dec 2026",
  },
  {
    id: "lab-demo-03",
    document: "Chest X-Ray",
    category: "Radiology",
    demoReference: "DEMO-RAD-0314",
    issuedAt: "10 Dec 2026",
  },
];

export const staffTpaCases: StaffTpaCase[] = [
  { id: "tpa-demo-01", demoReference: "DEMO-TPA-241", partnerId: "pm-jay", status: "Pending" },
  { id: "tpa-demo-02", demoReference: "DEMO-TPA-242", partnerId: "medi-assist", status: "Verified" },
  { id: "tpa-demo-03", demoReference: "DEMO-TPA-243", partnerId: "fhpl", status: "Pending" },
];
