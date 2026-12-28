"use client";

import { useHindi } from "@/lib/useHindi";
import { useSite } from "@/lib/site-context";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Notice } from "./notices";

export default function NoticeBody({ notice }: { notice: Notice }) {
  const [hi, choose] = useHindi();
  const i = hi ? 1 : 0;
  const { HOSPITAL_CONFIG: hospital } = useSite();
  const contents = hi ? "इस पन्ने पर" : "On this page";
  return (
    <main lang={hi ? "hi" : "en-IN"}>
      <div className="border-b border-teal-100 bg-gradient-to-br from-teal-50 via-white to-slate-50">
        <div className="section-wrap py-9 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
              {hi ? "रोगी जानकारी" : "Patient information"}
            </p>
            <div role="group" aria-label={hi ? "भाषा" : "Language"} className="flex rounded-full border border-teal-200 bg-white p-1">
              {["English", "हिन्दी"].map((label, index) => (
                <button key={label} lang={index ? "hi" : "en"} aria-pressed={i === index}
                  onClick={() => choose(index === 1)}
                  className="min-h-10 rounded-full px-5 text-sm font-semibold text-teal-800 aria-pressed:bg-teal-800 aria-pressed:text-white">
                  {label}
                </button>
              ))}
            </div>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">{notice.title[i]}</h1>
          <p className="mt-4 max-w-2xl leading-7 text-slate-600">{notice.summary[i]}</p>
          <p className="mt-4 text-sm font-medium text-amber-900">{hi ? "मसौदा · अस्पताल की स्वीकृति बाकी है" : "Draft · Awaiting hospital approval"}</p>
        </div>
      </div>
      <div className="section-wrap grid items-start gap-7 py-9 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14 lg:py-14">
        <nav aria-label={contents} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h2 className="mb-3 font-bold text-slate-900">{contents}</h2>
          <ol className="list-decimal pl-5 text-sm font-medium text-teal-800 marker:text-teal-600">
            {notice.sections.map(([heading], n) => (
              <li key={n}><a className="block py-2 hover:underline" href={`#section-${n+1}`}>{heading[i]}</a></li>
            ))}
          </ol>
        </nav>
        <article className="min-w-0 max-w-3xl divide-y divide-slate-200">
          {notice.sections.map(([heading, text, contact], n) => (
            <section key={n} id={`section-${n+1}`} className="scroll-mt-36 py-6 first:pt-0">
              <h2 className="text-xl font-bold leading-8 text-slate-900">{heading[i]}</h2>
              <p className="mt-2 leading-7 text-slate-700">{text[i]}</p>
              {contact && <address className="mt-4 space-y-3 rounded-xl bg-teal-50 p-4 not-italic text-teal-900 [&_svg]:mt-1 [&_svg]:shrink-0">
                {hospital.phone && <a className="flex gap-3 underline" href={"tel:"+hospital.phone}><Phone size={18} aria-hidden />{hospital.phoneDisplay || hospital.phone}</a>}
                {hospital.email && <a className="flex gap-3 underline [overflow-wrap:anywhere]" href={"mailto:"+hospital.email}><Mail size={18} aria-hidden />{hospital.email}</a>}
                {hospital.address && <p className="flex gap-3"><MapPin size={18} aria-hidden />{hospital.address}</p>}
              </address>}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
