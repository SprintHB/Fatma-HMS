"use client";

import { useEffect } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import { useHmsModals } from "@/components/modals/HmsModals";

export default function AppointmentCta({ label = "Book an OPD Consultation", doctorId, fertility }: { label?: string; doctorId?: string; fertility?: "preview" | "request" }) {
  const { openModal } = useHmsModals();
  useEffect(() => {
    // A streamed preview can mount after the browser has tried to follow the fragment.
    if (fertility === "preview" && location.hash === "#ivf")
      document.getElementById("ivf")?.scrollIntoView({ behavior: "instant" });
  }, [fertility]);

  return (
    <button
      type="button"
      onClick={() => fertility ? openModal(fertility === "preview" ? "ivf-preview" : "ivf") : openModal("appointment", doctorId)}
      className={fertility ? "btn-primary max-w-full whitespace-normal break-words" : "inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0F766E] shadow-sm transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"}
    >
      <CalendarDays size={17} aria-hidden="true" />
      {label}
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  );
}
