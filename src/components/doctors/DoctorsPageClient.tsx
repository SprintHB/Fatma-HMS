"use client";
import { serviceLabels } from "@/lib/doctorServices";

import { useMemo, useState } from "react";
import Image from "next/image";
import { CalendarDays, Clock3, RotateCcw, Search, Stethoscope } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";
import { Reveal } from "@/components/ui/MotionPrimitives";
import PageHero from "@/components/ui/PageHero";

function DoctorMonogram({ name }: { name: string }) {
  const initials = name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-full w-full items-center justify-center bg-teal-50" aria-label={`Clinical monogram for ${name}`}>
      <div className="flex h-28 w-28 items-center justify-center rounded-full border border-teal-100 bg-white text-4xl font-bold text-[#0F766E] shadow-sm">
        {initials}
      </div>
    </div>
  );
}

export default function DoctorsPageClient() {
  const { DOCTORS: profiles } = useSite();
  const DOCTORS = useMemo(() => profiles.filter(d => d.showInDirectory), [profiles]);
  const [service, setService] = useState("");
  const { openModal } = useHmsModals();
  const [activeSpecialty, setActiveSpecialty] = useState("All Specialties");
  const [search, setSearch] = useState("");

  const specialties = useMemo(
    () => Array.from(new Set(DOCTORS.map((doctor) => doctor.title))),
    [DOCTORS],
  );

  const filteredDoctors = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return DOCTORS.filter((doctor) => {
      const matchesSpecialty =
        activeSpecialty === "All Specialties" || doctor.title === activeSpecialty;
      const matchesSearch =
        !normalizedSearch ||
        doctor.name.toLowerCase().includes(normalizedSearch) ||
        doctor.qualification.toLowerCase().includes(normalizedSearch) ||
        doctor.title.toLowerCase().replace("anaest", "anest").includes(normalizedSearch.replace("anaest", "anest")) ||
        doctor.highlights.some(text => text.toLowerCase().includes(normalizedSearch));
      return matchesSpecialty && matchesSearch && (!service || doctor.services[service as keyof typeof serviceLabels]);
    });
  }, [DOCTORS, activeSpecialty, search, service]);

  const resetFilters = () => {
    setActiveSpecialty("All Specialties");
    setSearch("");
    setService("");
  };

  return (
    <>
      <PageHero
        eyebrow="FATMA HOSPITAL CARE TEAM"
        title="Our Specialists &amp; Doctors Panel"
        subtitle="Seemanchal's First NABH Entry-Level Pre-Accredited Hospital"
        breadcrumbLabel="Doctors"
        variant="doctors"
      />

      <main className="bg-white">
        <section className="section-wrap section-compact" aria-labelledby="doctor-filter-heading">
          <div className="mb-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="doctor-filter-heading" className="text-sm font-bold text-[#0F172A]">
                Filter Doctors by Specialty
              </h2>
              <span className="shrink-0 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#0F766E]" aria-live="polite">
                Showing {filteredDoctors.length} of {DOCTORS.length} Doctors
              </span>
            </div>
            <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1" aria-label="Filter doctors by specialty">
                {["All Specialties", ...specialties].map((specialty) => (
                  <button
                    key={specialty}
                    type="button"
                    aria-pressed={activeSpecialty === specialty}
                    onClick={(event) => {
                      setActiveSpecialty(specialty);
                      event.currentTarget.scrollIntoView({
                        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                        inline: "center",
                        block: "nearest",
                      });
                    }}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      activeSpecialty === specialty
                        ? "border-[#0F766E] bg-[#0F766E] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-[#0F766E]"
                    }`}
                  >
                    {specialty}
                  </button>
                ))}
              </div>
              <select className="form-control w-full lg:max-w-48" aria-label="Filter by service" value={service} onChange={e => setService(e.target.value)}>
                <option value="">All service types</option>
                {Object.entries(serviceLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <label className="relative block w-full lg:w-[330px]">
                <span className="sr-only">Search doctors</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, specialty or qualification..."
                  className="search-control"
                />
              </label>
            </div>
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] px-5 py-14 text-center">
              <Stethoscope className="mx-auto text-[#0F766E]" size={30} />
              <h3 className="mt-3 text-lg font-bold text-[#0F172A]">No specialists found</h3>
              <p className="mt-2 text-sm text-slate-600">Try a different name, qualification or specialty.</p>
              <button type="button" onClick={resetFilters} className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0F766E] hover:border-[#0F766E]">
                <RotateCcw size={16} /> Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredDoctors.map((doctor, index) => (
                <Reveal key={doctor.id} delay={(index % 4) as 0 | 75 | 150 | 225} className="h-full">
                  <article id={doctor.id} className="scroll-mt-28 clinical-card group flex h-full flex-col overflow-hidden">
                    <div className="relative aspect-square overflow-hidden bg-slate-100 ring-1 ring-inset ring-slate-900/5">
                      {doctor.image ? (
                        <Image
                          unoptimized={doctor.image.startsWith("/api/portraits/")} src={doctor.image}
                          alt={`Portrait of ${doctor.name}`}
                          fill
                          sizes="(min-width: 1280px) 290px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                          className="object-contain object-center"
                        />
                      ) : (
                        <DoctorMonogram name={doctor.name} />
                      )}
                      {"role" in doctor && doctor.role && (
                        <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0F766E] shadow-sm">
                          {doctor.role}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-lg font-bold text-[#0F172A]">{doctor.name}</h3>
                      {doctor.qualification && <p className="mt-1 text-xs font-medium text-slate-600">{doctor.qualification}</p>}
                      <p className="mt-2 w-fit rounded-full border border-teal-600/15 bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0F766E]">{doctor.title}</p>
                      <p className="mt-3 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold leading-5 text-[#0F766E]">
                        {doctor.highlights[0]}
                      </p>
                      {Object.entries(doctor.services).map(([key, enabled]) => enabled && (
                        <span key={key} className="mt-2 text-xs font-semibold text-teal-800">{serviceLabels[key as keyof typeof serviceLabels]}</span>
                      ))}
                      <div className="mt-auto pt-4">
                        {(doctor.availability || doctor.schedule) && <div className="flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                          <Clock3 size={15} className="shrink-0 text-[#0F766E]" />
                          <span className="font-numeric">{doctor.availability || doctor.schedule}</span>
                        </div>}
                        {doctor.onlineBooking ? <button
                          type="button"
                          onClick={() => openModal("appointment", doctor.id)}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white transition-all duration-200 group-hover:bg-teal-700 active:scale-[0.98]"
                        >
                          <CalendarDays size={16} />
                          Book Appointment
                        </button> : <a className="btn-secondary mt-4 w-full" href="/contact">Contact the hospital</a>}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
