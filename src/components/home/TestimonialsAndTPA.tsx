"use client";

import { useRef } from "react";
import Image from "next/image";
import { googleProfile, reviewDate } from "@/lib/feedback";
import { Stars } from "@/components/ui/ReviewRating";
import { ArrowUpRight, PenLine } from "lucide-react";
import { useSite } from "@/lib/site-context";
import CarouselControls from "@/components/ui/CarouselControls";

export default function TestimonialsAndTPA() {
  const { testimonials } = useSite();
  const trackRef = useRef<HTMLDivElement>(null);
  return (
    <section id="testimonials" aria-labelledby="feedback-heading" className="section-compact bg-slate-50">
      <div className="section-wrap">
        <div className="text-center">
          <h2 id="feedback-heading" className="section-title">What Our Patients Say</h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">Real experiences shared by our patients and their families.</p>
        </div>
        {testimonials.length > 0 && <>
        <div
          ref={trackRef}
          role="region"
          aria-label="Patient testimonials"
          tabIndex={0}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const track = event.currentTarget;
            const step = (track.firstElementChild?.getBoundingClientRect().width ?? 0) + parseFloat(getComputedStyle(track).columnGap);
            const left = event.key === "Home" ? 0 : event.key === "End" ? track.scrollWidth :
              track.scrollLeft + step * (event.key === "ArrowLeft" ? -1 : 1);
            track.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }}
          className="no-scrollbar mt-4 grid snap-x snap-mandatory auto-cols-[100%] grid-flow-col gap-4 overflow-x-auto pb-3 pt-2 sm:auto-cols-[calc((100%_-_1rem)/2)] lg:auto-cols-[calc((100%_-_2rem)/3)]"
        >
          {testimonials.map(({ name, quote, rating, date }, index) => (
            <figure key={index} className="flex min-w-0 snap-start flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <figcaption className="flex items-center gap-3">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-50 font-bold uppercase text-teal-800">
                  {name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("")}
                </span>
                <div className="min-w-0">
                  <p className="break-words font-semibold text-slate-900">{name}</p>
                  <Stars rating={rating} />
                </div>
              </figcaption>
              <blockquote className="whitespace-pre-line break-words text-sm leading-6 text-slate-700">{quote}</blockquote>
              <div className="mt-auto flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>Fatma Hospital feedback</span>
                <time dateTime={date}>{reviewDate(date)}</time>
              </div>
            </figure>
          ))}
        </div>
        <CarouselControls responsive trackRef={trackRef} itemCount={testimonials.length} itemLabel="review" />
        </>}
        <div className="mx-auto mt-5 flex max-w-4xl flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-5">
            <Image src="/images/google-maps-attribution.svg" alt="Google Maps" width={98} height={18} className="my-3" unoptimized />
            <div>
              <div className="flex items-center gap-2 text-slate-900">
                <strong className="text-xl">{googleProfile.rating}</strong>
                <Stars rating={googleProfile.rating} size={18} />
              </div>
              <p className="text-xs text-slate-600">{googleProfile.count} reviews · <time dateTime={googleProfile.checked}>{reviewDate(googleProfile.checked)}</time></p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm font-semibold">
            <a href={googleProfile.reviews} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-3 text-teal-800 hover:underline">
              View All Google Reviews <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a href={googleProfile.write} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-white hover:bg-teal-800">
              <PenLine size={16} aria-hidden="true" /> Write a Review
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
