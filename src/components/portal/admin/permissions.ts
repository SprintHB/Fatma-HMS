export type DataScope = "own" | "assigned" | "department" | "all";

export type PermissionCode =
  | "dashboard.view"
  | "enquiries.view"
  | "enquiries.manage"
  | "bookings.view"
  | "bookings.create"
  | "bookings.confirm"
  | "bookings.cancel"
  | "careers.manage"
  | "applications.view"
  | "events.manage"
  | "events.publish"
  | "blogs.manage"
  | "blogs.publish"
  | "users.manage"
  | "roles.manage"
  | "opd.queue.read"
  | "opd.queue.write"
  | "appointments.book"
  | "clinical_notes.read_assigned"
  | "clinical_notes.write"
  | "lab_reports.read_patient"
  | "lab_reports.upload"
  | "beds.read"
  | "beds.allocate"
  | "tpa_claims.read"
  | "tpa_claims.verify"
  | "leads.read"
  | "leads.update_status"
  | "doctors.read"
  | "doctors.manage"
  | "roles.create"
  | "roles.assign_permissions"
  | "users.assign_role"
  | "audit_logs.read";

export interface PermissionGrant {
  permission: PermissionCode;
  dataScope: DataScope;
}

export interface PermissionDefinition {
  code: PermissionCode;
  module: string;
  label: string;
}

export interface AdminRole {
  id: string;
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: PermissionGrant[];
}

export const DATA_SCOPES: readonly DataScope[] = ["own", "assigned", "department", "all"];

export const PERMISSION_DEFINITIONS: readonly PermissionDefinition[] = [
  { code: "dashboard.view", module: "Dashboard", label: "View dashboard" },
  { code: "enquiries.view", module: "Enquiry Messages", label: "View enquiry messages" },
  { code: "enquiries.manage", module: "Enquiry Messages", label: "Manage enquiry messages" },
  { code: "bookings.view", module: "Patient Bookings", label: "View patient bookings" },
  { code: "bookings.create", module: "Patient Bookings", label: "Create desk bookings" },
  { code: "bookings.confirm", module: "Patient Bookings", label: "Confirm or reschedule bookings" },
  { code: "bookings.cancel", module: "Patient Bookings", label: "Cancel or complete bookings" },
  { code: "careers.manage", module: "Announcements", label: "Manage career openings" },
  { code: "applications.view", module: "Announcements", label: "View career applications" },
  { code: "events.manage", module: "Announcements", label: "Manage events" },
  { code: "events.publish", module: "Announcements", label: "Publish events" },
  { code: "blogs.manage", module: "Blogs", label: "Manage blog articles" },
  { code: "blogs.publish", module: "Blogs", label: "Publish blog articles" },
  { code: "users.manage", module: "Access Management", label: "Manage staff users" },
  { code: "roles.manage", module: "Access Management", label: "Manage roles and permissions" },
  { code: "opd.queue.read", module: "OPD & Appointments", label: "Read OPD queue" },
  { code: "opd.queue.write", module: "OPD & Appointments", label: "Update OPD queue" },
  { code: "appointments.book", module: "OPD & Appointments", label: "Book appointments" },
  { code: "clinical_notes.read_assigned", module: "Clinical Records", label: "Read assigned clinical notes" },
  { code: "clinical_notes.write", module: "Clinical Records", label: "Write clinical notes" },
  { code: "lab_reports.read_patient", module: "Clinical Records", label: "Read patient lab reports" },
  { code: "lab_reports.upload", module: "Clinical Records", label: "Upload lab reports" },
  { code: "beds.read", module: "Beds & Capacity", label: "Read bed availability" },
  { code: "beds.allocate", module: "Beds & Capacity", label: "Allocate beds" },
  { code: "tpa_claims.read", module: "TPA & Cashless", label: "Read TPA claims" },
  { code: "tpa_claims.verify", module: "TPA & Cashless", label: "Verify TPA claims" },
  { code: "leads.read", module: "Website Leads", label: "Read website leads" },
  { code: "leads.update_status", module: "Website Leads", label: "Update lead status" },
  { code: "doctors.read", module: "Doctors & OPD", label: "Read doctor roster" },
  { code: "doctors.manage", module: "Doctors & OPD", label: "Manage doctor roster" },
  { code: "roles.create", module: "Roles & Staff", label: "Create custom roles" },
  { code: "roles.assign_permissions", module: "Roles & Staff", label: "Assign role permissions" },
  { code: "users.assign_role", module: "Roles & Staff", label: "Assign roles to staff" },
  { code: "audit_logs.read", module: "Audit & NABH", label: "Read audit logs" },
];

