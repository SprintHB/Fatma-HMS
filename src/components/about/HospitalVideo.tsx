"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { useState } from "react";

export default function HospitalVideo({ src }: { src: string | null }) {
  const [loaded, setLoaded] = useState(false);
  const poster = (
    <Image
      src="/images/Fatma_Hospital.webp"
      alt={src ? "" : "Fatma Hospital exterior in Purnea"}
      fill
      sizes="(max-width: 1023px) 100vw, 50vw"
      className="object-cover"
      priority
    />
  );

  if (!src) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100">
        {poster}
      </div>
    );
  }

  return (
    <div id="hospital-video" className="relative aspect-video w-full scroll-mt-28 overflow-hidden rounded-2xl bg-slate-900 shadow-card">
      {loaded ? (
        <iframe className="absolute inset-0 h-full w-full" title="Inside Fatma Hospital"
          src={src} allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" onClick={() => setLoaded(true)} aria-label="Load Fatma Hospital video on YouTube"
          className="group absolute inset-0 flex items-center justify-center focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-teal-400">
          {poster}
          <span className="absolute inset-0 bg-slate-950/20 group-focus-visible:ring-4 group-focus-visible:ring-inset group-focus-visible:ring-teal-400" />
          <span className="relative grid size-14 place-items-center rounded-full bg-teal-700 text-white shadow-lg ring-4 ring-white/80 transition-colors group-hover:bg-teal-800 sm:size-16">
            <Play className="ml-1" fill="currentColor" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}
