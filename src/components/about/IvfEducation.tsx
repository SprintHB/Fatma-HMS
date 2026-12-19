import Image from "next/image";
import { ChevronDown, Info } from "lucide-react";
import type { Education } from "@/lib/ivfEducation";
import AppointmentCta from "./AppointmentCta";

const steps = [
  ["firstVisit", "Initial Fertility Consultation", "At Fatma Hospital", "consultation", "A doctor listening to a couple during a fertility consultation"],
  ["planning", "Treatment Planning & Referral", "Coordinated by Fatma Hospital", "plan", "A doctor explaining a treatment checklist"],
  ["process", "IVF Treatment Process", "At an associated fertility centre", "development", "Simplified view of sperm approaching an egg and an early four-cell embryo"],
  ["followUp", "Follow-up & Guidance", "As advised by the treating specialist", "follow-up", "A doctor discussing when to take a pregnancy test"],
] as const;

const questions = [
  ["meaning", "What is IVF?"],
  ["availability", "Can I consult a fertility specialist at Fatma Hospital?"],
  ["location", "Are IVF procedures performed at Fatma Hospital?"],
  ["coordination", "How does coordinated fertility care work?"],
  ["booking", "How can I book a fertility consultation?"],
] as const;

const heading = "font-display text-2xl font-bold text-slate-900 sm:text-3xl";

export default function IvfEducation({ copy, label, preview = false }: {
  copy: Education; label: string; preview?: boolean;
}) {
  return <div id="education" className="section-wrap break-words pb-8 lg:pb-12">
    <section className="mx-auto max-w-4xl text-center">
      <h2 className={heading}>What is IVF?</h2>
      <p className="mt-3 leading-7 text-slate-700">{copy.definition}</p>
    </section>

    <section className="mt-7 sm:mt-9">
      <h2 className={heading + " text-center"}>Understanding Your IVF Journey</h2>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:gap-5">
        {steps.map(([key, title, location, image, alt], index) => (
          <li key={key} className="min-w-0">
            <article className="grid h-full grid-cols-[32%_1fr] items-center gap-x-3 overflow-hidden rounded-2xl border border-teal-100 bg-white p-3 shadow-sm sm:flex sm:flex-col sm:items-stretch sm:p-0">
              <div className="flex justify-center overflow-hidden rounded-xl bg-[#effbf9] sm:rounded-none">
                <Image src={"/images/ivf/" + image + ".svg"} unoptimized alt={alt} loading="lazy"
                  width={480} height={320} className="aspect-[3/2] h-auto w-full max-w-[234px]" />
              </div>
              <div className="sm:px-4 sm:pt-4">
                <span className="text-xs font-bold uppercase tracking-widest text-teal-800">Step 0{index+1}</span>
                <h3 className="mt-1 font-display text-base font-bold leading-snug text-slate-900 sm:min-h-12 sm:text-lg">{title}</h3>
              </div>
              <p className="col-span-2 my-2 text-[15px] leading-6 text-slate-700 sm:flex-1 sm:px-4">{copy[key]}</p>
              <p className="col-span-2 border-t border-teal-100 pt-2 text-sm font-semibold text-teal-800 sm:mx-4 sm:mb-4 sm:mt-1 sm:min-h-[3rem]">{location}</p>
            </article>
          </li>
        ))}
      </ol>
      <aside className="mt-4 flex gap-3 rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-950">
        <Info aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-teal-700" />
        <p>Fertility consultations are available at Fatma Hospital. IVF procedures are performed at an associated fertility centre. Individual treatment plans and outcomes may vary.</p>
      </aside>
    </section>

    <section className="mx-auto my-8 max-w-4xl">
      <h2 className={heading + " mb-4 text-center"}>Frequently Asked Questions</h2>
      <div className="divide-y divide-slate-200 border-y border-slate-200">
        {questions.map(([key, question]) => (
          <details key={key} name="ivf-questions" className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold text-slate-900 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700 [&::-webkit-details-marker]:hidden">
              {question}<ChevronDown aria-hidden="true" size={20} className="shrink-0 text-teal-700 group-open:rotate-180" />
            </summary>
            <p className="pb-4 leading-7 text-slate-700">{copy[key]}</p>
          </details>
        ))}
      </div>
    </section>

    <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5 lg:flex-row lg:items-center lg:p-7">
      <div className="max-w-3xl">
        <h2 className="font-display text-xl font-bold text-teal-950 sm:text-2xl">Take the First Step Towards Your Fertility Journey</h2>
        <p className="mt-2 leading-6 text-slate-700">{copy.invitation}</p>
      </div>
      <div className="max-w-full shrink-0">
        <AppointmentCta label={label} fertility={preview ? "preview" : "request"} />
      </div>
    </section>
  </div>;
}
