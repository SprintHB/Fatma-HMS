import { Awards, LeadershipMessages } from "@/components/about/HospitalContent";
import Image from "next/image";
import Link from "next/link";
import { Award, BadgeCheck, ClipboardCheck, HeartPulse, UsersRound } from "lucide-react";
import { site } from "@/lib/store";

export default async function AboutTrustSection() {
  const { hospitalImages, institution, awards, hospitalMilestones } = await site();
  const principles = [institution.vision, institution.mission];
  const icons = [BadgeCheck, HeartPulse, UsersRound, Award];
  return (
    <section id="about" className="bg-white section-space">
      <div className="section-wrap">
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-12">
          <div className="relative">
            <div className="relative min-h-[220px] overflow-hidden rounded-2xl bg-slate-100 sm:min-h-[320px] lg:min-h-[340px]">
              <Image
                src={hospitalImages.about}
                alt="Fatma Hospital 24/7 Trauma and Multispeciality Building in Line Bazar, Purnia"
                fill
                sizes="(min-width: 1280px) 520px, (min-width: 1024px) 45vw, 100vw"
                className="object-cover object-center"
              />
            </div>
          </div>
          <div className="pt-1 lg:pt-3">
            <p className="eyebrow">About Fatma Hospital</p>
            <h2 className="section-title">Specialist care <span className="text-brand-700">close to home</span></h2>
            <p className="mt-4 text-base leading-7 text-slate-600 md:mt-5">
              At Fatma Hospital in Line Bazar, Purnea, patients can access consultations, diagnostics and emergency care in one place.
            </p>
            <ul id="quality" className="mt-5 grid gap-3 sm:grid-cols-2 md:mt-7">
              {["24/7 trauma & emergency care", "ICU & Level-2 NICU", "24-hour dialysis support", "Cashless insurance & TPA"].map((item) => (
                <li className="flex items-start gap-2.5 text-sm font-medium text-slate-700" key={item}><ClipboardCheck size={18} className="mt-0.5 shrink-0 text-brand-700" />{item}</li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-brand-700">
              <a href="#centres" className="py-2 hover:underline">Explore our care →</a>
              <Link prefetch={false} href="/about" className="py-2 hover:underline">About the hospital →</Link>
            </div>
          </div>
        </div>
      </div>
      <LeadershipMessages messages={institution.leadership} />
      {principles.some(item => item.published) && (
        <div className="section-wrap mt-6 grid gap-4 sm:grid-flow-col sm:auto-cols-fr">
          {principles.map((item, index) => item.published && (
            <div key={index} className="rounded-2xl bg-teal-50 p-5">
              <h3 className="font-display text-lg font-bold text-teal-900">{index ? "Our Mission" : "Our Vision"}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{item.text}</p>
            </div>
          ))}
        </div>
      )}
      <Awards items={awards} />
      {hospitalMilestones.length > 0 && (
        <div className="section-wrap mt-7 md:mt-9">
          <h3 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">Hospital milestones &amp; community updates</h3>
          <div className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {hospitalMilestones.map((milestone, index) => {
              const Icon = icons[index] ?? Award;
              return (
                <article key={milestone.title} className="clinical-card flex gap-3 p-4 lg:block lg:p-5">
                  <Icon className="shrink-0 text-teal-700 lg:mb-3" size={22} aria-hidden />
                  <div>
                    <h4 className="text-sm font-bold leading-5">{milestone.title}</h4>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{milestone.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