const scopeRank: Record<DataScope, number> = {
  own: 0,
  assigned: 1,
  department: 2,
  all: 3,
};

export function hasPermission(
  userPermissions: readonly PermissionGrant[],
  requiredPermission: PermissionCode,
  requiredScope?: DataScope,
): boolean {
  const grant = userPermissions.find((item) => item.permission === requiredPermission);
  if (!grant) return false;
  if (!requiredScope) return true;
  return scopeRank[grant.dataScope] >= scopeRank[requiredScope];
}

const grants = (codes: readonly PermissionCode[], dataScope: DataScope): PermissionGrant[] =>
  codes.map((permission) => ({ permission, dataScope }));

export const ALL_PERMISSION_CODES = PERMISSION_DEFINITIONS.map(({ code }) => code);

export const initialRoles: AdminRole[] = [
  {
    id: "role-system-admin",
    slug: "system-admin",
    name: "System Admin",
    description: "Full access to the demo administration workspace.",
    isSystem: true,
    permissions: grants(ALL_PERMISSION_CODES, "all"),
  },
  {
    id: "role-hospital-admin",
    slug: "hospital-administrator",
    name: "Hospital Administrator",
    description: "Hospital-wide operational and staff management access.",
    isSystem: true,
    permissions: grants(
      [
        "opd.queue.read",
        "opd.queue.write",
        "appointments.book",
        "beds.read",
        "beds.allocate",
        "tpa_claims.read",
        "tpa_claims.verify",
        "leads.read",
        "leads.update_status",
        "doctors.read",
        "doctors.manage",
        "roles.create",
        "roles.assign_permissions",
        "users.assign_role",
        "audit_logs.read",
      ],
      "all",
    ),
  },
  {
    id: "role-doctor",
    slug: "doctor",
    name: "Doctor",
    description: "Assigned clinical records and department-level care coordination.",
    isSystem: true,
    permissions: grants(
      [
        "clinical_notes.read_assigned",
        "clinical_notes.write",
        "lab_reports.read_patient",
        "appointments.book",
        "opd.queue.read",
        "doctors.read",
        "beds.read",
      ],
      "assigned",
    ),
  },
  {
    id: "role-opd-coordinator",
    slug: "opd-coordinator",
    name: "OPD Coordinator",
    description: "OPD queue, appointment, and lead coordination.",
    isSystem: true,
    permissions: grants(
      [
        "opd.queue.read",
        "opd.queue.write",
        "appointments.book",
        "doctors.read",
        "leads.read",
        "leads.update_status",
      ],
      "department",
    ),
  },
  {
    id: "role-tpa-executive",
    slug: "tpa-executive",
    name: "TPA Executive",
    description: "Assigned cashless and TPA case processing.",
    isSystem: true,
    permissions: grants(["tpa_claims.read", "tpa_claims.verify", "beds.read"], "assigned"),
  },
  {
    id: "role-receptionist",
    slug: "receptionist",
    name: "Receptionist",
    description: "Appointment booking and assigned website lead follow-up.",
    isSystem: true,
    permissions: grants(
      ["appointments.book", "opd.queue.read", "doctors.read", "leads.read", "leads.update_status"],
      "assigned",
    ),
  },
];
