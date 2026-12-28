"use client";
import { useWhatsApp } from "@/lib/useWhatsApp";
import { useHindi } from "@/lib/useHindi";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  CalendarDays,
  ChevronRight,
  Clock,
  ExternalLink,
  Facebook,
  GraduationCap,
  Instagram,
  Linkedin,
  MapPin,
  MessageCircle,
  Phone,
  HeartPulse,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { EmergencyButton } from "@/components/modals/EmergencyForm";
import { departmentIcons } from "@/components/ui/departmentIcons";
import { useSite } from "@/lib/site-context";
import { centreHref } from "@/lib/centreHref";
import { useHmsModals } from "@/components/modals/HmsModals";

const socialLinks = [
  { name: "Facebook", field: "facebookUrl", icon: Facebook },
  { name: "Instagram", field: "instagramUrl", icon: Instagram },
  { name: "YouTube", field: "youtubeUrl", icon: Youtube },
  { name: "LinkedIn", field: "linkedinUrl", icon: Linkedin },
] as const;

function SocialIcons({ bottom = false }: { bottom?: boolean }) {
  const { HOSPITAL_CONFIG } = useSite();
  return socialLinks.map(({ name, field, icon: Icon }) => {
    const href = HOSPITAL_CONFIG[field];
    const style = bottom
      ? "h-7 w-7 bg-white text-[#0B3B3C] hover:bg-teal-50"
      : "h-8 w-8 bg-teal-700 text-white hover:bg-teal-800";
    const className = `relative flex items-center justify-center rounded-full transition ${style}`;
    const icon = <Icon size={bottom ? 14 : 15} aria-hidden="true" />;
    return href ? (
      <a key={field} href={href} target="_blank" rel="noopener noreferrer"
        aria-label={`${name} (opens in a new tab)`}
        className={`${className} after:absolute after:size-11 sm:after:size-9 after:rounded-full`}>
        {icon}
      </a>
    ) : (
      <span key={field} role="img" aria-label={`${name} channel pending`} className={className}>{icon}</span>
    );
  });
}

function FooterGroup({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="max-sm:border-b max-sm:border-slate-200">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
        <span className="hidden sm:inline">{title}</span>
        <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}
          className="flex min-h-12 w-full items-center justify-between uppercase tracking-wider sm:hidden">
          {title}<ChevronRight size={18} aria-hidden className={expanded ? "rotate-90 text-teal-700" : "text-teal-700"} />
        </button>
      </h2>
      <div id={id} className={`${expanded ? "block" : "hidden"} sm:block max-sm:pb-3 max-sm:[&_ul]:mt-0 max-sm:[&_li]:mt-0 max-sm:[&_a]:min-h-11 max-sm:[&_a]:items-center max-sm:[&_button]:min-h-11`}>
        {children}
      </div>
    </div>
  );
}

const trustPills = [
  { label: "NABH (Entry Level) Pre-Accredited", icon: BadgeCheck },
  { label: "24/7 Trauma & Emergency", icon: Clock },
  { label: "ICU & Level-2 NICU", icon: BedDouble },
  { label: "Cashless Insurance & TPA", icon: ShieldCheck },
] satisfies { label: string; icon: LucideIcon }[];



