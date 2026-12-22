"use client";
import { selectChatTopic } from "@/lib/useWhatsApp";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";
import { EmergencyButton } from "@/components/modals/EmergencyForm";
import { emergencyService } from "@/lib/emergency";
import PageHero from "@/components/ui/PageHero";
import DepartmentBanner from "@/components/ui/DepartmentBanner";
import { departmentIcons as iconMap } from "@/components/ui/departmentIcons";

export default function SpecialitiesPage() {
  const { SPECIALITIES, hospitalImages } = useSite();
  const [activeId, setActiveId] = useState(SPECIALITIES[0].id);
  const { openModal } = useHmsModals();
  const active = SPECIALITIES.find((department) => department.id === activeId) ?? SPECIALITIES[0];
  const ActiveIcon = iconMap[active.icon];

  useEffect(() => {
    function selectFromHash() {
      const requestedId = window.location.hash.slice(1);
      if (SPECIALITIES.some(({ id }) => id === requestedId)) {
        setActiveId(requestedId);
      }
    }
    selectFromHash();
    window.addEventListener("hashchange", selectFromHash);
    return () => window.removeEventListener("hashchange", selectFromHash);
  }, [SPECIALITIES]);

  return (
    <>
    <PageHero
      eyebrow="CLINICAL SERVICES"
      title="Medical Specialities"
      subtitle="Explore connected specialist services and find the right care for you and your family."
      breadcrumbLabel="Specialities"
      variant="specialities"
    />
    <section id="specialities" className="bg-slate-50 section-space">
      <div className="section-wrap">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Specialist care, connected</p>
          <h2 className="section-title">Explore our <span className="text-brand-700">specialities</span></h2>
          <p className="mt-4 leading-7 text-slate-600">Find trusted expertise across our medical specialities, each led by experienced consultants.</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4" role="tablist" aria-label="Medical specialities">
          {SPECIALITIES.map((department) => {
            const DepartmentIcon = iconMap[department.icon];
            return (
              <button
                type="button"
                role="tab"
                aria-selected={department.id === activeId}
                aria-controls="speciality-panel"
                id={department.id}
                key={department.id}
                onClick={(event) => {
                  setActiveId(department.id);
                  selectChatTopic({ specialityId: department.id });
                  window.history.replaceState(window.history.state, "", `#${department.id}`);
                  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
                  event.currentTarget.scrollIntoView({ behavior, block: "nearest" });
                }}
                className={`clinical-card overflow-hidden text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${
                  department.id === activeId ? "ring-2 ring-brand-700" : "hover:ring-1 hover:ring-teal-300"
                }`}
              >
                <DepartmentBanner
                  src={department.image}
                  alt={`${department.name} at Fatma Hospital`}
                  fallback={<div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-brand-700"><DepartmentIcon size={34} aria-hidden="true" /></div>}
                />
                <span className="block p-4 text-sm font-semibold text-slate-800">{department.name}</span>
              </button>
            );
          })}
        </div>
        <article key={active.id} role="tabpanel" id="speciality-panel" aria-labelledby={active.id} className="clinical-card animate-fadeIn mt-4 grid overflow-hidden md:mt-5 md:grid-cols-2 lg:grid-cols-[1.12fr_0.88fr]">
          <div className="bg-white lg:border-r lg:border-slate-100">
            <DepartmentBanner
              src={active.image}
              alt={`${active.name} at Fatma Hospital`}
              variant="feature"
              fallback={<div role="img" aria-label={`${active.name} clinical consultation at Fatma Hospital`} className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(0deg,rgba(15,23,42,.18),transparent 60%),url('${hospitalImages.consultation}')` }} />}
            >
              <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                <ActiveIcon size={16} className="text-brand-700" /> {active.shortName}
              </span>
            </DepartmentBanner>
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-9 lg:p-12">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-700">Expertise you can trust</p>
            <h3 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{active.name}</h3>
            <p className="mt-4 text-sm leading-7 text-slate-600">{active.description}</p>
            <ul className="mt-6 space-y-3">
              {active.procedures.map((procedure) => (
                <li key={procedure} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-700" />
                  {procedure}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => openModal("appointment",undefined,active.id)} className="btn-primary">
                Book a consultation <ArrowRight size={16} />
              </button>
              {active.id===emergencyService && <EmergencyButton />}
              <a href="/doctors" className="btn-secondary">
                Meet our doctors
              </a>
            </div>
          </div>
        </article>
      </div>
    </section>
    </>
  );
}
