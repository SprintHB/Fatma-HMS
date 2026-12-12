"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { centreHref, centreListings, hospitalImages } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";
import DepartmentBanner from "@/components/ui/DepartmentBanner";
import { departmentIcons } from "@/components/ui/departmentIcons";

export default function CentresOfExcellence() {
  const [activeId, setActiveId] = useState(centreListings[0].id);
  const { openModal } = useHmsModals();
  const active = centreListings.find((department) => department.id === activeId) ?? centreListings[0];
  const ActiveIcon = departmentIcons[active.icon];

  useEffect(() => {
    function selectFromHash() {
      const match = centreListings.find(({ id }) => centreHref(id) === "/" + window.location.hash);
      if (match) setActiveId(match.id);
    }
    selectFromHash();
    window.addEventListener("hashchange", selectFromHash);
    return () => window.removeEventListener("hashchange", selectFromHash);
  }, []);

  return (
    <section id="centres" className="bg-slate-50 section-space">
      <div className="section-wrap">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Specialist care, connected</p>
          <h2 className="section-title">Centres of <span className="text-brand-700">excellence</span></h2>
          <p className="mt-4 leading-7 text-slate-600">Find trusted expertise across the services that matter most to you and your family.</p>
        </div>
        <div className="centre-grid mt-6 md:mt-10" role="tablist" aria-label="Centres of excellence">
          {centreListings.map(({ id, name, icon }) => {
            const Icon = departmentIcons[icon];
            return (
              <a
                key={id}
                id={`tab-${id}`}
                href={centreHref(id)}
                role="tab"
                aria-selected={id === activeId}
                aria-controls="department-panel"
                className="clinical-card text-center text-[13px] font-semibold leading-5 text-slate-700 hover:text-brand-700 sm:text-sm"
              >
                <span className="centre-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="centre-label">{name}</span>
              </a>
            );
          })}
        </div>
        <div className="relative mt-4 md:mt-5">
          {centreListings.map(({ id }) => (
            <span key={id} id={`centre-${id}`} aria-hidden="true" className="absolute inset-x-0 top-0 h-px" />
          ))}
        </div>
        <article key={active.id} role="tabpanel" id="department-panel" aria-labelledby={`tab-${active.id}`} className="clinical-card animate-fadeIn grid overflow-hidden md:grid-cols-2 lg:grid-cols-[1.12fr_0.88fr]">
          <div className="aspect-video bg-white md:aspect-auto lg:border-r lg:border-slate-100">
            <DepartmentBanner
              src={active.image}
              alt={active.imageAlt ?? `${active.name} at Fatma Hospital`}
              variant="feature"
              fallback={active.image ? <div role="img" aria-label={`${active.name} clinical consultation at Fatma Hospital`} className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(0deg,rgba(15,23,42,.18),transparent 60%),url('${hospitalImages.consultation}')` }} /> : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-brand-700">
                  <ActiveIcon className="mb-8 sm:mb-0" size={72} strokeWidth={1.5} aria-hidden="true" />
                </div>
              )}
            >
              <span className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 inline-flex items-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm"><ActiveIcon size={16} className="text-brand-700" /> {active.shortName}</span>
            </DepartmentBanner>
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-700">Expertise you can trust</p>
            <h3 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{active.name}</h3>
            <p className="mt-4 text-sm leading-7 text-slate-600">{active.description}</p>
            <ul className="mt-6 space-y-3">
              {active.procedures.map((procedure) => <li key={procedure} className="flex items-center gap-2.5 text-sm text-slate-700"><span className="h-1.5 w-1.5 rounded-full bg-brand-700" />{procedure}</li>)}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row md:flex-col xl:flex-row">
              {!active.enquiryOnly ? (
                <button type="button" onClick={() => openModal("appointment")} className="btn-primary">Book a consultation <ArrowRight size={16} /></button>
              ) : (
                <a href="/contact" className="btn-primary">Contact hospital <ArrowRight size={16} /></a>
              )}
              <a href="/doctors" className="btn-secondary">Meet our doctors</a>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
