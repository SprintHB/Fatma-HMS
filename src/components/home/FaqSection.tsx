"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useSite } from "@/lib/site-context";

export default function FaqSection() {
  const { hospitalFaqs } = useSite();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-slate-50 py-10 md:py-20">
      <div className="section-wrap">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Helpful information</p>
          <h2 className="section-title">Frequently asked questions</h2>
          <p className="mt-3 leading-6 text-slate-600 md:mt-4 md:leading-7">
            Quick answers about appointments, hospital services and patient support.
          </p>
        </div>
        <div className="mx-auto mt-6 max-w-3xl divide-y divide-slate-200 border-y border-slate-200 md:mt-8">
          {hospitalFaqs.map(({ question, answer }, index) => {
            const isOpen = openIndex === index;
            const answerId = `faq-answer-${index}`;
            return (
              <article key={question}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-5 py-4 text-left text-sm font-semibold leading-6 text-slate-900 transition hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 md:py-5 md:text-base"
                  >
                    {question}
                    <ChevronDown
                      size={19}
                      aria-hidden="true"
                      className={`shrink-0 text-brand-700 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </h3>
                <div
                  id={answerId}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-2xl pb-5 pr-8 text-sm leading-6 text-slate-600">{answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
