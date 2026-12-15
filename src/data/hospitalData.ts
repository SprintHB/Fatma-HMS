import { centreHref } from "@/lib/centreHref";

export const HOSPITAL_CONFIG = {
  name: "Fatma Hospital",
  shortName: "Fatma",
  tagline: "A Complete Multispeciality Hospital with Trauma Centre",
  facilityCapacity: "150-Bed Multispeciality Hospital with Trauma Centre, ICU, NICU & HDU",
  accreditationHeadline: "Seemanchal's First NABH (Entry Level) Pre-Accredited Hospital",
  qualityMotto: "Another Step Towards Patient Safety & Quality Care",
  address: "NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar - 854301",
  websiteUrl: "https://www.fatmahospitalpurnea.com",
  websiteDisplay: "www.fatmahospitalpurnea.com",
  instagramHandle: "@fatmahospitalpurnea",
  instagramUrl: "https://www.instagram.com/fatmahospitalpurnea/",
  phone: "+919297933313",
  phoneDisplay: "9297933313",
  emergencyPhone: "+919297933313",
  emergencyDisplay: "9297933313",
  helplinePhone: "+919065528676",
  helplineDisplay: "9065528676",
  bloodCentreName: "Yuva Blood Centre",
  bloodCentrePhone: "+917061677031",
  bloodCentrePhoneDisplay: "7061677031",
  bloodCentreServices: "24/7 Blood Bank — PRBC, Whole Blood, FFP, Platelets",
  ophthalmologyDeskPhone: "+917699487048",
  ophthalmologyDeskPhoneDisplay: "7699487048",
  ophthalmologyAlternatePhone: "+919832264304",
  ophthalmologyAlternatePhoneDisplay: "+91 98322 64304",
  opdPhone: "+919102137005",
  opdDisplay: "9102137005",
  // TODO: Confirm 6th digit (3 vs 8) with hospital admin
  whatsappUrl: "https://wa.me/919297933313",
  emergencyTimings: "Open 24/7",
  opdTimings: "Mon – Sat: 9:00 AM – 8:00 PM | Sunday: Emergency & IPD Only",
  opdScheduleNote: "Call OPD desk to confirm individual doctor slots",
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
  { value: "12", label: "Clinical Departments & Specialities", icon: "calendar" },
  { value: "23", label: "Medical Team", icon: "stethoscope" },
  { value: "150+", label: "Hospital Beds & ICU/NICU", icon: "bed" },
  { value: "24/7", label: "Trauma & Emergency", icon: "patients" },
] as const;

export const hospitalImages = {
  hero: "/images/home_hero/fatma-hospital-entrance.webp",
  about: "/images/fatma_hospital_front.webp",
  consultation: "/images/fatma-consultation.png",
} as const;

export type Department = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  procedures: string[];
  enquiryOnly?: boolean;
  icon: "heart" | "baby" | "bone" | "scissors" | "activity" | "stethoscope"
    | "eye" | "cardiac" | "blood" | "dialysis" | "monitoring"
    | "brain" | "smile" | "syringe" | "face" | "ambulance" | "medical";
  accent: string;
  image?: string;
  imageAlt?: string;
};

export type Doctor = Partial<typeof import("@/lib/doctorServices").doctorOptions> & {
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

export type CareerOpening = {
  id: string;
  title: string;
  category: "Medical & Doctors" | "Nursing & ICU" | "Diagnostics & Lab" | "Hospital Operations & TPA";
  department: string;
  qualification: string;
  experience: string;
  shiftType: string;
  location: "NH-31, Purnea, Bihar";
  summary: string;
  responsibilities: [string, string, string];
};

export const CAREER_OPENINGS: CareerOpening[] = [
  {
    id: "resident-medical-officer-emergency-ipd",
    title: "Resident Medical Officer (RMO) – Emergency & IPD",
    category: "Medical & Doctors",
    department: "Emergency & IPD",
    qualification: "MBBS with valid Bihar/NMC registration",
    experience: "1–3 yrs",
    shiftType: "Rotational Shifts",
    location: "NH-31, Purnea, Bihar",
    summary: "Provide round-the-clock clinical support for emergency patients and admitted IPD cases.",
    responsibilities: [
      "Assess, stabilize and document emergency and IPD patients.",
      "Coordinate investigations, consultations and patient handovers.",
      "Support critical-care escalation and on-duty clinical protocols.",
    ],
  },
  {
    id: "staff-nurse-icu-nicu",
    title: "Staff Nurse – ICU / NICU",
    category: "Nursing & ICU",
    department: "ICU & NICU",
    qualification: "GNM / B.Sc. Nursing with BNRCC registration",
    experience: "1–4 yrs",
    shiftType: "Rotational Shifts",
    location: "NH-31, Purnea, Bihar",
    summary: "Deliver safe, compassionate and protocol-led nursing care in intensive and neonatal units.",
    responsibilities: [
      "Provide bedside monitoring and evidence-based nursing care.",
      "Maintain ventilator, infusion and medication records.",
      "Communicate with families and coordinate multidisciplinary rounds.",
    ],
  },
  {
    id: "ot-surgical-scrub-nurse",
    title: "OT & Surgical Scrub Nurse",
    category: "Nursing & ICU",
    department: "Operating Theatre",
    qualification: "GNM / B.Sc. Nursing with OT experience",
    experience: "2+ yrs",
    shiftType: "Day / On-Call Shifts",
    location: "NH-31, Purnea, Bihar",
    summary: "Support safe surgical workflows through scrub duties and strict aseptic practice.",
    responsibilities: [
      "Prepare the OT, instruments and sterile surgical field.",
      "Assist surgeons during procedures and maintain counts.",
      "Support instrument handling, documentation and OT handovers.",
    ],
  },
  {
    id: "medical-laboratory-technologist",
    title: "Medical Laboratory Technologist",
    category: "Diagnostics & Lab",
    department: "Pathology & Laboratory",
    qualification: "DMLT / BMLT",
    experience: "1–3 yrs",
    shiftType: "Rotational Shifts",
    location: "NH-31, Purnea, Bihar",
    summary: "Process diagnostic samples with accuracy, quality control and timely reporting.",
    responsibilities: [
      "Collect, label and process routine and urgent samples.",
      "Operate analysers and perform quality-control checks.",
      "Maintain records and coordinate report verification.",
    ],
  },
  {
    id: "tpa-cashless-billing-executive",
    title: "TPA & Cashless Billing Executive",
    category: "Hospital Operations & TPA",
    department: "Insurance & TPA Desk",
    qualification: "Graduate with PM-JAY / TPA desk experience",
    experience: "1–3 yrs",
    shiftType: "Day Shift",
    location: "NH-31, Purnea, Bihar",
    summary: "Facilitate cashless approvals and transparent billing for insured inpatients.",
    responsibilities: [
      "Verify insurance eligibility and initiate pre-authorisations.",
      "Coordinate approvals, claims and TPA documentation.",
      "Explain cashless processes and estimated billing to families.",
    ],
  },
  {
    id: "front-office-opd-coordinator",
    title: "Front Office & OPD Patient Coordinator",
    category: "Hospital Operations & TPA",
    department: "Front Office & OPD",
    qualification: "Graduate with strong Hindi/English communication",
    experience: "0–2 yrs",
    shiftType: "Day Shift",
    location: "NH-31, Purnea, Bihar",
    summary: "Guide OPD patients through registration, appointments and hospital service desks.",
    responsibilities: [
      "Manage OPD registration, appointments and patient queues.",
      "Provide courteous directions to clinical and diagnostic areas.",
      "Update visit records and escalate service concerns promptly.",
    ],
  },
];

const centreDepartments: Department[] = [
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
    image: "/images/assets/centres-of-excellence/general_laparoscopic_surgery_urology-1.webp",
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
    image: "/images/assets/centres-of-excellence/obstetrics_and_gynaecology_1.webp",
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
    icon: "brain",
    accent: "violet",
    image: "/images/assets/centres-of-excellence/neurosurgery_1.webp",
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
    image: "/images/assets/centres-of-excellence/general_and_internal_medicine_1.webp",
  },
];

