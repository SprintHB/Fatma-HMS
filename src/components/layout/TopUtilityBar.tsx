"use client";

import { Clock3, MapPin, MessageCircle, Star } from "lucide-react";
import { HOSPITAL_CONFIG } from "@/data/hospitalData";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function TopUtilityBar() {
  const { openModal } = useHmsModals();
  return (
    <div className="hidden border-b border-slate-800 bg-slate-950 text-slate-300 lg:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-teal-400" aria-hidden="true" />
          <span>{HOSPITAL_CONFIG.address}</span>
        </div>
        <div className="flex items-center gap-6">
          <a className="inline-flex items-center gap-2 text-red-300 transition hover:text-white" href={`tel:${HOSPITAL_CONFIG.emergencyPhone}`}>
            <Clock3 size={14} aria-hidden="true" /><span>24/7 Emergency: {HOSPITAL_CONFIG.emergencyDisplay}</span>
          </a>
          <span className="inline-flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" aria-hidden="true" /> {HOSPITAL_CONFIG.rating} Google rating</span>
          <a className="inline-flex items-center gap-1.5 transition hover:text-white" href={`https://wa.me/${HOSPITAL_CONFIG.whatsapp}`} target="_blank" rel="noreferrer">
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp helpdesk
          </a>
          <button type="button" className="font-semibold text-teal-300 transition hover:text-white" onClick={() => openModal("reports")}>Lab reports</button>
        </div>
      </div>
    </div>
  );
}
