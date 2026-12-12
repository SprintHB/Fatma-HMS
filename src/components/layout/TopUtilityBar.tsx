"use client";

import { Clock3, MapPin, MessageCircle, Star } from "lucide-react";
import { useSite } from "@/lib/site-context";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function TopUtilityBar() {
  const { HOSPITAL_CONFIG } = useSite();
  const { openModal } = useHmsModals();
  return (
    <div className="hidden border-b border-white/10 bg-[#0B1D3A] text-xs text-slate-300 lg:block">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <a
            href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
            className="inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-600/10 px-3 py-1.5 font-semibold text-red-100 transition-all duration-200 hover:bg-red-600/20 active:scale-[0.98]"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-300 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-300" />
            </span>
            <span>24/7 Trauma &amp; Emergency:</span>
            <span className="font-numeric text-white">{HOSPITAL_CONFIG.emergencyDisplay}</span>
          </a>
          <span className="inline-flex items-center gap-1.5 border-l border-white/15 pl-4 text-slate-300">
            <MapPin size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
            <span>{HOSPITAL_CONFIG.address}</span>
          </span>
        </div>
        <div className="flex items-center divide-x divide-white/15">
          <span className="inline-flex items-center gap-1.5 px-3 text-slate-300">
            <Star size={13} className="fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-numeric">{HOSPITAL_CONFIG.rating}</span>
            <span className="text-slate-400">Google</span>
          </span>
          <a
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-200 transition-colors hover:text-white"
            href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={14} aria-hidden="true" />
            WhatsApp
          </a>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-slate-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
            onClick={() => openModal("reports")}
          >
            <Clock3 size={13} aria-hidden="true" />
            Lab Reports
          </button>
        </div>
      </div>
    </div>
  );
}
