export const PERMISSION_MODULE_ORDER = [
  "Dashboard",
  "Enquiry Messages",
  "Partner Enquiries",
  "Patient Bookings",
  "Emergency Bookings",
  "Doctors",
  "Lab Report Requests",
  "Announcements",
  "Blogs",
  "CMS",
  "Access Management",
] as const;

export interface PermissionDisplay {
  title: string;
  description: string;
}

export const PERMISSION_LABELS: Record<string, PermissionDisplay> = {
  "emergency.view": {title:"View Emergency Bookings",description:"See all emergency requests, staff alerts and activity history"},
  "emergency.manage": {title:"Manage Emergency Bookings",description:"Requires emergency view. Acknowledge, assign and record outcomes"},
  "emergency.settings": {title:"Manage Emergency Notifications",description:"Requires emergency view. Set reminder and future management routing"},
  // Dashboard
  "dashboard.view": {
    title: "View Dashboard Overview",
    description: "Access summary metrics, pending queues, and recent activity",
  },
  // Enquiry Messages
  "enquiries.view": {
    title: "View Enquiry Messages",
    description: "Read incoming contact, callback, and general enquiries",
  },
  "enquiries.manage": {
    title: "Manage & Assign Enquiries",
    description: "Update status, assign staff, add internal notes, or delete enquiries",
  },
  // Partner Enquiries
  "partner_enquiries.view": {
    title: "View Partner Enquiries",
    description: "View college and institute placement partnership submissions",
  },
  "partner_enquiries.manage": {
    title: "Manage Partner Enquiries",
    description: "Update status, assign staff, add internal notes, and delete partner enquiries",
  },
  // Patient Bookings
  "bookings.view": {
    title: "View All Patient Bookings",
    description: "See all website and front-desk OPD appointment requests",
  },
  "bookings.assigned": {
    title: "View Assigned Bookings Only",
    description: "Restrict booking list to appointments assigned to this staff member",
  },
  "bookings.create": {
    title: "Create Desk Bookings",
    description: "Book appointments manually for walk-in, phone, or WhatsApp patients",
  },
  "bookings.confirm": {
    title: "Confirm & Reschedule Bookings",
    description: "Set confirmed date/time slots or reschedule appointments",
  },
  "bookings.update": {
    title: "Update Patient Contact & Notes",
    description: "Edit staff remarks and patient contact information",
  },
  "bookings.assign": {
    title: "Assign Staff & Doctors",
    description: "Assign or reassign reception staff and doctors on bookings",
  },
  "bookings.cancel": {
    title: "Cancel or Complete Bookings",
    description: "Mark appointments as completed, cancelled, or no-show",
  },
  // Doctors
  "doctors.view": {
    title: "View Doctors Roster",
    description: "View the hospital medical team list and doctor profiles",
  },
  "doctors.manage": {
    title: "Manage Doctors & Portraits",
    description: "Add, edit, upload WebP portraits, and delete doctor profiles",
  },
  // Lab Report Requests
  "labs.view": {
    title: "View All Lab Requests",
    description: "View incoming online lab report requests",
  },
  "labs.assigned": {
    title: "View Assigned Lab Requests Only",
    description: "Restrict view to lab requests assigned to this staff member",
  },
  "labs.assign": {
    title: "Assign Laboratory Staff",
    description: "Assign incoming report requests to lab technicians",
  },
  "labs.verify": {
    title: "Verify Identity & Report Ownership",
    description: "Confirm patient identity and UHID/phone ownership before release",
  },
  "labs.update": {
    title: "Update Lab Status & Notes",
    description: "Record processing status and internal lab remarks",
  },
  "labs.release": {
    title: "Confirm Report Delivery",
    description: "Mark verified lab reports as released/delivered",
  },
  "labs.catalog": {
    title: "Manage Diagnostic Catalog",
    description: "Add or update approved pathology and radiology test entries",
  },
  // Announcements
  "careers.manage": {
    title: "Manage Career Openings",
    description: "Create, edit, open, or close hospital job postings",
  },
  "applications.view": {
    title: "View Career Applications",
    description: "Review job applicants, talent pool entries, and HR notes",
  },
  "events.manage": {
    title: "Manage Hospital Events",
    description: "Create and edit health camps, eye camps, and notices",
  },
  "events.publish": {
    title: "Publish Events Live",
    description: "Make draft events visible on the public website",
  },
  // Blogs
  "blogs.manage": {
    title: "Manage Blog Articles",
    description: "Create and edit draft health education articles",
  },
  "blogs.publish": {
    title: "Publish Articles Live",
    description: "Publish or schedule articles on the public Health Blog",
  },
  // Access Management
  "users.manage": {
    title: "Manage Staff Accounts",
    description: "Invite staff, edit profiles, reset passwords, and activate/deactivate users",
  },
  "cms.media": {
    title: "Manage website images",
    description: "Upload, preview and retire unused images. Publishing requires separate permission.",
  },
  "roles.manage": {
    title: "Manage Roles & Permissions",
    description: "Create, edit, and delete hospital access roles",
  },
};

