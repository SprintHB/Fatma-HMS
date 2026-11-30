"use client";

import { Clock3, MapPin, MessageCircle, Star } from "lucide-react";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function TopUtilityBar() {
  const { openModal } = useHmsModals();
  return (
    <div className="hidden border-b border-slate-800 bg-slate-900 text-xs text-slate-300 lg:block">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            24/7 Emergency &amp; Trauma Open
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <MapPin size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
            <span>{HOSPITAL_CONFIG.address}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <a
            className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/15 px-3 py-1.5 font-semibold text-red-200 transition hover:bg-red-500/25"
            href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}
          >
            <Clock3 size={13} aria-hidden="true" />
            <span>24/7 Emergency</span>
            <span className="text-red-100">{HOSPITAL_CONFIG.emergencyDisplay}</span>
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-2.5 py-1.5 text-slate-300">
            <Star size={13} className="fill-amber-400 text-amber-400" aria-hidden="true" />
            <span>{HOSPITAL_CONFIG.rating}</span>
            <span className="text-slate-500">Google</span>
          </span>
          <a
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={14} aria-hidden="true" />
            WhatsApp
          </a>
          <button
            type="button"
            className="rounded-lg px-2 py-1.5 font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
            onClick={() => openModal("reports")}
          >
            Patient Portal / Lab Reports
          </button>
        </div>
      </div>
    </div>
  );
}
