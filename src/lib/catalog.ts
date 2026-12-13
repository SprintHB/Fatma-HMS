import * as seed from "@/data/hospitalData";

import { defaultConfig, editableConfig, publicConfig } from "./contacts";
import { doctorOptions } from "./doctorServices";

export const defaults = {
  ivf: {
    published: false, overview: "", associatedCentre: "", logo: "",
    treatment: "", consultationProcess: "", hospitalResponsibilities: "",
    partnerResponsibilities: "", appointmentCTA: "",
  },
  awards: [{
    published: false, title: "", recipients: "", issuingOrganization: "",
    year: "", description: "", photos: [] as string[],
  }],
  institution: {
    vision: { published: false, text: "" },
    mission: { published: false, text: "" },
    leadership: [{
      published: false, heading: "", name: "", designation: "",
      message: "", photo: "", signature: "",
    }],
  },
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
    title: "Fatma Hospital | Multispeciality Hospital in Purnea, Bihar",
    description:
      "Find doctors, request OPD appointments and explore emergency, maternity and specialist services at Fatma Hospital in Line Bazar, Purnea, Bihar.",
    image: "/images/Fatma_Hospital.webp",
  },
  legal: { privacy: "", terms: "" },
  HOSPITAL_CONFIG: defaultConfig,
  hospitalStats: seed.hospitalStats,
  hospitalImages: { ...seed.hospitalImages, heroAlt: "Senior doctor consulting with a family at Fatma Hospital Purnia" },
  hospitalMilestones: seed.hospitalMilestones,
  DOCTORS: seed.DOCTORS.map(d => ({ ...doctorOptions, ...d })),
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
export type Content = typeof defaults;

// Older revisions have no classification, hero alt text or structured contacts.
export function upgrade(section: Section, value: unknown) {
  if (section === "DOCTORS" && Array.isArray(value))
    return value.map(d => ({
      ...doctorOptions, ...d,
      schedule: typeof d?.schedule === "string"
        ? d.schedule.replace(seed.HOSPITAL_CONFIG.phoneDisplay, "{hospitalPhone}")
        : d?.schedule,
    }));
  if (section === "hospitalImages" && value && typeof value === "object")
    return { heroAlt: defaults.hospitalImages.heroAlt, ...value };
  if (section === "HOSPITAL_CONFIG" && value && typeof value === "object" && !("contacts" in value))
    return editableConfig({ ...seed.HOSPITAL_CONFIG, ...value });
  return value;
}

export function catalog(overrides: Partial<Content> = {}) {
  const data = { ...defaults, ...overrides };
  const config = publicConfig(data.HOSPITAL_CONFIG);
  const doctors = data.DOCTORS.filter(d => d.published).map(d => ({
    ...d,
    availability: d.availability.replaceAll("{hospitalPhone}", config.phoneDisplay || config.helplineDisplay),
    schedule: d.schedule.replaceAll("{hospitalPhone}", config.phoneDisplay || config.helplineDisplay),
  }));
  return {
    ...data,
    HOSPITAL_CONFIG: config,
    DOCTORS: doctors,
    BLOG_POSTS: data.BLOG_POSTS.filter(post => doctors.some(d => d.id === post.authorId)),
    centreListings: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES],
    departments: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES].filter(
      (d) => !d.enquiryOnly,
    ),
  };
}
export type Catalog = ReturnType<typeof catalog>;
