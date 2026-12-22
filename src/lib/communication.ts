import { mobile, validDate } from "./requests";
export const labels = {
  received: "Appointment request received",
  confirmed: "Appointment confirmed",
  rescheduled: "Appointment rescheduled",
  cancelled: "Appointment cancelled",
  reminder: "Appointment reminder",
  lab: "Report request received",
  verify: "Verification follow-up",
  ready: "Report availability",
  general: "General communication",
};
export type Template = keyof typeof labels;
export type Language = "en" | "hi";
export type Provider = "click-to-chat" | "mock" | "meta-cloud";
export type Preview = {
  phone: string;
  name: string;
  reference: string;
  slot: string;
  schedule?: {
    action: "confirmed" | "rescheduled";
    preferred: string;
    date: string;
    time: string;
  };
  hospital: string;
  contact: string;
  options: Template[];
  language: Language;
  revision: number;
  provider: Provider;
  mode: string;
  enabled: boolean;
};
export type HistoryItem = {
  id: string;
  recipient_ref: string;
  booking_id: string | null;
  lab_id: string | null;
  initiated_by: string;
  template: Template;
  status: string;
  provider: Provider;
  created_at: string;
  language: Language;
};
export function recipient(value: string) {
  const number = mobile(value);
  if (!number) throw 400;
  return "91" + number;
}
export function choices(lab: boolean, status: string, date: string, time: string): Template[] {
  if (lab)
    return status === "ready"
      ? ["ready", "verify", "general"]
      : status === "new"
        ? ["lab", "verify", "general"]
        : ["under_verification", "not_ready", "patient_not_found"].includes(status)
          ? ["verify", "general"]
          : ["general"];
  if (status === "cancelled") return ["cancelled", "general"];
  if (["pending", "contacted"].includes(status)) return ["received", "general"];
  if (
    (status === "confirmed" || status === "rescheduled") &&
    validDate(date) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    return [status, "reminder", "general"];
  return ["general"];
}
export const closings = {
  en: ["Thank you.", "Kind regards.", "Thank you for your time.", "Please call us if you need help."],
  hi: ["धन्यवाद।", "सादर।", "आपके समय के लिए धन्यवाद।", "सहायता के लिए हमें कॉल करें।"],
};
export function message(
  p: Preview,
  key: Template,
  lang: Language,
  personal = false,
  closing = closings[lang][0],
) {
  const hi = lang === "hi",
    when = p.slot;
  const lines: Record<Template, [string, string]> = {
    received: [
      "We received your appointment request. We will contact you to confirm a time.",
      "आपका अपॉइंटमेंट अनुरोध मिला है। समय की पुष्टि के लिए हम संपर्क करेंगे।",
    ],
    confirmed: [
      "Your appointment is confirmed for " + when + ".",
      "आपके अपॉइंटमेंट की पुष्टि हो गई है। समय " + when + "।",
    ],
    rescheduled: [
      "Your appointment has been rescheduled to " + when + ".",
      "आपके अपॉइंटमेंट का नया समय " + when + " है।",
    ],
    cancelled: ["Your appointment has been cancelled.", "आपका अपॉइंटमेंट रद्द कर दिया गया है।"],
    reminder: [
      "A reminder about your appointment on " + when + ".",
      "याद दिला दें कि आपका अपॉइंटमेंट " + when + " पर है।",
    ],
    lab: [
      "We received your report request. We will contact you for verification.",
      "आपका रिपोर्ट अनुरोध मिला है। सत्यापन के लिए हम संपर्क करेंगे।",
    ],
    verify: [
      "Please call us to complete verification. Do not send documents here.",
      "सत्यापन के लिए हमें कॉल करें। यहाँ दस्तावेज़ न भेजें।",
    ],
    ready: [
      "Your report is ready. Please call for verification and collection instructions.",
      "आपकी रिपोर्ट तैयार है। सत्यापन और रिपोर्ट लेने की जानकारी के लिए कॉल करें।",
    ],
    general: [
      "Please contact our team about your request.",
      "अपने अनुरोध के बारे में हमारी टीम से संपर्क करें।",
    ],
  };
  return [
    (hi ? "नमस्ते" : "Hello") + (personal && p.name ? " " + p.name : "") + ",",
    lines[key][+hi],
    (hi ? "संदर्भ " : "Reference ") + p.reference,
    closings[lang].includes(closing) ? closing : "",
    p.hospital + " · " + p.contact,
  ]
    .filter(Boolean)
    .join("\n");
}
export function chatUrl(number: string, text: string, desktop = false) {
  if (!/^91[6-9]\d{9}$/.test(number)) throw Error("Invalid recipient");
  if (desktop) return "https://web.whatsapp.com/send?phone=" + number + "&text=" + encodeURIComponent(text);
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
}
