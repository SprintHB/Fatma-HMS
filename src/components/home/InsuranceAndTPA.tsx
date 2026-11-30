import { ShieldCheck } from "lucide-react";
import { partners } from "@/data/hospitalData";

export default function InsuranceAndTPA() {
  return (
    <section id="insurance" className="border-t border-slate-200 bg-white py-8 md:py-14">
      <div className="section-wrap">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Access made simpler</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Insurance &amp; TPA partners</h2>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={17} className="shrink-0 text-brand-700" aria-hidden="true" />
            Coverage is subject to your policy and provider terms.
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-7 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {partners.map((partner) => (
            <div key={partner} className="flex min-h-[56px] items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-center text-xs font-bold tracking-tight text-slate-500 transition hover:border-teal-200 hover:text-slate-800 sm:min-h-[76px] sm:text-sm">
              {partner}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">
          Partner names are displayed for informational purposes. Please verify accepted plans and eligibility with the hospital before your visit.
        </p>
      </div>
    </section>
  );
}
