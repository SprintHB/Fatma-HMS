"use client";
import DoctorAchievements, { type DoctorAward } from "./DoctorAchievements";
import { medicalTeams } from "@/lib/doctorServices";

import { useMemo, useState } from "react";
import Image from "next/image";
import { CalendarDays, RotateCcw, Search, Stethoscope } from "lucide-react";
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

export default function DoctorsPageClient({awards=[]}:{awards?:DoctorAward[]}) {
  const { DOCTORS: profiles } = useSite();
  const DOCTORS = useMemo(() => profiles.filter(d => d.showInDirectory), [profiles]);
  const [failed, setFailed] = useState<string[]>([]);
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
        (doctor.medicalTeam === "resident" && "rmo".includes(normalizedSearch)) ||
        (doctor.medicalTeam === "intensivist" && "critical care".includes(normalizedSearch));
      return matchesSpecialty && matchesSearch;
    });
  }, [DOCTORS, activeSpecialty, search]);

  const resetFilters = () => {
    setActiveSpecialty("All Specialties");
    setSearch("");
  };

  return (
    <>
      <PageHero
        eyebrow="FATMA HOSPITAL CARE TEAM"
        title="Our Medical Team"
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
              <h3 className="mt-3 text-lg font-bold text-[#0F172A]">No doctors found</h3>
              <p className="mt-2 text-sm text-slate-600">Try a different name, qualification or specialty.</p>
              <button type="button" onClick={resetFilters} className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0F766E] hover:border-[#0F766E]">
                <RotateCcw size={16} /> Reset Filters
              </button>
            </div>
          ) : (
            Object.entries(medicalTeams).map(([group, heading]) => {
              const members = filteredDoctors.filter(d => d.medicalTeam === group);
              if (!members.length) return null;
              return (
                <section key={group} aria-labelledby={group} className="mt-8 first:mt-0">
                  <h2 id={group} className="mb-4 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{heading}</h2>
                  <div className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {members.map((doctor, index) => (
                      <Reveal key={doctor.id} delay={(index % 4) as 0 | 75 | 150 | 225} className="h-full">
                        <article id={doctor.id} className="scroll-mt-28 clinical-card group flex h-full flex-col overflow-hidden">
                          <div className="relative aspect-square overflow-hidden bg-slate-100 ring-1 ring-inset ring-slate-900/5">
                            {doctor.image && !failed.includes(doctor.image) ? (
                              <Image onError={() => setFailed(list => [...list, doctor.image || ""])}
                                unoptimized={doctor.image.startsWith("/api/")} src={doctor.image}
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
                            <DoctorAchievements awards={awards} doctorId={doctor.id}/>
                            <div className="mt-auto">
                              {doctor.onlineBooking ? <button
                                type="button"
                                onClick={() => openModal("appointment", doctor.id)}
                                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-bold text-white transition-all duration-200 group-hover:bg-teal-700 active:scale-[0.98]"
                              >
                                <CalendarDays size={16} />
                                Book Appointment
                              </button> : <a className="btn-secondary mt-4 w-full" href="/contact">Contact Hospital</a>}
                            </div>
                          </div>
                        </article>
                      </Reveal>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </section>
      </main>
    </>
  );
}
