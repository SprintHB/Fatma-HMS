import * as seed from "@/data/hospitalData";

import { defaultConfig, editableConfig, publicConfig } from "./contacts";
import { doctorOptions } from "./doctorServices";
import { localPortrait } from "./localPortraits";
import { clinicalStaff, management, visibleTeam } from "./teamDefaults";

export const defaults = {
  clinicalStaff,
  management,
  ivf: {
    image: "", imageAlt: "", doctorId: "",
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
  hospitalImages: { ...seed.hospitalImages, heroAlt: "Fatma Hospital entrance with an ambulance outside" },
  hospitalMilestones: seed.hospitalMilestones,
  DOCTORS: [...seed.DOCTORS, ...seed.archivedDoctors].map(d => ({
    ...doctorOptions, ...d, image: localPortrait(d.id) ?? d.image,
  })),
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
  if ((section === "management" || section === "clinicalStaff") && Array.isArray(value))
    return value.map(p => ({ archived: false, ...p }));
  if (section === "ivf" && value && typeof value === "object")
    return { image: "", imageAlt: "", doctorId: "", ...value };
  if (section === "DOCTORS" && Array.isArray(value))
    return value.map(d => ({
      ...doctorOptions,
      onlineBooking: seed.DOCTORS.find(profile => profile.id === d?.id)?.onlineBooking ?? doctorOptions.onlineBooking,
      ...d,
      ...(d?.archived || seed.archivedDoctors.some(profile => profile.id === d?.id)
        ? { archived: true, published: false, onlineBooking: false, showInDirectory: false, showOnHomepage: false }
        : {}),
      services: { ...doctorOptions.services, ...d?.services },
      schedule: typeof d?.schedule === "string"
        ? d.schedule.replace(seed.HOSPITAL_CONFIG.phoneDisplay, "{hospitalPhone}")
        : d?.schedule,
    }));
  if (section === "hospitalImages" && value && typeof value === "object")
    return { heroAlt: "Fatma Hospital", ...value };
  if (section === "HOSPITAL_CONFIG" && value && typeof value === "object" && !("contacts" in value))
    return editableConfig({ ...seed.HOSPITAL_CONFIG, ...value });
  return value;
}

export function catalog(overrides: Partial<Content> = {}) {
  const data = { ...defaults, ...overrides };
  const config = publicConfig(data.HOSPITAL_CONFIG);
  const doctors = data.DOCTORS.filter(d => !d.archived && d.published).map(d => ({
    ...d,
    availability: d.availability.replaceAll("{hospitalPhone}", config.phoneDisplay || config.helplineDisplay),
    schedule: d.schedule.replaceAll("{hospitalPhone}", config.phoneDisplay || config.helplineDisplay),
  }));
  return {
    ...data,
    management: visibleTeam("management", data.management),
    clinicalStaff: visibleTeam("clinicalStaff", data.clinicalStaff),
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
