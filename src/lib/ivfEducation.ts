export const educationFields = {
  definition: "What is IVF?",
  firstVisit: "Initial fertility consultation",
  planning: "Treatment planning and referral",
  process: "IVF treatment process",
  followUp: "Follow-up and guidance",
  meaning: "FAQ · What is IVF?",
  availability: "FAQ · Can I consult a fertility specialist at Fatma Hospital?",
  location: "FAQ · Are IVF procedures performed at Fatma Hospital?",
  coordination: "FAQ · How does coordinated fertility care work?",
  booking: "FAQ · How can I book a fertility consultation?",
  invitation: "Final consultation invitation",
};
export type Education = Record<keyof typeof educationFields, string>;
export const educationKeys = Object.keys(educationFields) as (keyof Education)[];

export function educationCopy(value?: Partial<Education>): Education {
  return Object.fromEntries(educationKeys.map(key => [
    key, typeof value?.[key] === "string" ? value[key].trim() : "",
  ])) as Education;
}
