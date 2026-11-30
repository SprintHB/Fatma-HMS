"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, HeartPulse, Menu, X } from "lucide-react";
import { HOSPITAL_CONFIG, navigation } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function Navbar() {
  const { openModal } = useHmsModals();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

  const closeMenu = () => {
    setMobileOpen(false);
    setExpandedMenu(null);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-6">
        <Link href="/" aria-label="Fatma Hospital home" className="flex shrink-0 items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-white"><HeartPulse size={25} strokeWidth={2.2} /></span>
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-slate-900">Fatma <span className="text-brand-700">Hospital</span></span>
            <span className="block text-[10px] font-semibold tracking-[.19em] text-slate-500">CARE WITH COMPASSION</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 xl:flex">
          {navigation.map((item) => (
            <div className="group relative" key={item.label}>
              <button type="button" className="inline-flex items-center gap-1 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700">
                {item.label}<ChevronDown size={15} aria-hidden="true" />
              </button>
              <div className="invisible absolute left-0 top-full z-50 mt-1 min-w-60 translate-y-1 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                {item.links.map((link) => <Link key={link.label} href={link.href} className="block rounded-lg px-3 py-2.5 text-sm text-slate-600 hover:bg-brand-50 hover:text-brand-700">{link.label}</Link>)}
              </div>
            </div>
          ))}
          <Link className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-brand-700" href="#doctors">Doctors</Link>
          <Link className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-brand-700" href="#packages">Health Packages</Link>
          <Link className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-brand-700" href="#contact">Contact</Link>
        </nav>

        <div className="hidden items-center gap-3 xl:flex">
          <button type="button" onClick={() => openModal("appointment")} className="btn-primary !px-5 !py-3 text-sm">Book Appointment</button>
        </div>
        <button type="button" aria-label="Open navigation menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 xl:hidden">
          <Menu size={25} />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] xl:hidden">
          <button aria-label="Close navigation menu" onClick={closeMenu} className="absolute inset-0 cursor-default bg-slate-950/45" />
          <aside className="absolute right-0 top-0 flex h-full w-[min(88vw,400px)] flex-col overflow-y-auto bg-white p-6 shadow-2xl" aria-label="Mobile navigation">
            <div className="mb-8 flex items-center justify-between">
              <span className="font-bold text-slate-900">Explore Fatma Hospital</span>
              <button type="button" onClick={closeMenu} aria-label="Close navigation menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><X size={21} /></button>
            </div>
            <nav className="space-y-1" aria-label="Mobile main navigation">
              {navigation.map((item) => (
                <div className="border-b border-slate-100 py-1" key={item.label}>
                  <button type="button" aria-expanded={expandedMenu === item.label} onClick={() => setExpandedMenu(expandedMenu === item.label ? null : item.label)} className="flex w-full items-center justify-between py-3 text-left font-semibold text-slate-800">
                    {item.label}<ChevronDown className={`transition ${expandedMenu === item.label ? "rotate-180" : ""}`} size={17} />
                  </button>
                  {expandedMenu === item.label && <div className="space-y-1 pb-2 pl-3">{item.links.map((link) => <Link onClick={closeMenu} key={link.label} href={link.href} className="block py-2 text-sm text-slate-600">{link.label}</Link>)}</div>}
                </div>
              ))}
              {[["Doctors", "#doctors"], ["Health Packages", "#packages"], ["Contact", "#contact"]].map(([label, href]) => <Link onClick={closeMenu} key={label} href={href} className="block border-b border-slate-100 py-4 font-semibold text-slate-800">{label}</Link>)}
            </nav>
            <button type="button" onClick={() => { closeMenu(); openModal("appointment"); }} className="btn-primary mt-6 w-full">Book Appointment</button>
            <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="mt-4 text-center text-sm font-semibold text-red-600">24/7 Emergency · {HOSPITAL_CONFIG.emergencyDisplay}</a>
          </aside>
        </div>
      )}
    </header>
  );
}