export const CENTRES_OF_EXCELLENCE: Department[] = [
  ...centreDepartments,
  {
    id: "ophthalmology",
    name: "Ophthalmology",
    shortName: "Eye care",
    description: "Contact the ophthalmology desk for eye care enquiries and information about the Sunday eye camp.",
    procedures: ["Eye camp dates and timings", "Registration enquiries", "Directions to the eye care desk"],
    icon: "eye",
    image: "/images/assets/centres-of-excellence/ophthalmology.webp",
    imageAlt: "An ophthalmologist examines a patient’s eye with a slit lamp.",
    enquiryOnly: true,
    accent: "teal",
  },
  {
    id: "cardiology",
    name: "Cardiology",
    shortName: "Heart care",
    description: "For heart care enquiries, contact the hospital to confirm consultation times and plan your visit.",
    procedures: ["Consultation availability", "Appointment enquiries", "Reports to bring to your visit"],
    icon: "cardiac",
    image: "/images/assets/centres-of-excellence/cardiology.webp",
    imageAlt: "A doctor listens to a patient’s heart while a nurse records notes beside a cardiac monitor.",
    enquiryOnly: true,
    accent: "teal",
  },
  {
    id: "blood-bank",
    name: "Blood Bank",
    shortName: "Blood services",
    description: "Contact the blood bank to confirm current availability and ask about the request process.",
    procedures: ["Whole blood and packed red blood cells", "Fresh frozen plasma", "Platelets"],
    icon: "blood",
    image: "/images/assets/centres-of-excellence/blood-bank.webp",
    imageAlt: "A laboratory technician inspects a blood bag beside refrigerated blood storage cabinets.",
    enquiryOnly: true,
    accent: "teal",
  },
  {
    id: "dialysis",
    name: "Dialysis",
    shortName: "Dialysis support",
    description: "Contact the hospital about dialysis sessions and what to bring for your visit.",
    procedures: ["Session availability", "Registration and scheduling", "Records required for your visit"],
    icon: "dialysis",
    image: "/images/assets/centres-of-excellence/dialysis.webp",
    imageAlt: "A nurse checks a patient’s arm beside a dialysis machine while a doctor reviews a tablet.",
    enquiryOnly: true,
    accent: "teal",
  },
  {
    id: "hdu",
    name: "HDU (High Dependency Unit)",
    shortName: "HDU",
    description: "Patients and families can contact the hospital for information about the High Dependency Unit.",
    procedures: ["Admission enquiries", "Visiting hours", "Guidance for family members"],
    icon: "monitoring",
    image: "/images/assets/centres-of-excellence/hdu.webp",
    imageAlt: "A doctor and nurse attend to a patient beside a bedside monitor in a high dependency unit.",
    enquiryOnly: true,
    accent: "teal",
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
    image: "/images/assets/centres-of-excellence/Nephrology.webp",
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
    image: "/images/assets/centres-of-excellence/orthopedics_and_trauma.webp",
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
    image: "/images/assets/centres-of-excellence/Paediatric_and_neonatology.webp",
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
    icon: "smile",
    accent: "violet",
    image: "/images/assets/centres-of-excellence/dentistry_and_critical_care.webp",
  },
  {
    id: "anaesthesiology-critical-care",
    name: "Anaesthesiology & Critical Care",
    shortName: "Anaesthesia & ICU",
    description: "Perioperative anaesthesia and round-the-clock critical-care support.",
    procedures: ["Perioperative anaesthesia", "ICU critical care", "Airway management"],
    icon: "syringe",
    accent: "violet",
    image: "/images/assets/centres-of-excellence/Anesthesiology.webp",
  },
  {
    id: "oral-maxillofacial-surgery",
    name: "Oral & Maxillofacial Surgery",
    shortName: "Maxillofacial",
    description: "Specialist care for facial trauma and oral and maxillofacial reconstruction.",
    procedures: ["Facial trauma care", "Maxillofacial reconstruction", "Oral surgery"],
    icon: "face",
    accent: "amber",
    image: "/images/assets/centres-of-excellence/oral_and_maxillofacial_surgery.webp",
  },
  {
    id: "emergency-general-medicine-rmo",
    name: "Emergency & General Medicine (RMO)",
    shortName: "Emergency & RMO",
    description: "Resident medical officer coverage for emergency, ward and general medicine care.",
    procedures: ["24/7 emergency care", "Ward care", "General medical assessment"],
    icon: "ambulance",
    accent: "sky",
    image: "/images/assets/centres-of-excellence/emergency_and_general_medicine-1.webp",
  },
  {
    id: "general-specialist-care",
    name: "General & Specialist Care",
    shortName: "Specialist care",
    description: "Specialist consultation and general clinical care.",
    procedures: ["Clinical consultation", "Specialist review", "Care coordination"],
    icon: "medical",
    accent: "teal",
    image: "/images/assets/centres-of-excellence/general_and_specialist_care.webp",
  },
];

