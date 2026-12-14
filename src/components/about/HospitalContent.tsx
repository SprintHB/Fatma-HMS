import Image from "next/image";
import { site } from "@/lib/store";
import AppointmentCta from "./AppointmentCta";

import type { Content } from "@/lib/catalog";

export async function FertilityHighlight({ detail = false }: { detail?: boolean }) {
  const { ivf: service, DOCTORS } = await site();
  const doctor = DOCTORS.find(d => d.showInDirectory && d.id === service.doctorId);
  const Heading = detail ? "h1" : "h2";
  if (!service.published) return null;
  return (
    <section id="ivf" aria-labelledby="ivf-title" className="section-compact bg-teal-800 text-white">
      <div className="section-wrap grid items-center gap-5 md:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <Heading id="ivf-title" className="font-display text-2xl font-bold sm:text-3xl">IVF &amp; Fertility Care</Heading>
          <p className="mt-2 font-semibold text-teal-50">In association with {service.associatedCentre}</p>
          <p className="mt-2 max-w-3xl text-sm leading-6">{service.overview}</p>
          {doctor && <a className="mt-3 block font-semibold underline" href={"/doctors#" + doctor.id}>{doctor.name} · {doctor.title}</a>}
          {detail ? <div className="mt-5 max-w-3xl text-sm leading-6">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                ["Treatment", service.treatment],
                ["Consultation process", service.consultationProcess],
                ["Fatma Hospital", service.hospitalResponsibilities],
                [service.associatedCentre, service.partnerResponsibilities],
              ].map(([title, text], index) => (
                <div key={index}>
                  <dt className="break-words font-bold">{title}</dt>
                  <dd className="whitespace-pre-line break-words">{text}</dd>
                </div>
              ))}
            </dl>
          </div> : <a className="mt-3 inline-block py-2 font-bold underline underline-offset-4" href="/ivf">Treatment and consultation details →</a>}
        </div>
        <div className="grid max-w-xs justify-items-start gap-3 md:justify-items-center">
          {service.image && <Image src={service.image} alt={service.imageAlt} width={320} height={180} sizes="320px" className="aspect-video w-full rounded-xl object-cover" />}
          {service.logo && <Image src={service.logo} alt={service.associatedCentre} width={160} height={72} className="h-16 rounded-xl bg-white object-contain p-2" />}
          <AppointmentCta label={service.appointmentCTA} doctorId={doctor?.onlineBooking ? doctor.id : undefined} />
        </div>
      </div>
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
