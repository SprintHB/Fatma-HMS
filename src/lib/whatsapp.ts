import type { Catalog } from "./catalog";

const messages = {
  general: "Hello Fatma Hospital, I am contacting you through your website. I would like to know more about your hospital services. Please assist me.",
  opd: "Hello Fatma Hospital, I would like to book an OPD appointment. Please share the available appointment timings.",
  doctor: (name: string) => `Hello Fatma Hospital, I would like to book a consultation with Dr. ${name}. Please share the available appointment slots.`,
  speciality: (name: string) => `Hello Fatma Hospital, I would like to enquire about your ${name} services. Please assist me.`,
  ivf: "Hello Fatma Hospital, I would like to enquire about IVF and fertility consultation services. Please guide me regarding the consultation process.",
  ayushman: "Hello Fatma Hospital, I would like to enquire about Ayushman Bharat eligibility and treatment coverage. Please assist me.",
};

export type ChatTopic = "general" | "opd" | "ivf" | "ayushman" | { doctorId: string } | { specialityId: string };
type Directory = Pick<Catalog, "DOCTORS" | "centreListings">;

function publicLabel(value?: string) {
  const label = value?.trim();
  return label && !/[\[\]{}<>]/.test(label) ? label : "";
}

// Only public catalog labels may enter the message. Never interpolate raw IDs or URL fragments.
export function chatMessage(topic: ChatTopic, directory: Directory) {
  if (typeof topic === "string") {
    switch (topic) {
      case "opd": case "ivf": case "ayushman": return messages[topic];
      default: return messages.general;
    }
  }
  if (!topic || typeof topic !== "object") return messages.general;
  if ("doctorId" in topic) {
    const doctor = directory.DOCTORS.find(d => d.id === topic.doctorId && d.published);
    const name = publicLabel(doctor?.name).replace(/^(?:dr(?:\.\s*|\s+|$))+/i, "");
    return name ? messages.doctor(name) : messages.general;
  }
  const name = publicLabel(directory.centreListings.find(d => d.id === topic.specialityId)?.name);
  return name ? messages.speciality(name) : messages.general;
}

export function chatUrl(number: string, topic: ChatTopic, directory: Directory) {
  return /^91\d{10}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent(chatMessage(topic, directory))}`
    : "";
}
