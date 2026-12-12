import type { Metadata } from "next";
import Image from "next/image";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/ui/PageHero";
import AppointmentCta from "@/components/about/AppointmentCta";
import { site } from "@/lib/store";

export const metadata: Metadata = {
  title: "About Fatma Hospital | Purnea, Bihar",
  description:
    "Learn about Fatma Hospital, a multispeciality hospital with a trauma centre in Line Bazar, Purnea.",
};

const infrastructure = [
  "24/7 Trauma Centre",
  "Intensive Care Unit (ICU)",
  "Level-2 Neonatal Intensive Care Unit",
  "24-Hour Dialysis",
  "Modular Operating Theatre",
];

export default async function AboutPage() {
  const { HOSPITAL_CONFIG } = (await site());
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <PageHero
        eyebrow="ABOUT FATMA HOSPITAL"
        title="About Fatma Hospital"
        subtitle={HOSPITAL_CONFIG.tagline}
        breadcrumbLabel="About Us"
        variant="about"
      />

      <main>
        <section className="section-wrap grid gap-8 py-10 md:py-16 lg:grid-cols-2 lg:items-center lg:gap-14">
          <div className="relative min-h-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:min-h-[360px]">
            <Image
              src="/images/fatma_hospital_front.webp"
              alt="Fatma Hospital exterior in Line Bazar, Purnea"
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          </div>
          <div>
            <p className="eyebrow">Patient safety &amp; quality of care</p>
            <h2 className="section-title">
              Seemanchal&apos;s First NABH Pre-Accredited Hospital
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Fatma Hospital is a multispeciality hospital with a trauma centre
              serving patients and families in Line Bazar, Purnea, Bihar.
            </p>
            <div className="mt-6 rounded-xl border border-teal-100 bg-slate-50 p-5">
              <p className="text-sm font-bold leading-6 text-slate-900">
                Seemanchal&apos;s First NABH Pre-Accredited Hospital — Patient
                Safety &amp; Quality of Care
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {HOSPITAL_CONFIG.qualityMotto}
              </p>
            </div>
            <p className="mt-5 text-sm leading-6 text-slate-600">
              Located at {HOSPITAL_CONFIG.address}, the hospital brings
              specialist departments and critical-care support together in one
              place.
            </p>
          </div>
        </section>

        <section id="quality" className="border-y border-slate-200 bg-[#F8FAFC] py-10 md:py-14">
          <div className="section-wrap">
            <div className="max-w-2xl">
              <p className="eyebrow">Care &amp; infrastructure</p>
              <h2 className="section-title">Clinical support when it matters</h2>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                The hospital lists the following emergency, critical-care, and
                surgical services. Contact the hospital to confirm current
                service availability.
              </p>
            </div>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {infrastructure.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#0F766E]" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-[#0F766E] py-9 md:py-12">
          <div className="section-wrap flex flex-col gap-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-teal-100">
                Outpatient care
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Find the right specialist for your care.
              </h2>
              <p className="mt-2 text-sm leading-6 text-teal-50">
                Request an OPD consultation with the Fatma Hospital team.
              </p>
            </div>
            <AppointmentCta />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
