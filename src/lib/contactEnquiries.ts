import type { EnquiryStatus, EnquiryType } from "@/types/adminSchema";

// OPD questions are enquiries. Only the existing appointment modal reserves a slot.
export const contactCategories = [
  { label: "General Enquiry", source: "Contact", enquiryType: "general" },
  { label: "OPD Appointment", source: "Contact", enquiryType: "opd_appointment" },
  { label: "Admission Enquiry", source: "Admission", enquiryType: "admission" },
  { label: "IVF & Fertility Consultation", source: "IVFConsultation", enquiryType: "callback" },
  { label: "Ayushman Bharat", source: "AyushmanBharat", enquiryType: "callback" },
  { label: "Health Packages", source: "HealthPackage", enquiryType: "health_package" },
  { label: "Insurance & TPA", source: "Contact", enquiryType: "insurance_tpa" },
  { label: "Feedback & Suggestions", source: "Feedback", enquiryType: "feedback" },
  { label: "HR / Careers", source: "Contact", enquiryType: "hr_careers" },
  { label: "Others", source: "Contact", enquiryType: "others" },
] as const;

export const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  general: "General Enquiry",
  opd_appointment: "OPD Appointment",
  admission: "Admission Enquiry",
  health_package: "Health Packages",
  insurance_tpa: "Insurance & TPA",
  feedback: "Feedback & Suggestions",
  hr_careers: "HR / Careers",
  callback: "Callback Request",
  others: "Others",
};

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In Progress",
  resolved: "Resolved",
  spam: "Spam",
};

export function contactCategory(label: string) {
  const normalized = label.trim() === "Other" ? "Others" : label.trim();
  return contactCategories.find(category => category.label === normalized);
}
