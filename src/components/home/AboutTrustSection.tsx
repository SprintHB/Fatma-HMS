import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ClipboardCheck, HeartHandshake, ShieldCheck } from "lucide-react";
import { site } from "@/lib/store";



export default async function AboutTrustSection() {
  const { HOSPITAL_CONFIG, hospitalImages, hospitalMilestones } = (await site());
  const qualityCards = [
    { icon: ShieldCheck, title: "Patient Safety & Quality Care", description: HOSPITAL_CONFIG.accreditationHeadline },
    { icon: BadgeCheck, title: "Cashless Insurance & TPA", description: "Support for patients using accepted cashless insurance and TPA services." },
    { icon: HeartHandshake, title: "24/7 Trauma & Accidental Care", description: "ICU, Level-2 NICU and 24-hour dialysis support for critical care needs." },
  ];
  return (
    <section id="about" className="bg-white section-space">
      <div className="section-wrap">
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-20">
          <div className="relative">
            <div className="relative min-h-[220px] overflow-hidden rounded-2xl bg-slate-100 sm:min-h-[320px] lg:min-h-[420px]">
              <Image
                src={hospitalImages.about}
                alt="Fatma Hospital 24/7 Trauma and Multispeciality Building in Line Bazar, Purnia"
                fill
                sizes="(min-width: 1280px) 520px, (min-width: 1024px) 45vw, 100vw"
                className="object-cover object-center"
              />
            </div>
            <div className="clinical-card absolute -bottom-4 right-3 flex max-w-[calc(100%-1rem)] items-start gap-3 p-3 sm:-bottom-5 sm:right-8 sm:max-w-[310px] sm:p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand-700 ring-1 ring-inset ring-teal-600/15">
                <BadgeCheck size={19} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold leading-5 text-slate-900">NABH (Entry Level) Pre-Accredited</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-600">Patient Safety &amp; Quality of Care</p>
              </div>
            </div>
          </div>
          <div className="pt-1 lg:pt-3">
            <p className="eyebrow">Seemanchal&apos;s first NABH (Entry Level) pre-accredited hospital</p>
            <h2 className="section-title">Another step towards <span className="text-brand-700">patient safety &amp; quality care.</span></h2>
            <p className="mt-4 text-base leading-7 text-slate-600 md:mt-5">
              Fatma Hospital is a complete multispeciality hospital with a trauma centre in Line Bazar, Purnea. Our teams provide specialist care, dependable diagnostics and thoughtful support for patients and families.
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 md:mt-7">
              {["24/7 trauma & emergency care", "ICU & Level-2 NICU", "24-hour dialysis support", "Cashless insurance & TPA"].map((item) => (
                <li className="flex items-start gap-2.5 text-sm font-medium text-slate-700" key={item}><ClipboardCheck size={18} className="mt-0.5 shrink-0 text-brand-700" />{item}</li>
              ))}
            </ul>
            <a href="#centres" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800 md:mt-7">Explore our care <span aria-hidden="true">→</span></a>
            <Link prefetch={false} href="/about" className="ml-5 mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800 md:mt-7">Learn more about our hospital <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div id="quality" className="mt-8 grid gap-2.5 md:mt-16 md:grid-cols-3 md:gap-4">
          {qualityCards.map(({ icon: Icon, title, description }) => (
            <article key={title} className="clinical-card flex h-full items-start gap-3 p-4 md:block md:p-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand-700 ring-1 ring-inset ring-teal-600/15 md:h-11 md:w-11 md:rounded-xl"><Icon size={20} /></span>
              <div><h3 className="text-sm font-bold text-slate-900 md:mt-4 md:text-base">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-600 md:mt-1.5 md:text-sm md:leading-6">{description}</p></div>
            </article>
          ))}
        </div>
        <div className="mt-8 md:mt-12">
          <div className="mb-4 max-w-2xl">
            <p className="eyebrow">Care beyond the clinic</p>
            <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Hospital milestones &amp; community updates</h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3 md:gap-4">
            {hospitalMilestones.map((milestone) => (
              <article key={milestone.title} className="clinical-card flex h-full flex-col p-6">
                <h4 className="text-sm font-bold text-slate-900">{milestone.title}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-600">{milestone.description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
