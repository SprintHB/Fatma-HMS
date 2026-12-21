"use client";
import { selectChatTopic } from "@/lib/useWhatsApp";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, X } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { centreHref } from "@/lib/centreHref";
import { useHmsModals } from "@/components/modals/HmsModals";
import DepartmentBanner from "@/components/ui/DepartmentBanner";
import { departmentIcons } from "@/components/ui/departmentIcons";

function revealCard(track: HTMLElement, index: number) {
  const card = track.children[index] as HTMLElement;
  const left = card.offsetLeft;
  const right = left + card.offsetWidth;
  if (left < track.scrollLeft - 1) track.scrollLeft = left;
  else if (right > track.scrollLeft + track.clientWidth + 1) {
    track.scrollLeft = right - track.clientWidth;
  }
}

function SpecialtyCarousel({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const { centreListings } = useSite();
  const trackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const track = trackRef.current!;
    function updateEdges() {
      setAtStart(track.scrollLeft <= 1);
      setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 1);
    }
    function resize() {
      revealCard(track, selected);
      updateEdges();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    track.addEventListener("scroll", updateEdges);
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateEdges);
    };
  }, [selected]);

  function choose(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    // Keep the controls in view when switching tabs, while retaining shareable links.
    event.preventDefault();
    if (window.location.hash !== event.currentTarget.hash) {
      window.history.pushState(null, "", event.currentTarget.hash);
    }
    onSelect(index);
    selectChatTopic({ specialityId: centreListings[index].id });
    revealCard(trackRef.current!, index);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
      (trackRef.current!.children[index] as HTMLElement).focus({ preventScroll: true });
    }
  }

  function page(direction: number) {
    const track = trackRef.current!;
    const step = (track.children[1] as HTMLElement).offsetLeft;
    const count = Math.round(track.clientWidth / step);
    track.scrollBy({
      left: direction * count * step,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  function handleKey(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    const last = centreListings.length - 1;
    let next = index;
    switch (event.key) {
      case "ArrowLeft": next = index === 0 ? last : index - 1; break;
      case "ArrowRight": next = index === last ? 0 : index + 1; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      case " ": break;
      default: return;
    }
    event.preventDefault();
    const tab = trackRef.current!.children[next] as HTMLAnchorElement;
    tab.focus({ preventScroll: true });
    tab.click();
  }

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Specialist care, connected</p>
          <h2 className="section-title" id="centres-heading">Centres of <span className="text-brand-700">excellence</span></h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">Find trusted expertise across the services that matter most to you and your family.</p>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 lg:gap-5">
          <button type="button" aria-haspopup="dialog" onClick={() => dialogRef.current?.showModal()}
            className="inline-flex min-h-11 items-center gap-2 text-left text-[13px] font-bold text-brand-700 hover:underline sm:text-sm">
            <LayoutGrid size={17} className="hidden min-[360px]:block" aria-hidden="true" />
            Explore All {centreListings.length} Specialties
          </button>
          <div className="flex gap-2">
            <button type="button" className="centre-arrow" aria-label="Previous specialties" aria-controls="centre-track" disabled={atStart} onClick={() => page(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" className="centre-arrow" aria-label="Next specialties" aria-controls="centre-track" disabled={atEnd} onClick={() => page(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <dialog ref={dialogRef} aria-labelledby="centre-directory-title" className="m-auto max-h-[85dvh] w-[92vw] max-w-3xl rounded-2xl bg-white p-4 text-slate-900 shadow-xl backdrop:bg-slate-900/50 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 id="centre-directory-title" className="font-display text-xl font-bold">All {centreListings.length} Specialties</h3>
          <button type="button" className="centre-arrow" aria-label="Close specialty list" onClick={() => dialogRef.current?.close()}><X size={18} /></button>
        </div>
        <div className="grid gap-1 sm:grid-cols-2">
          {centreListings.map(({ id, name, icon }, index) => {
            const Icon = departmentIcons[icon];
            return (
              <a key={id} href={centreHref(id)} aria-current={selected === index ? "true" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50 aria-[current=true]:bg-brand-50"
                onClick={(event) => choose(event, index)}>
                <Icon size={19} className="shrink-0 text-brand-700" aria-hidden="true" />{name}
              </a>
            );
          })}
        </div>
      </dialog>
      <div className="relative mt-2 lg:mt-4">
        {centreListings.map(({ id }, index) => (
          <span key={id} id={`centre-${id}`} tabIndex={-1}
            className="absolute inset-x-0 top-0 h-px scroll-mt-16 outline-none"
            onFocus={() => revealCard(trackRef.current!, index)} />
        ))}
        <div ref={trackRef} id="centre-track" className="centre-track no-scrollbar" role="tablist" aria-label="Centres of excellence">
          {centreListings.map(({ id, name, icon }, index) => {
            const Icon = departmentIcons[icon];
            return (
              <a key={id} id={`tab-${id}`} href={centreHref(id)} role="tab"
                aria-selected={index === selected} tabIndex={index === selected ? 0 : -1}
                aria-controls="department-panel" onKeyDown={(event) => handleKey(event, index)}
                onClick={(event) => choose(event, index)}
                className="clinical-card text-center text-[13px] font-semibold leading-[1.125rem] text-slate-700 hover:text-brand-700">
                <span className="centre-icon"><Icon size={20} aria-hidden="true" /></span>
                <span className="text-balance">{name}</span>
              </a>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function CentresOfExcellence() {
  const { centreListings, hospitalImages } = useSite();
  const [selected, setSelected] = useState(0);
  const { openModal } = useHmsModals();
  const active = centreListings[selected];
  const ActiveIcon = departmentIcons[active.icon];

  useEffect(() => {
    function selectFromHash() {
      const index = centreListings.findIndex(({ id }) => centreHref(id) === "/" + window.location.hash);
      if (index >= 0) setSelected(index);
    }
    selectFromHash();
    window.addEventListener("hashchange", selectFromHash);
    return () => window.removeEventListener("hashchange", selectFromHash);
  }, [centreListings]);

  return (
    <section id="centres" aria-labelledby="centres-heading" aria-roledescription="carousel" className="bg-slate-50 section-compact">
      <div className="section-wrap">
        <SpecialtyCarousel selected={selected} onSelect={setSelected} />
        <article role="tabpanel" tabIndex={0} id="department-panel" aria-labelledby={`tab-${active.id}`}
          className="mt-2 grid items-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-[45%_1fr] xl:grid-cols-[52%_1fr]">
          <div className="aspect-video w-full md:max-xl:overflow-hidden md:max-xl:rounded-r-xl">
            <DepartmentBanner key={active.id} src={active.image} alt={active.imageAlt ?? `${active.name} at Fatma Hospital`} variant="feature"
              fallback={<div role="img" aria-label="Clinical consultation at Fatma Hospital" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${hospitalImages.consultation}')` }} />}>
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                <ActiveIcon size={16} className="text-brand-700" /> {active.shortName}
              </span>
            </DepartmentBanner>
          </div>
          <div className="p-4 sm:p-5 xl:px-7">
            <p className="eyebrow">Expertise you can trust</p>
            {/* Sharing one grid cell reserves the tallest copy at each width without loading hidden images. */}
            <div className="mt-2 grid">
              {centreListings.map((item, index) => (
                <div key={item.id} aria-hidden={index !== selected} className="col-start-1 row-start-1 aria-hidden:invisible">
                  <h3 className="font-display text-xl font-bold leading-tight text-slate-900 lg:text-2xl">{item.name}</h3>
                  <p className="mt-2 text-sm leading-[1.375rem] text-slate-600">{item.description}</p>
                  <ul className="mt-3 grid gap-1 text-sm leading-5 text-slate-700">
                    {item.procedures.map((procedure) => (
                      <li key={procedure} className="flex gap-2.5"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />{procedure}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="centre-actions mt-4 flex flex-wrap gap-2">
              {!active.enquiryOnly ? (
                <button type="button" onClick={() => openModal("appointment",undefined,active.id)} className="btn-primary">Book a consultation <ArrowRight size={16} /></button>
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
