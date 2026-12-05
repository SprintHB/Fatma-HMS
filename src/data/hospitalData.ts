export const HOSPITAL_CONFIG = {
  name: "Fatma Hospital",
  shortName: "Fatma",
  tagline: "A Complete Multispeciality Hospital with Trauma Centre",
  accreditationHeadline: "Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital",
  qualityMotto: "Another Step Towards Patient Safety & Quality Care",
  address: "NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar",
  phone: "+919297933313",
  phoneDisplay: "9297933313",
  emergencyPhone: "+919297933313",
  emergencyDisplay: "9297933313",
  helplinePhone: "+919065528676",
  helplineDisplay: "9065528676",
  opdPhone: "+919102137005",
  opdDisplay: "9102137005",
  // TODO: Confirm 6th digit (3 vs 8) with hospital admin
  whatsappUrl: "https://wa.me/919297933313",
  emergencyTimings: "Open 24/7",
  opdTimings: "Call OPD / Helpline to confirm timings",
  email: "fatmahospitalpurnea@gmail.com",
  whatsapp: "919297933313",
  trustBadges: [
    "NABH Entry-Level Pre-Accredited",
    "24/7 Trauma & Emergency",
    "ICU & Level-2 NICU",
    "Cashless Insurance & TPA",
  ],
  rating: "4.8",
  reviewCount: "1,200+",
  googleReviewUrl: "https://www.google.com/maps/search/?api=1&query=Fatma+Hospital+Purnea",
} as const;

export const hospitalStats = [
  { value: "8", label: "Clinical Departments", icon: "calendar" },
  { value: "13", label: "Specialist Doctors", icon: "stethoscope" },
  { value: "24/7", label: "Trauma & Emergency", icon: "bed" },
  { value: "24h", label: "Dialysis Support", icon: "patients" },
] as const;

export const hospitalImages = {
  hero: "/images/fatma-consultation.png",
  about: "/images/fatma-hospital-exterior.png",
  consultation: "/images/fatma-consultation.png",
} as const;

export type Department = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  procedures: string[];
  icon: "heart" | "baby" | "bone" | "scissors" | "activity" | "stethoscope";
  accent: string;
};

export type Doctor = {
  id: string;
  name: string;
  title: string;
  qualification: string;
  departmentId: string;
  highlights: string[];
  schedule: string;
  image: string | null;
  role?: "Director" | "Managing Director";
};

export const CENTRES_OF_EXCELLENCE: Department[] = [
  {
    id: "general-surgery-urology",
    name: "General & Laparoscopic Surgery & Urology",
    shortName: "General surgery",
    description:
      "Specialist surgical care for gallbladder and stone disease, intestinal cancer, and conditions requiring endoscopic or keyhole procedures.",
    procedures: [
      "Gallbladder & stone surgery",
      "Intestinal cancer surgery",
      "Endoscopic surgery",
      "Piles, fissure & fistula care",
      "Keyhole laparoscopic procedures",
    ],
    icon: "scissors",
    accent: "teal",
  },
  {
    id: "obstetrics-gynaecology",
    name: "Obstetrics & Gynaecology",
    shortName: "Women's health",
    description:
      "Women's health, maternity and surgical care, including round-the-clock deliveries and high-risk pregnancy management.",
    procedures: [
      "24/7 normal & caesarean delivery",
      "Female infertility care",
      "Hysterectomy (uterus surgery)",
      "High-risk pregnancy management",
      "Uterine & breast lump surgery",
    ],
    icon: "baby",
    accent: "rose",
  },
  {
    id: "neurosurgery",
    name: "Neurosurgery",
    shortName: "Brain & spine",
    description:
      "Neurosurgical and trauma care for brain, spine and neurological emergencies, with specialist assessment and treatment.",
    procedures: [
      "Brain tumor surgery",
      "Head & spine trauma care",
      "Stroke & paralysis management",
      "Brain clot evacuation",
      "Epilepsy & seizure treatment",
    ],
    icon: "activity",
    accent: "violet",
  },
  {
    id: "general-internal-medicine",
    name: "General & Internal Medicine",
    shortName: "Medicine & dialysis",
    description:
      "Medical care for chronic and infectious conditions, cardiac health, allergies, and 24-hour dialysis support.",
    procedures: [
      "Thyroid, diabetes & hypertension care",
      "Cardiac care",
      "24-hour dialysis support",
      "Dengue, malaria, typhoid & TB",
      "Asthma & allergy care",
    ],
    icon: "stethoscope",
    accent: "sky",
  },
];

