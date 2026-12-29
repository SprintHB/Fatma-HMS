"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GalleryImage } from "@/data/hospitalData";

type GalleryLightboxProps = {
  images: GalleryImage[];
  initialIndex: number;
  onClose: () => void;
};

export default function GalleryLightbox({
  images,
  initialIndex,
  onClose,
}: GalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const image = images[activeIndex];

  const showPrevious = () => {
    setActiveIndex((index) => (index - 1 + images.length) % images.length);
  };
  const showNext = () => {
    setActiveIndex((index) => (index + 1) % images.length);
  };

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + images.length) % images.length);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % images.length);
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [images.length, onClose]);

  if (!image) return null;

  return (
    <div
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm sm:p-8"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={image.title}
        className="relative flex max-h-full w-full max-w-7xl flex-col items-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery image"
          className="absolute top-0 right-0 z-10 rounded-full border border-white/20 bg-white/10 p-2.5 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <X size={21} />
        </button>
        <div className="relative mt-12 h-[78dvh] min-h-0 w-full">
          <Image
            unoptimized={image.src.startsWith("/api/")} src={image.src}
            alt={image.title}
            fill
            sizes="92vw"
            className="object-contain"
            priority
          />
        </div>
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous image"
              className="absolute left-0 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-slate-950/50 p-2.5 text-white transition hover:bg-white/20 sm:left-4 sm:p-3"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next image"
              className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-slate-950/50 p-2.5 text-white transition hover:bg-white/20 sm:right-4 sm:p-3"
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}
        <div className="mt-4 flex max-h-[30dvh] max-w-2xl shrink-0 flex-col items-center gap-2 overflow-y-auto text-center">
          <h2 className="text-lg font-semibold text-white sm:text-xl">{image.title}</h2>
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100">
            {image.category}
          </span>
          <p className="text-sm leading-6 text-slate-300">{image.caption}</p>
        </div>
      </section>
    </div>
  );
}
