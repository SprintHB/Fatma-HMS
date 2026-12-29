export type Timestamp = string;

export interface Role {
  id: string;
  slug: string;
  name: string;
  description: string;
  is_system: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface Permission {
  id: string;
  code: string;
  module: string;
  description: string;
}

export interface RolePermission {
  role_id: string;
  permission_id: string;
}

export interface StaffUser {
  id: string;
  auth_user_id: string | null;
  role_id: string;
  staff_code: string;
  full_name: string;
  email: string;
  phone: string;
  designation: string;
  is_active: boolean;
  last_login_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface ActivityLog {
  id: string;
  actor_id: string;
  module: string;
  action: string;
  target_table: string;
  target_id: string;
  metadata: Record<string, unknown>;
  created_at: Timestamp;
}

export interface Department {
  id: string;
  slug: string;
  name: string;
  is_bookable: boolean;
  is_active: boolean;
  display_order: number;
  created_at: Timestamp;
}

export type DoctorTeamGroup = "consultant" | "rmo" | "intensivist";

export type DoctorPermissionCode = "doctors.view" | "doctors.manage";

export type PartnerEnquiryPermissionCode = "partner_enquiries.view" | "partner_enquiries.manage";

export interface Doctor {
  id: string;
  slug: string;
  department_id: string;
  full_name: string;
  qualifications: string;
  specialty_label: string;
  role_badge: string;
  opd_schedule: string;
  portrait_url: string | null;
  online_booking_enabled: boolean;
  is_active: boolean;
  display_order: number;
  team_group: DoctorTeamGroup;
  highlight: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface PatientBooking {
  id: string;
  booking_ref: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  patient_age: number | null;
  patient_gender: string;
  department_id: string|null;
  doctor_id: string|null;
  preferred_date: string|null;
  preferred_slot: string|null;
  confirmed_date: string | null;
  confirmed_slot: string | null;
  booking_source: "website" | "front_desk" | "phone" | "whatsapp";
  status: "pending" | "contacted" | "confirmed" | "rescheduled" | "completed" | "cancelled" | "no_show";
  patient_notes: string;
  staff_remarks: string;
  dpdp_consent: boolean;
  consent_at: Timestamp | null;
  created_by_staff_id: string | null;
  confirmed_by_staff_id: string | null;
  confirmed_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  updated_revision?: number;
  patient_id?: string | null;
  phone_normalized?: string | null;
  idempotency_key?: string | null;
  is_possible_duplicate?: boolean;
  duplicate_of_id?: string | null;
  repeat_count?: number;
}

export type EnquiryType =
  | "general"
  | "opd_appointment"
  | "admission"
  | "health_package"
  | "insurance_tpa"
  | "feedback"
  | "hr_careers"
  | "callback"
  | "others";

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "in_progress"
  | "resolved"
  | "spam";

export interface EnquiryMessage {
  id: string;
  reference_code: string;
  enquiry_type: EnquiryType;
  sender_name: string;
  sender_phone: string;
  sender_email: string;
  preferred_callback_time: string;
  department_id: string | null;
  message: string;
  dpdp_consent: boolean;
  status: EnquiryStatus;
  assigned_to_staff_id: string | null;
  internal_notes: string;
  resolved_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  patient_id?: string | null;
  phone_normalized?: string | null;
  is_possible_duplicate?: boolean;
  duplicate_of_id?: string | null;
  idempotency_key?: string | null;
  repeat_count?: number;
}

export interface PatientRequestHistoryItem {
  reference: string;
  type: "Booking" | "Emergency" | "Enquiry" | "Lab request";
  status: string;
  created_at: Timestamp;
}

export interface PatientRequestHistory {
  uhid: string;
  bookings: PatientRequestHistoryItem[];
  emergencies: PatientRequestHistoryItem[];
  enquiries: PatientRequestHistoryItem[];
  labs: PatientRequestHistoryItem[];
}

export type PartnerEnquiryStatus =
  | "new"
  | "contacted"
  | "in_progress"
  | "partnered"
  | "closed"
  | "spam";

export interface PartnerEnquiry {
  id: string;
  reference_code: string;
  institute_name: string;
  contact_person_name: string;
  contact_designation: string;
  official_phone: string;
  official_email: string;
  institute_address: string;
  official_website: string | null;
  placement_cell_phone: string;
  tpo_name: string;
  dpdp_consent: boolean;
  status: PartnerEnquiryStatus;
  assigned_to_staff_id: string | null;
  internal_notes: string;
  resolved_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface CareerOpening {
  id: string;
  slug: string;
  title: string;
  category: string;
  department_name: string;
  qualification: string;
  experience_range: string;
  shift_type: string;
  location: string;
  summary: string;
  responsibilities: string[];
  status: "draft" | "open" | "closed" | "archived";
  eligibility: string;
  application_start_date: string | null;
  application_deadline: Timestamp | null;
  application_url: string | null;
  show_in_ticker: boolean;
  created_by_staff_id: string | null;
  published_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface CareerApplication {
  id: string;
  application_ref: string;
  opening_id: string | null;
  is_talent_pool: boolean;
  applicant_name: string;
  applicant_phone: string;
  applicant_email: string;
  current_role: string;
  experience_years: number | null;
  resume_url: string;
  cover_note: string;
  status: "received" | "shortlisted" | "interviewed" | "hired" | "rejected";
  reviewed_by_staff_id: string | null;
  hr_notes: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface HospitalEvent {
  id: string;
  slug: string;
  title: string;
  event_type: "health_camp" | "eye_camp" | "awareness" | "announcement" | "award";
  summary: string;
  description: string;
  banner_image_url: string;
  venue: string;
  starts_at: Timestamp;
  ends_at: Timestamp;
  is_featured: boolean;
  show_in_ticker: boolean;
  is_pinned: boolean;
  cta_label: string;
  cta_url: string;
  status: "draft" | "published" | "completed" | "archived";
  created_by_staff_id: string | null;
  published_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type AnnouncementSectionGroup = "updates" | "events";

export type AnnouncementCategorySlug =
  | "public_notices"
  | "important_alerts"
  | "doctor_availability"
  | "hospital_updates"
  | "health_packages"
  | "government_schemes"
  | "events"
  | "health_camps"
  | "awards_recognition";

export interface HospitalAnnouncement {
  id: string;
  slug: string;
  title: string;
  section_group: AnnouncementSectionGroup;
  category: AnnouncementCategorySlug | string;
  summary: string;
  body: string;
  image_url: string | null;
  attachment_url: string | null;
  venue: string | null;
  cta_label: string;
  cta_url: string;
  is_pinned: boolean;
  show_in_ticker: boolean;
  priority: number;
  status: "draft" | "scheduled" | "published" | "archived";
  starts_at: Timestamp | null;
  ends_at: Timestamp | null;
  created_by_staff_id: string | null;
  published_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  read_time: string;
  cover_image_url: string;
  author_doctor_id: string;
  key_takeaways: string[];
  content_sections: { heading: string; body: string }[];
  status: "draft" | "scheduled" | "published" | "archived";
  created_by_staff_id: string | null;
  updated_by_staff_id: string | null;
  published_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}
