"use client";

import { useState } from "react";
import {
  GALLERY_IMAGES,
  type GalleryCategory,
} from "@/data/hospitalData";
import GalleryImageCard from "@/components/gallery/GalleryImageCard";
import GalleryLightbox from "@/components/gallery/GalleryLightbox";

const categories: GalleryCategory[] = [
  "All",
  "Critical Care & Wards",
  "Diagnostics & Imaging",
  "Reception & Campus",
];

export default function GalleryBrowser() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("All");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const visibleImages =
    activeCategory === "All"
      ? GALLERY_IMAGES
      : GALLERY_IMAGES.filter((image) => image.category === activeCategory);

  return (
    <>
      <section className="bg-slate-50 section-compact">
        <div className="section-wrap">
          <div
            role="tablist"
            aria-label="Filter hospital gallery by category"
            className="mb-7 flex flex-wrap gap-2"
          >
            {categories.map((category) => {
              const count =
                category === "All"
                  ? GALLERY_IMAGES.length
                  : GALLERY_IMAGES.filter((image) => image.category === category).length;
              const isActive = category === activeCategory;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(category);
                    setSelectedIndex(null);
                  }}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isActive
                      ? "border-teal-800 bg-teal-800 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800"
                  }`}
                >
                  {category} <span className={isActive ? "text-teal-100" : "text-slate-400"}>({count})</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleImages.map((image, index) => (
              <GalleryImageCard
                key={image.id}
                image={image}
                onSelect={() => setSelectedIndex(index)}
              />
            ))}
          </div>
        </div>
      </section>
      {selectedIndex !== null && (
        <GalleryLightbox
          images={visibleImages}
          initialIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
        />
      )}
    </>
  );
}
