import { BedDouble, CalendarDays, Stethoscope, UsersRound } from "lucide-react";
import { site } from "@/lib/store";
import { AnimatedCounter, Reveal } from "@/components/ui/MotionPrimitives";

const statIcons = {
  calendar: CalendarDays,
  stethoscope: Stethoscope,
  bed: BedDouble,
  patients: UsersRound,
};

export default async function HospitalStatsBar() {
  const { hospitalStats, DOCTORS } = (await site());
  const revealDelays = [0, 75, 150, 225] as const;

  return (
    <section aria-label="Fatma Hospital at a glance" className="border-y border-slate-200 bg-slate-50 py-6 md:py-10">
      <div className="section-wrap grid grid-cols-2 gap-6 lg:grid-cols-4">
        {hospitalStats.map(({ value, label, icon }, index) => {
          const Icon = statIcons[icon];
          const count = icon === "stethoscope" ? String(DOCTORS.filter(d => d.showInDirectory).length) : value;
          return (
            <Reveal key={label} delay={revealDelays[index] ?? 0}>
              <article className="flex items-center gap-3 sm:gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand-700">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"><AnimatedCounter value={count} /></p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-600 sm:text-sm">{label}</p>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
