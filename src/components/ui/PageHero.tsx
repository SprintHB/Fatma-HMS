"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, MapPin, Phone } from "lucide-react";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  backgroundImage: string;
  breadcrumbLabel: "Doctors" | "Contact Us";
  variant: "doctors" | "contact";
};

export default function PageHero({
  eyebrow,
  title,
  subtitle,
  backgroundImage,
  breadcrumbLabel,
  variant,
}: PageHeroProps) {
  const { openModal } = useHmsModals();

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#0F2937] to-[#0F766E] text-white">
      <Image
        src={backgroundImage}
        alt=""
        fill
        priority
        sizes="100vw"
        className="absolute inset-0 -z-30 object-cover object-center opacity-20 mix-blend-overlay"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div aria-hidden="true" className="absolute right-[-12rem] top-[-16rem] -z-10 h-[32rem] w-[32rem] rounded-full bg-teal-300/20 blur-3xl" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0F172A]/90 via-[#0F172A]/75 to-[#0F766E]/35" />

      <div className="section-wrap grid min-h-[390px] gap-8 py-10 md:py-12 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,.55fr)] lg:items-center">
        <div>
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Link href="/" className="transition hover:text-white">Home</Link>
            <span aria-hidden="true">›</span>
            <span className="text-white">{breadcrumbLabel}</span>
          </nav>
          <p className="w-fit rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-teal-50 backdrop-blur-sm">
            NABH (Entry Level) Pre-Accredited • Purnea, Bihar
          </p>
          <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-teal-100">{eyebrow}</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-200 sm:text-base">
            {subtitle}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {variant === "contact" ? (
              <>
                <a
                  href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-red-700"
                >
                  <Phone size={17} />
                  24/7 Emergency: {HOSPITAL_CONFIG.emergencyDisplay}
                </a>
                <button
                  type="button"
                  onClick={() => openModal("appointment")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0F766E] shadow-lg transition hover:bg-teal-50"
                >
                  <CalendarDays size={17} />
                  Book OPD Appointment
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openModal("appointment")}
                className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0F766E] shadow-lg transition hover:bg-teal-50"
              >
                <CalendarDays size={17} />
                Book OPD Consultation
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
          {variant === "contact" ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs font-semibold">
                <Clock3 size={16} className="text-teal-100" />
                24/7 Trauma &amp; Emergency
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-200">
                <MapPin size={16} className="shrink-0 text-teal-100" />
                Line Bazar, Purnea
              </div>
              <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="flex items-center justify-between rounded-xl bg-[#DC2626] px-4 py-3 text-sm font-bold transition hover:bg-red-700">
                Emergency <span>{HOSPITAL_CONFIG.emergencyDisplay}</span>
              </a>
              <a href={`tel:${HOSPITAL_CONFIG.helplinePhone}`} className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/20">
                Helpline <span>{HOSPITAL_CONFIG.helplineDisplay}</span>
              </a>
              <a href={`tel:${HOSPITAL_CONFIG.opdPhone}`} className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/20">
                OPD <span>{HOSPITAL_CONFIG.opdDisplay}</span>
              </a>
            </div>
          ) : (
            <div>
              <p className="sr-only">Specialist directory highlights</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/10 p-4">
                  <strong className="block text-2xl text-white">13+</strong>
                  <span className="mt-1 block text-xs text-slate-200">Verified Specialists</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/10 p-4">
                  <strong className="block text-2xl text-white">8+</strong>
                  <span className="mt-1 block text-xs text-slate-200">Clinical Departments</span>
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-white/10 bg-white/10 p-4">
                <strong className="block text-2xl text-white">48,000+</strong>
                <span className="mt-1 block text-xs text-slate-200">Combined Surgeries</span>
              </div>
              <button
                type="button"
                onClick={() => openModal("appointment")}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0F766E] transition hover:bg-teal-50"
              >
                Book OPD Consultation <ArrowRight size={16} />
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