export const SPECIALITIES: Department[] = [
  {
    id: "nephrology",
    name: "Nephrology",
    shortName: "Kidney care",
    description:
      "Kidney care for acute and chronic renal conditions, elevated kidney-function markers, stones and transplant consultation.",
    procedures: [
      "Acute & chronic renal failure care",
      "Elevated blood urea & creatinine management",
      "Kidney stone care",
      "Renal transplant consultation",
    ],
    icon: "heart",
    accent: "teal",
  },
  {
    id: "orthopaedics",
    name: "Orthopaedics & Trauma",
    shortName: "Bones & joints",
    description:
      "Orthopaedic care spanning fractures and trauma through joint replacement and arthroscopic knee surgery.",
    procedures: [
      "Comprehensive bone fracture care",
      "Joint replacement",
      "Arthroscopic knee surgery",
      "Orthopaedic trauma surgery",
    ],
    icon: "bone",
    accent: "amber",
  },
  {
    id: "paediatrics",
    name: "Paediatrics & Neonatology",
    shortName: "Children & newborns",
    description:
      "Paediatric and neonatal care, including Level-2 NICU ventilator and phototherapy support.",
    procedures: [
      "Child fever, dengue & pneumonia care",
      "Jaundice & respiratory distress care",
      "Level-2 NICU ventilator support",
      "Phototherapy support",
    ],
    icon: "baby",
    accent: "sky",
  },
  {
    id: "dentistry-critical-care",
    name: "Dentistry & Critical Care (ICU)",
    shortName: "Dental & critical care",
    description:
      "Round-the-clock specialist ICU services alongside comprehensive dental care.",
    procedures: [
      "24/7 specialist ICU",
      "Advanced ventilators & monitors",
      "Burns & poisoning management",
      "Comprehensive dental services",
    ],
    icon: "activity",
    accent: "violet",
  },
  {
    id: "anaesthesiology-critical-care",
    name: "Anaesthesiology & Critical Care",
    shortName: "Anaesthesia & ICU",
    description: "Perioperative anaesthesia and round-the-clock critical-care support.",
    procedures: ["Perioperative anaesthesia", "ICU critical care", "Airway management"],
    icon: "activity",
    accent: "violet",
  },
  {
    id: "oral-maxillofacial-surgery",
    name: "Oral & Maxillofacial Surgery",
    shortName: "Maxillofacial",
    description: "Specialist care for facial trauma and oral and maxillofacial reconstruction.",
    procedures: ["Facial trauma care", "Maxillofacial reconstruction", "Oral surgery"],
    icon: "activity",
    accent: "amber",
  },
  {
    id: "emergency-general-medicine-rmo",
    name: "Emergency & General Medicine (RMO)",
    shortName: "Emergency & RMO",
    description: "Resident medical officer coverage for emergency, ward and general medicine care.",
    procedures: ["24/7 emergency care", "Ward care", "General medical assessment"],
    icon: "stethoscope",
    accent: "sky",
  },
  {
    id: "general-specialist-care",
    name: "General & Specialist Care",
    shortName: "Visiting consultant",
    description: "Visiting specialist consultation and general clinical care.",
    procedures: ["Clinical consultation", "Specialist review", "Care coordination"],
    icon: "stethoscope",
    accent: "teal",
  },
];

export const departments: Department[] = [...CENTRES_OF_EXCELLENCE, ...SPECIALITIES];

export const navigation = [
  {
    label: "About Us",
    links: [
      { label: "Our Hospital", href: "#about" },
      { label: "Patient Experience", href: "#testimonials" },
      { label: "Quality & Safety", href: "#quality" },
    ],
  },
  {
    label: "Centres of Excellence",
    links: CENTRES_OF_EXCELLENCE.map((department) => ({ label: department.name, href: "#centres" })),
  },
  {
    label: "Specialities",
    links: SPECIALITIES.map((department) => ({ label: department.name, href: `/specialities#${department.id}` })),
  },
] as const;