const PERMISSION_CODE_ORDER = Object.keys(PERMISSION_LABELS);

const ACTION_LABELS: Record<string, string> = {
  "role.created": "Role Created",
  "role.updated": "Role Updated",
  "role.deleted": "Role Deleted",
  "staff.created": "Staff Created",
  "staff.updated": "Staff Updated",
  "staff.role_reassigned": "Role Reassigned",
  "staff.status_updated": "Staff Status Updated",
  "staff.activated": "Staff Activated",
  "staff.reactivated": "Staff Reactivated",
  "staff.deactivated": "Staff Deactivated",
  "staff.password_reset": "Password Reset",
  "staff.password_changed": "Personal Password Set",
  "staff.deleted": "Staff Deleted",
  "booking.created": "Booking Created",
  "booking.confirmed": "Booking Confirmed",
  "booking.rescheduled": "Booking Rescheduled",
  "booking.completed": "Booking Completed",
  "booking.cancelled": "Booking Cancelled",
  "booking.no_show": "Booking No-Show",
  "enquiry.status_updated": "Enquiry Status Updated",
  "enquiry.updated": "Enquiry Updated",
  "enquiry.deleted": "Enquiry Deleted",
  "partner_enquiry.status_updated": "Partner Status Updated",
  "partner_enquiry.updated": "Partner Enquiry Updated",
  "partner_enquiry.deleted": "Partner Enquiry Deleted",
  "lab.status_updated": "Lab Status Updated",
  "lab.verified": "Lab Request Verified",
  "lab.released": "Lab Report Released",
  "career.published": "Career Published",
  "career.updated": "Career Updated",
  "career.deleted": "Career Deleted",
  "career_application.updated": "Application Updated",
  "event.published": "Event Published",
  "event.updated": "Event Updated",
  "event.deleted": "Event Deleted",
  "announcement.created": "Announcement Created",
  "announcement.updated": "Announcement Updated",
  "announcement.published": "Announcement Published",
  "announcement.archived": "Announcement Archived",
  "announcement.deleted": "Announcement Deleted",
  "blog.published": "Blog Published",
  "blog.updated": "Blog Updated",
  "blog.deleted": "Blog Deleted",
  "doctor.created": "Doctor Added",
  "doctor.updated": "Doctor Updated",
  "doctor.deleted": "Doctor Deleted",
  "report.exported": "Report Exported",
};

function toTitleCase(input: string) {
  return input
    .split(/[._-]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function getPermissionDisplay(code: string, fallbackDescription?: string): PermissionDisplay {
  const mapped = PERMISSION_LABELS[code];
  if (mapped) return mapped;
  const title = toTitleCase(code) || "Custom Permission";
  return {
    title,
    description: fallbackDescription?.trim() || `Manage ${title.toLowerCase()}`,
  };
}

export function getPermissionOrderIndex(code: string) {
  const index = PERMISSION_CODE_ORDER.indexOf(code);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function getModuleOrderIndex(moduleName: string) {
  const index = (PERMISSION_MODULE_ORDER as readonly string[]).indexOf(moduleName);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function formatAuditAction(action: string) {
  const mapped = ACTION_LABELS[action];
  if (mapped) return mapped;
  return toTitleCase(action) || "Activity Recorded";
}
