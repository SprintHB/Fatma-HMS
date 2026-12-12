"use client";

import { useRef } from "react";
import { Quote, Star } from "lucide-react";
import { useSite } from "@/lib/site-context";
import CarouselControls from "@/components/ui/CarouselControls";

export default function TestimonialsAndTPA() {
  const { HOSPITAL_CONFIG, testimonials } = useSite();
  const trackRef = useRef<HTMLDivElement>(null);
  return (
    <section id="testimonials" className="bg-white py-10 md:py-20">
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
            <span className="flex gap-0.5 text-amber-500" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }, (_, index) => <Star key={index} size={17} className="fill-current" aria-hidden="true" />)}
            </span>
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
          className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 md:mt-10 md:grid md:grid-cols-3 md:overflow-visible"
        >
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="clinical-card flex h-full w-[84vw] max-w-[320px] shrink-0 snap-start flex-col p-6 md:w-auto md:max-w-none">
              <div className="flex items-center justify-between"><Quote size={22} className="text-brand-700" /><span className="flex gap-0.5 text-amber-500" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} className="fill-current" />)}</span></div>
              <blockquote className="mt-5 text-sm leading-7 text-slate-700">
                {"isSummary" in testimonial && testimonial.isSummary
                  ? testimonial.quote
                  : `“${testimonial.quote}”`}
              </blockquote>
              <figcaption className="mt-auto border-t border-slate-200 pt-4"><p className="text-sm font-bold text-slate-900">{testimonial.name}</p><p className="mt-1 text-xs text-slate-500">{testimonial.detail}</p></figcaption>
            </figure>
          ))}
        </div>
        <CarouselControls trackRef={trackRef} itemCount={testimonials.length} itemLabel="testimonial" />
      </div>
    </section>
  );
}
