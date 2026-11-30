import { Quote, ShieldCheck, Star } from "lucide-react";
import { partners, testimonials } from "@/data/hospitalData";

export default function TestimonialsAndTPA() {
  return (
    <section id="testimonials" className="bg-white py-20 sm:py-24">
      <div className="section-wrap">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Kind words from our community</p>
          <h2 className="section-title">Care that makes <span className="text-brand-700">a difference</span></h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 sm:p-7">
              <div className="flex items-center justify-between"><Quote size={22} className="text-brand-700" /><span className="flex gap-0.5 text-amber-500" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} className="fill-current" />)}</span></div>
              <blockquote className="mt-5 text-sm leading-7 text-slate-700">“{testimonial.quote}”</blockquote>
              <figcaption className="mt-6 border-t border-slate-200 pt-4"><p className="text-sm font-bold text-slate-900">{testimonial.name}</p><p className="mt-1 text-xs text-slate-500">{testimonial.detail}</p></figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-20 border-t border-slate-200 pt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="eyebrow">Access made simpler</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Insurance & TPA partners</h2></div>
            <div className="inline-flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={17} className="text-brand-700" /> Coverage is subject to your policy and provider terms.</div>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {partners.map((partner) => <div key={partner} className="flex min-h-[76px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-center text-sm font-bold tracking-tight text-slate-500 transition hover:border-teal-200 hover:text-slate-800">{partner}</div>)}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">Partner names are displayed for informational purposes. Please verify accepted plans and eligibility with the hospital before your visit.</p>
        </div>
      </div>
    </section>
  );
}
