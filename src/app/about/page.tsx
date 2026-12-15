import TeamSection from "@/components/about/TeamSection";
import { Awards, LeadershipMessages } from "@/components/about/HospitalContent";
import { site } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Ambulance,
  Baby,
  Eye,
  FlaskConical,
  Heart,
  HeartPulse,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
} from "lucide-react";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/ui/PageHero";
import AppointmentCta from "@/components/about/AppointmentCta";

export const metadata = pageMetadata(
  "/about",
  "About Fatma Hospital in Purnea, Bihar",
  "Explore Fatma Hospital in Line Bazar, Purnea. Learn about the hospital, its facilities, clinical departments and patient services.",
);

const commitments = [
  {
    title: "Our Mission",
    description: "To provide accessible, affordable and quality healthcare to everyone.",
    icon: Heart,
  },
  {
    title: "Our Vision",
    description: "To become a trusted healthcare destination in the Seemanchal region.",
    icon: Eye,
  },
  {
    title: "Our Core Values",
    description:
      "Compassion, Care & Dedication — treating every patient with respect, dignity, and personal attention.",
    icon: ShieldCheck,
  },
];

const leadership = [
  {
    id: "dr-md-tanweer-alam",
    role: "Director",
    name: "Dr. Md. Tanweer Alam",
    qualifications: "MBBS, MS, FMAS",
    speciality: "General & Laparoscopic Surgery & Urology",
    image: "/images/assets/doctor/dr_md_tanweer_alam.png",
    message:
      "Our commitment is to deliver safe, modern surgical and critical care in Purnea with clinical precision, transparency, and genuine empathy for every family.",
  },
  {
    id: "dr-nikhat-fatma",
    role: "Managing Director",
    name: "Dr. Nikhat Fatma",
    qualifications: "MBBS, DNB, DGO",
    speciality: "Obstetrics & Gynaecology",
    image: "/images/assets/doctor/dr_nikhat_fatma.png",
    message:
      "Every patient deserves dignified, attentive medical care in a safe and supportive environment—from routine consultations to maternal and critical care.",
  },
];

const infrastructure = [
  { title: "24/7 Trauma Centre", icon: Ambulance },
  { title: "Intensive Care Unit (ICU)", icon: Activity },
  { title: "Level-2 Neonatal Intensive Care Unit", icon: Baby },
  { title: "24-Hour Dialysis", icon: HeartPulse },
  { title: "Modular Operating Theatre", icon: Scissors },
  { title: "24/7 Diagnostics & In-House Pharmacy", icon: FlaskConical },
];

export default async function AboutPage() {
  const { clinicalStaff, management, institution, awards, HOSPITAL_CONFIG: hospital, DOCTORS } = await site();
  const general = hospital.phoneDisplay || hospital.helplineDisplay;
  const values = commitments.map(item => {
    const entry = item.icon === Heart ? institution.mission : item.icon === Eye ? institution.vision : null;
    return entry?.published ? { ...item, description: entry.text } : item;
  });
  const leaders = leadership.flatMap(person => {
    const profile = DOCTORS.find(d => d.id === person.id);
    return profile ? [{ ...person, name: profile.name, qualifications: profile.qualification, speciality: profile.title, image: profile.image || person.image }] : [];
  });
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <PageHero
        eyebrow="ABOUT FATMA HOSPITAL"
        title="About Fatma Hospital"
        subtitle="Fatma Hospital – Your Health, Our Priority."
        breadcrumbLabel="About Us"
        variant="about"
      />

      <main>
        <section className="section-wrap grid gap-8 section-space lg:grid-cols-2 lg:items-center lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100">
            <Image
              src="/images/Fatma_Hospital.webp"
              alt="Fatma Hospital exterior in Purnea"
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          </div>
          <div>
            <p className="eyebrow">ABOUT US — PURNEA, BIHAR</p>
            <h2 className="section-title">Welcome to Fatma Hospital, Purnea</h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-slate-600 sm:text-base">
              <p>
                Fatma Hospital, Purnea is committed to providing quality healthcare services with compassion, care and dedication.
              </p>
              <p>
                {institution.mission.published ? institution.mission.text : "Our mission is to provide patients with reliable medical care in a safe, comfortable and patient-friendly environment. We believe in treating every patient with respect, dignity and personal attention."}
              </p>
              <p>
                At Fatma Hospital, our focus is on patient satisfaction, quality treatment and continuous improvement in healthcare services.
              </p>
            </div>
            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin size={19} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                <p className="text-sm leading-6 text-slate-700">
                  <span className="block font-semibold text-slate-900">Address</span>
                  Line Bazar, Near Kaptan Pul, Purnea, Bihar, India
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                <p className="text-sm leading-6 text-slate-700">
                  <span className="block font-semibold text-slate-900">Contact</span>
                  <a href={`tel:${hospital.phone || hospital.helplinePhone}`} className="font-semibold text-teal-800 hover:text-teal-950">
                    {general}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>

        <LeadershipMessages messages={institution.leadership} />
        <section className="border-y border-slate-200 bg-slate-50 section-space">
          <div className="section-wrap">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Our commitment</p>
              <h2 className="section-title">Care shaped around people</h2>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {values.map(({ title, description, icon: Icon }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {leaders.length > 0 && <section className="section-wrap section-space">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Medical leadership</p>
              <h2 className="section-title">Guided by Clinical Excellence</h2>
            </div>
            <Link prefetch={false}
              href="/doctors"
              className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Meet Our Medical Team <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {leaders.map((doctor) => (
              <article
                key={doctor.role}
                className="grid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:grid-cols-[minmax(180px,0.78fr)_minmax(0,1.22fr)]"
              >
                <div className="relative aspect-square w-full self-center bg-slate-100">
                  <Image
                    src={doctor.image}
                    alt={doctor.name}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 40vw, 25vw"
                    className="object-contain"
                  />
                </div>
                <div className="flex flex-col justify-center p-5 sm:p-6">
                  <span className="w-fit rounded-full border border-teal-600/15 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                    {doctor.role}
                  </span>
                  <h3 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                    {doctor.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-teal-800">
                    {doctor.qualifications}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {doctor.speciality}
                  </p>
                  <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600">
                    {doctor.message}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>}
        <TeamSection title="Leadership &amp; Management Team" profiles={management} />
        <TeamSection title="Clinical Support Team" profiles={clinicalStaff} />
        <Awards items={awards} />
        {/* Future 16:9 Hospital & Leadership Video Section */}

        <section id="quality" className="border-y border-slate-200 bg-slate-50 section-space">
          <div className="section-wrap">
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="eyebrow">Care &amp; infrastructure</p>
                <h2 className="section-title">Clinical support when it matters</h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Equipped for round-the-clock emergency response, critical care monitoring, and reliable diagnostics.
                </p>
              </div>
              <Link prefetch={false}
                href="/gallery"
                className="inline-flex w-fit shrink-0 items-center gap-2 text-sm font-semibold text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                Explore Facility Gallery <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {infrastructure.map(({ title, icon: Icon }) => (
                <li
                  key={title}
                  className="flex min-h-[92px] items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold leading-6 text-slate-800">{title}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-[#0B3B3C] section-compact">
          <div className="section-wrap flex flex-col gap-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-100">
                Outpatient care
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Find the right specialist for your care.
              </h2>
              <p className="mt-2 text-sm leading-6 text-teal-50">
                Fatma Hospital – Your Health, Our Priority. Call {general} or book an OPD consultation online.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <AppointmentCta />
              <Link prefetch={false}
                href="/gallery"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Explore Gallery
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
