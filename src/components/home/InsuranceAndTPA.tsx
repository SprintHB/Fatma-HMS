"use client";

import Image from "next/image";
import { useState } from "react";
import { ClipboardCheck, Phone, ShieldCheck } from "lucide-react";
import { CASHLESS_PARTNERS, HOSPITAL_CONFIG, type CashlessPartner, type CashlessPartnerCategory } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

const filters: { label: string; category: CashlessPartnerCategory | "all"; badge: string }[] = [
  { label: "All Panels", category: "all", badge: "All Panels" },
  { label: "Government Scheme", category: "Government Scheme", badge: "Govt. Scheme" },
  { label: "Health Insurance", category: "Health Insurance", badge: "Insurer" },
  { label: "TPA Partners", category: "TPA Partner", badge: "TPA" },
];

function PartnerLogo({ partner }: { partner: CashlessPartner }) {
  const [imageSrc, setImageSrc] = useState<string | null>(partner.logoUrl);

  const handleImageError = () => {
    if (imageSrc === partner.logoUrl && partner.fallbackLogoUrl !== partner.logoUrl) {
      setImageSrc(partner.fallbackLogoUrl);
      return;
    }
    setImageSrc(null);
  };

  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1.5">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={`${partner.name} logo`}
          width={48}
          height={48}
          className="h-full w-full object-contain"
          onError={handleImageError}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-lg bg-teal-50 px-0.5 text-center text-[9px] font-extrabold leading-tight text-teal-800" aria-label={`${partner.shortCode} logo unavailable`}>
          {partner.shortCode}
        </span>
      )}
    </span>
  );
}

export default function InsuranceAndTPA() {
  const [activeCategory, setActiveCategory] = useState<CashlessPartnerCategory | "all">("all");
  const { openModal } = useHmsModals();

  const visiblePartners = activeCategory === "all"
    ? CASHLESS_PARTNERS
    : CASHLESS_PARTNERS.filter((partner) => partner.category === activeCategory);

  const getCategoryBadge = (category: CashlessPartnerCategory) => {
    if (category === "Government Scheme") return "Govt. Scheme";
    if (category === "Health Insurance") return "Insurer";
    return "TPA";
  };

  return (
    <section id="insurance" className="border-t border-slate-200 bg-white py-8 md:py-14">
      <div className="section-wrap">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Access made simpler</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">Cashless &amp; TPA Empanelment</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Explore the government scheme, health insurers and TPA partners listed by Fatma Hospital.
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
            <article key={partner.id} className="clinical-card flex h-full items-start gap-3.5 p-4 sm:p-5">
              <PartnerLogo partner={partner} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-start gap-2">
                  <h3 className="min-w-0 flex-1 text-sm font-bold leading-5 text-[#0F172A]">{partner.name}</h3>
                  <span className="shrink-0 rounded-full border border-teal-600/15 bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-800">
                    {getCategoryBadge(partner.category)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-600">{partner.supportNote}</p>
                <p className="mt-2 text-[10px] font-medium text-slate-400">{partner.domain}</p>
              </div>
            </article>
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
            <p className="mt-1 text-sm leading-6 text-slate-700">Policy / Ayushman Card · Govt. Photo ID · Doctor Admission Note</p>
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
