"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  CalendarDays,
  ChevronDown,
  FileText,
  FlaskConical,
  Heart,
  Menu,
  Phone,
  Scissors,
  Stethoscope,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { departments, HOSPITAL_CONFIG, navigation, type Department } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

const departmentIcons: Record<Department["icon"], LucideIcon> = {
  heart: Heart,
  baby: Baby,
  bone: Bone,
  scissors: Scissors,
  activity: Activity,
  stethoscope: Stethoscope,
};

const centreMenu = departments.slice(0, 4).map((department) => ({
  id: department.id,
  title: department.name,
  subtitle: department.shortName,
  href: "#centres",
  icon: departmentIcons[department.icon],
}));

const specialityMenu = [
  ...departments.slice(4).map((department) => ({
    id: department.id,
    title: department.name,
    subtitle: department.shortName,
    href: `/specialities#${department.id}`,
    icon: departmentIcons[department.icon],
  })),
  {
    id: "diagnostics",
    title: "Diagnostics & Laboratory",
    subtitle: "Pathology and imaging services",
    href: "#reports",
    icon: FlaskConical,
  },
];

type MegaMenuItem = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
};

type NavbarMenu = {
  label: string;
  links: readonly { label: string; href: string }[];
};

function MegaMenu({
  items,
  onBook,
}: {
  items: MegaMenuItem[];
  onBook: () => void;
}) {
  return (
    <div className="invisible absolute left-1/2 top-full z-[70] w-[560px] max-w-[calc(100vw-2rem)] -translate-x-1/2 scale-95 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:visible group-hover:scale-100 group-hover:opacity-100 group-focus-within:visible group-focus-within:scale-100 group-focus-within:opacity-100">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="grid grid-cols-2 gap-3">
          {items.map(({ id, title, subtitle, href, icon: Icon }) => (
            <Link
              key={id}
              href={href}
              className="group/item flex min-w-0 items-center gap-3 rounded-xl p-2.5 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 group-hover/item:text-teal-700">{title}</span>
                <span className="mt-0.5 block truncate text-xs text-slate-500">{subtitle}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Need help choosing a department?</p>
            <p className="mt-0.5 text-xs text-slate-500">Our team can help you find the right care.</p>
          </div>
          <button type="button" onClick={onBook} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-teal-700 transition hover:text-teal-800">
            Book Free Consultation <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function AboutMenu({ item }: { item: NavbarMenu }) {
  return (
    <div className="invisible absolute left-0 top-full z-[70] w-64 scale-95 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:visible group-hover:scale-100 group-hover:opacity-100 group-focus-within:visible group-focus-within:scale-100 group-focus-within:opacity-100">
      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
        {item.links.map((link) => (
          <Link key={link.label} href={link.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-teal-700">
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Navbar() {
  const { openModal } = useHmsModals();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerMounted, setMobileDrawerMounted] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (mobileOpen) {
      setMobileDrawerMounted(true);
      return;
    }
    if (!mobileDrawerMounted) return;
    const timer = window.setTimeout(() => setMobileDrawerMounted(false), 200);
    return () => window.clearTimeout(timer);
  }, [mobileOpen, mobileDrawerMounted]);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 20);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const originalOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const closeMenu = () => {
    setMobileOpen(false);
    setExpandedMenu(null);
  };

  const openAppointment = () => {
    closeMenu();
    openModal("appointment");
  };

  return (
    <header className={`sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-shadow ${isScrolled ? "shadow-sm" : "shadow-none"}`}>
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-6">
        <Link href="/" aria-label="Fatma Hospital home" className="flex min-w-0 shrink-0 items-center gap-3">
          <BrandEmblem />
          <span className="hidden whitespace-nowrap text-[9px] font-semibold uppercase tracking-[.15em] text-teal-700 sm:block sm:text-[10px] sm:tracking-[.18em]">
            MULTI-SPECIALITY &amp; HMS
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
          {navigation.map((item) => {
            const menuItems = item.label === "Centres of Excellence" ? centreMenu : specialityMenu;
            return (
              <div className="group relative" key={item.label}>
                <button
                  type="button"
                  aria-haspopup="true"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  {item.label}<ChevronDown size={14} aria-hidden="true" />
                </button>
                {item.label === "About Us" ? (
                  <AboutMenu item={item} />
                ) : (
                  <MegaMenu items={menuItems} onBook={() => openModal("appointment")} />
                )}
              </div>
            );
          })}
          <Link className="rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-teal-700" href="/doctors">Doctors</Link>
          <Link className="rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-teal-700" href="/#health-packages">Packages</Link>
          <Link className="rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-teal-700" href="/contact">Contact Us</Link>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <button type="button" onClick={() => openModal("reports")} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-200 hover:bg-slate-50 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
            <FileText size={16} aria-hidden="true" /> Lab Reports
          </button>
          <button type="button" onClick={openAppointment} className="group inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
            <CalendarDays size={16} aria-hidden="true" />
            Book Appointment
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <button type="button" onClick={() => openModal("appointment")} className="hidden rounded-xl bg-teal-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 sm:inline-flex">
            Book Appointment
          </button>
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Menu size={24} />
          </button>
        </div>
      </div>

      {mobileDrawerMounted && (
        <div
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
          className={`fixed inset-0 z-[60] transition-opacity duration-200 xl:hidden ${mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <button aria-label="Close navigation menu" onClick={closeMenu} className="absolute inset-0 cursor-default bg-slate-950/45 transition-opacity duration-200" />
          <aside className={`absolute right-0 top-0 flex h-full w-[min(90vw,420px)] flex-col bg-white shadow-2xl transition-all duration-200 ease-out ${mobileOpen ? "animate-modalIn translate-x-0 scale-100 opacity-100" : "translate-x-2 scale-[.98] opacity-0"}`} aria-label="Mobile navigation">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <Link href="/" onClick={closeMenu} className="flex items-center gap-3">
                <BrandEmblem />
                <span className="text-[9px] font-semibold tracking-[.15em] text-teal-700">
                  MULTI-SPECIALITY &amp; HMS
                </span>
              </Link>
              <button type="button" onClick={closeMenu} aria-label="Close navigation menu" className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100">
                <X size={21} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-3" aria-label="Mobile main navigation">
              {navigation.map((item) => (
                <div className="border-b border-slate-100 py-1" key={item.label}>
                  <button
                    type="button"
                    aria-expanded={expandedMenu === item.label}
                    onClick={() => setExpandedMenu(expandedMenu === item.label ? null : item.label)}
                    className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-800"
                  >
                    {item.label}
                    <ChevronDown className={`text-slate-400 transition-transform ${expandedMenu === item.label ? "rotate-180" : ""}`} size={17} />
                  </button>
                  {expandedMenu === item.label && (
                    <div className="space-y-1 pb-3 pl-3">
                      {item.links.map((link) => (
                        <Link onClick={closeMenu} key={link.label} href={link.href} className="block rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-teal-700">
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {[["Doctors Directory", "/doctors"], ["Health Packages", "/#health-packages"], ["Contact Us", "/contact"]].map(([label, href]) => (
                <Link onClick={closeMenu} key={label} href={href} className="block border-b border-slate-100 py-4 text-sm font-semibold text-slate-800">
                  {label}
                </Link>
              ))}
              <button type="button" onClick={() => { closeMenu(); openModal("reports"); }} className="flex w-full items-center gap-2 border-b border-slate-100 py-4 text-left text-sm font-semibold text-slate-800">
                <FileText size={16} className="text-teal-700" /> Patient Portal / Lab Reports
              </button>
            </nav>
            <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-white p-4">
              <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100">
                <Phone size={15} aria-hidden="true" /> Call Emergency
              </a>
              <button type="button" onClick={openAppointment} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3 text-xs font-bold text-white transition hover:bg-teal-800">
                <CalendarDays size={15} aria-hidden="true" /> Book Appointment
              </button>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
