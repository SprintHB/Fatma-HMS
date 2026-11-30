import { BadgeCheck, ClipboardCheck, HeartHandshake, ShieldCheck } from "lucide-react";

const qualityCards = [
  { icon: ShieldCheck, title: "Patient safety", description: "Clear, careful practices that put patient wellbeing first." },
  { icon: BadgeCheck, title: "NABL-standard lab", description: "Reliable diagnostics guided by recognised quality standards." },
  { icon: HeartHandshake, title: "24/7 critical care", description: "Experienced teams ready to support patients around the clock." },
];

export default function AboutTrustSection() {
  return (
    <section id="about" className="bg-white py-20 sm:py-24">
      <div className="section-wrap">
        <div className="grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-20">
          <div className="relative">
            <div className="relative min-h-[330px] overflow-hidden rounded-2xl bg-slate-100 sm:min-h-[420px]">
              <div role="img" aria-label="Modern hospital corridor with calm natural light" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=1100&q=85')" }} />
            </div>
            <div className="absolute -bottom-5 right-4 rounded-xl border border-slate-100 bg-white p-4 shadow-card sm:right-8 sm:p-5">
              <p className="text-2xl font-extrabold text-brand-700">Here for you</p>
              <p className="mt-1 text-xs text-slate-500">Every patient. Every day.</p>
            </div>
          </div>
          <div className="pt-3">
            <p className="eyebrow">A hospital that feels human</p>
            <h2 className="section-title">Experienced care. <span className="text-brand-700">Personal attention.</span></h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              At Fatma Hospital, good healthcare starts with listening. Our multidisciplinary teams bring together clinical experience, dependable diagnostics and genuine compassion — so you always know someone is looking out for you.
            </p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {["Experienced specialist doctors", "Modern diagnostic facilities", "Clear guidance at every step", "Care for the whole family"].map((item) => (
                <li className="flex items-start gap-2.5 text-sm font-medium text-slate-700" key={item}><ClipboardCheck size={18} className="mt-0.5 shrink-0 text-brand-700" />{item}</li>
              ))}
            </ul>
            <a href="#centres" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800">Explore our care <span aria-hidden="true">→</span></a>
          </div>
        </div>
        <div id="quality" className="mt-16 grid gap-4 sm:grid-cols-3">
          {qualityCards.map(({ icon: Icon, title, description }) => (
            <article key={title} className="flex gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm"><Icon size={22} /></span>
              <div><h3 className="font-bold text-slate-900">{title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