export default function Footer({ showIvf, showCampaign, showPackages }: { showIvf: boolean; showCampaign: boolean; showPackages: boolean }) {
  const { centreListings, HOSPITAL_CONFIG } = useSite();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(HOSPITAL_CONFIG.address)}`;
  const { openModal, openPartnerEnquiry } = useHmsModals();
  const whatsappUrl = useWhatsApp();
  const [hi] = useHindi();

  return (
    <>
      <footer id="contact" className="relative isolate overflow-hidden bg-[#F7FAFA] border-t border-slate-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-12 z-0 h-44 overflow-hidden sm:h-72 lg:h-80"
        >
          <Image fill sizes="100vw" quality={55}
            src="/images/Fatma_Hospital.webp"
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-bottom opacity-55"
          />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#F7FAFA] via-[#F7FAFA]/85 to-transparent" />
        </div>

        <div className="section-wrap relative z-10 pt-6">
          <div className={`grid gap-3 sm:grid-cols-2 ${showPackages ? "lg:grid-cols-3" : ""}`}>
            <EmergencyButton className="w-full" />
            <button
              type="button"
              onClick={() => openModal("appointment", undefined, undefined, "footer")}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-center font-bold text-white hover:bg-teal-800"
            >
              <CalendarDays size={18} aria-hidden="true" />
              Book Appointment
            </button>
            {showPackages && (
              <Link
                prefetch={false}
                href="/#health-packages"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-3 text-center font-bold text-teal-800 transition hover:bg-teal-50"
              >
                <HeartPulse size={18} aria-hidden="true" />
                Health Packages
              </Link>
            )}
          </div>
        </div>

        <div className="section-wrap relative z-10 grid grid-cols-1 gap-2 pt-5 pb-28 sm:pt-8 sm:grid-cols-2 sm:gap-10 sm:pb-56 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr] lg:gap-8 lg:pb-64">
          <div>
            <Link prefetch={false} href="/" aria-label="Fatma Hospital home" className="inline-flex items-center gap-3">
              <BrandEmblem />
              <span className="border-l border-slate-300 pl-3 text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                MULTI-SPECIALITY &amp; HMS
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600">
              A Complete Multispeciality Hospital with Trauma Centre in Purnea, Bihar — delivered with clinical care and a human touch.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {trustPills.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white">
                    <Icon size={12} aria-hidden="true" />
                  </span>
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-5 flex gap-3 sm:gap-2">
              <SocialIcons />
            </div>
          </div>

          <FooterGroup title="Centres of Excellence" id="footer-centres">
            <ul className="mt-4 space-y-2">
              {centreListings.map((department) => {
                const DepartmentIcon = departmentIcons[department.icon];
                return (
                  <li key={department.id}>
                    <a href={centreHref(department.id)} className="inline-flex items-start gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700">
                      <DepartmentIcon size={14} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                      <span>{department.name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </FooterGroup>

          <FooterGroup title="Quick Links" id="footer-quick">
            <ul className="mt-4 space-y-2">
              <li><Link prefetch={false} href="/about/leadership" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Our Leadership</Link></li>
              <li><Link prefetch={false} href="/announcements" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Announcements</Link></li>
              <li><Link prefetch={false} href="/doctors" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Doctors Directory</Link></li>
              {showIvf && <li><Link prefetch={false} href="/ivf" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />IVF &amp; Fertility Care</Link></li>}
              {showCampaign && <li><Link prefetch={false} href="/ayushman-bharat" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Ayushman Bharat</Link></li>}
              <li><Link prefetch={false} href="/gallery" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Gallery</Link></li>
              <li><Link prefetch={false} href="/careers" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Careers</Link></li>
              <li><Link prefetch={false} href="/blogs" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Health Blog</Link></li>
              <li><button type="button" onClick={() => openModal("admission")} className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Admission Enquiry</button></li>
              <li><Link prefetch={false} href="/#testimonials" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Patient Testimonials</Link></li>
              <li><Link prefetch={false} href="/#faq" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />FAQs</Link></li>
            </ul>
            <div className="mt-5 flex flex-col items-start gap-2.5">
              <button
                type="button"
                onClick={openPartnerEnquiry}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-teal-700/35 bg-white px-4 py-2 text-xs font-semibold text-teal-800 shadow-sm transition hover:border-teal-700 hover:bg-teal-50"
              >
                <GraduationCap size={14} className="shrink-0 text-teal-700" aria-hidden="true" />
                Partner With Us (Colleges)
              </button>
              <Link prefetch={false} href="/staff"
                className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
              >
                Fatma-HMS Staff Login <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </FooterGroup>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Visit &amp; OPD Schedule</h2>
            <div className="mt-4 flex items-start gap-2.5 text-sm text-slate-600">
              <MapPin size={16} className="mt-0.5 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <p className="leading-6">{HOSPITAL_CONFIG.address}</p>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex max-sm:min-h-11 items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800">
                  Open in Google Maps <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="sm:mt-4 rounded-xl border border-teal-200/70 bg-[#EEF6F6]/90 p-3.5">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">
                <Clock size={14} className="text-teal-600" aria-hidden="true" /> OPD Timings
              </p>
              <p className="mt-2 text-xs font-bold leading-5 text-slate-800">{HOSPITAL_CONFIG.opdTimings}</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">{HOSPITAL_CONFIG.opdScheduleNote}</p>
            </div>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Open Fatma Hospital location in Google Maps" className="group relative mt-4 hidden sm:flex h-28 overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 shadow-sm">
              <span aria-hidden="true" className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
              <span className="absolute left-1/2 top-[25%] flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-teal-100 bg-teal-50 text-teal-700 shadow-sm transition group-hover:-translate-y-1">
                <MapPin size={17} aria-hidden="true" />
              </span>
              <span className="relative mt-auto flex w-full items-center justify-between border-t border-slate-200 bg-white/95 px-3 py-2.5">
                <span className="text-xs font-semibold text-slate-900">Fatma Hospital - Purnea</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">Open map <ExternalLink size={12} aria-hidden="true" /></span>
              </span>
            </a>
          </div>
        </div>

        <div className="relative z-20 bg-[#0B3B3C] text-white">
          <nav lang={hi ? "hi" : "en"} aria-label={hi ? "वेबसाइट की नीतियाँ" : "Website policies"}
            className="section-wrap flex flex-wrap justify-center gap-x-6 border-b border-white/20 text-sm font-medium [&_a]:py-3 hover:[&_a]:underline">
            <Link prefetch={false} href="/privacy-policy">{hi ? "गोपनीयता नीति" : "Privacy Policy"}</Link>
            <Link prefetch={false} href="/terms-and-conditions">{hi ? "नियम और शर्तें" : "Terms and Conditions"}</Link>
            <Link prefetch={false} href="/data-deletion">{hi ? "डेटा हटाने का अनुरोध" : "Data Deletion"}</Link>
          </nav>
          <div className="section-wrap flex flex-col items-center justify-between gap-3 py-3.5 text-xs sm:flex-row">
            <p>© 2026 Fatma Hospital. All Rights Reserved.</p>
            <p className="font-medium italic tracking-wide text-white/95">Compassion&nbsp; | &nbsp;Care&nbsp; | &nbsp;Excellence</p>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-2">
              <span className="mr-1">Follow Us:</span>
              <SocialIcons bottom />
            </div>
          </div>
        </div>
      </footer>

      <div
        role="group"
        aria-label="Quick contact"
        className="quick-contact fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-[calc(env(safe-area-inset-right)+1rem)] z-40 flex flex-col items-end gap-3 sm:bottom-[calc(env(safe-area-inset-bottom)+1.75rem)] sm:right-[calc(env(safe-area-inset-right)+1.75rem)]"
      >
        <EmergencyButton compact circle />
        {whatsappUrl && <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Fatma Hospital on WhatsApp"
          className="group relative flex items-center justify-center rounded-full bg-teal-700 text-white shadow-lg transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">WhatsApp helpdesk</span>
          <MessageCircle size={21} aria-hidden="true" />
        </a>}
        {HOSPITAL_CONFIG.phone && <a
          href={`tel:${HOSPITAL_CONFIG.phone}`}
          aria-label="Call Fatma Hospital"
          className="group relative flex items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">Call hospital</span>
          <Phone size={20} aria-hidden="true" />
        </a>}
      </div>
    </>
  );
}
