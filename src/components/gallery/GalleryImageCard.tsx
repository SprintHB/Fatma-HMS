import Image from "next/image";
import { Maximize2 } from "lucide-react";
import type { GalleryImage } from "@/data/hospitalData";

type GalleryImageCardProps = {
  compact?: boolean;
  image: GalleryImage;
  onSelect: () => void;
};

export default function GalleryImageCard({ image, onSelect, compact }: GalleryImageCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`View ${image.title}`}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
    >
      <span className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <Image
          unoptimized={image.src.startsWith("/api/")} src={image.src}
          alt={image.title}
          fill
          loading="lazy"
          sizes={compact ? "(min-width: 1280px) 296px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" : "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"}
          className={`object-cover ${image.imagePosition ?? "object-center"} transition-transform duration-500 group-hover:scale-105`}
        />
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/75 text-slate-800 opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 size={16} />
        </span>
      </span>
      <span className={`flex min-h-24 w-full flex-1 flex-col items-start justify-between gap-2 ${compact ? "p-2.5 text-sm sm:p-4 sm:text-base" : "p-4"}`}>
        <span className="font-semibold leading-5 text-slate-900">{image.title}</span>
        <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold leading-4 text-teal-800">
          {image.category}
        </span>
      </span>
    </button>
  );
}
