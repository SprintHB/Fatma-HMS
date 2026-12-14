"use client";

import { ArrowRight, CalendarDays } from "lucide-react";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function AppointmentCta({ label = "Book an OPD Consultation", doctorId }: { label?: string; doctorId?: string }) {
  const { openModal } = useHmsModals();

  return (
    <button
      type="button"
      onClick={() => openModal("appointment", doctorId)}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0F766E] shadow-sm transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <CalendarDays size={17} aria-hidden="true" />
      {label}
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  );
}
