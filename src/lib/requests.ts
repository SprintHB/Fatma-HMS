import type { Catalog } from "./catalog";
export const slots = ["Morning · 9 am – 12 pm", "Afternoon · 12 pm – 4 pm", "Evening · 4 pm – 8 pm"];
export function today() {
  return new Date(Date.now() + 19800000).toISOString().slice(0, 10);
}
export function validDate(s: string) {
  return (
    /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
export function mobile(s: string) {
  const n = s.replace(/[()\s-]/g, "").replace(/^(?:\+?91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(n) ? n : "";
}
const translations: Record<string, string> = {
  "general-surgery-urology": "सामान्य और लैप्रोस्कोपिक सर्जरी एवं मूत्र रोग",
  "obstetrics-gynaecology": "प्रसूति एवं स्त्री रोग",
  neurosurgery: "न्यूरोसर्जरी",
  "general-internal-medicine": "सामान्य एवं आंतरिक चिकित्सा",
  nephrology: "गुर्दा रोग",
  orthopaedics: "हड्डी एवं चोट",
  paediatrics: "बाल एवं नवजात शिशु रोग",
  "dentistry-critical-care": "दंत एवं गहन चिकित्सा",
  "anaesthesiology-critical-care": "एनेस्थीसिया एवं गहन चिकित्सा",
  "oral-maxillofacial-surgery": "मुख और जबड़े की सर्जरी",
  "emergency-general-medicine-rmo": "आपातकालीन और सामान्य चिकित्सा",
  "general-specialist-care": "सामान्य एवं विशेषज्ञ देखभाल",
  basic: "सामान्य स्वास्थ्य जाँच",
  women: "मातृत्व और महिला स्वास्थ्य",
  senior: "वरिष्ठ नागरिक पैकेज",
};
const diagnostics = [
  ["blood-picture", "Complete blood picture", "पूर्ण रक्त चित्र", "cbp"],
  ["sugar", "Blood sugar", "रक्त शर्करा", "glucose"],
  ["lipids", "Lipid profile", "लिपिड प्रोफ़ाइल", "cholesterol"],
  ["organ-function", "Liver and kidney function", "लिवर और गुर्दे की कार्यक्षमता", "liver kidney"],
  ["ultrasound", "Ultrasound", "अल्ट्रासाउंड", "usg"],
  ["cardiac", "Cardiac risk assessment", "हृदय जोखिम मूल्यांकन", "heart"],
  ["screening", "Diabetes & kidney screening", "मधुमेह और गुर्दे की जाँच", "diabetes"],
];
export type Option = {
  id: string;
  name: string;
  hi: string;
  category: "department" | "package" | "test" | "other" | "consultation";
  aliases: string;
};
export function requestCatalog(c: Catalog) {
  const other: Option = {
    id: "other",
    name: "Other / Not sure — Help me choose",
    hi: "अन्य / निश्चित नहीं — चुनने में सहायता करें",
    category: "other",
    aliases: "help",
  };
  const features = c.homepage.sections.includes("HealthPackages")
    ? c.healthPackages
        .flatMap((p) => p.features)
        .join(" ")
        .toLowerCase()
    : "";
  const tests: Option[] = diagnostics
    .filter(([, name]) => features.includes(name.toLowerCase()))
    .map(([id, name, hi, aliases]) => ({ id: "test:" + id, name, hi, category: "test", aliases }));
  const services: Option[] = c.departments.map((d) => ({
    id: d.id,
    name: d.name,
    hi: translations[d.id] || d.name + " (अनुवाद समीक्षाधीन)",
    category: "department",
    aliases: d.shortName + " " + d.id,
  }));
  if (features)
    for (const p of c.healthPackages)
      services.push({
        id: "package:" + p.id,
        name: p.name,
        hi: translations[p.id] || p.name + " (अनुवाद समीक्षाधीन)",
        category: "package",
        aliases: p.id,
      });
  if (c.ivf.published)
    services.push({
      id: "ivf",
      name: "IVF consultation",
      hi: "आईवीएफ परामर्श",
      category: "consultation",
      aliases: "fertility",
    });
  return {
    services: [...services, ...tests, other],
    tests: [...tests, other],
    doctors: c.DOCTORS.filter((d) => d.onlineBooking && services.some((s) => s.id === d.departmentId)).map(
      ({ id, name, departmentId }) => ({ id, name, departmentId }),
    ),
    emergency: c.HOSPITAL_CONFIG.emergencyPhone,
  };
}
export type RequestCatalog = ReturnType<typeof requestCatalog> & { unavailable?: boolean };
const bookingTransitions = {
  pending: ["contacted", "confirmed", "cancelled"],
  contacted: ["confirmed", "cancelled"],
  confirmed: ["rescheduled", "completed", "cancelled", "no_show"],
  rescheduled: ["rescheduled", "completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};
const reportTransitions = {
  new: ["under_verification", "rejected"],
  under_verification: ["not_ready", "ready", "patient_not_found", "rejected"],
  patient_not_found: ["under_verification", "closed"],
  not_ready: ["under_verification", "ready", "rejected"],
  ready: ["delivered", "under_verification", "rejected"],
  delivered: ["closed"],
  rejected: ["closed"],
  closed: [],
};
export const transitions: Record<string, string[]> = { ...bookingTransitions, ...reportTransitions };
export const statuses = (lab: boolean) => Object.keys(lab ? reportTransitions : bookingTransitions);
export function permissionFor(status: string, lab: boolean) {
  if (lab) return status === "delivered" ? "labs.release" : "labs.update";
  return ["confirmed", "rescheduled"].includes(status)
    ? "bookings.confirm"
    : ["cancelled", "completed", "no_show"].includes(status)
      ? "bookings.cancel"
      : "bookings.update";
}
export interface NotificationProvider {
  send(
    event:
      | "booking.received"
      | "appointment.confirmed"
      | "appointment.rescheduled"
      | "report.received"
      | "report.ready",
    reference: string,
    phone: string,
  ): Promise<void>;
}
