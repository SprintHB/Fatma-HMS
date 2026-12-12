"use client";

import { ArrowDown, ArrowRight, CalendarDays, ClipboardPlus, FileText, HeartPulse, Play, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useHmsModals } from "@/components/modals/HmsModals";
import { useSite } from "@/lib/site-context";

const quickActions = [
  { title: "Admission Enquiry", description: "We’re here to guide you", icon: ClipboardPlus, action: "admission" as const },
  { title: "Book OPD Appointment", description: "See a specialist", icon: CalendarDays, action: "appointment" as const },
  { title: "Health Packages", description: "Preventive care plans", icon: HeartPulse, href: "#health-packages" },
  { title: "Online Lab Reports", description: "Access your results", icon: FileText, action: "reports" as const },
];

export default function HeroSection() {
  const { HOSPITAL_CONFIG, hospitalImages, homepage } = useSite();
  const { openModal } = useHmsModals();

  return (
    <section className="relative overflow-hidden bg-slate-50 pb-10 pt-5 md:pb-12 md:pt-10 lg:pb-24 lg:pt-16">
      <div className="section-wrap">
        <div className="grid items-center gap-5 lg:grid-cols-[1.02fr_.98fr] lg:gap-12">
          <div className="relative z-10 py-0 lg:py-8">
            <div style={{ animationDelay: "0ms" }} className="motion-safe:animate-fadeIn mb-4 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3.5 py-2 text-xs font-bold tracking-wide text-brand-700 shadow-sm">
              <ShieldCheck size={16} aria-hidden="true" /> {HOSPITAL_CONFIG.accreditationHeadline}
            </div>
            <h1 style={{ animationDelay: "80ms" }} className="motion-safe:animate-fadeIn font-display max-w-2xl text-[2.25rem] font-extrabold leading-[1.08] tracking-[-.045em] text-slate-900 sm:text-5xl lg:text-[3.55rem]">
              {homepage.heading}<span className="text-brand-700">{homepage.accent}</span>
            </h1>
            <p style={{ animationDelay: "160ms" }} className="motion-safe:animate-fadeIn mt-4 max-w-xl text-base leading-7 text-slate-600 sm:mt-6 sm:text-lg sm:leading-8">
              {HOSPITAL_CONFIG.tagline}. Expert doctors and thoughtful teams are here for you and your family at every stage of life.
            </p>
            <div style={{ animationDelay: "240ms" }} className="motion-safe:animate-fadeIn mt-5 flex flex-col gap-3 sm:mt-8 sm:flex-row">
              <a href="#open-appointment" className="btn-primary" onClick={(event) => { event.preventDefault(); openModal("appointment"); }}>Book an appointment <ArrowRight size={17} /></a>
              <a href="#about" className="btn-secondary"><Play size={16} className="fill-brand-700 text-brand-700" /> Watch Our Story</a>
            </div>
            <div className="mt-5 flex items-center gap-3 border-t border-slate-200 pt-4 sm:mt-9 sm:gap-4 sm:pt-6">
              <div className="flex -space-x-2">
                {["S", "A", "H", "M"].map((letter, index) => <span key={letter} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-50 text-[10px] font-bold text-white sm:h-9 sm:w-9 sm:text-xs ${["bg-teal-700", "bg-slate-700", "bg-sky-700", "bg-amber-700"][index]}`}>{letter}</span>)}
              </div>
              <p className="text-xs text-slate-600 sm:text-sm"><strong className="text-slate-900">Care you can count on</strong><br />Trusted by families across Purnea</p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[610px] lg:max-w-none">
            <div className="absolute -left-6 top-14 hidden h-36 w-36 rounded-full bg-teal-100/70 lg:block" />
            <div style={{ animationDelay: "240ms" }} className="motion-safe:animate-fadeIn relative h-48 overflow-hidden rounded-2xl bg-slate-200 shadow-card sm:h-64 sm:rounded-[1.7rem] lg:h-full lg:min-h-[490px]">
              <Image
                src={hospitalImages.hero}
                alt="Senior doctor consulting with a family at Fatma Hospital Purnia"
                fill
                priority
                quality={68} sizes="(max-width: 1023px) 100vw, (max-width: 1280px) 50vw, 620px"
                className="object-cover object-center"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-slate-900/[0.02] via-transparent to-slate-900/30" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-100">Care that puts you first</p>
                <p className="mt-1 max-w-sm text-base font-bold leading-snug sm:mt-2 sm:text-2xl">A team by your side, every step of the way.</p>
              </div>
              <div className="absolute right-4 top-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-md sm:right-6 sm:top-6 sm:px-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-brand-700"><HeartPulse size={19} /></span>
                <span><strong className="block text-sm text-slate-900">24/7</strong><span className="text-[11px] text-slate-500">Emergency care</span></span>
              </div>
            </div>
            <a href="#about" aria-label="Learn more about our hospital" className="absolute -bottom-5 left-5 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:text-brand-700 sm:left-8"><ArrowDown size={19} /></a>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-2 gap-2.5 sm:mt-12 sm:gap-4 lg:-mt-3 lg:grid-cols-4">
          {quickActions.map(({ title, description, icon: Icon, action, href }) => {
            const content = <><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand-700 transition group-hover:translate-x-1 group-hover:bg-brand-700 group-hover:text-white sm:h-12 sm:w-12 sm:rounded-xl"><Icon size={19} className="sm:h-[22px] sm:w-[22px]" /></span><span className="min-w-0 flex-1"><strong className="block text-xs font-bold text-slate-900 sm:text-sm">{title}</strong><span className="mt-0.5 block text-[10px] leading-4 text-slate-500 sm:mt-1 sm:text-xs">{description}</span></span><ArrowRight className="hidden shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700 sm:block" size={17} /></>;
            return href ? (
              <a key={title} href={href} className="group flex min-h-[72px] items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-600/40 hover:bg-slate-50 hover:shadow-md sm:min-h-[88px] sm:gap-3 sm:rounded-2xl sm:p-5">{content}</a>
            ) : (
              <a key={title} href={`#open-${action}`} onClick={(event) => { event.preventDefault(); if (action) openModal(action); }} className="group flex min-h-[72px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-600/40 hover:bg-slate-50 hover:shadow-md sm:min-h-[88px] sm:gap-3 sm:rounded-2xl sm:p-5">{content}</a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
