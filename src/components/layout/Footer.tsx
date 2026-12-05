"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Ambulance,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ExternalLink,
  Facebook,
  FlaskConical,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { departments, HOSPITAL_CONFIG } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

const socialLinks = [
  { name: "Facebook", icon: Facebook },
  { name: "Instagram", icon: Instagram },
  { name: "YouTube", icon: Youtube },
] satisfies { name: string; icon: LucideIcon }[];

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(HOSPITAL_CONFIG.address)}`;

export default function Footer() {
  const { openModal } = useHmsModals();
  const [expandedFooterSection, setExpandedFooterSection] = useState<"departments" | "patient" | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  const departmentsExpanded = isDesktop || expandedFooterSection === "departments";
  const patientExpanded = isDesktop || expandedFooterSection === "patient";

  return (
    <>
      <footer id="contact" className="border-t border-slate-200 bg-slate-50 text-slate-600">
        <div className="section-wrap pt-6 md:pt-12">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-teal-600/40 hover:shadow-sm sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-600">
                <Ambulance size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-slate-900">24/7 Emergency &amp; Ambulance</h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">Urgent care support, day and night.</p>
                <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-red-600 transition-colors hover:text-red-700">
                  <Phone size={15} aria-hidden="true" /> {HOSPITAL_CONFIG.emergencyDisplay}
                </a>
              </div>
            </article>
            <article className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-teal-600/40 hover:shadow-sm sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-slate-900">OPD &amp; Appointment Desk</h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">Find a specialist and request a visit.</p>
                <button type="button" onClick={() => openModal("appointment")} className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800">
                  Book Instant Slot <ArrowRight size={15} />
                </button>
              </div>
            </article>
            <article className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-teal-600/40 hover:shadow-sm sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-700">
                <FlaskConical size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-slate-900">Diagnostic &amp; Lab Reports</h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">Look up completed reports online.</p>
                <button type="button" onClick={() => openModal("reports")} className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800">
                  Download Online Reports <ArrowRight size={15} />
                </button>
              </div>
            </article>
          </div>

          <div className="mt-6 grid gap-6 border-t border-slate-200 py-8 md:mt-10 md:grid-cols-2 md:gap-10 md:py-12 lg:grid-cols-[1.25fr_1fr_1fr_1.25fr] lg:gap-8">
            <div>
              <Link href="/" aria-label="Fatma Hospital home" className="inline-flex items-center gap-3">
                <BrandEmblem />
                <span className="text-[9px] font-semibold tracking-[.17em] text-teal-700">
                  MULTI-SPECIALITY &amp; HMS
                </span>
              </Link>
              <p className="mt-5 max-w-xs text-sm leading-6 text-slate-600">
                {HOSPITAL_CONFIG.tagline} in Purnea, Bihar — delivered with clinical care and a human touch.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {HOSPITAL_CONFIG.trustBadges.map((badge) => (
                  <span key={badge} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                    {badge}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex gap-2">
                {socialLinks.map(({ name, icon: Icon }) => (
                  <a
                    key={name}
                    href="/contact"
                    aria-label={name}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-teal-600 hover:bg-teal-700 hover:text-white"
                  >
                    <Icon size={16} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="border-b border-slate-200 pb-4 md:border-0 md:pb-0">
              <button
                type="button"
                aria-expanded={departmentsExpanded}
                aria-controls="footer-departments"
                onClick={() => setExpandedFooterSection(expandedFooterSection === "departments" ? null : "departments")}
                className="flex w-full items-center justify-between text-left md:hidden"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900">Centres of Excellence</span>
                <ChevronDown size={17} className={`text-slate-500 transition-transform duration-200 ${departmentsExpanded ? "rotate-180" : ""}`} />
              </button>
              <h2 className="hidden text-xs font-bold uppercase tracking-wider text-slate-900 md:block">Centres of Excellence</h2>
              <div
                id="footer-departments"
                aria-hidden={!departmentsExpanded}
                inert={!departmentsExpanded}
                className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out md:grid-rows-[1fr] md:opacity-100 ${departmentsExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="overflow-hidden">
                  <ul className="mt-4 space-y-3 md:mt-5">
                    {departments.map((department) => (
                      <li key={department.id}>
                        <Link href="#centres" className="group inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700">
                          <ArrowRight size={13} className="shrink-0 translate-x-0 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" aria-hidden="true" />
                          <span>{department.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="border-b border-slate-200 pb-4 md:border-0 md:pb-0">
              <button
                type="button"
                aria-expanded={patientExpanded}
                aria-controls="footer-patient"
                onClick={() => setExpandedFooterSection(expandedFooterSection === "patient" ? null : "patient")}
                className="flex w-full items-center justify-between text-left md:hidden"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900">Patient &amp; Fatma-HMS</span>
                <ChevronDown size={17} className={`text-slate-500 transition-transform duration-200 ${patientExpanded ? "rotate-180" : ""}`} />
              </button>
              <h2 className="hidden text-xs font-bold uppercase tracking-wider text-slate-900 md:block">Patient &amp; Fatma-HMS</h2>
              <div
                id="footer-patient"
                aria-hidden={!patientExpanded}
                inert={!patientExpanded}
                className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out md:grid-rows-[1fr] md:opacity-100 ${patientExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="overflow-hidden">
                  <ul className="mt-4 space-y-3 text-sm md:mt-5">
                    <li><Link href="/doctors" className="text-sm text-slate-600 transition-colors hover:text-teal-700">Doctors Directory</Link></li>
                    <li><Link href="/#health-packages" className="text-sm text-slate-600 transition-colors hover:text-teal-700">Health Packages</Link></li>
                    <li><button type="button" onClick={() => openModal("admission")} className="text-sm text-slate-600 transition-colors hover:text-teal-700">Admission Enquiry</button></li>
                    <li><Link href="#testimonials" className="text-sm text-slate-600 transition-colors hover:text-teal-700">Patient Testimonials</Link></li>
                    <li><Link href="#faq" className="text-sm text-slate-600 transition-colors hover:text-teal-700">FAQs</Link></li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => openModal("staff")}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2.5 text-sm font-medium text-teal-800 transition-colors hover:border-teal-700 hover:bg-teal-700 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 md:mt-6"
                  >
                    Fatma-HMS Staff Login <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Visit &amp; OPD Schedule</h2>
              <div className="mt-5 flex items-start gap-3">
                <MapPin size={17} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                <div>
                  <p className="text-sm leading-6 text-slate-600">{HOSPITAL_CONFIG.address}</p>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800">
                    Open in Google Maps <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
              </div>
              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">OPD Timings</p>
                <p className="mt-2 text-xs font-semibold text-slate-800">Mon – Sat: 9:00 AM – 8:00 PM</p>
                <p className="mt-1 text-xs text-slate-600">Sunday: Emergency &amp; IPD Only</p>
              </div>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Open Fatma Hospital location in Google Maps" className="group relative mt-4 flex h-28 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <span aria-hidden="true" className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
                <span className="absolute left-[49%] top-[25%] flex h-9 w-9 items-center justify-center rounded-full border border-teal-100 bg-teal-50 text-teal-700 shadow-sm transition group-hover:-translate-y-1">
                  <MapPin size={17} aria-hidden="true" />
                </span>
                <span className="relative mt-auto flex w-full items-center justify-between border-t border-slate-200 bg-white/95 px-3 py-2.5 pr-16">
                  <span className="text-xs font-semibold text-slate-900">Fatma Hospital · Purnea</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">Open map <ExternalLink size={11} aria-hidden="true" /></span>
                </span>
              </a>
            </div>
          </div>

          <div className="pointer-events-none relative left-1/2 mt-8 flex w-screen -translate-x-1/2 justify-center overflow-hidden pt-2 select-none">
            <p
              aria-hidden="true"
              className="w-max shrink-0 origin-center scale-x-[0.86] whitespace-nowrap bg-gradient-to-b from-slate-900/[0.075] via-slate-900/[0.03] to-transparent bg-clip-text text-center text-[2.35rem] font-extrabold leading-none tracking-[0.08em] text-transparent sm:scale-x-[0.88] sm:text-[4.25rem] md:text-[5.5rem] lg:scale-x-[0.9] lg:text-[7.25rem] xl:scale-x-100"
            >
              FATMA HOSPITAL
            </p>
          </div>
        </div>
        <div className="bg-teal-900 text-xs text-teal-100/90">
          <div className="section-wrap flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Fatma Hospital. All rights reserved.</p>
            <div className="flex gap-5">
              <a href={`mailto:${HOSPITAL_CONFIG.email}?subject=Privacy%20enquiry`} className="transition-colors hover:text-white">Privacy Policy</a>
              <a href={`mailto:${HOSPITAL_CONFIG.email}?subject=Terms%20of%20use%20enquiry`} className="transition-colors hover:text-white">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>

      <div className="fixed bottom-5 right-4 z-40 hidden flex-col gap-3 md:flex sm:bottom-7 sm:right-7">
        <a
          href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Fatma Hospital on WhatsApp"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">WhatsApp helpdesk</span>
          <MessageCircle size={21} aria-hidden="true" />
        </a>
        <a
          href={`tel:${HOSPITAL_CONFIG.phone}`}
          aria-label="Call Fatma Hospital"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">Call hospital</span>
          <Phone size={20} aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
