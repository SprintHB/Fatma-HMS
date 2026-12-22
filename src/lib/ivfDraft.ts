import "server-only";
import { defaults, upgrade, type Content } from "./catalog";
import { rows, type Revision } from "./store";
import { ivfLabel } from "./ivf";

export const initial = {
  ...defaults.ivf,
  heading: ivfLabel,
  overview: "Fertility consultations are available at Fatma Hospital. If you choose IVF, we coordinate your care with an associated fertility centre where the procedures take place.",
  consultation: "At Fatma Hospital, we listen to your concerns, review your health history and talk about what matters most to you.",
  guidance: "We explain your options in plain language, including what IVF involves, so you can ask questions and decide at your own pace.",
  referral: "If you choose IVF, we coordinate your referral and explain the next steps. An associated fertility centre performs the IVF procedures.",
  image: "/images/home_hero/fatma-hospital-consultation-hero.webp",
  imageAlt: "A doctor speaking with a couple during a consultation at Fatma Hospital",
  appointmentCTA: "Book a Consultation",
};

export async function latestIvf() {
  const [row] = await rows<Revision>("SELECT id,content FROM hms.revisions WHERE section='ivf' ORDER BY id DESC LIMIT 1");
  const value = row ? upgrade("ivf", JSON.parse(row.content)) as Content["ivf"] : initial;
  return { value, revision: String(row?.id ?? 0) };
}

// Server-only starting copy for clinical review. Never seed an existing live revision.
export const educationDraft = {
  definition: "In vitro fertilization (IVF) is a fertility treatment that brings eggs and sperm together in a laboratory. If a suitable embryo develops, a specialist may transfer it into the uterus to help achieve pregnancy. Your treatment plan depends on your individual medical needs.",
  firstVisit: "Talk with a doctor about your health history, fertility concerns and the options that may suit you.",
  planning: "Your doctor explains the next steps. If IVF is recommended, our team can help arrange a referral.",
  process: "Treatment may include ovarian stimulation, egg collection, fertilization in a laboratory, embryo development and embryo transfer.",
  followUp: "Your fertility specialist will tell you when to take a pregnancy test and discuss what the result means for your care.",
  meaning: "IVF involves fertilizing eggs with sperm in a laboratory. A suitable embryo may then be placed in the uterus.",
  availability: "You can book a fertility consultation at Fatma Hospital to discuss your concerns and receive guidance on your options.",
  location: "No. Fatma Hospital provides consultations and guidance. IVF procedures take place at an associated fertility centre.",
  coordination: "After your consultation, our team explains the recommended care and helps coordinate a referral if you choose to proceed with IVF.",
  booking: "Select Book a Consultation and enter your name and mobile number. Give your consent for a call, then submit your request. Our team will contact you to arrange a visit.",
  invitation: "Receive personalized fertility consultation and guidance to help you understand your treatment options and plan your next steps.",
};

export function reviewEducation(value: Content["ivf"]) {
  return Object.values(value.education).some(Boolean) ? value.education : educationDraft;
}
