// Only these fields may leave the CMS. Older partner and doctor fields stay internal.
export const ivfFields = {
  heading: "Heading",
  overview: "Overview",
  consultation: "Consultation at Fatma Hospital",
  guidance: "Guidance on IVF options",
  referral: "Consultation and referral process",
  image: "Consultation photograph (local WebP path)",
  imageAlt: "Photograph description",
  appointmentCTA: "Consultation button label",
};
export type IvfCopy = Record<keyof typeof ivfFields, string>;

export function ivfCopy(value: IvfCopy): IvfCopy {
  const { heading, overview, consultation, guidance, referral, image, imageAlt, appointmentCTA } = value;
  return { heading, overview, consultation, guidance, referral, image, imageAlt, appointmentCTA };
}

export function ivfIssue(value: IvfCopy & { associatedCentre?: string; logo?: string }) {
  const copy = ivfCopy(value);
  if (Object.values(copy).some(v => typeof v !== "string" || !v.trim()))
    return "Complete all IVF consultation fields before publishing.";
  if (!/^\/images\/(?:[\w-]+\/)*[\w-]+\.webp$/i.test(copy.image) || copy.image === value.logo)
    return "Choose a hospital consultation photograph from /images/ in WebP format.";
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const partner = normalize(value.associatedCentre || "");
  if (Object.values(copy).some(v => (partner && normalize(v).includes(partner)) ||
      /https?:|www\.|@|(?:\d[\s()+.-]*){7}/i.test(v)))
    return "Remove identifying centre details, links and contact information.";
  return "";
}

export const ivfLabel = "IVF & Fertility Care";