// Doctor filters and bookings use only departments with existing clinical assignments.
export const departments: Department[] = [...centreDepartments, ...SPECIALITIES];
export const centreListings = [...CENTRES_OF_EXCELLENCE, ...SPECIALITIES];

export type GalleryCategory =
  | "All"
  | "Critical Care & Wards"
  | "Diagnostics & Imaging"
  | "Reception & Campus";

export type GalleryImage = {
  id: string;
  src: string;
  title: string;
  category: Exclude<GalleryCategory, "All">;
  caption: string;
  featured?: boolean;
  imagePosition?: string;
};

export const GALLERY_IMAGES: GalleryImage[] = [
  {
    id: "fatma-hospital-campus",
    src: "/images/Fatma_Hospital.webp",
    title: "Fatma Hospital Campus & Emergency Entrance",
    category: "Reception & Campus",
    caption: "The Fatma Hospital campus and emergency entrance in Purnea.",
    featured: true,
  },
  {
    id: "hospital-reception-team",
    src: "/images/hospital_gallery/hospital-reception-team.webp",
    title: "Main Reception & Helpdesk",
    category: "Reception & Campus",
    caption: "Our main reception team is ready to guide patients and visitors.",
    imagePosition: "object-[center_20%]",
  },
  {
    id: "ct-scan-room",
    src: "/images/hospital_gallery/ct-scan-room.webp",
    title: "CT Scan & Imaging Suite",
    category: "Diagnostics & Imaging",
    caption: "Advanced CT imaging facilities supporting timely diagnosis.",
    featured: true,
  },
  {
    id: "hospital-icu-1",
    src: "/images/hospital_gallery/hospital-icu-1.webp",
    title: "Intensive Care Unit (ICU)",
    category: "Critical Care & Wards",
    caption: "A dedicated intensive care environment with continuous clinical support.",
    featured: true,
  },
  {
    id: "diagnostic-laboratory",
    src: "/images/hospital_gallery/diagnostic-laboratory.webp",
    title: "Diagnostic Laboratory",
    category: "Diagnostics & Imaging",
    caption: "An in-house laboratory for essential diagnostic testing.",
    featured: true,
  },
  {
    id: "hospital-nicu-1",
    src: "/images/hospital_gallery/hospital-nicu-1.webp",
    title: "Level-2 NICU",
    category: "Critical Care & Wards",
    caption: "Specialist neonatal care in a closely monitored setting.",
    featured: true,
  },
  {
    id: "hospital-waiting-area",
    src: "/images/hospital_gallery/hospital-waiting-area.webp",
    title: "Patient Waiting Area",
    category: "Reception & Campus",
    caption: "A comfortable waiting area for patients and accompanying family.",
    featured: true,
  },
  {
    id: "hospital-patient-room",
    src: "/images/hospital_gallery/hospital-patient-room.webp",
    title: "Private Patient Room",
    category: "Critical Care & Wards",
    caption: "A private room with thoughtful comforts for recovery.",
    featured: true,
  },
  {
    id: "hospital-pharmacy",
    src: "/images/hospital_gallery/hospital-pharmacy.webp",
    title: "24/7 In-House Pharmacy",
    category: "Reception & Campus",
    caption: "Convenient access to prescribed medicines within the hospital.",
    featured: true,
    imagePosition: "object-[center_20%]",
  },
  {
    id: "hospital-reception-1",
    src: "/images/hospital_gallery/hospital-reception-1.webp",
    title: "Hospital Canteen & Dining Area",
    category: "Reception & Campus",
    caption: "Hygienic dining and refreshments for patients' families, attendants, and staff.",
  },
  {
    id: "general-ward",
    src: "/images/hospital_gallery/general-ward.webp",
    title: "General Ward",
    category: "Critical Care & Wards",
    caption: "A bright ward designed to support attentive inpatient care.",
  },
  {
    id: "eye-examination-room",
    src: "/images/hospital_gallery/eye-examination-room.webp",
    title: "Eye Examination Room",
    category: "Diagnostics & Imaging",
    caption: "A dedicated room for comprehensive eye examinations.",
  },
  {
    id: "hospital-nicu-2",
    src: "/images/hospital_gallery/hospital-nicu-2.webp",
    title: "Neonatal Care Unit",
    category: "Critical Care & Wards",
    caption: "A calm, specialized space for newborn care.",
  },
  {
    id: "consultation-registration-area",
    src: "/images/hospital_gallery/consultation-registration-area.webp",
    title: "Consultation & Registration",
    category: "Reception & Campus",
    caption: "A welcoming, streamlined area for patient registration and consultations.",
  },
  {
    id: "hospital-corridor",
    src: "/images/hospital_gallery/hospital-corridor.webp",
    title: "Hospital Corridor",
    category: "Critical Care & Wards",
    caption: "Clear, accessible pathways connecting hospital departments.",
  },
  {
    id: "hospital-reception-2",
    src: "/images/hospital_gallery/hospital-reception-2.webp",
    title: "Canteen Counter & Cafeteria",
    category: "Reception & Campus",
    caption: "The in-house cafeteria counter serves fresh tea, snacks, and meals.",
  },
  {
    id: "hospital-general-ward",
    src: "/images/hospital_gallery/hospital-general-ward.webp",
    title: "Inpatient Care Ward",
    category: "Critical Care & Wards",
    caption: "Comfortable shared care spaces for patients and their families.",
  },
  {
    id: "radiology-workstation",
    src: "/images/hospital_gallery/radiology-workstation.webp",
    title: "Radiology Workstation",
    category: "Diagnostics & Imaging",
    caption: "A dedicated workstation for reviewing diagnostic imaging.",
  },
  {
    id: "hospital-staff-area",
    src: "/images/hospital_gallery/hospital-staff-area.webp",
    title: "Clinical Staff Area",
    category: "Critical Care & Wards",
    caption: "A dedicated workspace supporting coordinated clinical care.",
    imagePosition: "object-[center_20%]",
  },
  {
    id: "oxygen-supply-area",
    src: "/images/hospital_gallery/oxygen-supply-area.webp",
    title: "Central Oxygen Supply",
    category: "Critical Care & Wards",
    caption: "Central oxygen infrastructure supporting critical care services.",
  },
  {
    id: "xray-room",
    src: "/images/hospital_gallery/xray-room.webp",
    title: "X-Ray Imaging Room",
    category: "Diagnostics & Imaging",
    caption: "A dedicated room for diagnostic X-ray examinations.",
  },
];

