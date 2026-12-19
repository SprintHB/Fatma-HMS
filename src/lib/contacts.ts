import { HOSPITAL_CONFIG } from "@/data/hospitalData";

type Legacy = { [K in keyof typeof HOSPITAL_CONFIG]: (typeof HOSPITAL_CONFIG)[K] extends string ? string : (typeof HOSPITAL_CONFIG)[K] };
function contact(purpose: string, number: string, whatsapp = false) {
  return { purpose, number, whatsapp, visible: true, verified: false };
}

export function contactDefaults(config: Legacy) {
  return {
    general: contact("General enquiries", config.phone),
    emergency: contact("24/7 Emergency Contact", config.emergencyPhone),
    helpline: contact("Helpline Number", config.helplinePhone),
    opd: contact("OPD Contact", config.opdPhone),
    blood: contact("24/7 Blood Centre", config.bloodCentrePhone),
    eye: contact("Ophthalmology & Sunday Eye Camp Desk", config.ophthalmologyDeskPhone),
    alternate: contact("Alternate ophthalmology contact", config.ophthalmologyAlternatePhone),
    followUp: contact("Patient Follow-up Desk", "+916200325017"),
    messaging: contact("WhatsApp", "+" + config.whatsapp, true),
  };
}

export type Contacts = ReturnType<typeof contactDefaults>;
export type ContactKey = keyof Contacts;

export function editableConfig(config: Legacy & { contacts?: Contacts }) {
  const contacts = config.contacts ?? contactDefaults(config);
  const fields = Object.fromEntries(Object.entries(config).filter(([key]) =>
    !/phone|Display$|^whatsapp/i.test(key) || key === "websiteDisplay"
  ));
  type Base = Omit<Legacy, "phone" | "phoneDisplay" | "emergencyPhone" | "emergencyDisplay" |
    "helplinePhone" | "helplineDisplay" | "opdPhone" | "opdDisplay" | "bloodCentrePhone" |
    "bloodCentrePhoneDisplay" | "ophthalmologyDeskPhone" | "ophthalmologyDeskPhoneDisplay" |
    "ophthalmologyAlternatePhone" | "ophthalmologyAlternatePhoneDisplay" | "whatsapp" | "whatsappUrl">;
  return { ...fields as Base, contacts };
}

export function publicConfig(config: ReturnType<typeof editableConfig>) {
  const contacts = config.contacts;
  const number = (key: ContactKey) => contacts[key].visible ? contacts[key].number : "";
  const display = (key: ContactKey) => number(key).replace(/^\+91/, "");
  const whatsapp = Object.entries(contacts).find(([key, c]) => key !== "followUp" && c.visible && c.whatsapp)?.[1].number.slice(1) ?? "";
  // Only public labels and resolved destinations go into the client context.
  const labels = Object.fromEntries(Object.entries(contacts).map(([k,c]) => [k, c.visible ? c.purpose : ""]));
  const fields = Object.fromEntries(
    Object.keys(defaultConfig).filter(k => k !== "contacts").map(k => [k, config[k as keyof typeof config]]),
  ) as Omit<typeof config, "contacts">;
  return {
    ...fields, labels,
    phone: number("general"), phoneDisplay: display("general"),
    emergencyPhone: number("emergency"), emergencyDisplay: display("emergency"),
    helplinePhone: number("helpline"), helplineDisplay: display("helpline"),
    opdPhone: number("opd"), opdDisplay: display("opd"),
    bloodCentrePhone: number("blood"), bloodCentrePhoneDisplay: display("blood"),
    ophthalmologyDeskPhone: number("eye"), ophthalmologyDeskPhoneDisplay: display("eye"),
    ophthalmologyAlternatePhone: number("alternate"), ophthalmologyAlternatePhoneDisplay: display("alternate"),
    whatsapp, whatsappUrl: whatsapp ? "https://wa.me/" + whatsapp : "",
  };
}
export const defaultConfig = editableConfig(HOSPITAL_CONFIG);
