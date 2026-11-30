"use client";

import Link from "next/link";
import { Facebook, HeartPulse, Instagram, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { departments, HOSPITAL_CONFIG } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function Footer() {
  const { openModal } = useHmsModals();
  return (
    <>
      <footer id="contact" className="bg-slate-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div>
            <Link href="/" className="mb-5 inline-flex items-center gap-3 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700"><HeartPulse size={23} /></span>
              <span className="text-lg font-extrabold">Fatma Hospital</span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-slate-400">Quality healthcare, delivered with compassion. Here for you and your family at every stage of life.</p>
            <div className="mt-5 flex gap-2">
              {([{ icon: Facebook, name: "Facebook" }, { icon: Instagram, name: "Instagram" }, { icon: Youtube, name: "YouTube" }] satisfies { icon: LucideIcon; name: string }[]).map(({ icon: Icon, name }) => (
                <a key={name} href="#contact" aria-label={name} className="rounded-lg border border-slate-700 p-2.5 text-slate-300 transition hover:border-teal-500 hover:text-white"><Icon size={17} /></a>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-5 text-sm font-bold uppercase tracking-[.14em] text-white">Quick links</h2>
            <ul className="space-y-3 text-sm">
              <li><Link href="#about" className="hover:text-teal-300">About Fatma Hospital</Link></li>
              <li><Link href="#doctors" className="hover:text-teal-300">Find a doctor</Link></li>
              <li><Link href="#packages" className="hover:text-teal-300">Health packages</Link></li>
              <li><button type="button" onClick={() => openModal("reports")} className="hover:text-teal-300">Online lab reports</button></li>
              <li><button type="button" onClick={() => openModal("staff")} className="hover:text-teal-300">HMS Staff Login</button></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-5 text-sm font-bold uppercase tracking-[.14em] text-white">Specialities</h2>
            <ul className="space-y-3 text-sm">
              {departments.slice(0, 5).map((department) => <li key={department.id}><Link href="#centres" className="hover:text-teal-300">{department.name}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-5 text-sm font-bold uppercase tracking-[.14em] text-white">Get in touch</h2>
            <ul className="space-y-4 text-sm">
              <li className="flex gap-3"><MapPin className="mt-0.5 shrink-0 text-teal-400" size={17} /><span>{HOSPITAL_CONFIG.address}</span></li>
              <li><a href={`tel:${HOSPITAL_CONFIG.phone}`} className="flex items-center gap-3 hover:text-white"><Phone size={16} className="text-teal-400" />{HOSPITAL_CONFIG.phoneDisplay}</a></li>
              <li><a href={`mailto:${HOSPITAL_CONFIG.email}`} className="hover:text-white">{HOSPITAL_CONFIG.email}</a></li>
            </ul>
            <div className="mt-5 flex h-28 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-center text-xs text-slate-500">
              <div><MapPin size={18} className="mx-auto mb-2 text-teal-400" />Map location · {HOSPITAL_CONFIG.address}</div>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Fatma Hospital. All rights reserved.</p>
            <p>Designed for better care, every day.</p>
          </div>
        </div>
      </footer>
      <div className="fixed bottom-5 right-4 z-40 flex flex-col gap-3 sm:bottom-7 sm:right-7">
        <a href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat with Fatma Hospital on WhatsApp" className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg transition hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"><MessageCircle size={22} /></a>
        <a href={`tel:${HOSPITAL_CONFIG.phone}`} aria-label="Call Fatma Hospital" className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"><Phone size={21} /></a>
      </div>
    </>
  );
}
