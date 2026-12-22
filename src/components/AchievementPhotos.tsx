"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { photoLibrary, photoRatio, photoUrl } from "@/lib/achievementPhotos";

export default function AchievementPhotos({ photos }: { photos: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(-1);
  const selected = photos[current];
  const move = (delta: number) =>
    setCurrent((i) => (i + delta + photos.length) % photos.length);
  function photo(key: string, i: number) {
    return (
      <button
        key={key}
        style={{ aspectRatio: photoRatio[key] }}
        type="button"
        aria-label={"Enlarge photograph: " + photoLibrary[key]}
        onClick={() => {
          setCurrent(i);
          dialog.current?.showModal();
        }}
        className={`group relative block overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200 focus-visible:outline-teal-700 ${i === 0 ? "mx-auto w-full max-w-[310px] self-center md:col-start-2 md:row-start-1 md:max-w-[345px]" : "w-full"}`}
      >
        <Image
          src={photoUrl(key)}
          alt={photoLibrary[key]}
          fill
          priority={i === 0}
          sizes={
            i === 0
              ? "(min-width:768px) 345px, 310px"
              : "(min-width:1152px) 640px, (min-width:640px) 56vw, 94vw"
          }
          className="object-contain"
        />
        <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/75 p-2 text-white group-hover:bg-teal-800">
          <Maximize2 size={16} aria-hidden />
        </span>
      </button>
    );
  }
  return (
    <>
      {photo(photos[0], 0)}
      {photos.length > 1 && (
        <section className="mt-4 border-t border-slate-200 pt-8 md:col-span-2">
          <h2 className="section-title">Event gallery</h2>
          {photos.slice(1).map(
            (_, i) =>
              i % 2 === 0 && (
                <div key={i} className="mt-5 flex flex-col gap-5 sm:flex-row">
                  {photos.slice(i + 1, i + 3).map((key, column) => (
                    <figure
                      key={key}
                      className="min-w-0 sm:basis-0 sm:only:max-w-lg"
                      style={{ flexGrow: photoRatio[key] }}
                    >
                      {photo(key, i + column + 1)}
                      <figcaption className="mt-3 text-sm leading-5 text-slate-600">
                        {photoLibrary[key]}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ),
          )}
        </section>
      )}
      <dialog
        ref={dialog}
        aria-label="Achievement photographs"
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-slate-950 text-white backdrop:bg-slate-950"
        onClose={() => setCurrent(-1)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            move(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {selected && (
          <div className="flex h-full flex-col gap-3 p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm tabular-nums">
                {current + 1} / {photos.length}
              </span>
              <button
                className="rounded-full bg-white/10 p-3"
                aria-label="Close preview"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className="relative min-h-0 flex-1">
              <Image
                key={selected}
                src={photoUrl(selected)}
                alt={photoLibrary[selected]}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
            <div className="flex items-center justify-center gap-3">
              {photos.length > 1 && (
                <button
                  className="rounded-full bg-white/10 p-3"
                  aria-label="Previous photograph"
                  onClick={() => move(-1)}
                >
                  <ChevronLeft />
                </button>
              )}
              <p
                className="w-full max-w-lg text-center text-sm"
                aria-live="polite"
              >
                {photoLibrary[selected]}
              </p>
              {photos.length > 1 && (
                <button
                  className="rounded-full bg-white/10 p-3"
                  aria-label="Next photograph"
                  onClick={() => move(1)}
                >
                  <ChevronRight />
                </button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
