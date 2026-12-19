// OPD questions are enquiries. Only the existing appointment modal reserves a slot.
export const contactCategories = [
  { label: "General Enquiry", source: "Contact" },
  { label: "OPD Appointment", source: "Contact" },
  { label: "Admission Enquiry", source: "Admission" },
  { label: "IVF & Fertility Consultation", source: "IVFConsultation" },
  { label: "Ayushman Bharat", source: "AyushmanBharat" },
  { label: "Health Packages", source: "HealthPackage" },
  { label: "Insurance & TPA", source: "Contact" },
  { label: "Feedback & Suggestions", source: "Feedback" },
  { label: "HR / Careers", source: "Contact" },
  { label: "Other", source: "Contact" },
] as const;

export function contactCategory(label: string) {
  return contactCategories.find(category => category.label === label);
}
