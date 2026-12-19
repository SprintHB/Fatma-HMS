import { ChevronRight, HeartHandshake, Stethoscope, ClipboardList } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { IvfCopy } from "@/lib/ivf";
import AppointmentCta from "./AppointmentCta";

import type { Content } from "@/lib/catalog";

export function FertilityHighlight({ service, detail = false, preview = false }: {
  service: IvfCopy; detail?: boolean; preview?: boolean;
}) {
  const Heading = detail ? "h1" : "h2";
  return (
    <section id="ivf" aria-labelledby="ivf-title" className="section-wrap section-compact">
      {detail && (
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-sm text-slate-600">
          <Link href={preview ? "/admin/preview/ivf" : "/"} className="font-medium text-teal-800 hover:underline">Home</Link>
          <ChevronRight aria-hidden="true" size={14} />
          <span aria-current="page" className="min-w-0 break-words">{service.heading}</span>
        </nav>
      )}
      <div className="grid items-center gap-5 rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-4 sm:p-6 md:grid-cols-[1.1fr_1fr] lg:gap-10 lg:p-8">
        <div className="min-w-0 break-words lg:pl-2">
          <p className="eyebrow">Specialized fertility care</p>
          <Heading id="ivf-title" className="section-title mt-2">{service.heading}</Heading>
          <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">{service.overview}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <AppointmentCta label={service.appointmentCTA} fertility={preview ? "preview" : "request"} />
            {!detail && <Link prefetch={false} className="py-2 text-sm font-semibold text-teal-800 hover:underline"
              href={preview ? "/admin/preview/ivf-page" : "/ivf"}>Know More <span aria-hidden="true">→</span></Link>}
          </div>
        </div>
        <Image src={service.image} alt={service.imageAlt} width={1672} height={941}
          className="aspect-video w-full rounded-2xl object-cover" priority={detail}
          sizes="(min-width: 1280px) 520px, (min-width: 768px) 42vw, 90vw" />
      </div>
      {detail && (
        <section aria-labelledby="ivf-journey" className="mt-6 sm:mt-8">
          <h2 id="ivf-journey" className="text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Your Fertility Care Journey
          </h2>
          <div className="mt-4 grid auto-rows-fr gap-3 md:grid-cols-3 lg:gap-5">
            {[
              { title: "Personalized Consultation", copy: service.consultation, Icon: Stethoscope },
              { title: "Treatment Guidance", copy: service.guidance, Icon: ClipboardList },
              { title: "Coordinated Care", copy: service.referral, Icon: HeartHandshake },
            ].map(({ title, copy, Icon }) => (
              <article key={title} className="min-w-0 break-words rounded-2xl border border-teal-100 bg-teal-50/50 p-4 lg:p-5">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold leading-snug text-slate-900">
                  <Icon aria-hidden="true" size={21} strokeWidth={1.7} className="shrink-0 text-teal-700" />
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

export function LeadershipMessages({ messages }: { messages: Content["institution"]["leadership"] }) {
  return messages.filter(m => m.published).map((m, index) => (
    <section key={index} className="section-wrap section-compact">
      <article className="clinical-card grid items-center gap-5 p-5 sm:grid-cols-[160px_1fr] sm:gap-8 sm:p-8">
        <Image src={m.photo} alt={m.name} width={160} height={192} className="mx-auto h-48 rounded-xl object-cover object-top" />
        <div className="min-w-0">
          <h2 className="section-title">{m.heading}</h2>
          <p className="mt-3 whitespace-pre-line leading-7 text-slate-700">{m.message}</p>
          {m.signature && <Image alt="" width={150} height={60} src={m.signature} className="mt-4 h-14 object-contain object-left" />}
          <p className="mt-3 font-bold text-teal-800">{m.name}</p>
          <p className="text-sm text-slate-600">{m.designation}</p>
        </div>
      </article>
    </section>
  ));
}

export function Awards({ items }: { items: Content["awards"] }) {
  const awards = items.filter(a => a.published);
  if (!awards.length) return null;
  return (
    <section id="awards" className="section-wrap section-compact">
      <h2 className="section-title">Awards and Recognition</h2>
      {awards.map((award, index) => (
        <article className="clinical-card mt-5 p-5 sm:p-7" key={index}>
          <p className="eyebrow">{award.issuingOrganization} · {award.year}</p>
          <h3 className="mt-2 text-xl font-bold">{award.title}</h3>
          <p className="mt-2 font-semibold text-teal-800">{award.recipients}</p>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{award.description}</p>
          {award.photos.length > 0 && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {award.photos.map((src, i) => (
                <Image key={i} src={src} alt={award.title + " · " + (i + 1)} width={400} height={250}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                  className="aspect-[8/5] w-full rounded-xl bg-slate-50 object-contain" />
              ))}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
