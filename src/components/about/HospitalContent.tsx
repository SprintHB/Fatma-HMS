import AchievementCard from "@/components/AchievementCard";
import type { Achievement } from "@/lib/announcements";
import { Award, ImageIcon, ChevronRight, HeartHandshake, Stethoscope, ClipboardList } from "lucide-react";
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
        <Image unoptimized={service.image.startsWith("/api/")} src={service.image} alt={service.imageAlt} width={1672} height={941}
          className="aspect-video w-full rounded-2xl object-cover" priority={detail}
          sizes="(min-width: 1280px) 520px, (min-width: 768px) 42vw, 90vw" />
      </div>
      {detail && (
        <section aria-labelledby="ivf-journey" className="mt-6 sm:mt-8">
          <h2 id="ivf-journey" className="text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            How We Support You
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
        <Image unoptimized={m.photo.startsWith("/api/")} src={m.photo} alt={m.name} width={160} height={192} className="mx-auto h-48 rounded-xl object-cover object-top" />
        <div className="min-w-0">
          <h2 className="section-title">{m.heading}</h2>
          <p className="mt-3 whitespace-pre-line leading-7 text-slate-700">{m.message}</p>
          {m.signature && <Image alt="" width={150} height={60} unoptimized={m.signature.startsWith("/api/")} src={m.signature} className="mt-4 h-14 object-contain object-left" />}
          <p className="mt-3 font-bold text-teal-800">{m.name}</p>
          <p className="text-sm text-slate-600">{m.designation}</p>
        </div>
      </article>
    </section>
  ));
}

export function Awards({ items, preview = false, achievements=[] }: { items: Content["awards"]; preview?: boolean; achievements?:Achievement[] }) {
  if (!items.length && !achievements.length) return null;
  return (
    <section id="awards" aria-labelledby="awards-heading" className="section-wrap section-compact">
      <h2 id="awards-heading" className="section-title">Awards &amp; Recognition</h2>
      {achievements.map(item=><div className="mt-5" key={item.id}><AchievementCard item={item}/></div>)}
      {items.map((award, index) => {
        const media = [...award.photos, award.certificate].filter(Boolean);
        const date = /^\d{4}-\d{2}-\d{2}$/.test(award.year) && Number.isFinite(Date.parse(award.year))
          ? new Date(award.year).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "UTC" })
          : award.year;
        const facts = [
          ["Recipients", award.recipients],
          ["Issued by", award.issuingOrganization],
          ["Awarded", date],
        ].filter(([, value]) => value.trim());
        return (
          <article key={index} className="mt-5 grid min-w-0 items-center gap-5 rounded-3xl border border-teal-100 bg-white p-4 shadow-sm md:grid-cols-[1fr_1.1fr] md:gap-8 md:p-6 lg:p-8">
            <div className="min-w-0">
              {media.length ? media.map((src, i) => {
                const certificate = src === award.certificate;
                return (
                  <a key={i} href={src} target="_blank" rel="noopener"
                    className="mt-3 block rounded-xl bg-slate-50 p-2 text-center text-sm font-semibold text-teal-800 first:mt-0 hover:underline">
                    <div className="relative aspect-[3/2]">
                      <Image unoptimized={src.startsWith("/api/")} src={src} alt={certificate ? award.title + " certificate" : award.title + " ceremony photograph " + (i + 1)}
                        fill loading="lazy" sizes="(min-width: 1280px) 540px, (min-width: 768px) 45vw, 92vw"
                        className="object-contain" />
                    </div>
                    <span className="inline-flex min-h-11 items-center">{certificate ? "View certificate" : "View photograph"} ↗</span>
                  </a>
                );
              }) : preview && (
                <div className="flex aspect-[3/2] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-teal-300 bg-teal-50 px-5 text-center text-sm text-teal-900">
                  <ImageIcon size={34} strokeWidth={1.5} aria-hidden />
                  <strong>Image placeholder</strong>
                  <span>Awaiting an authorized ceremony photo or certificate.</span>
                </div>
              )}
            </div>
            <div className="min-w-0 break-words">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-800">
                <Award size={23} aria-hidden />{preview ? "Draft · Pending verification" : "Recognition"}
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-slate-900 lg:text-3xl">{award.title}</h3>
              {award.subtitle && <p className="mt-2 font-semibold text-teal-800">{award.subtitle}</p>}
              <p className="mt-3 whitespace-pre-line leading-7 text-slate-700">{award.description}</p>
              {facts.length > 0 && (
                <dl className="mt-4 space-y-2 border-t border-amber-200 pt-4 text-sm">
                  {facts.map(([label, value]) => <div key={label} className="grid gap-1 sm:grid-cols-[7rem_1fr]">
                    <dt className="font-medium text-slate-600">{label}</dt>
                    <dd className="whitespace-pre-line font-semibold text-slate-900">{value}</dd>
                  </div>)}
                </dl>
              )}
              {preview && !award.approved && <p className="mt-4 border-t border-amber-200 pt-3 text-sm text-slate-600">
                Draft wording and award details require hospital verification.
              </p>}
            </div>
          </article>
        );
      })}
    </section>
  );
}
