"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";
import CarouselControls from "@/components/ui/CarouselControls";

function DoctorMonogram({ name }: { name: string }) {
  const initials = name.replace(/^Dr\.\s*/, "").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex h-full w-full items-center justify-center bg-teal-50" aria-label={`Clinical monogram for ${name}`}>
      <span className="flex h-24 w-24 items-center justify-center rounded-full border border-teal-100 bg-white text-3xl font-bold text-[#0F766E] shadow-sm">{initials}</span>
    </div>
  );
}

export default function DoctorsDirectory() {
  const { departments, DOCTORS } = useSite();
  const [activeDepartment, setActiveDepartment] = useState("all");
  const filteredDoctors = useMemo(() => activeDepartment === "all" ? DOCTORS : DOCTORS.filter((doctor) => doctor.departmentId === activeDepartment), [activeDepartment, DOCTORS]);
  const { openModal } = useHmsModals();
  const trackRef = useRef<HTMLDivElement>(null);

  return (
    <section id="doctors" className="bg-white py-10 md:py-20">
      <div className="section-wrap">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Meet your care team</p>
            <h2 className="section-title">Find the right <span className="text-brand-700">specialist</span></h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">Experienced doctors who take the time to understand what matters to you.</p>
          </div>
          <a href="/doctors" className="inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800">View all doctors <ArrowRight size={16} /></a>
        </div>
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto whitespace-nowrap pb-1 pr-36 md:mt-8 md:pr-0" aria-label="Filter doctors by department">
          {[{ id: "all", name: "All specialists" }, ...departments].map((department) => (
            <button key={department.id} type="button" aria-pressed={activeDepartment === department.id} onClick={(event) => {
              setActiveDepartment(department.id);
              const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
              event.currentTarget.scrollIntoView({ behavior, inline: "center", block: "nearest" });
            }} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${activeDepartment === department.id ? "border-brand-700 bg-brand-700 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-brand-700"}`}>
              {department.name}
            </button>
          ))}
        </div>
        <div
          ref={trackRef}
          role="region"
          aria-label="Doctors directory cards"
          tabIndex={0}
          className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 md:mt-5 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3"
        >
          {filteredDoctors.map((doctor) => (
            <article key={doctor.id} className="clinical-card group flex h-full w-[78vw] max-w-[290px] shrink-0 snap-start flex-col overflow-hidden md:w-auto md:max-w-none">
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 ring-1 ring-inset ring-slate-900/5 md:aspect-[4/3.8]">
                {doctor.image ? (
                  <Image
                    src={doctor.image}
                    alt={`Portrait of ${doctor.name}`}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <DoctorMonogram name={doctor.name} />
                )}
                <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">{departments.find((department) => department.id === doctor.departmentId)?.shortName}</span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-brand-700">Specialist consultation</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{doctor.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{doctor.title}</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">{doctor.qualification}</p>
                <p className="mt-3 min-h-10 text-xs leading-5 text-slate-600">{doctor.highlights.join(" · ")}</p>
                <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600"><Clock3 size={15} className="shrink-0 text-brand-700" /><span className="font-numeric">{doctor.schedule}</span></div>
                <button type="button" onClick={() => openModal("appointment", doctor.id)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-700 bg-white px-4 py-2.5 text-sm font-bold text-teal-800 transition-all duration-200 group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white active:scale-[0.98]"><CalendarDays size={16} /> Book appointment</button>
              </div>
            </article>
          ))}
        </div>
        <CarouselControls trackRef={trackRef} itemCount={filteredDoctors.length} itemLabel="doctor" resetKey={activeDepartment} />
      </div>
    </section>
  );
}
