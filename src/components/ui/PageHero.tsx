"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, CalendarDays, Clock3, MapPin, Phone } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  breadcrumbLabel: "Doctors" | "Contact Us" | "About Us" | "Privacy Policy" | "Terms of Service" | "Specialities" | "Health Blog" | "Careers";
  variant: "doctors" | "contact" | "about" | "legal" | "specialities" | "blogs" | "careers";
};

export default function PageHero({
  eyebrow,
  title,
  subtitle,
  breadcrumbLabel,
  variant,
}: PageHeroProps) {
  const { HOSPITAL_CONFIG, DOCTORS, departments } = useSite();
  const { openModal } = useHmsModals();
  const [specialitiesImageFailed, setSpecialitiesImageFailed] = useState(false);

  return (
    <section className="relative isolate overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-50">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full bg-teal-100/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-18rem] left-[-10rem] -z-10 h-[28rem] w-[28rem] rounded-full bg-slate-100 blur-3xl" />
      <div className="section-wrap grid gap-8 hero-space lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)] lg:items-center lg:gap-12">
        <div>
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-500 shadow-sm">
              <li><Link prefetch={false} href="/" className="transition-colors hover:text-teal-700">Home</Link></li>
              <li aria-hidden="true" className="text-slate-300">/</li>
              <li aria-current="page" className="text-teal-800">{breadcrumbLabel}</li>
            </ol>
          </nav>
          <p className="inline-flex w-fit items-center rounded-full border border-teal-600/15 bg-teal-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-teal-800">
            NABH (Entry Level) Pre-Accredited · Purnea, Bihar
          </p>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[.18em] text-teal-700">{eyebrow}</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{subtitle}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {variant === "contact" ? (
              <>
                <a
                  href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-red-700 active:scale-[0.98]"
                >
                  <Phone size={17} />
                  24/7 Emergency: {HOSPITAL_CONFIG.emergencyDisplay}
                </a>
                <button
                  type="button"
                  onClick={() => openModal("appointment")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
                >
                  <CalendarDays size={17} />
                  Book OPD Appointment
                </button>
              </>
            ) : variant === "legal" ? (
              <Link prefetch={false}
                href="/contact"
                className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
              >
                Contact Fatma Hospital <ArrowRight size={16} />
              </Link>
            ) : variant === "careers" ? (
              <Link prefetch={false}
                href="#openings-heading"
                className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
              >
                View Open Positions <ArrowRight size={16} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openModal("appointment")}
                className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
              >
                <CalendarDays size={17} />
                {variant === "about" ? "Book an OPD Consultation" : "Book OPD Consultation"}
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-sm sm:p-6">
          {variant === "specialities" && !specialitiesImageFailed && (
            <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-xl bg-slate-100">
              <Image
                src="/images/assets/centres-of-excellence/our_spaciality.webp"
                alt="Centres of excellence at Fatma Hospital"
                fill
                sizes="(max-width: 1024px) 100vw, 35vw"
                className="object-cover"
                onError={() => setSpecialitiesImageFailed(true)}
              />
            </div>
          )}
          {variant === "contact" ? (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">Hospital contact desks</p>
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900">
                <Clock3 size={16} className="text-teal-700" />
                24/7 Trauma &amp; Emergency
              </div>
              <div className="flex items-center gap-2 text-sm leading-6 text-slate-600">
                <MapPin size={16} className="shrink-0 text-teal-700" />
                {HOSPITAL_CONFIG.address}
              </div>
              <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="flex items-center justify-between gap-3 rounded-xl bg-[#DC2626] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700">
                Emergency <span className="font-numeric">{HOSPITAL_CONFIG.emergencyDisplay}</span>
              </a>
              <a href={`tel:${HOSPITAL_CONFIG.helplinePhone}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:text-teal-800">
                Helpline <span className="font-numeric">{HOSPITAL_CONFIG.helplineDisplay}</span>
              </a>
            </div>
          ) : variant === "about" ? (
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">Patient safety &amp; quality care</p>
              <p className="text-lg font-bold leading-7 text-[#0F172A]">Seemanchal&apos;s First NABH (Entry Level) Pre-Accredited Hospital</p>
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                {["24/7 Trauma Centre", "ICU & Level-2 NICU", "24-Hour Dialysis", "Modular OT"].map((item) => (
                  <span key={item} className="rounded-lg border border-slate-200 bg-slate-50 p-3">{item}</span>
                ))}
              </div>
            </div>
          ) : variant === "legal" ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">Need assistance?</p>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">We&apos;re here to help</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">For questions about this page or hospital services, contact the Fatma Hospital team.</p>
              <Link prefetch={false} href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-teal-800 transition-colors hover:text-teal-900">
                View contact details <ArrowRight size={16} />
              </Link>
            </div>
          ) : variant === "blogs" ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">Patient education</p>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">Clear guidance from your care team</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Explore practical awareness guides authored by Fatma Hospital clinicians across maternity, surgery and urology.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Maternity", "General Surgery", "Urology"].map((topic) => (
                  <span key={topic} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">{topic}</span>
                ))}
              </div>
            </div>
          ) : variant === "careers" ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">HR &amp; recruitment desk</p>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">Careers at Fatma Hospital</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Join a growing clinical team in Purnea with exposure to emergency, critical care and multispeciality services.
              </p>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <MapPin size={16} className="shrink-0 text-teal-700" />
                NH-31, Purnea, Bihar
              </div>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("open-talent-pool-modal"))}
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-bold text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-50 active:scale-[0.98]"
              >
                Register in Talent Pool
              </button>
            </div>
          ) : (
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">{variant === "specialities" ? "Clinical services" : "Care team at a glance"}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <strong className="block font-numeric text-2xl text-[#0F172A]">{variant === "specialities" ? departments.length : DOCTORS.filter(d => d.showInDirectory).length}</strong>
                  <span className="mt-1 block text-xs text-slate-600">{variant === "specialities" ? "Clinical Specialities" : "Doctors"}</span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <strong className="block font-numeric text-2xl text-[#0F172A]">{variant === "specialities" ? "24/7" : departments.length}</strong>
                  <span className="mt-1 block text-xs text-slate-600">{variant === "specialities" ? "Trauma & Emergency" : "Departments & Specialities"}</span>
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-[#0F172A]">Need help choosing a service?</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">Call our hospital team or request an OPD consultation.</p>
                <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-900">
                  <Phone size={15} /> <span className="font-numeric">{HOSPITAL_CONFIG.emergencyDisplay}</span>
                </a>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