export const navigation = [
  {
    label: "About Us",
    links: [
      { label: "Our Hospital", href: "/about" },
      { label: "Gallery", href: "/gallery" },
      { label: "Careers", href: "/careers" },
      { label: "Patient Experience", href: "/#testimonials" },
      { label: "Quality & Safety", href: "/about#quality" },
    ],
  },
  {
    label: "Centres of Excellence",
    links: CENTRES_OF_EXCELLENCE.map((department) => ({ label: department.name, href: centreHref(department.id) })),
  },
  {
    label: "Specialities",
    links: SPECIALITIES.map((department) => ({ label: department.name, href: `/specialities#${department.id}` })),
  },
] as const;

export const DOCTORS: readonly Doctor[] = [
  {
    id: "dr-md-tanweer-alam",
    name: "Dr. Tanweer Alam",
    role: "Director",
    title: "General Surgery",
    qualification: "MBBS, MS",
    departmentId: "general-surgery-urology",
    highlights: [
      "Urology & 360° Stone Care (PCNL, RIRS, URSL, TURP, Laser CLT)",
      "30,000+ Successful Surgeries",
    ],
    schedule: "Daily OPD (Call {hospitalPhone} to confirm slot)",
    image: "/images/assets/doctor/dr_md_tanweer_alam.png",
  },
  {
    id: "dr-nikhat-fatma",
    name: "Dr. Nikhat Fatma",
    role: "Managing Director",
    title: "Obstetrics & Gynaecology",
    qualification: "MBBS, DGO",
    departmentId: "obstetrics-gynaecology",
    highlights: ["18,000+ Successful Surgeries"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_nikhat_fatma.png",
  },
  {
    id: "dr-om-prakash-bharti",
    name: "Dr. Om Prakash Bharti",
    title: "Neurosurgery",
    qualification: "MBBS, MS, MCh (Neuro)",
    departmentId: "neurosurgery",
    highlights: ["Brain & Spine Neurosurgeon"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_om_prakash_bharti.png",
  },
  {
    id: "dr-satish-kumar",
    name: "Dr. Satish Kumar",
    title: "Anesthesiology",
    departmentId: "anaesthesiology-critical-care",
    qualification: "MBBS, MD",
    schedule: "",
    onlineBooking: false,
    highlights: ["Anesthesiologist"],
    image: "",
  },
  {
    id: "dr-nishit-anand",
    name: "Dr. Nishit Anand",
    title: "Paediatrics",
    qualification: "MBBS, MD",
    departmentId: "paediatrics",
    highlights: ["Child & Newborn Care Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_nishit_anand.png",
  },
  {
    id: "dr-sp-jha",
    name: "Dr. Shri Prakash Jha",
    title: "Orthopaedics",
    qualification: "MBBS, D. Ortho, DNB (Ortho)",
    departmentId: "orthopaedics",
    highlights: ["Bone, Joint & Trauma Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_sp_jha.png",
  },
  {
    id: "dr-amitabh-chakravarti",
    name: "Dr. Amitabha Chakraborty",
    title: "Ophthalmology",
    qualification: "MBBS, MS",
    departmentId: "general-specialist-care",
    highlights: [
      "Sunday Free Eye Check-up Camp (10:00 AM – 2:00 PM, ₹20 reg.) & Ayushman Bharat Free Eye Surgery",
    ],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_amitabh_chakravarti.png",
  },
  {
    id: "dr-manoj-gupta",
    name: "Dr. Manoj Gupta",
    title: "Nephrology",
    qualification: "MBBS, DNB General Medicine, DNB Nephrology",
    departmentId: "nephrology",
    highlights: ["Kidney Disease & Dialysis Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_manoj_gupta.png",
  },
  {
    id: "dr-bageshwar-kumar",
    name: "Dr. Bageshwar Kumar",
    title: "General Surgery",
    qualification: "MBBS, MS",
    departmentId: "general-surgery-urology",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-abhishek-anand",
    name: "Dr. Abhishek Anand",
    title: "Anesthesiology",
    qualification: "MBBS, D. Anaesthesiology",
    departmentId: "anaesthesiology-critical-care",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-pradeep-kumar",
    name: "Dr. Pradeep Kumar Das",
    title: "Oral & Maxillofacial Surgery",
    departmentId: "oral-maxillofacial-surgery",
    qualification: "BDS, MDS",
    schedule: "",
    onlineBooking: false,
    highlights: ["Oral and Maxillofacial Surgeon"],
    image: "",
  },
  {
    id: "dr-nikhil-arya",
    name: "Dr. Nikhil Arya",
    title: "Paediatrics",
    qualification: "MBBS, MD",
    departmentId: "paediatrics",
    highlights: ["Paediatric & Neonatal Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_nikhil_arya.png",
  },
  {
    id: "dr-shyam-kishor",
    name: "Dr. Shyam Kishore",
    title: "General Medicine",
    qualification: "MBBS, DNB General Medicine",
    departmentId: "general-internal-medicine",
    highlights: ["Internal Medicine & Critical Care Physician"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_shayam_kishor.png",
  },
  {
    id: "dr-amarlok-kumar",
    name: "Dr. Amarlok Kumar",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-akhlaqur-rahman",
    name: "Dr. Akhalaqur Rahman",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    highlights: ["Resident Medical Officer — 24/7 Emergency & Ward Care"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_akhalaquar_rahman.png",
  },
  {
    id: "dr-abhishek-kumar",
    name: "Dr. Abhishek Kumar",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-juhi-parag",
    name: "Dr. Juhi Parag",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS, DNB Medicine",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-naveen-kumar-singh",
    name: "Dr. Naveen Kumar Singh",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MD Physician",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-naved-rafique-memon",
    name: "Dr. Naved Rafique Memon",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-santosh-kumar",
    name: "Dr. Santosh Kumar",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-amar-kumar-amrit",
    name: "Dr. Amar Kumar Amrit",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
  {
    id: "dr-rajeev-kumar",
    name: "Dr. Rajeev Kumar",
    medicalTeam: "resident",
    title: "Resident Medical Officer",
    qualification: "MBBS",
    departmentId: "emergency-general-medicine-rmo",
    highlights: ["Resident Medical Officer — 24/7 Emergency & Ward Care"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_rajeev_kumar.png",
  },
  {
    id: "dr-kumar-sumit",
    name: "Dr. Kumar Sumit",
    medicalTeam: "intensivist",
    title: "Intensivist",
    qualification: "MBBS",
    departmentId: "dentistry-critical-care",
    onlineBooking: false,
    highlights: [],
    schedule: "",
    image: null,
  },
];

export const archivedDoctors: readonly Doctor[] = [
  {
    id: "dr-sumit-kumar",
    archived: true, published: false, onlineBooking: false, showInDirectory: false, showOnHomepage: false,
    name: "Dr. Sumit Kumar",
    title: "Anaesthesiology & Critical Care",
    qualification: "MBBS, MD (Anaesthesiology)",
    departmentId: "anaesthesiology-critical-care",
    highlights: ["Perioperative & ICU Critical Care Specialist"],
    schedule: "Call to confirm OPD timings",
    image: "/images/assets/doctor/dr_sumit_kumar.png",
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
  {
    title: "“Pranam Purnia” Healthcare Award",
    description:
      "Dr. Nikhat Fatma was honoured with the “Pranam Purnia” Healthcare Award.",
  },
] as const;

export type HealthPackage = {
  id: string;
  name: string;
  eyebrow: string;
  // price: string;
  tests: string;
  features: string[];
  featured?: boolean;
};

export const healthPackages: HealthPackage[] = [
  {
    id: "basic",
    name: "Basic Health Checkup",
    eyebrow: "A clear picture of your health",
    // price: "INR 4,500",
    tests: "18 essential tests",
    features: ["Complete blood picture", "Blood sugar & lipid profile", "Liver and kidney function"],
  },
  {
    id: "women",
    name: "Maternity & Women's Care",
    eyebrow: "Care designed around you",
    // price: "INR 15,000",
    tests: "24 tests + consultation",
    features: ["Women's wellness screening", "Antenatal consultation", "Ultrasound support"],
    featured: true,
  },
  {
    id: "senior",
    name: "Senior Citizen Package",
    eyebrow: "Wellness at every age",
    // price: "INR 10,000",
    tests: "22 age-friendly tests",
    features: ["Cardiac risk assessment", "Diabetes & kidney screening", "Physician review"],
  },
];

export const testimonials = [
  {
    quote:
      "A 5-star Google review praising Dr. Nikhat Fatma's maternity and delivery care.",
    name: "Neha Singh",
    detail: "Verified 5-star Google review",
    isSummary: true,
  },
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
      "Choose Book Appointment to request a doctor and time. A reference number records your request only. Please confirm your appointment with the hospital before travelling. If online booking is unavailable, call the helpline.",
  },
  {
    question: "Are 24/7 Emergency and ICU services available?",
    answer:
      "The site lists emergency and critical-care services as available around the clock. For urgent care, call the emergency number shown on this page and confirm current service availability directly with the hospital.",
  },
  {
    question: "How can I download my Pathology or Radiology lab reports online?",
    answer:
      "Choose Lab Reports and sign in to the patient portal to check for reports shared with your account. If the portal is unavailable or your report is missing, contact the hospital.",
  },
  {
    question: "Does Fatma Hospital accept cashless insurance and Ayushman Bharat / TPA?",
    answer:
      "The website lists Ayushman Bharat and insurance/TPA partners for reference. Cashless eligibility depends on your policy and approval; please verify accepted plans with the hospital before your visit.",
  },
  {
    question: "What are the general OPD consultation timings and visiting hours?",
    answer:
      "Regular OPD runs Monday to Saturday. Please call ahead to confirm specialist hours, visiting times and any separate Sunday eye camp before travelling.",
  },
  {
    question: "How do I request a second opinion or admission enquiry?",
    answer:
      "Use the callback form for a second opinion or choose Admission Enquiry. Look for a receipt message after submitting. If you don’t see one, call the helpline to check your request.",
  },
] as const;

export type CashlessPartnerCategory =
  | "Government Scheme"
  | "Health Insurance"
  | "TPA Partner";

export type CashlessPartner = {
  id: string;
  name: string;
  shortCode: string;
  category: CashlessPartnerCategory;
  domain: string;
  supportNote: string;
  logo: string;
};

export const CASHLESS_PARTNERS = [
  {
    id: "pm-jay",
    name: "Ayushman Bharat (PM-JAY)",
    shortCode: "PM-JAY",
    category: "Government Scheme",
    domain: "pmjay.gov.in",
    supportNote: "Government cashless treatment & empanelled procedures",
    logo: "/images/assets/cashless&tpa_empanelment/ayushman_card.webp",
  },
  {
    id: "sbi-general",
    name: "SBI General Insurance",
    shortCode: "SBI General",
    category: "Health Insurance",
    domain: "sbigeneral.in",
    supportNote: "Cashless hospitalization & surgical cover",
    logo: "/images/assets/cashless&tpa_empanelment/sbi_genral.webp",
  },
  {
    id: "aditya-birla",
    name: "Aditya Birla Capital Health Insurance",
    shortCode: "Aditya Birla",
    category: "Health Insurance",
    domain: "adityabirlahealthinsurance.com",
    supportNote: "Cashless IPD & planned procedure authorization",
    logo: "/images/assets/cashless&tpa_empanelment/aditya_birla_health_insurance.webp",
  },
  {
    id: "reliance-general",
    name: "Reliance General Insurance",
    shortCode: "Reliance",
    category: "Health Insurance",
    domain: "reliancegeneral.co.in",
    supportNote: "Cashless medical & trauma care support",
    logo: "/images/assets/cashless&tpa_empanelment/reliance_general_insurance.webp",
  },
  {
    id: "niva-bupa",
    name: "Niva Bupa Health Insurance",
    shortCode: "Niva Bupa",
    category: "Health Insurance",
    domain: "nivabupa.com",
    supportNote: "Direct cashless claim pre-authorization",
    logo: "/images/assets/cashless&tpa_empanelment/nivabupa.webp",
  },
  {
    id: "manipal-cigna",
    name: "ManipalCigna Health Insurance",
    shortCode: "ManipalCigna",
    category: "Health Insurance",
    domain: "manipalcigna.com",
    supportNote: "Cashless inpatient & surgical coverage",
    logo: "/images/assets/cashless&tpa_empanelment/manipal_signa.webp",
  },
  {
    id: "care-health",
    name: "Care Health Insurance",
    shortCode: "Care Health",
    category: "Health Insurance",
    domain: "careinsurance.com",
    supportNote: "Cashless hospitalization & critical care cover",
    logo: "/images/assets/cashless&tpa_empanelment/care_health_insurance.webp",
  },
  {
    id: "medi-assist",
    name: "Medi Assist Insurance TPA Pvt. Ltd.",
    shortCode: "Medi Assist",
    category: "TPA Partner",
    domain: "mediassist.in",
    supportNote: "Licensed TPA cashless desk processing",
    logo: "/images/assets/cashless&tpa_empanelment/medi_assist_insurance.webp",
  },
  {
    id: "mdindia",
    name: "MDIndia Health Insurance TPA",
    shortCode: "MDIndia",
    category: "TPA Partner",
    domain: "mdindiaonline.com",
    supportNote: "Corporate & retail TPA pre-authorization",
    logo: "/images/assets/cashless&tpa_empanelment/mdindia.webp",
  },
  {
    id: "raksha",
    name: "Raksha Health Insurance TPA",
    shortCode: "Raksha TPA",
    category: "TPA Partner",
    domain: "rakshatpa.com",
    supportNote: "Cashless TPA claim coordination",
    logo: "/images/assets/cashless&tpa_empanelment/rakshatpa.webp",
  },
  {
    id: "fhpl",
    name: "Family Health Plan Insurance TPA Ltd. (FHPL)",
    shortCode: "FHPL",
    category: "TPA Partner",
    domain: "fhpl.net",
    supportNote: "Empanelled TPA cashless admission desk",
    logo: "/images/assets/cashless&tpa_empanelment/family_health_plan_tpa.webp",
  },
  // {
  //   id: "medsave",
  //   name: "MedSave Health Insurance TPA",
  //   shortCode: "MedSave",
  //   category: "TPA Partner",
  //   domain: "medsave.in",
  //   supportNote: "TPA cashless verification & billing desk",
  //   logo: "/images/assets/cashless&tpa_empanelment/Medsave_health_Insurance_TPA.webp",
  // },
] as const satisfies readonly CashlessPartner[];

export const partners = CASHLESS_PARTNERS.map((partner) => partner.name);

export interface BlogPost {
  slug: string;
  title: string;
  category: string;
  summary: string;
  readTime: string;
  publishedAt: string;
  authorId: (typeof DOCTORS)[number]["id"];
  coverImage:
  | "/images/blogs/7-major-body-changes-during-pregnancy.png"
  | "/images/blogs/5-golden-rules-for-normal-delivery.png"
  | "/images/blogs/pregnancy-dos-and-donts-guide.png"
  | "/images/blogs/constipation-and-piles-prevention.png"
  | "/images/blogs/understanding-hernia-laparoscopic-repair.png"
  | "/images/blogs/kidney-and-gallbladder-stones-minimally-invasive-care.png";
  keyTakeaways: string[];
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "7-major-body-changes-during-pregnancy",
    title: "7 Major Body Changes During Pregnancy & When to Consult Your Gynaecologist",
    category: "Obstetrics & Gynaecology",
    summary:
      "Understand common physical changes during pregnancy, what may help, and warning signs that need prompt medical attention.",
    readTime: "6 min read",
    publishedAt: "2026-11-18",
    authorId: "dr-nikhat-fatma",
    coverImage: "/images/blogs/7-major-body-changes-during-pregnancy.png",
    keyTakeaways: [
      "Many changes—including nausea, breast tenderness and tiredness—are common, but every pregnancy is different.",
      "Attend antenatal visits and discuss medicines, supplements or new symptoms with your care team.",
      "Bleeding, severe pain, severe headache or reduced fetal movement later in pregnancy need urgent assessment.",
      "Seek emergency care for heavy bleeding, breathing difficulty, seizures or other sudden severe symptoms.",
    ],
    sections: [
      {
        heading: "Why pregnancy can feel different from day to day",
        paragraphs: [
          "Hormonal changes and the growing pregnancy affect circulation, digestion, joints and sleep. Some symptoms are expected, but their severity and timing vary. Your antenatal team can help distinguish routine changes from problems that need assessment.",
        ],
      },
      {
        heading: "Seven changes many expectant mothers notice",
        paragraphs: [
          "Nausea or food aversions, breast tenderness, fatigue, more frequent urination, constipation, mild back discomfort and gradual changes in skin or weight are commonly reported. Symptoms may ease or change as pregnancy progresses.",
          "Small, regular meals, rest, gentle activity approved by your clinician and adequate fluids may help with some everyday discomforts. Ask before starting a medicine or supplement, including products bought without a prescription.",
        ],
        bullets: [
          "Record persistent or worsening symptoms to discuss at your next antenatal visit.",
          "Do not assume severe pain, fever, fainting or bleeding is a normal pregnancy change.",
        ],
      },
      {
        heading: "When to contact your gynaecologist promptly",
        paragraphs: [
          "Contact your maternity team for vaginal bleeding, fluid leakage, persistent vomiting, painful urination, fever, severe or persistent abdominal pain, a severe headache or visual changes. If you are at a stage when you normally feel regular fetal movement and notice a significant reduction, contact your maternity team promptly rather than waiting for the next appointment.",
          "Heavy bleeding, seizures, severe breathing difficulty, collapse or sudden severe illness require emergency care. Use your local emergency service or call the hospital emergency desk.",
        ],
      },
      {
        heading: "Keep antenatal care personal",
        paragraphs: [
          "A clinician who knows your health history can advise which symptoms are expected for you, how often you need review and where to seek help. This guide is general education and cannot assess an individual pregnancy.",
        ],
      },
    ],
  },
  {
    slug: "5-golden-rules-for-normal-delivery",
    title: "5 Golden Rules for a Safe and Smooth Normal Delivery",
    category: "Maternity Care",
    summary:
      "Practical preparation for labour that supports safety, informed choices and flexibility when circumstances change.",
    readTime: "5 min read",
    publishedAt: "2026-10-29",
    authorId: "dr-nikhat-fatma",
    coverImage: "/images/blogs/5-golden-rules-for-normal-delivery.png",
    keyTakeaways: [
      "A vaginal birth cannot be guaranteed or safely planned without considering the health of mother and baby.",
      "Regular antenatal care and a flexible birth plan help prepare for different labour needs.",
      "Use comfort, movement and pain-relief options only as appropriate for your clinical situation.",
      "Promptly tell your care team about bleeding, severe pain, fever or changes in fetal movement.",
    ],
    sections: [
      {
        heading: "Safety comes before a fixed birth plan",
        paragraphs: [
          "Normal delivery generally means vaginal birth, but the safest birth method depends on the mother’s and baby’s condition. Labour can change quickly. A caesarean birth or other intervention may be recommended when it is safer; changing the plan is not a failure.",
        ],
      },
      {
        heading: "Five ways to prepare",
        bullets: [
          "Attend antenatal appointments and share your medical history, medicines and concerns.",
          "Discuss the place of birth, when to come in, transport and who may accompany you.",
          "Ask your maternity team about movement, positions, breathing and available pain relief.",
          "Keep essentials and important medical records ready, while staying flexible about timing.",
          "After birth, follow advice on recovery, feeding support and warning signs for both parent and newborn.",
        ],
        paragraphs: [
          "These steps support preparation; they do not predict how labour will progress or replace assessment by the maternity team.",
        ],
      },
      {
        heading: "When labour needs urgent review",
        paragraphs: [
          "Follow the specific instructions from your maternity team about contractions and when to attend. Seek urgent assessment for heavy bleeding, fluid leakage with concerning symptoms, severe continuous pain, fever, fainting, seizures or reduced fetal movement when movement is normally established.",
        ],
      },
      {
        heading: "Talk through your options",
        paragraphs: [
          "Ask your obstetrician or midwife to explain the benefits, risks and alternatives of recommended care. Understanding the plan and whom to contact can make the experience more supported, whatever birth method is safest.",
        ],
      },
    ],
  },
  {
    slug: "pregnancy-dos-and-donts-guide",
    title: "Pregnancy Care Guide: Essential Do’s and Don’ts for Expectant Mothers",
    category: "Women's Health",
    summary:
      "A straightforward guide to antenatal visits, everyday wellbeing, medicines and decisions to discuss with your doctor.",
    readTime: "6 min read",
    publishedAt: "2026-10-08",
    authorId: "dr-nikhat-fatma",
    coverImage: "/images/blogs/pregnancy-dos-and-donts-guide.png",
    keyTakeaways: [
      "Start or continue regular antenatal care and ask which tests and supplements are right for you.",
      "Check with a qualified clinician before using medicines, herbal products or stopping prescribed treatment.",
      "Avoid tobacco, alcohol and non-prescribed drugs; ask about safe activity and food precautions.",
      "Know how to contact your maternity team and which symptoms need urgent assessment.",
    ],
    sections: [
      {
        heading: "Do: build a care plan with your maternity team",
        paragraphs: [
          "Antenatal visits help monitor your health and the pregnancy, review medicines, discuss screening and answer questions. Bring a list of current medicines and supplements, allergies and relevant health conditions. Your clinician can tailor advice to your circumstances.",
        ],
        bullets: [
          "Take only supplements recommended for your pregnancy and follow the advised dose.",
          "Choose regular meals, safe drinking water and foods handled and cooked safely.",
          "Ask which physical activities are suitable, especially if you have pain or a pregnancy complication.",
        ],
      },
      {
        heading: "Don’t: self-prescribe or stop treatment without advice",
        paragraphs: [
          "Some medicines are not suitable during pregnancy, while stopping treatment for an existing condition can also be harmful. Check prescription medicines, over-the-counter products, traditional remedies and herbal supplements with your doctor or pharmacist before use.",
          "Avoid smoking, alcohol and recreational drugs during pregnancy. If stopping is difficult, ask a healthcare professional for confidential support.",
        ],
      },
      {
        heading: "Know when to seek help",
        paragraphs: [
          "Contact your maternity team about bleeding, fluid leakage, severe abdominal pain, fever, persistent vomiting, a severe headache or visual changes. A significant reduction in fetal movement after a regular pattern is established also needs prompt advice.",
          "For heavy bleeding, seizures, collapse, severe breathing difficulty or sudden severe illness, seek emergency care immediately.",
        ],
      },
      {
        heading: "Make the advice specific to you",
        paragraphs: [
          "Pregnancy recommendations can vary with gestational age, health conditions and local clinical guidance. Use this overview to start a conversation with your obstetrician, not as a substitute for personal medical advice.",
        ],
      },
    ],
  },
  {
    slug: "constipation-and-piles-prevention",
    title: "Why Constipation Leads to Piles—Early Symptoms & Modern Laser Care",
    category: "General & Laser Surgery",
    summary:
      "Learn how straining may aggravate haemorrhoids, which symptoms deserve evaluation and how treatment is chosen.",
    readTime: "5 min read",
    publishedAt: "2026-09-16",
    authorId: "dr-md-tanweer-alam",
    coverImage: "/images/blogs/constipation-and-piles-prevention.png",
    keyTakeaways: [
      "Hard stools and repeated straining can worsen symptoms from haemorrhoids, commonly called piles.",
      "Rectal bleeding should be assessed; it should not automatically be attributed to piles.",
      "Fluids, fibre and appropriate activity can help some people, but persistent constipation needs review.",
      "Laser procedures are one possible treatment for selected patients, not a universal cure.",
    ],
    sections: [
      {
        heading: "How constipation can aggravate piles",
        paragraphs: [
          "Haemorrhoids are swollen vascular cushions around the anal canal. Passing hard stools and straining can increase pressure and irritation, contributing to discomfort, itching, swelling or bleeding. Similar symptoms can arise from other conditions, so a clinician may need to examine you.",
        ],
      },
      {
        heading: "Early symptoms and when to seek assessment",
        paragraphs: [
          "Symptoms may include bright red blood after passing stool, itching, discomfort, a lump or a feeling of incomplete emptying. Arrange medical review for new, recurring or persistent symptoms, especially bleeding. Seek urgent care for heavy bleeding, severe pain, dizziness or black stools.",
        ],
      },
      {
        heading: "Reducing constipation and avoiding strain",
        bullets: [
          "Drink fluids as appropriate for your health and follow any fluid limits given by your doctor.",
          "Increase dietary fibre gradually through suitable vegetables, fruits, pulses and whole grains.",
          "Stay physically active if your health permits and respond to the urge to pass stool.",
          "Ask a clinician before taking laxatives or using piles creams, especially if pregnant or taking other medicines.",
        ],
        paragraphs: [
          "These steps may help bowel regularity but do not replace assessment when symptoms continue or worsen.",
        ],
      },
      {
        heading: "Treatment options, including laser procedures",
        paragraphs: [
          "Treatment depends on the diagnosis, severity, symptoms and medical history. Options can range from bowel-habit changes and medicines to office procedures or surgery. Laser-based techniques may be considered for selected cases after a surgeon explains benefits, limitations, alternatives and recovery. No procedure is right for everyone.",
        ],
      },
    ],
  },
  {
    slug: "understanding-hernia-laparoscopic-repair",
    title: "Understanding Hernia: Common Causes & Benefits of Laparoscopic Surgery",
    category: "Laparoscopic Surgery",
    summary:
      "Recognize common hernia symptoms, understand why examination matters and learn what laparoscopic repair may involve.",
    readTime: "5 min read",
    publishedAt: "2026-08-25",
    authorId: "dr-md-tanweer-alam",
    coverImage: "/images/blogs/understanding-hernia-laparoscopic-repair.png",
    keyTakeaways: [
      "A hernia may appear as a bulge that becomes more noticeable with coughing or straining.",
      "A painful bulge that cannot be pushed back, vomiting or abdominal swelling needs urgent medical care.",
      "Laparoscopic repair uses small incisions, but suitability depends on hernia type and patient factors.",
      "A surgeon should explain options, risks, mesh use if relevant and expected recovery.",
    ],
    sections: [
      {
        heading: "What is a hernia?",
        paragraphs: [
          "A hernia occurs when tissue pushes through a weak area in the surrounding muscle or connective tissue. Common types include groin, umbilical and incisional hernias. A visible or felt bulge may be more apparent when standing, coughing or lifting.",
          "Risk factors can include prior surgery, pregnancy, ageing, persistent cough and repeated strain, but a hernia can occur without an obvious cause. A clinical examination is needed to confirm the diagnosis.",
        ],
      },
      {
        heading: "When a hernia may be an emergency",
        paragraphs: [
          "Seek urgent care if a hernia becomes suddenly painful, tender or firm, cannot be gently reduced, or is accompanied by nausea, vomiting, abdominal swelling, fever or inability to pass stool or gas. These symptoms can indicate trapped tissue and should not be managed at home.",
        ],
      },
      {
        heading: "Laparoscopic repair and other options",
        paragraphs: [
          "Laparoscopic hernia repair is performed through small incisions using a camera and instruments. For suitable patients it may offer smaller incisions and a recovery plan different from open surgery. The approach is not suitable for every hernia or patient; prior operations, hernia size, health conditions and surgeon assessment matter.",
          "Discuss the expected benefit, risks such as recurrence or chronic pain, whether mesh is recommended, alternatives and post-operative activity guidance with your surgeon.",
        ],
      },
      {
        heading: "Getting an individual assessment",
        paragraphs: [
          "Avoid using a belt or delaying assessment as a substitute for medical advice. A surgeon can confirm the type of hernia and help decide whether monitoring or repair is appropriate.",
        ],
      },
    ],
  },
  {
    slug: "kidney-and-gallbladder-stones-minimally-invasive-care",
    title: "Types of Stones & Modern Minimally Invasive Treatments (PCNL, RIRS & Laparoscopy)",
    category: "Urology & Surgery",
    summary:
      "Kidney and gallbladder stones are different conditions. Learn how clinicians assess them and choose an appropriate procedure.",
    readTime: "6 min read",
    publishedAt: "2026-07-30",
    authorId: "dr-md-tanweer-alam",
    coverImage: "/images/blogs/kidney-and-gallbladder-stones-minimally-invasive-care.png",
    keyTakeaways: [
      "Kidney stones and gallstones form in different organs and need different investigations and treatment plans.",
      "PCNL and RIRS are endoscopic approaches used for selected kidney stones; suitability depends on stone and patient factors.",
      "Laparoscopic gallbladder removal may be advised for symptomatic gallstones; it is not the same as kidney-stone surgery.",
      "Fever with severe flank pain, persistent vomiting or jaundice with fever needs urgent medical review.",
    ],
    sections: [
      {
        heading: "Kidney stones and gallstones are not the same",
        paragraphs: [
          "Kidney stones form in the urinary tract and may cause flank pain, blood in urine, nausea or no symptoms. Gallstones form in the gallbladder and can cause upper abdominal pain, often after meals, or may be found incidentally. Imaging and clinical assessment help identify the location and any complications.",
          "A stone’s size, number, location, composition, symptoms, kidney function and overall health all influence treatment. Some stones can be monitored or managed without an operation; others need intervention.",
        ],
      },
      {
        heading: "PCNL and RIRS for selected kidney stones",
        paragraphs: [
          "Percutaneous nephrolithotomy (PCNL) reaches a kidney stone through a small tract through the skin and is often considered for larger or complex stones. Retrograde intrarenal surgery (RIRS) uses a flexible scope passed through the urinary tract to reach and treat selected stones. Neither method is suitable for every stone, and each has risks and recovery considerations.",
        ],
      },
      {
        heading: "Laparoscopy for gallbladder disease",
        paragraphs: [
          "When gallstones cause symptoms or complications, a surgeon may recommend laparoscopic cholecystectomy—removal of the gallbladder through small incisions. This is distinct from procedures for kidney stones. The decision depends on symptoms, test results, health history and discussion of benefits and risks.",
        ],
      },
      {
        heading: "Warning signs and follow-up",
        paragraphs: [
          "Seek urgent assessment for severe or persistent pain with fever or chills, repeated vomiting, difficulty passing urine, or yellowing of the skin or eyes with fever. These may indicate infection or obstruction.",
          "Ask your urologist or surgeon which tests are needed, what options fit your case, how recurrence may be reduced and what follow-up is recommended. General education cannot determine which procedure you need.",
        ],
      },
    ],
  },
];
