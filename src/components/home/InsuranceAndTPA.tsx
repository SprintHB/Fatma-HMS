"use client";
import Image from "next/image";

import { useState } from "react";
import { ClipboardCheck, Phone, ShieldCheck } from "lucide-react";
import { type CashlessPartner, type CashlessPartnerCategory } from "@/data/hospitalData";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";

const filters: { label: string; category: CashlessPartnerCategory | "all"; badge: string }[] = [
  { label: "All Panels", category: "all", badge: "All Panels" },
  { label: "Government Scheme", category: "Government Scheme", badge: "Govt. Scheme" },
  { label: "Health Insurance", category: "Health Insurance", badge: "Insurer" },
  { label: "TPA Partners", category: "TPA Partner", badge: "TPA" },
];

const getCategoryBadge = (category: CashlessPartnerCategory) => {
  if (category === "Government Scheme") return "Govt. Scheme";
  if (category === "Health Insurance") return "Insurer";
  return "TPA";
};

const getCategoryColor = (category: CashlessPartnerCategory) => {
  if (category === "Government Scheme") return "bg-amber-50 text-amber-800 border-amber-200/60";
  if (category === "Health Insurance") return "bg-teal-50 text-teal-800 border-teal-200/60";
  return "bg-violet-50 text-violet-800 border-violet-200/60";
};

function PartnerCard({ partner }: { partner: CashlessPartner }) {
  const badge = getCategoryBadge(partner.category);
  const badgeClasses = getCategoryColor(partner.category);
  const [logoError, setLogoError] = useState(false);

  return (
    <article className="flex h-24 items-stretch overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:border-slate-300/60">
      {/* Left Logo Stage */}
      <div className="w-[46%] shrink-0 bg-white border-r border-slate-100 px-3.5 py-2.5 flex items-center justify-center" aria-label={`${partner.name} logo`}>
        {!logoError ? (
          <Image width={155} height={64} sizes="155px"
            unoptimized={partner.logo.startsWith("/api/")} src={partner.logo}
            alt={partner.name}
            loading="lazy"
            onError={() => setLogoError(true)}
            className="max-h-16 w-full max-w-[155px] object-contain"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-center text-[14px] font-extrabold leading-tight text-[#0F172A] tracking-tight select-none">
            {partner.shortCode}
          </span>
        )}
      </div>

      {/* Right Minimal Info */}
      <div className="flex-1 min-w-0 bg-slate-50/60 px-4 py-3 flex flex-col justify-center gap-2">
        <h3 className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#0F172A]">{partner.name}</h3>
        <div className="flex items-center gap-2">
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeClasses}`}>
            {badge}
          </span>
          <a
            href={`https://${partner.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-[11px] text-slate-500 hover:text-[#0F766E] transition-colors duration-200"
            aria-label={`Visit ${partner.name} website`}
          >
            {partner.domain}
          </a>
        </div>
      </div>
    </article>
  );
}

export default function InsuranceAndTPA() {
  const { CASHLESS_PARTNERS, HOSPITAL_CONFIG } = useSite();
  const [activeCategory, setActiveCategory] = useState<CashlessPartnerCategory | "all">("all");
  const { openModal } = useHmsModals();

  const visiblePartners = activeCategory === "all"
    ? CASHLESS_PARTNERS
    : CASHLESS_PARTNERS.filter((partner) => partner.category === activeCategory);

  return (
    <section id="insurance" className="border-t border-slate-200 bg-white section-compact">
      <div className="section-wrap">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Access made simpler</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">Cashless &amp; TPA Empanelment</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Explore the health insurers and TPA partners listed by Fatma Hospital.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={17} className="shrink-0 text-brand-700" aria-hidden="true" />
            Coverage depends on your policy and provider terms.
          </div>
        </div>

        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter cashless partners">
          {filters.map((filter) => {
            const count = filter.category === "all"
              ? CASHLESS_PARTNERS.length
              : CASHLESS_PARTNERS.filter((partner) => partner.category === filter.category).length;
            if (!count) return null;
            const selected = activeCategory === filter.category;
            return (
              <button
                key={filter.category}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveCategory(filter.category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                  selected
                    ? "border-teal-700 bg-teal-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-600/40 hover:bg-teal-50/60 hover:text-teal-800"
                }`}
              >
                {filter.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePartners.map((partner) => (
            <PartnerCard key={partner.id} partner={partner} />
          ))}
        </div>

        <aside className="mt-6 grid gap-4 rounded-2xl border border-slate-200/85 bg-[#F8FAFC] p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/15">
                <ClipboardCheck size={18} aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-[#0F172A]">Cashless Admission &amp; TPA Helpdesk</h3>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Please keep these documents ready</p>
            <p className="mt-1 text-sm leading-6 text-slate-700">Policy card · Govt. Photo ID · Doctor Admission Note</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:justify-end">
            <a
              href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
              className="font-numeric inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] transition-all duration-200 hover:border-teal-600/40 hover:text-teal-800 active:scale-[0.98]"
            >
              <Phone size={16} aria-hidden="true" />
              Call {HOSPITAL_CONFIG.emergencyDisplay}
            </a>
            <button
              type="button"
              onClick={() => openModal("admission")}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:bg-teal-800 active:scale-[0.98]"
            >
              Admission &amp; TPA Enquiry
            </button>
          </div>
        </aside>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Cashless approval depends on policy terms, active card validity, and TPA pre-authorization. Please verify accepted plans and eligibility with the hospital before admission.
        </p>
      </div>
    </section>
  );
}
