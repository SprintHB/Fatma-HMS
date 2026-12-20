import { awardTemplate, verifiedAward } from "./awards";
import { educationCopy } from "./ivfEducation";
import { feedbackTemplate, publicFeedback } from "./feedback";
import { ivfCopy, ivfIssue } from "./ivf";
import * as seed from "@/data/hospitalData";

import { defaultConfig, editableConfig, publicConfig } from "./contacts";
import { doctorOptions } from "./doctorServices";
import { localPortrait } from "./localPortraits";
import { clinicalStaff, management, visibleTeam } from "./teamDefaults";

// Source discrepancies stay in the CMS. The 2026 consultant list governs display.
const priorQualifications: Record<string, string> = {
  "dr-md-tanweer-alam": "MBBS, MS, FMAS",
  "dr-nikhat-fatma": "MBBS, DNB, DGO",
  "dr-om-prakash-bharti": "MBBS, MS (Neurosurgery)",
  "dr-sp-jha": "MBBS, DNB",
  "dr-amitabh-chakravarti": "MBBS, MS (Ophth, Kol), DFM (UK), IPPC (Sydney), PGDGM, PGDHHM",
  "dr-manoj-gupta": "MBBS, DNB (Internal Medicine), MNAMS, DNB (Nephrology)",
  "dr-shyam-kishor": "MBBS, MD (General Medicine)"
};

function internalFields(d: seed.Doctor) {
  const consultant = !d.medicalTeam && !d.archived;
  const partTime = ["dr-om-prakash-bharti", "dr-pradeep-kumar"].includes(d.id);
  return {
    ...doctorOptions,
    employment: consultant ? (partTime ? "Part Time" : "Full Time") : "",
    priorQualification: priorQualifications[d.id] ?? "",
    ...d,
    image: localPortrait(d.id) ?? d.image,
  };
}

export const defaults = {
  clinicalStaff,
  management,
  ivf: {
    education: educationCopy(), educationApproved: false,
    heading: "", consultation: "", guidance: "", referral: "",
    image: "", imageAlt: "", doctorId: "",
    published: false, overview: "", associatedCentre: "", logo: "",
    treatment: "", consultationProcess: "", hospitalResponsibilities: "",
    partnerResponsibilities: "", appointmentCTA: "",
  },
  awards: [awardTemplate],
  institution: {
    videoUrl: "https://youtu.be/XePX2oVQbTc",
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
  DOCTORS: [...seed.DOCTORS, ...seed.archivedDoctors].map(internalFields),
  CENTRES_OF_EXCELLENCE: seed.CENTRES_OF_EXCELLENCE,
  SPECIALITIES: seed.SPECIALITIES,
  CAREER_OPENINGS: seed.CAREER_OPENINGS,
  BLOG_POSTS: seed.BLOG_POSTS,
  navigation: seed.navigation,
  healthPackages: seed.healthPackages,
  testimonials: [feedbackTemplate],
  hospitalFaqs: seed.hospitalFaqs,
  CASHLESS_PARTNERS: seed.CASHLESS_PARTNERS,
};
export type Section = keyof typeof defaults;
export const sections = Object.keys(defaults) as Section[];
export type Content = typeof defaults;

function legacyFields(id: string) {
  const existing = defaults.DOCTORS.find(d => d.id === id);
  if (!existing) return { onlineBooking: false };
  const { onlineBooking, medicalTeam, employment, priorQualification } = existing;
  return { onlineBooking, medicalTeam, employment, priorQualification };
}

// Older revisions have no classification, hero alt text or structured contacts.
export function upgrade(section: Section, value: unknown) {
  if (section === "institution" && value && typeof value === "object")
    return { videoUrl: defaults.institution.videoUrl, ...value };
  if ((section === "management" || section === "clinicalStaff") && Array.isArray(value))
    return value.map(p => ({ archived: false, ...p }));
  if (section === "awards" && Array.isArray(value))
    return value.map(item => ({ ...awardTemplate, ...item }));
  if (section === "BLOG_POSTS" && Array.isArray(value))
    return value.map(post => ({ ...post, coverImage: seed.resolveBlogCover(post.coverImage) }));
  if (section === "testimonials" && Array.isArray(value))
    return value.map(item => Object.fromEntries(Object.entries(feedbackTemplate).map(([key, fallback]) =>
      [key, item?.[key] ?? fallback])));
  if (section === "ivf" && value && typeof value === "object")
    return { ...defaults.ivf, ...value };
  if (section === "DOCTORS" && Array.isArray(value))
    return value.map(d => ({
      ...doctorOptions,
      ...legacyFields(d?.id),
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
  if (section === "HOSPITAL_CONFIG" && value && typeof value === "object") {
    const config = editableConfig({ ...seed.HOSPITAL_CONFIG, ...value });
    config.contacts = { ...defaultConfig.contacts, ...config.contacts };
    if (config.instagramUrl === "https://www.instagram.com/fatmahospitalpurnea/")
      config.instagramUrl = defaultConfig.instagramUrl;
    if (config.instagramHandle === "@fatmahospitalpurnea")
      config.instagramHandle = defaultConfig.instagramHandle;
    return config;
  }
  return value;
}

// Whitelist fields before passing the roster to client components or JSON-LD.
export function publicDoctor(d: Content["DOCTORS"][number]) {
  const { id, name, title, qualification, departmentId, image, role, medicalTeam,
    onlineBooking, showInDirectory, showOnHomepage, published } = d;
  return { id, name, title, qualification, departmentId, image, role, medicalTeam,
    onlineBooking, showInDirectory, showOnHomepage, published };
}

export function catalog(overrides: Partial<Content> = {}) {
  const data = { ...defaults, ...overrides };
  const config = publicConfig(data.HOSPITAL_CONFIG);
  const { followUp } = data.HOSPITAL_CONFIG.contacts;
  const doctors = data.DOCTORS.filter(d => !d.archived && d.published).map(publicDoctor);
  return {
    ...data,
    awards: data.awards.filter(a => a.published === true && verifiedAward(a)),
    CASHLESS_PARTNERS: data.CASHLESS_PARTNERS.filter(p => String(p.id) !== "pm-jay"),
    hospitalFaqs: data.hospitalFaqs.filter(f => !/ayushman|pm-jay|आयुष्मान/i.test(f.question + f.answer)),
    testimonials: publicFeedback(data.testimonials),
    ivf: data.ivf.published === true && !ivfIssue(data.ivf)
      ? { ...ivfCopy(data.ivf), published: true, education: data.ivf.educationApproved === true ? educationCopy(data.ivf.education) : null }
      : { ...ivfCopy(defaults.ivf), published: false, education: null },
    management: visibleTeam("management", data.management),
    clinicalStaff: visibleTeam("clinicalStaff", data.clinicalStaff),
    HOSPITAL_CONFIG: config,
    followUpDesk: followUp.visible ? { title: followUp.purpose, number: followUp.number } : null,
    DOCTORS: doctors,
    BLOG_POSTS: data.BLOG_POSTS.filter(post => doctors.some(d => d.id === post.authorId)),
    centreListings: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES],
    departments: [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES].filter(
      (d) => !d.enquiryOnly,
    ),
  };
}
export type Catalog = ReturnType<typeof catalog>;