export const doctors: Doctor[] = [
  {
    id: "dr-md-tanweer-alam",
    name: "Dr. Md. Tanweer Alam",
    role: "Director",
    title: "General & Laparoscopic Surgery & Urology",
    qualification: "MBBS, MS, FMAS",
    departmentId: "general-surgery-urology",
    highlights: ["30,000+ Successful Surgeries"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc2.jpeg",
  },
  {
    id: "dr-nikhat-fatma",
    name: "Dr. Nikhat Fatma",
    role: "Managing Director",
    title: "Obstetrics & Gynaecology",
    qualification: "MBBS, DNB, DGO",
    departmentId: "obstetrics-gynaecology",
    highlights: ["18,000+ Successful Surgeries"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc3.jpeg",
  },
  {
    id: "dr-manoj-gupta",
    name: "Dr. Manoj Gupta",
    title: "Nephrology",
    qualification: "MBBS, DNB (Internal Medicine), MNAMS, DNB (Nephrology)",
    departmentId: "nephrology",
    highlights: ["Kidney Disease & Dialysis Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc1.jpeg",
  },
  {
    id: "dr-om-prakash-bharti",
    name: "Dr. Om Prakash Bharti",
    title: "Neurosurgery",
    qualification: "MBBS, MS (Neurosurgery)",
    departmentId: "neurosurgery",
    highlights: ["Brain & Spine Neurosurgeon"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc4.jpeg",
  },
  {
    id: "dr-shyam-kishor",
    name: "Dr. Shyam Kishor",
    title: "General & Internal Medicine",
    qualification: "MBBS, MD (General Medicine)",
    departmentId: "general-internal-medicine",
    highlights: ["Internal Medicine & Critical Care Physician"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc5.jpeg",
  },
  {
    id: "dr-nishit-anand",
    name: "Dr. Nishit Anand",
    title: "Paediatrics & Neonatology",
    qualification: "MBBS, MD",
    departmentId: "paediatrics",
    highlights: ["Child & Newborn Care Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc6.jpeg",
  },
  {
    id: "dr-nikhil-arya",
    name: "Dr. Nikhil Arya",
    title: "Paediatrics & Neonatology",
    qualification: "MBBS, MD",
    departmentId: "paediatrics",
    highlights: ["Paediatric & Neonatal Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc7.jpeg",
  },
  {
    id: "dr-sp-jha",
    name: "Dr. S. P. Jha",
    title: "Orthopaedics & Trauma",
    qualification: "MBBS, DNB",
    departmentId: "orthopaedics",
    highlights: ["Bone, Joint & Trauma Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/doc8.jpeg",
  },
  {
    id: "dr-sumit-kumar",
    name: "Dr. Sumit Kumar",
    title: "Anaesthesiology & Critical Care",
    qualification: "MBBS, MD (Anaesthesiology)",
    departmentId: "anaesthesiology-critical-care",
    highlights: ["Perioperative & ICU Critical Care Specialist"],
    schedule: "Call to confirm OPD timings",
    image: null,
  },
  {
    id: "dr-pradeep-kumar",
    name: "Dr. Pradeep Kumar",
    title: "Oral & Maxillofacial Surgery",
    qualification: "Maxillofacial Surgeon",
    departmentId: "oral-maxillofacial-surgery",
    highlights: ["Facial Trauma & Maxillofacial Reconstruction"],
    schedule: "Call to confirm OPD timings",
    image: null,
  },
  {
    id: "dr-akhlaqur-rahman",
    name: "Dr. Akhlaqur Rahman",
    title: "Emergency & General Medicine (RMO)",
    qualification: "MBBS (RMO)",
    departmentId: "emergency-general-medicine-rmo",
    highlights: ["Resident Medical Officer — 24/7 Emergency & Ward Care"],
    schedule: "Call to confirm OPD timings",
    image: null,
  },
  {
    id: "dr-rajeev-kumar",
    name: "Dr. Rajeev Kumar",
    title: "Emergency & General Medicine (RMO)",
    qualification: "MBBS (RMO)",
    departmentId: "emergency-general-medicine-rmo",
    highlights: ["Resident Medical Officer — 24/7 Emergency & Ward Care"],
    schedule: "Call to confirm OPD timings",
    image: null,
  },
  {
    id: "dr-amitabh-chakravarti",
    name: "Dr. Amitabh Chakravarti",
    title: "General & Specialist Care",
    qualification: "Senior Consultant",
    departmentId: "general-specialist-care",
    highlights: ["Visiting Clinical Consultant"],
    schedule: "Call to confirm OPD timings",
    image: null,
  },
];

// TODO: Verify portrait mapping for doc4–doc8 with Fatma Hospital admin

export const hospitalMilestones = [
  {
    title: "NABH Entry-Level Pre-Accreditation",
    description:
      "Seemanchal's first NABH pre-accredited hospital committed to patient safety and quality care.",
  },
  {
    title: "24/7 Trauma, ICU & Level-2 NICU",
    description:
      "Round-the-clock accidental surgery, neonatal ventilator care, and 24-hour dialysis in Line Bazar, Purnea.",
  },
  {
    title: "Community & National Day Celebrations",
    description:
      "Annual flag-hoisting and staff wellness events celebrate unity and patient-first healthcare.",
  },
] as const;

export type HealthPackage = {
  id: string;
  name: string;
  eyebrow: string;
  price: string;
  tests: string;
  features: string[];
  featured?: boolean;
};

export const healthPackages: HealthPackage[] = [
  {
    id: "basic",
    name: "Basic Health Checkup",
    eyebrow: "A clear picture of your health",
    price: "INR 4,500",
    tests: "18 essential tests",
    features: ["Complete blood picture", "Blood sugar & lipid profile", "Liver and kidney function"],
  },
  {
    id: "women",
    name: "Maternity & Women's Care",
    eyebrow: "Care designed around you",
    price: "INR 15,000",
    tests: "24 tests + consultation",
    features: ["Women's wellness screening", "Antenatal consultation", "Ultrasound support"],
    featured: true,
  },
  {
    id: "senior",
    name: "Senior Citizen Package",
    eyebrow: "Wellness at every age",
    price: "INR 10,000",
    tests: "22 age-friendly tests",
    features: ["Cardiac risk assessment", "Diabetes & kidney screening", "Physician review"],
  },
];

export const testimonials = [
  {
    quote:
      "The team made a difficult time feel manageable. Every person we met was kind, attentive and reassuring.",
    name: "Ayesha K.",
    detail: "Maternity care patient",
  },
  {
    quote:
      "My father's care was well coordinated, and the doctors took time to explain every step to our family.",
    name: "Bilal R.",
    detail: "Family member",
  },
  {
    quote:
      "Booking was straightforward and the staff were helpful from the first call through my follow-up.",
    name: "Mehwish S.",
    detail: "Outpatient patient",
  },
] as const;

export const hospitalFaqs = [
  {
    question: "How do I book an OPD appointment online at Fatma Hospital?",
    answer:
      "Choose Book Appointment, select a department and doctor, then add your preferred date, time, name and mobile number. This website demo generates a reference token only; please contact the hospital to confirm an actual appointment.",
  },
  {
    question: "Are 24/7 Emergency and ICU services available?",
    answer:
      "The site lists emergency and critical-care services as available around the clock. For urgent care, call the emergency number shown on this page and confirm current service availability directly with the hospital.",
  },
  {
    question: "How can I download my Pathology or Radiology lab reports online?",
    answer:
      "Open Online Lab Reports and search with your UHID or registered mobile number. The current website displays sample reports for demonstration only; it is not connected to patient records.",
  },
  {
    question: "Does Fatma Hospital accept cashless insurance and Ayushman Bharat / TPA?",
    answer:
      "The website lists Ayushman Bharat and insurance/TPA partners for reference. Cashless eligibility depends on your policy and approval; please verify accepted plans with the hospital before your visit.",
  },
  {
    question: "What are the general OPD consultation timings and visiting hours?",
    answer:
      "OPD schedules vary by specialist and are shown in the doctors directory. General visiting hours are not listed here; please contact the hospital to confirm current timings.",
  },
  {
    question: "How do I request a second opinion or admission enquiry?",
    answer:
      "Use the callback form to request a second opinion or call back, or choose Admission Enquiry to request contact from the admissions team. These forms are demo-only and do not submit information to hospital staff.",
  },
] as const;

export const partners = [
  "Ayushman Bharat PM-JAY",
  "Mukhya Mantri Jan Arogya Yojana",
  "Ayushman Vay Vandana Card",
  "Bajaj Allianz",  
  "Star Health",
  "HDFC ERGO",
  "ICICI Lombard",
  "Jubilee Life",
  "Adamjee Insurance",
  "oriental Insurance",
  "United India Insurance",
  "Reliance General Insurance",
];
