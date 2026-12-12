import * as seed from "@/data/hospitalData";

export const defaults = {
  homepage: {
    heading: "Better health begins with ",
    accent: "being cared for.",
    sections: [
      "HeroSection",
      "AboutTrustSection",
      "CentresOfExcellence",
      "HospitalStatsBar",
      "DoctorsDirectory",
      "CallbackBanner",
      "HealthPackages",
      "TestimonialsAndTPA",
      "HealthBlogPreview",
      "FaqSection",
      "InsuranceAndTPA",
      "Gallery",
    ],
    gallery: [] as string[],
  },
  seo: {
    title: "Fatma Hospital | Purnea, Bihar",
    description:
      "A complete multispeciality hospital with trauma centre in Line Bazar, Purnea, Bihar.",
    image: "/images/fatma_hospital_logo.webp",
  },
  legal: { privacy: "", terms: "" },
  HOSPITAL_CONFIG: seed.HOSPITAL_CONFIG,
  hospitalStats: seed.hospitalStats,
  hospitalImages: seed.hospitalImages,
  hospitalMilestones: seed.hospitalMilestones,
  DOCTORS: seed.DOCTORS,
  CENTRES_OF_EXCELLENCE: seed.CENTRES_OF_EXCELLENCE,
  SPECIALITIES: seed.SPECIALITIES,
  CAREER_OPENINGS: seed.CAREER_OPENINGS,
  BLOG_POSTS: seed.BLOG_POSTS,
  navigation: seed.navigation,
  healthPackages: seed.healthPackages,
  testimonials: seed.testimonials,
  hospitalFaqs: seed.hospitalFaqs,
  CASHLESS_PARTNERS: seed.CASHLESS_PARTNERS,
};
export type Section = keyof typeof defaults;
export const sections = Object.keys(defaults) as Section[];
export function catalog(overrides: Partial<typeof defaults> = {}) {
  const data = { ...defaults, ...overrides };
  return {
    ...data,
    centreListings: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES],
    departments: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES].filter(
      (d) => !d.enquiryOnly,
    ),
  };
}
export type Catalog = ReturnType<typeof catalog>;
