"use client";

import { useRef } from "react";
import { Quote, Star } from "lucide-react";
import { useSite } from "@/lib/site-context";
import CarouselControls from "@/components/ui/CarouselControls";

export default function TestimonialsAndTPA() {
  const { HOSPITAL_CONFIG, testimonials } = useSite();
  const trackRef = useRef<HTMLDivElement>(null);
  return (
    <section id="testimonials" className="bg-white section-space">
      <div className="section-wrap">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Kind words from our community</p>
          <h2 className="section-title">Care that makes <span className="text-brand-700">a difference</span></h2>
        </div>
        <div className="mx-auto mt-5 flex max-w-3xl flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:px-6 md:mt-8 md:gap-4 md:py-4">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Google rating</span>
              <span className="font-numeric rounded-md bg-white px-2 py-1 text-sm font-bold text-slate-900">{HOSPITAL_CONFIG.rating} <span className="font-medium text-slate-500">/ 5.0</span></span>
            </div>
            <Star size={17} className="fill-amber-500 text-amber-500" aria-hidden />
            <span className="text-xs text-slate-500">{HOSPITAL_CONFIG.reviewCount} reviews</span>
          </div>
          <a
            href={HOSPITAL_CONFIG.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
          >
            Write a Review
          </a>
        </div>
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
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="clinical-card flex min-w-0 snap-start flex-col gap-4 p-5">
              <Quote size={22} className="text-brand-700" aria-hidden />
              <blockquote className="text-sm leading-6 text-slate-700">
                {"isSummary" in testimonial && testimonial.isSummary
                  ? testimonial.quote
                  : `“${testimonial.quote}”`}
              </blockquote>
              <figcaption className="mt-auto border-t border-slate-200 pt-4"><p className="text-sm font-bold text-slate-900">{testimonial.name}</p><p className="mt-1 text-xs text-slate-500">{testimonial.detail}</p></figcaption>
            </figure>
          ))}
        </div>
        <CarouselControls responsive trackRef={trackRef} itemCount={testimonials.length} itemLabel="testimonial" />
      </div>
    </section>
  );
}
