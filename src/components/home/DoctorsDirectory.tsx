"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { ArrowRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, Stethoscope } from "lucide-react";
import { useSite } from "@/lib/site-context";
import type { Doctor } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

function DoctorMonogram({ name }: { name: string }) {
  const initials = name.replace(/^Dr\.\s*/, "").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex h-full w-full items-center justify-center bg-teal-50" aria-label={`Clinical monogram for ${name}`}>
      <span className="flex h-24 w-24 items-center justify-center rounded-full border border-teal-100 bg-white text-3xl font-bold text-[#0F766E] shadow-sm">{initials}</span>
    </div>
  );
}

function DoctorCard({ doctor }: { doctor: Doctor }) {
  const { openModal } = useHmsModals();
  return (
    <article aria-labelledby={doctor.id} className="clinical-card group flex min-w-0 snap-start flex-col overflow-hidden">
      <div className="relative mx-auto aspect-square w-full max-w-64 shrink-0 overflow-hidden rounded-t-2xl bg-slate-100">
        {doctor.image ? (
          <Image
            unoptimized={doctor.image.startsWith("/api/portraits/")} src={doctor.image}
            alt={`Portrait of ${doctor.name}`}
            fill
            sizes="(max-width: 328px) calc(100vw - 72px), 256px"
            className="object-contain object-center"
          />
        ) : (
          <DoctorMonogram name={doctor.name} />
        )}
        {doctor.role && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-700 shadow-sm">
            {doctor.role}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 id={doctor.id} className="font-display text-lg font-bold leading-6 text-slate-900">{doctor.name}</h3>
        <p className="mt-1 text-sm font-semibold leading-5 text-brand-700">{doctor.title}</p>
        {doctor.qualification && <p className="mt-1 text-xs leading-[1.125rem] text-slate-600">{doctor.qualification}</p>}
        <p className="mb-3 mt-2 text-[13px] leading-[1.125rem] text-slate-600">{doctor.highlights.join(" · ")}</p>
        {(doctor.availability || doctor.schedule) && <div className="mt-auto flex min-h-12 items-center gap-2 border-t border-slate-100 pt-3 text-xs leading-[1.125rem] text-slate-600">
          <Clock3 size={15} className="shrink-0 text-brand-700" aria-hidden="true" />
          <span className="font-numeric">{doctor.availability || doctor.schedule}</span>
        </div>}
        {doctor.onlineBooking ? <button
          type="button"
          aria-label={`Book appointment with ${doctor.name}`}
          onClick={() => openModal("appointment", doctor.id)}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-teal-700 px-2 py-2 text-sm font-bold text-teal-800 transition-colors group-hover:bg-brand-700 group-hover:text-white focus-visible:bg-brand-700 focus-visible:text-white active:bg-brand-800"
        >
          <CalendarDays size={16} aria-hidden="true" /> Book appointment
        </button> : <a className="btn-secondary mt-auto w-full" href="/contact">Contact the hospital</a>}
      </div>
    </article>
  );
}

function visibleRange(track: HTMLElement) {
  const first = track.firstElementChild;
  if (!first) return { start: 0, count: 0 };
  const gap = parseFloat(getComputedStyle(track).columnGap);
  const step = first.getBoundingClientRect().width + gap;
  // Count whole cards only, excluding the sliver of the next mobile card.
  const count = Math.max(1, Math.floor((track.clientWidth + gap + 1) / step));
  const start = Math.min(Math.round(track.scrollLeft / step), Math.max(0, track.childElementCount - count));
  return { start, count };
}

const arrowStyle = "grid h-11 w-11 place-items-center rounded-full border border-slate-300 bg-white text-brand-700 transition-colors enabled:hover:border-brand-700 enabled:hover:bg-brand-700 enabled:hover:text-white disabled:opacity-40";

export default function DoctorsDirectory() {
  const { departments, DOCTORS: profiles } = useSite();
  const DOCTORS = profiles.filter(d => d.showOnHomepage);
  const [activeDepartment, setActiveDepartment] = useState("all");
  const doctors = activeDepartment === "all" ? DOCTORS : DOCTORS.filter((doctor) => doctor.departmentId === activeDepartment);
  const trackRef = useRef<HTMLDivElement>(null);
  const [{ start, count }, setRange] = useState({ start: 0, count: 0 });
  const end = Math.min(start + count, doctors.length);

  useEffect(() => {
    const track = trackRef.current!;
    const update = () => {
      const range = visibleRange(track);
      setRange(previous => previous.start === range.start && previous.count === range.count ? previous : range);
    };
    track.scrollLeft = 0;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [activeDepartment]);

  function moveTo(index: number) {
    const track = trackRef.current!;
    const card = track.children[index] as HTMLElement | undefined;
    if (!card) return;
    track.scrollTo({
      left: card.offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const track = event.currentTarget;
    const focused = (event.target as HTMLElement).closest("article");
    const index = focused ? Array.from(track.children).indexOf(focused) : start;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index - 1; break;
      case "ArrowRight": next = index + 1; break;
      case "Home": next = 0; break;
      case "End": next = doctors.length - 1; break;
      default: return;
    }
    event.preventDefault();
    if (focused) track.children[next]?.querySelector("button")?.focus({ preventScroll: true });
    moveTo(next);
  }

  return (
    <section id="doctors" aria-labelledby="doctors-heading" aria-roledescription="carousel" className="bg-white section-compact">
      {/* Leave room for the fixed contact buttons until the outer page gutter can contain them. */}
      <div className="section-wrap md:pr-[clamp(1.5rem,calc(46rem_-_50vw),6rem)]">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-2">
          <p className="eyebrow max-[360px]:!text-[10px] max-[360px]:!tracking-widest">Meet your care team</p>
          <h2 id="doctors-heading" className="section-title col-span-2 sm:col-span-1 sm:col-start-1 sm:row-start-2">
            Find the right <span className="text-brand-700">specialist</span>
          </h2>
          <a href="/doctors" className="col-start-2 row-start-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl text-[13px] font-bold text-brand-700 transition-colors hover:text-brand-800 sm:row-span-2 sm:gap-2 sm:bg-brand-50 sm:px-4 sm:text-sm sm:hover:bg-brand-100">
            View All Doctors <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">Experienced doctors who take the time to understand what matters to you.</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <label className="relative min-w-0 flex-1 sm:max-w-sm">
            <span className="sr-only">Filter doctors by specialty</span>
            <Stethoscope size={18} className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 text-brand-700 min-[390px]:block" aria-hidden="true" />
            <select
              value={activeDepartment}
              onChange={event => setActiveDepartment(event.target.value)}
              className="min-h-11 w-full appearance-none truncate rounded-xl border border-slate-200 bg-white pl-2 pr-7 text-[13px] font-semibold text-slate-700 transition-colors hover:border-teal-400 min-[390px]:pl-10 sm:text-sm"
            >
              <option value="all">All specialists</option>
              {departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select>
            <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-brand-700" />
          </label>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <p role="status" className="font-numeric text-xs font-medium text-slate-600 sm:text-sm">
              {end > 0 && <>{start + 1}{end > start + 1 && `–${end}`} of </>}
              {doctors.length}<span className="max-sm:sr-only"> {doctors.length === 1 ? "doctor" : "doctors"}</span>
            </p>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous doctor" aria-controls="doctor-track" className={arrowStyle} disabled={start === 0} onClick={() => moveTo(start - 1)}>
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next doctor" aria-controls="doctor-track" className={arrowStyle} disabled={end >= doctors.length || !count} onClick={() => moveTo(start + 1)}>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div
          ref={trackRef}
          id="doctor-track"
          role="group"
          aria-label="Doctor cards. Use the left and right arrow keys to browse."
          tabIndex={doctors.length > count ? 0 : -1}
          onKeyDown={navigate}
          className={`no-scrollbar relative mt-1 grid snap-x snap-mandatory grid-flow-col gap-4 overflow-x-auto overscroll-x-contain pb-4 pt-3 sm:auto-cols-[calc((100%_-_1rem)/2)] lg:auto-cols-[calc((100%_-_2rem)/3)] min-[1376px]:auto-cols-[calc((100%_-_3rem)/4)] ${doctors.length === 1 ? "auto-cols-[100%]" : "auto-cols-[calc(100%_-_2.25rem)]"}`}
        >
          {doctors.map(doctor => <DoctorCard key={doctor.id} doctor={doctor} />)}
        </div>
        {!doctors.length && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No doctors are listed for this specialty.
            <button className="ml-2 font-bold text-brand-700 underline" type="button" onClick={() => setActiveDepartment("all")}>Show all specialists</button>
          </div>
        )}
      </div>
    </section>
  );
}
