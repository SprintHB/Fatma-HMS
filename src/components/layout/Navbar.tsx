"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  FileText,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Phone,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ReviewLink } from "@/components/ui/ReviewRating";
import BrandEmblem from "@/components/layout/BrandEmblem";
import { EmergencyButton } from "@/components/modals/EmergencyForm";
import { useSite } from "@/lib/site-context";
import { centreHref } from "@/lib/centreHref";
import { useHmsModals } from "@/components/modals/HmsModals";
import { departmentIcons } from "@/components/ui/departmentIcons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";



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
  return <Link prefetch={false} href={href} {...props} />;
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
    <div className="absolute left-1/2 top-full z-[70] w-[600px] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-2">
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
            Request OPD appointment <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function AboutMenu({ item }: { item: NavbarMenu }) {
  const pathname = usePathname();
  return (
    <div className="absolute left-0 top-full z-[70] w-64 pt-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
        {item.links.map((link) => (
          <Link prefetch={false} key={link.label} href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-teal-700 aria-[current=page]:bg-teal-50 aria-[current=page]:text-teal-800">
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function PrimaryNavCta({
  isAdminAuthenticated,
  onBook,
  onNavigate,
  className,
  showArrow = false,
}: {
  isAdminAuthenticated: boolean;
  onBook: () => void;
  onNavigate?: () => void;
  className: string;
  showArrow?: boolean;
}) {
  if (isAdminAuthenticated) {
    return (
      <Link
        prefetch={false}
        href="/admin"
        onClick={onNavigate}
        className={`${className} bg-[#0F172A] text-white shadow-sm hover:bg-[#0F766E] focus-visible:outline-[#0F766E]`}
      >
        <LayoutDashboard size={15} aria-hidden="true" />
        Go to Dashboard
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onBook}
      className={`${className} group bg-[#0F766E] text-white shadow-sm hover:bg-[#115E59] focus-visible:outline-[#0F766E]`}
    >
      <CalendarDays size={15} aria-hidden="true" />
      Book Appointment
      {showArrow && (
        <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      )}
    </button>
  );
}

export default function Navbar({ showIvf, showCampaign }: { showIvf: boolean; showCampaign: boolean }) {
  const { CENTRES_OF_EXCELLENCE, HOSPITAL_CONFIG, navigation, SPECIALITIES } = useSite();
  const menus = navigation.map(item => showCampaign && item.label === "About Us"
    ? { ...item, links: [...item.links, { label: "Ayushman Bharat", href: "/ayushman-bharat" }] }
    : showIvf && item.label === "Specialities"
    ? { ...item, links: [...item.links, { label: "IVF & Fertility Care", href: "/ivf" }] }
    : item);
  const centreMenu = CENTRES_OF_EXCELLENCE.map((department) => ({
    id: department.id,
    title: department.name,
    subtitle: department.description,
    href: centreHref(department.id),
    icon: departmentIcons[department.icon],
  }));

  const specialityMenu = [
    ...(showIvf ? [{ id: "ivf", title: "IVF & Fertility Care", subtitle: "Consultations and referrals", href: "/ivf", icon: HeartPulse }] : []),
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
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const [desktopMenu, setDesktopMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerMounted, setMobileDrawerMounted] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function checkAdminSession() {
      try {
        const response = await fetch("/api/admin/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          if (active) setIsAdminAuthenticated(false);
          return;
        }
        const payload = (await response.json()) as { isAuthenticated?: boolean };
        if (active) {
          setIsAdminAuthenticated(Boolean(payload.isAuthenticated));
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        if (active) setIsAdminAuthenticated(false);
      }
    }

    void checkAdminSession();
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkAdminSession();
      }
    };
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(event => {
        if (event === "SIGNED_OUT") {
          if (active) setIsAdminAuthenticated(false);
          return;
        }
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          void checkAdminSession();
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    } catch {
      // Public site still verifies session via /api/admin/session if browser env is unavailable.
    }

    return () => {
      active = false;
      controller.abort();
      unsubscribe?.();
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
    };
  }, [pathname]);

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
    if (!mobileOpen || !mobileDrawerMounted) return;
    const trigger = toggle.current;
    const desktop = window.matchMedia("(min-width: 1280px)");
    const collapse = () => setMobileOpen(false);
    desktop.addEventListener("change", collapse);
    drawer.current?.querySelector("button")?.focus();
    const originalOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
      if (event.key !== "Tab" || !drawer.current) return;
      const items = Array.from(drawer.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)"))
        .filter(item => item.getClientRects().length && !item.closest("[inert]"));
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0])?.focus();
      }
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      desktop.removeEventListener("change", collapse);
      document.body.style.overflow = originalOverflow;
      trigger?.focus({ preventScroll: true });
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen, mobileDrawerMounted]);

  const closeMenu = () => {
    setMobileOpen(false);
    setExpandedMenu(null);
  };

  const openAppointment = () => {
    closeMenu();
    openModal("appointment",undefined,undefined,"navigation");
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
      <div className="section-wrap flex h-16 min-[1440px]:max-w-[1440px] items-center justify-between gap-1 sm:h-[72px] sm:gap-3">
        <Link prefetch={false}
          href="/"
          aria-label="Fatma Hospital home"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`relative flex min-w-0 shrink-0 items-center gap-3 after:absolute after:-bottom-3 after:left-1/2 after:h-0.5 after:-translate-x-1/2 after:rounded-full after:bg-teal-600 after:transition-all ${pathname === "/" ? "after:w-8" : "after:w-0"}`}
        >
          <BrandEmblem />
        </Link>

        <ReviewLink mobile />
        <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-1 xl:flex 2xl:gap-2">
          {menus.map((item) => {
            const menuItems = item.label === "Centres of Excellence" ? centreMenu : specialityMenu;
            const isActive =
              (item.label === "About Us" && (pathname === "/announcements" || pathname === "/about" || pathname.startsWith("/about/") || pathname === "/careers" || pathname === "/gallery" || pathname === "/ayushman-bharat")) ||
              (item.label === "Centres of Excellence" && pathname === "/") ||
              (item.label === "Specialities" && (pathname === "/specialities" || pathname === "/ivf"));
            return (
              <div
                className="relative shrink-0"
                key={item.label}
                onPointerEnter={event => { if (event.pointerType === "mouse") setDesktopMenu(item.label); }}
                onPointerLeave={event => {
                  if (event.pointerType !== "mouse") return;
                  if (!event.currentTarget.matches(":focus-within") || event.currentTarget.querySelector("button") === document.activeElement) setDesktopMenu(null);
                }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDesktopMenu(null);
                }}
                onKeyDown={event => {
                  if (event.key === "Escape") {
                    setDesktopMenu(null);
                    event.currentTarget.querySelector("button")?.focus();
                  }
                }}
              >
                <button
                  type="button"
                  aria-expanded={desktopMenu === item.label}
                  onKeyDown={event => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      const menu = event.currentTarget.nextElementSibling;
                      setDesktopMenu(item.label);
                      requestAnimationFrame(() => menu?.querySelector("a")?.focus());
                    }
                  }}
                  onClick={() => setDesktopMenu(item.label)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs min-[1440px]:px-2 min-[1440px]:text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 ${isActive ? "bg-teal-50/80 text-teal-800 after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-teal-600" : "text-slate-700"}`}
                >
                  {item.label}<ChevronDown size={14} className="shrink-0" aria-hidden="true" />
                </button>
                <div hidden={desktopMenu !== item.label} onClick={() => setDesktopMenu(null)}>
                  {item.label === "About Us" ? (
                    <AboutMenu item={item} />
                  ) : (
                    <MegaMenu items={menuItems} onBook={() => openModal("appointment",undefined,undefined,"navigation")} />
                  )}
                </div>
              </div>
            );
          })}
          <Link prefetch={false} aria-current={pathname === "/doctors" ? "page" : undefined} className={`shrink-0 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs min-[1440px]:px-2 min-[1440px]:text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/doctors" ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/doctors">Doctors</Link>
          <Link prefetch={false} aria-current={pathname === "/blogs" || pathname?.startsWith("/blogs/") ? "page" : undefined} className={`shrink-0 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs min-[1440px]:px-2 min-[1440px]:text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/blogs" || pathname?.startsWith("/blogs/") ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/blogs">Health Blog</Link>
          <Link prefetch={false} aria-current={pathname === "/contact" ? "page" : undefined} className={`shrink-0 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs min-[1440px]:px-2 min-[1440px]:text-[13px] font-semibold transition-colors hover:bg-slate-100/80 hover:text-teal-700 ${pathname === "/contact" ? "bg-teal-50/80 text-teal-800" : "text-slate-700"}`} href="/contact">Contact Us</Link>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <Link
            prefetch={false}
            href="/patient?tab=reports"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition-all duration-200 hover:border-teal-200 hover:bg-slate-50 hover:text-[#0F766E] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F766E] xl:px-2 min-[1440px]:px-3 min-[1440px]:text-sm"
          >
            <FileText size={15} aria-hidden="true" /> Lab Reports
          </Link>
          <PrimaryNavCta
            isAdminAuthenticated={isAdminAuthenticated}
            onBook={openAppointment}
            showArrow
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 xl:px-2 min-[1440px]:px-3 min-[1440px]:text-sm"
          />
          <EmergencyButton compact className="shrink-0" />
        </div>

        <div className="flex shrink-0 items-center gap-2 xl:hidden">
          <Link
            prefetch={false}
            href="/patient?tab=reports"
            className="hidden min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-teal-200 hover:bg-slate-50 hover:text-[#0F766E] lg:inline-flex"
          >
            <FileText size={15} aria-hidden="true" /> Lab Reports
          </Link>
          <PrimaryNavCta
            isAdminAuthenticated={isAdminAuthenticated}
            onBook={() => openModal("appointment",undefined,undefined,"navigation")}
            className="hidden min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:inline-flex"
          />
          <EmergencyButton compact className="!hidden shrink-0 md:!inline-flex" />
          <button
            type="button"
            ref={toggle}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="grid size-11 place-items-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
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
          <button tabIndex={-1} aria-hidden="true" aria-label="Close navigation menu" onClick={closeMenu} className="absolute inset-0 cursor-default bg-slate-950/45 transition-opacity duration-200" />
          <aside role="dialog" aria-modal="true" ref={drawer} className={`absolute right-0 top-0 flex h-full w-[min(90vw,420px)] flex-col bg-white shadow-2xl transition-all duration-200 ease-out ${mobileOpen ? "animate-modalIn translate-x-0 scale-100 opacity-100" : "translate-x-2 scale-[.98] opacity-0"}`} aria-label="Mobile navigation">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <Link prefetch={false} href="/" onClick={closeMenu} className="flex items-center gap-3">
                <BrandEmblem />
              </Link>
              <button type="button" onClick={closeMenu} aria-label="Close navigation menu" className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100">
                <X size={21} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-3" aria-label="Mobile main navigation">
              {menus.map((item) => (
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
                  <div inert={expandedMenu !== item.label} className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${expandedMenu === item.label ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="min-h-0 overflow-hidden">
                      <div className="space-y-1 pb-3 pl-3">
                        {item.links.map((link) => {
                          const isActive = item.label === "About Us" ? pathname === link.href : isMobileLinkActive(link.href);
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
              {[["Doctors Directory", "/doctors"], ["Health Blog", "/blogs"], ["Contact Us", "/contact"]].map(([label, href]) => (
                <Link prefetch={false}
                  onClick={closeMenu}
                  key={label}
                  href={href}
                  aria-current={isMobileLinkActive(href) ? "page" : undefined}
                  className={`block border-b border-slate-100 py-4 text-sm font-semibold ${isMobileLinkActive(href) ? "text-teal-800" : "text-slate-800"}`}
                >
                  {label}
                </Link>
              ))}
              <Link prefetch={false} href="/patient?tab=reports" onClick={closeMenu} className="flex w-full items-center gap-2 border-b border-slate-100 py-4 text-left text-sm font-semibold text-slate-800">
                <FileText size={16} className="text-teal-700" /> Lab Reports
              </Link>
            </nav>
            <div className="grid max-h-[60dvh] grid-cols-1 gap-2 overflow-y-auto min-[360px]:grid-cols-2 border-t border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <PrimaryNavCta
                isAdminAuthenticated={isAdminAuthenticated}
                onBook={openAppointment}
                onNavigate={closeMenu}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors"
              />
              <EmergencyButton compact className="w-full" onOpen={closeMenu} />
              <a href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`} className="col-span-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100">
                <Phone size={15} aria-hidden="true" /> Call Emergency
              </a>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
