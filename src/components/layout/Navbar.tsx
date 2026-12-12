"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  FileText,
  FlaskConical,
  Menu,
  Phone,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { useSite } from "@/lib/site-context";
import { centreHref } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";
import { departmentIcons } from "@/components/ui/departmentIcons";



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

// Native fragment navigation fires hashchange when switching services on the same page.
function SpecialtyLink({ href, ...props }: React.ComponentPropsWithoutRef<"a"> & { href: string }) {
  if (href.startsWith("/#centre-") || href.startsWith("/specialities#")) {
    return <a href={href} {...props} />;
  }
  return <Link href={href} {...props} />;
}

function MegaMenu({
  items,
  onBook,
}: {
  items: MegaMenuItem[];
  onBook: () => void;
}) {
  const { HOSPITAL_CONFIG } = useSite();
  return (
    <div className="invisible absolute left-1/2 top-full z-[70] w-[600px] max-w-[calc(100vw-2rem)] -translate-x-1/2 scale-95 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:visible group-hover:scale-100 group-hover:opacity-100 group-focus-within:visible group-focus-within:scale-100 group-focus-within:opacity-100">
      <div className="max-h-[calc(100dvh-10rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="grid grid-cols-2 gap-3">
          {items.map(({ id, title, subtitle, href, icon: Icon }) => (
            <SpecialtyLink
              key={id}
              href={href}
              className="group/item flex min-w-0 items-center gap-3 rounded-xl p-2.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/15">
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-slate-900 group-hover/item:text-teal-700">{title}</span>
                <span className="mt-0.5 block truncate text-[11px] leading-4 text-slate-500">{subtitle}</span>
              </span>
            </SpecialtyLink>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3">
          <div className="text-xs font-medium text-slate-600">
            <span>24/7 Helpline: </span>
            <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="font-numeric font-bold text-slate-900 hover:text-teal-700">
              {HOSPITAL_CONFIG.emergencyDisplay}
            </a>
          </div>
          <button type="button" onClick={onBook} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-teal-700 transition-all duration-200 hover:text-teal-800 active:scale-[0.98]">
            Book Instant OPD <ArrowRight size={14} />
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
  const { CENTRES_OF_EXCELLENCE, HOSPITAL_CONFIG, navigation, SPECIALITIES } = useSite();
  const centreMenu = CENTRES_OF_EXCELLENCE.map((department) => ({
    id: department.id,
    title: department.name,
    subtitle: department.description,
    href: centreHref(department.id),
    icon: departmentIcons[department.icon],
  }));

  const specialityMenu = [
    ...SPECIALITIES.map((department) => ({
      id: department.id,
      title: department.name,
      subtitle: department.description,
      href: `/specialities#${department.id}`,
      icon: departmentIcons[department.icon],
    })),
    {
      id: "diagnostics",
      title: "Diagnostics & Laboratory",
      subtitle: "Pathology and imaging services",
      href: "/contact#reports",
      icon: FlaskConical,
    },
  ];
  const pathname = usePathname();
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

  const isMobileLinkActive = (href: string) => {
    const [hrefPath] = href.split("#");
    return (
      href === pathname ||
      (hrefPath === pathname && hrefPath !== "/") ||
      (hrefPath !== "/" && pathname?.startsWith(`${hrefPath}/`) === true)
    );
  };

  return (
    <header className={`sticky top-0 z-50 border-b border-slate-200/80 bg-white xl:bg-white/90 xl:backdrop-blur-md transition-shadow duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isScrolled ? "shadow-[0_4px_20px_-8px_rgba(15,23,42,0.1)]" : "shadow-none"}`}>
      <div className="section-wrap flex h-16 items-center justify-between gap-4 sm:h-[76px]">
        <Link
          href="/"
          aria-label="Fatma Hospital home"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`relative flex min-w-0 shrink-0 items-center gap-3 after:absolute after:-bottom-3 after:left-1/2 after:h-0.5 after:-translate-x-1/2 after:rounded-full after:bg-teal-600 after:transition-all ${pathname === "/" ? "after:w-8" : "after:w-0"}`}
        >
          <BrandEmblem />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
          {navigation.map((item) => {
            const menuItems = item.label === "Centres of Excellence" ? centreMenu : specialityMenu;
            const isActive =
              (item.label === "About Us" && (pathname === "/about" || pathname === "/careers" || pathname === "/gallery")) ||
              (item.label === "Centres of Excellence" && pathname === "/") ||
              (item.label === "Specialities" && pathname === "/specialities");
            return (
              <div className="group relative" key={item.label}>
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-current={isActive ? "page" : undefined}
                  className={`relative inline-flex items-center gap-1 rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 ${isActive ? "bg-teal-50/80 text-teal-800 after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-teal-600" : "text-slate-700"}`}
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
          <Link aria-current={pathname === "/doctors" ? "page" : undefined} className={`rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/doctors" ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/doctors">Doctors</Link>
          <Link aria-current={pathname === "/blogs" || pathname?.startsWith("/blogs/") ? "page" : undefined} className={`rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/blogs" || pathname?.startsWith("/blogs/") ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/blogs">Health Blog</Link>
          <Link className="rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-teal-700" href="/#health-packages">Packages</Link>
          <Link aria-current={pathname === "/contact" ? "page" : undefined} className={`rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/contact" ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/contact">Contact Us</Link>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <button type="button" onClick={() => openModal("reports")} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-teal-200 hover:bg-slate-50 hover:text-teal-700 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
            <FileText size={16} aria-hidden="true" /> Lab Reports
          </button>
          <button type="button" onClick={openAppointment} className="group inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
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
                    className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-800 transition-colors hover:text-teal-700 active:scale-[0.99]"
                  >
                    {item.label}
                    <ChevronDown className={`text-slate-400 transition-transform ${expandedMenu === item.label ? "rotate-180" : ""}`} size={17} />
                  </button>
                  <div className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${expandedMenu === item.label ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="min-h-0 overflow-hidden">
                      <div className="space-y-1 pb-3 pl-3">
                        {item.links.map((link) => {
                          const isActive = isMobileLinkActive(link.href);
                          return (
                            <SpecialtyLink
                              onClick={closeMenu}
                              key={link.label}
                              href={link.href}
                              aria-current={isActive ? "page" : undefined}
                              className={`block rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-50 hover:text-teal-700"}`}
                            >
                              {link.label}
                            </SpecialtyLink>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {[["Doctors Directory", "/doctors"], ["Health Blog", "/blogs"], ["Health Packages", "/#health-packages"], ["Contact Us", "/contact"]].map(([label, href]) => (
                <Link
                  onClick={closeMenu}
                  key={label}
                  href={href}
                  aria-current={isMobileLinkActive(href) ? "page" : undefined}
                  className={`block border-b border-slate-100 py-4 text-sm font-semibold ${isMobileLinkActive(href) ? "text-teal-800" : "text-slate-800"}`}
                >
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
