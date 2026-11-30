export const HOSPITAL_CONFIG = {
  // Replace these illustrative contact values with verified hospital details before launch.
  name: "Fatma Hospital",
  shortName: "Fatma",
  address: "Line Bazar, Near Kaptaan Pull, Purnia, Bihar, India",
  phone: "9297933313",
  phoneDisplay: "9297933313",
  emergencyPhone: "9297933313",
  emergencyDisplay: "9297933313",
  email: "admin@fatmahospital.com",
  whatsapp: "9297933313",
  rating: "4.8",
  reviewCount: "1,200+",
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
  experience: string;
  schedule: string;
  image: string;
};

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
    links: [
      { label: "Gynaecology & Obstetrics", href: "#centres" },
      { label: "General Surgery", href: "#centres" },
      { label: "Orthopaedics", href: "#centres" },
      { label: "Paediatrics & Neonatology", href: "#centres" },
    ],
  },
  {
    label: "Specialities",
    links: [
      { label: "Cardiology", href: "#centres" },
      { label: "Critical Care & ICU", href: "#centres" },
      { label: "Diagnostics & Laboratory", href: "#reports" },
    ],
  },
] as const;

export const departments: Department[] = [
  {
    id: "gynae",
    name: "Gynaecology & Obstetrics",
    shortName: "Women's health",
    description:
      "Thoughtful care for every stage of a woman's life, from routine wellness to high-risk pregnancy and welcoming a new arrival.",
    procedures: ["Maternity & childbirth", "High-risk pregnancy care", "Minimally invasive procedures"],
    icon: "baby",
    accent: "rose",
  },
  {
    id: "surgery",
    name: "General & Laparoscopic Surgery",
    shortName: "Advanced surgery",
    description:
      "Experienced surgical teams combine proven techniques with modern minimally invasive care for a confident recovery.",
    procedures: ["Laparoscopic surgery", "Hernia & gallbladder care", "General surgical consultation"],
    icon: "scissors",
    accent: "teal",
  },
  {
    id: "orthopaedics",
    name: "Orthopaedics",
    shortName: "Bones & joints",
    description:
      "From everyday joint pain to complex injuries, our orthopaedic team helps patients move comfortably again.",
    procedures: ["Joint & fracture care", "Sports injury assessment", "Rehabilitation planning"],
    icon: "bone",
    accent: "amber",
  },
  {
    id: "paediatrics",
    name: "Paediatrics & Neonatology",
    shortName: "Children's care",
    description:
      "Compassionate, family-centred care for children and newborns in a calm, reassuring environment.",
    procedures: ["Newborn care", "Child wellness visits", "Paediatric emergency support"],
    icon: "baby",
    accent: "sky",
  },
  {
    id: "critical-care",
    name: "Critical Care & ICU",
    shortName: "Critical care",
    description:
      "Round-the-clock monitoring and coordinated specialist support when patients need a higher level of care.",
    procedures: ["24/7 intensive care", "Emergency stabilisation", "Advanced patient monitoring"],
    icon: "activity",
    accent: "violet",
  },
  {
    id: "cardiology",
    name: "Cardiology",
    shortName: "Heart health",
    description:
      "Heart health services built around timely assessment, ongoing prevention and clear guidance for every patient.",
    procedures: ["Cardiac consultation", "ECG & diagnostic testing", "Blood pressure management"],
    icon: "heart",
    accent: "red",
  },
];

export const doctors: Doctor[] = [
  {
    id: "dr-sana",
    name: "Dr. Sana Ahmed",
    title: "Consultant Obstetrician & Gynaecologist",
    qualification: "MBBS, FCPS (Obstetrics & Gynaecology)",
    departmentId: "gynae",
    experience: "14 years experience",
    schedule: "Mon – Sat · 10:00 am – 1:00 pm",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-farhan",
    name: "Dr. Farhan Malik",
    title: "Consultant General Surgeon",
    qualification: "MBBS, FCPS (General Surgery)",
    departmentId: "surgery",
    experience: "16 years experience",
    schedule: "Mon – Fri · 4:00 pm – 7:00 pm",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-hira",
    name: "Dr. Hira Qureshi",
    title: "Consultant Paediatrician",
    qualification: "MBBS, FCPS (Paediatrics)",
    departmentId: "paediatrics",
    experience: "11 years experience",
    schedule: "Mon – Sat · 9:00 am – 12:00 pm",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-usman",
    name: "Dr. Usman Raza",
    title: "Consultant Orthopaedic Surgeon",
    qualification: "MBBS, FCPS (Orthopaedic Surgery)",
    departmentId: "orthopaedics",
    experience: "12 years experience",
    schedule: "Tue – Sat · 5:00 pm – 8:00 pm",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-maham",
    name: "Dr. Maham Siddiqui",
    title: "Consultant Cardiologist",
    qualification: "MBBS, FCPS (Cardiology)",
    departmentId: "cardiology",
    experience: "10 years experience",
    schedule: "Mon, Wed, Fri · 2:00 pm – 5:00 pm",
    image: "https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: "dr-adnan",
    name: "Dr. Adnan Sheikh",
    title: "Consultant Critical Care Specialist",
    qualification: "MBBS, FCPS (Critical Care Medicine)",
    departmentId: "critical-care",
    experience: "15 years experience",
    schedule: "By appointment · 24/7 ICU team",
    image: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=720&q=85",
  },
];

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
