"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  ChevronRight,
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  Linkedin,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { departmentIcons } from "@/components/ui/departmentIcons";
import { useSite } from "@/lib/site-context";
import { centreHref } from "@/lib/centreHref";
import { useHmsModals } from "@/components/modals/HmsModals";

const socialLinks = [
  { name: "Facebook", icon: Facebook },
  { name: "Instagram", icon: Instagram },
  { name: "YouTube", icon: Youtube },
  { name: "LinkedIn", icon: Linkedin },
] satisfies { name: string; icon: LucideIcon }[];

const trustPills = [
  { label: "NABH (Entry Level) Pre-Accredited", icon: BadgeCheck },
  { label: "24/7 Trauma & Emergency", icon: Clock },
  { label: "ICU & Level-2 NICU", icon: BedDouble },
  { label: "Cashless Insurance & TPA", icon: ShieldCheck },
] satisfies { label: string; icon: LucideIcon }[];



export default function Footer({ showIvf }: { showIvf: boolean }) {
  const { centreListings, HOSPITAL_CONFIG } = useSite();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(HOSPITAL_CONFIG.address)}`;
  const { openModal } = useHmsModals();

  return (
    <>
      <footer id="contact" className="relative isolate overflow-hidden bg-[#F7FAFA] border-t border-slate-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-12 z-0 h-64 overflow-hidden sm:h-72 lg:h-80"
        >
          <Image fill sizes="100vw" quality={55}
            src="/images/Fatma_Hospital.webp"
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-bottom opacity-55"
          />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#F7FAFA] via-[#F7FAFA]/85 to-transparent" />
        </div>

        <div className="section-wrap relative z-10 grid grid-cols-1 gap-8 pt-8 pb-48 sm:grid-cols-2 sm:gap-10 sm:pb-56 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr] lg:gap-8 lg:pb-64">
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
            <div className="mt-5 flex gap-2">
              {socialLinks.map(({ name, icon: Icon }) => (
                <a
                  key={name}
                  href="/contact"
                  aria-label={name}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-white transition hover:bg-teal-800"
                >
                  <Icon size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Centres of Excellence</h2>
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
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Quick Links</h2>
            <ul className="mt-4 space-y-2">
              <li><Link prefetch={false} href="/about/leadership" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Our Leadership</Link></li>
              <li><Link prefetch={false} href="/doctors" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Doctors Directory</Link></li>
              {showIvf && <li><Link prefetch={false} href="/ivf" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />IVF &amp; Fertility Care</Link></li>}
              <li><Link prefetch={false} href="/gallery" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Gallery</Link></li>
              <li><Link prefetch={false} href="/careers" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Careers</Link></li>
              <li><Link prefetch={false} href="/blogs" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Health Blog</Link></li>
              <li><Link prefetch={false} href="/#health-packages" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Health Packages</Link></li>
              <li><button type="button" onClick={() => openModal("admission")} className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Admission Enquiry</button></li>
              <li><Link prefetch={false} href="/#testimonials" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />Patient Testimonials</Link></li>
              <li><Link prefetch={false} href="/#faq" className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-teal-700"><ChevronRight size={14} className="text-teal-600" aria-hidden="true" />FAQs</Link></li>
            </ul>
            <Link prefetch={false} href="/staff"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              Fatma-HMS Staff Login <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Visit &amp; OPD Schedule</h2>
            <div className="mt-4 flex items-start gap-2.5 text-sm text-slate-600">
              <MapPin size={16} className="mt-0.5 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <p className="leading-6">{HOSPITAL_CONFIG.address}</p>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800">
                  Open in Google Maps <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-teal-200/70 bg-[#EEF6F6]/90 p-3.5">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">
                <Clock size={14} className="text-teal-600" aria-hidden="true" /> OPD Timings
              </p>
              <p className="mt-2 text-xs font-bold leading-5 text-slate-800">{HOSPITAL_CONFIG.opdTimings}</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">{HOSPITAL_CONFIG.opdScheduleNote}</p>
            </div>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Open Fatma Hospital location in Google Maps" className="group relative mt-4 flex h-28 overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 shadow-sm">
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
          <div className="section-wrap flex flex-col items-center justify-between gap-3 py-3.5 text-xs sm:flex-row">
            <p>© 2026 Fatma Hospital. All Rights Reserved.</p>
            <p className="font-medium italic tracking-wide text-white/95">Compassion&nbsp; | &nbsp;Care&nbsp; | &nbsp;Excellence</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="mr-1">Follow Us:</span>
              {socialLinks.map(({ name, icon: Icon }) => (
                <a
                  key={name}
                  href="/contact"
                  aria-label={`Follow us on ${name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0B3B3C] transition hover:bg-teal-50"
                >
                  <Icon size={14} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <div className="fixed bottom-5 right-4 z-40 hidden flex-col gap-3 md:flex sm:bottom-7 sm:right-7">
        {HOSPITAL_CONFIG.whatsapp && <a
          href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Fatma Hospital on WhatsApp"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">WhatsApp helpdesk</span>
          <MessageCircle size={21} aria-hidden="true" />
        </a>}
        {HOSPITAL_CONFIG.phone && <a
          href={`tel:${HOSPITAL_CONFIG.phone}`}
          aria-label="Call Fatma Hospital"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">Call hospital</span>
          <Phone size={20} aria-hidden="true" />
        </a>}
      </div>
    </>
  );
}
