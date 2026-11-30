"use client";

import { Check, HeartPulse } from "lucide-react";
import { healthPackages } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function HealthPackages() {
  const { openModal } = useHmsModals();
  return (
    <section id="packages" className="bg-slate-50 py-20 sm:py-24">
      <div className="section-wrap">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Prevention is powerful</p>
          <h2 className="section-title">A little checkup goes <span className="text-brand-700">a long way</span></h2>
          <p className="mt-4 leading-7 text-slate-600">Thoughtfully selected packages to help you stay informed and take charge of your health.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {healthPackages.map((healthPackage) => (
            <article key={healthPackage.id} className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm sm:p-7 ${healthPackage.featured ? "border-brand-700 ring-1 ring-brand-700 md:-translate-y-2" : "border-slate-200"}`}>
              {healthPackage.featured && <span className="absolute -top-3 left-6 rounded-full bg-brand-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Popular choice</span>}
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-brand-700"><HeartPulse size={21} /></span>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-brand-700">{healthPackage.eyebrow}</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">{healthPackage.name}</h3>
              <p className="mt-2 text-sm text-slate-500">{healthPackage.tests}</p>
              <p className="mt-6 border-b border-slate-100 pb-5 text-2xl font-extrabold tracking-tight text-slate-900">{healthPackage.price}</p>
              <ul className="my-5 flex-1 space-y-3">
                {healthPackage.features.map((feature) => <li key={feature} className="flex gap-2 text-sm text-slate-600"><Check size={17} className="mt-0.5 shrink-0 text-brand-700" />{feature}</li>)}
              </ul>
              <button type="button" onClick={() => openModal("appointment")} className={healthPackage.featured ? "btn-primary w-full" : "btn-secondary w-full"}>Enquire about package</button>
            </article>
          ))}
        </div>
        <p className="mt-5 text-center text-xs text-slate-500">Prices and inclusions are indicative. Please contact the hospital to confirm current availability.</p>
      </div>
    </section>
  );
}
