export const HOSPITAL_CONFIG = {
  name: "Fatma Hospital",
  shortName: "Fatma",
  tagline: "A Complete Multispeciality Hospital with Trauma Centre",
  accreditationHeadline: "Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital",
  qualityMotto: "Another Step Towards Patient Safety & Quality Care",
  address: "Line Bazar, Near Kaptan Pul, Purnea, Bihar",
  phone: "+919297933313",
  phoneDisplay: "9297933313",
  emergencyPhone: "+919297933313",
  emergencyDisplay: "9297933313",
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
  { value: "7", label: "Specialist Doctors", icon: "stethoscope" },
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
  image: string;
};

export const CENTRES_OF_EXCELLENCE: Department[] = [
  {
    id: "general-surgery",
    name: "General & Laparoscopic Surgery",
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
    name: "Neurosurgery & Brain Care",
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
    id: "general-medicine",
    name: "General Medicine & Dialysis",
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
    name: "Nephrology (Kidney Care)",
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
    name: "Orthopaedics & Joint Replacement",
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
    name: "Paediatrics & Level-2 NICU",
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
    title: "General & Laparoscopic Surgeon",
    qualification: "MBBS, MS, FMAS",
    departmentId: "general-surgery",
    highlights: [
      "Gallbladder & Stone Surgery",
      "Endoscopic & Keyhole Laparoscopic Surgery",
      "Piles/Fissure/Fistula",
    ],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-nikhat-fatma",
    name: "Dr. Nikhat Fatma",
    title: "Obstetrician & Gynaecologist",
    qualification: "MBBS, DNB, DGO",
    departmentId: "obstetrics-gynaecology",
    highlights: [
      "24/7 Normal & Caesarean Delivery",
      "High-Risk Pregnancy",
      "Infertility & Gynae Surgery",
    ],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-asif-iqbal",
    name: "Dr. Asif Iqbal",
    title: "Neurosurgeon",
    qualification: "MBBS, MS, M.Ch",
    departmentId: "neurosurgery",
    highlights: ["Brain Tumor", "Head & Spine Injury", "Paralysis & Brain Clot Surgery"],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-abhishek-kumar",
    name: "Dr. Abhishek Kumar",
    title: "General Medicine & Dialysis Specialist",
    qualification: "MBBS, MD",
    departmentId: "general-medicine",
    highlights: ["Diabetes, Thyroid & Hypertension", "24-Hour Dialysis", "Infectious Diseases"],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-manoj-gupta",
    name: "Dr. Manoj Gupta",
    title: "Nephrologist",
    qualification: "MBBS, MNAMS, DNB (Nephrology)",
    departmentId: "nephrology",
    highlights: ["Acute & Chronic Kidney Failure", "Kidney Stones", "Transplant Consultation"],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-sp-jha",
    name: "Dr. S. P. Jha",
    title: "Orthopaedic Surgeon",
    qualification: "MBBS, DNB (Orthopedic)",
    departmentId: "orthopaedics",
    highlights: ["Bone Fracture Trauma", "Joint Replacement", "Arthroscopic Knee Surgery"],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-nishit-anand",
    name: "Dr. Nishit Anand",
    title: "Paediatrician & Neonatal Specialist",
    qualification: "MBBS, MD",
    departmentId: "paediatrics",
    highlights: ["Paediatric Critical Care", "Dengue, Pneumonia & Jaundice", "Neonatal Care"],
    schedule: "Call to confirm OPD timings",
    image: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=720&q=85",
  },
];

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
