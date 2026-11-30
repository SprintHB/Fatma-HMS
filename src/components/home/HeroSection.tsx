"use client";

import { ArrowDown, ArrowRight, CalendarDays, ClipboardPlus, FileText, HeartPulse, Play, ShieldCheck } from "lucide-react";
import { useHmsModals } from "@/components/modals/HmsModals";

const quickActions = [
  { title: "Admission Enquiry", description: "We’re here to guide you", icon: ClipboardPlus, action: "admission" as const },
  { title: "Book OPD Appointment", description: "See a specialist", icon: CalendarDays, action: "appointment" as const },
  { title: "Health Packages", description: "Preventive care plans", icon: HeartPulse, href: "#packages" },
  { title: "Online Lab Reports", description: "Access your results", icon: FileText, action: "reports" as const },
];

export default function HeroSection() {
  const { openModal } = useHmsModals();
  return (
    <section className="relative overflow-hidden bg-slate-50 pb-20 pt-10 sm:pt-14 lg:pb-24 lg:pt-16">
      <div className="section-wrap">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_.98fr] lg:gap-12">
          <div className="relative z-10 py-3 lg:py-8">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3.5 py-2 text-xs font-bold tracking-wide text-brand-700 shadow-sm">
              <ShieldCheck size={16} aria-hidden="true" /> Trusted care for Purnia families
            </div>
            <h1 className="font-display max-w-2xl text-[2.65rem] font-extrabold leading-[1.12] tracking-[-.045em] text-slate-900 sm:text-5xl lg:text-[3.55rem]">
              Better health begins with <span className="text-brand-700">being cared for.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Expert doctors, thoughtful teams and modern care — here for you and your family at every stage of life.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn-primary" onClick={() => openModal("appointment")}>Book an appointment <ArrowRight size={17} /></button>
              <a href="#about" className="btn-secondary"><Play size={16} className="fill-brand-700 text-brand-700" /> Watch Our Story</a>
            </div>
            <div className="mt-9 flex items-center gap-4 border-t border-slate-200 pt-6">
              <div className="flex -space-x-2">
                {["S", "A", "H", "M"].map((letter, index) => <span key={letter} className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-50 text-xs font-bold text-white ${["bg-teal-700", "bg-slate-700", "bg-sky-700", "bg-amber-700"][index]}`}>{letter}</span>)}
              </div>
              <p className="text-sm text-slate-600"><strong className="text-slate-900">Care you can count on</strong><br />Trusted by families across Purnia</p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[610px] lg:max-w-none">
            <div className="absolute -left-6 top-14 hidden h-36 w-36 rounded-full bg-teal-100/70 lg:block" />
            <div className="relative h-[330px] overflow-hidden rounded-[1.7rem] bg-slate-200 shadow-card sm:h-[440px] lg:h-[490px]">
              <div
                role="img"
                aria-label="Doctor speaking with a patient in a bright, welcoming hospital"
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "linear-gradient(180deg,rgba(15,23,42,.02) 40%,rgba(15,23,42,.28) 100%),url('https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1400&q=88')" }}
              />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-100">Care that puts you first</p>
                <p className="mt-2 max-w-sm text-xl font-bold leading-snug sm:text-2xl">A team by your side, every step of the way.</p>
              </div>
              <div className="absolute right-4 top-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-md sm:right-6 sm:top-6 sm:px-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-brand-700"><HeartPulse size={19} /></span>
                <span><strong className="block text-sm text-slate-900">24/7</strong><span className="text-[11px] text-slate-500">Emergency care</span></span>
              </div>
            </div>
            <a href="#about" aria-label="Learn more about our hospital" className="absolute -bottom-5 left-5 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:text-brand-700 sm:left-8"><ArrowDown size={19} /></a>
          </div>
        </div>

        <div className="relative z-10 mt-12 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card sm:grid-cols-2 lg:-mt-3 lg:grid-cols-4">
          {quickActions.map(({ title, description, icon: Icon, action, href }, index) => {
            const content = <><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white"><Icon size={22} /></span><span className="min-w-0 flex-1"><strong className="block text-sm font-bold text-slate-900">{title}</strong><span className="mt-1 block text-xs text-slate-500">{description}</span></span><ArrowRight className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700" size={17} /></>;
            return href ? (
              <a key={title} href={href} className={`group flex items-center gap-3 p-5 transition hover:bg-slate-50 ${index ? "border-t border-slate-100 sm:border-l sm:border-t-0" : ""} lg:border-t-0`}>{content}</a>
            ) : (
              <button key={title} type="button" onClick={() => action && openModal(action)} className={`group flex w-full items-center gap-3 p-5 text-left transition hover:bg-slate-50 ${index ? "border-t border-slate-100 sm:border-l sm:border-t-0" : ""} lg:border-t-0`}>{content}</button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
