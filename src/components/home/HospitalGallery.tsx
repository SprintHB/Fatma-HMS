"use client";

import Link from "next/link";
import { useState } from "react";
import type { GalleryImage } from "@/data/hospitalData";
import GalleryImageCard from "@/components/gallery/GalleryImageCard";
import GalleryLightbox from "@/components/gallery/GalleryLightbox";

export default function HospitalGallery({ featuredImages, total }: {
  featuredImages: GalleryImage[];
  total: number;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  return (
    <section className="bg-white section-space">
      <div className="section-wrap">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:mb-9 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">
              Infrastructure &amp; Facilities
            </p>
            <h2 className="section-title">
              Inside Fatma Hospital
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Explore the spaces and facilities that support compassionate care at every step.
            </p>
          </div>
          <Link prefetch={false}
            href="/gallery"
            className="inline-flex w-fit shrink-0 items-center gap-2 text-sm font-semibold text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            View All {total} Photos <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {featuredImages.map((image, index) => (
            <GalleryImageCard
              key={image.id}
              compact
              image={image}
              onSelect={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      </div>
      {selectedIndex !== null && (
        <GalleryLightbox
          images={featuredImages}
          initialIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
        />
      )}
    </section>
  );
}
