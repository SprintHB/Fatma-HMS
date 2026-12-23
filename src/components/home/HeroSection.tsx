"use client";

import { ArrowDown, ArrowRight, CalendarDays, ClipboardPlus, FileText, HeartPulse, ShieldCheck } from "lucide-react";
import { EmergencyButton } from "@/components/modals/EmergencyForm";
import HeroCarousel from "./HeroCarousel";
import { useHmsModals } from "@/components/modals/HmsModals";
import { useSite } from "@/lib/site-context";

const quickActions = [
  { title: "Admission Enquiry", description: "We’re here to guide you", icon: ClipboardPlus, action: "admission" as const },
  { title: "Book OPD Appointment", description: "See a specialist", icon: CalendarDays, action: "appointment" as const },
  { title: "Health Packages", description: "Preventive care plans", icon: HeartPulse, href: "#health-packages" },
  { title: "Online Lab Reports", description: "Request a report", icon: FileText, href: "/patient?tab=reports" },
];

export default function HeroSection() {
  const { HOSPITAL_CONFIG, hospitalImages, homepage } = useSite();
  const { openModal } = useHmsModals();

  return (
    <section className="relative overflow-hidden bg-slate-50 hero-space">
      <div className="section-wrap">
        <div className="grid items-center gap-5 lg:grid-cols-[1.02fr_.98fr] lg:gap-12">
          <div className="relative z-10 min-w-0 pr-14 sm:pr-20 lg:pr-0">
            <div style={{ animationDelay: "0ms" }} className="motion-safe:animate-fadeIn mb-4 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3.5 py-2 text-xs font-bold tracking-wide text-brand-700 shadow-sm">
              <ShieldCheck className="shrink-0" size={16} aria-hidden="true" /> {HOSPITAL_CONFIG.accreditationHeadline}
            </div>
            <h1 style={{ animationDelay: "80ms" }} className="motion-safe:animate-fadeIn font-display max-w-2xl break-words text-[clamp(2rem,5vw,3.55rem)] font-extrabold leading-[1.08] tracking-[-.045em] text-slate-900 sm:text-[clamp(2.75rem,4.5vw,3.55rem)]">
              {homepage.heading}<span className="text-brand-700">{homepage.accent}</span>
            </h1>
            <p style={{ animationDelay: "160ms" }} className="motion-safe:animate-fadeIn mt-4 max-w-xl text-base leading-7 text-slate-600 sm:mt-6 sm:text-lg sm:leading-8">
              {HOSPITAL_CONFIG.tagline}. Expert doctors and thoughtful teams are here for you and your family at every stage of life.
            </p>
            <div style={{ animationDelay: "240ms" }} className="motion-safe:animate-fadeIn mt-5 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
              <EmergencyButton />
              <a href="#open-appointment" className="btn-primary" onClick={(event) => { event.preventDefault(); openModal("appointment",undefined,undefined,"hero"); }}>Book an appointment <ArrowRight size={17} /></a>
              <a href="#about" className="btn-secondary">Our Story <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
            <div className="mt-5 flex items-center gap-3 border-t border-slate-200 pt-4 sm:mt-6 sm:gap-4">
              <div className="flex -space-x-2">
                {["S", "A", "H", "M"].map((letter, index) => <span key={letter} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-50 text-[10px] font-bold text-white sm:h-9 sm:w-9 sm:text-xs ${["bg-teal-700", "bg-slate-700", "bg-sky-700", "bg-amber-700"][index]}`}>{letter}</span>)}
              </div>
              <p className="text-xs text-slate-600 sm:text-sm"><strong className="text-slate-900">Care you can count on</strong><br />Trusted by families across Purnea</p>
            </div>
          </div>

          <HeroCarousel key={hospitalImages.hero} hero={hospitalImages.hero} heroAlt={hospitalImages.heroAlt} />
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {quickActions.map(({ title, description, icon: Icon, action, href }) => {
            const content = <><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand-700 transition group-hover:translate-x-1 group-hover:bg-brand-700 group-hover:text-white sm:h-12 sm:w-12 sm:rounded-xl"><Icon size={19} className="sm:h-[22px] sm:w-[22px]" /></span><span className="min-w-0 flex-1"><strong className="block text-xs font-bold text-slate-900 sm:text-sm">{title}</strong><span className="mt-0.5 block text-[11px] leading-4 text-slate-500 sm:mt-1 sm:text-xs">{description}</span></span><ArrowRight className="hidden shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700 sm:block" size={17} /></>;
            return href ? (
              <a key={title} href={href} className="group quick-action">{content}</a>
            ) : (
              <a key={title} href={`#open-${action}`} onClick={(event) => { event.preventDefault(); if (action) openModal(action,undefined,undefined,"hero"); }} className="group quick-action">{content}</a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
