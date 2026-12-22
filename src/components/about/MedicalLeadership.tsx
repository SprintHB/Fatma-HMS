import DoctorAchievements, {type DoctorAward} from "@/components/doctors/DoctorAchievements";
import Image from "next/image";
import Link from "next/link";
import type { Catalog } from "@/lib/catalog";

// Existing hospital copy, keyed by permanent doctor ID. Profile fields come from the published catalog.
const introductions = [
  {
    id: "dr-md-tanweer-alam",
    text: "Our commitment is to deliver safe, modern surgical and critical care in Purnea with clinical precision, transparency, and genuine empathy for every family.",
  },
  {
    id: "dr-nikhat-fatma",
    text: "Every patient deserves dignified, attentive medical care in a safe and supportive environment—from routine consultations to maternal and critical care.",
  },
];

export default function MedicalLeadership({
  doctors, overview = false, awards = [],
}: { doctors: Catalog["DOCTORS"]; overview?: boolean; awards?:DoctorAward[] }) {
  const leaders = introductions.flatMap(({ id, text }) => {
    const doctor = doctors.find(d => d.id === id);
    return doctor ? [{ doctor, text }] : [];
  });
  if (!leaders.length) return null;

  return (
    <section className="section-wrap section-compact" aria-labelledby="medical-leadership">
      <h2 id="medical-leadership" className="section-title text-center">Medical Leadership</h2>
      <div className={`mx-auto mt-6 grid gap-5 ${leaders.length === 1 ? "max-w-xl" : overview ? "max-w-4xl md:grid-cols-2" : "lg:grid-cols-2"}`}>
        {leaders.map(({ doctor, text }) => (
          <article key={doctor.id} className={`grid items-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${overview ? "grid-cols-[25%_1fr]" : "sm:grid-cols-[38%_1fr]"}`}>
            {doctor.image && (
              <div className={`relative aspect-square w-full overflow-hidden bg-slate-50 ${overview ? "" : "mx-auto max-w-72 sm:max-w-none"}`}>
                <Image unoptimized={doctor.image.startsWith("/api/")} src={doctor.image} alt={doctor.name} fill className="object-contain"
                  sizes={overview ? "112px" : "(max-width: 639px) 288px, (max-width: 1023px) 38vw, 224px"} />
              </div>
            )}
            <div className={`min-w-0 ${overview ? "p-4" : "p-5 sm:p-6"} ${doctor.image ? "" : "col-span-full"}`}>
              <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{doctor.role}</span>
              <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{doctor.name}</h3>
              {!overview && <>
                <p className="mt-1 text-sm font-semibold text-teal-800">{doctor.qualification}</p>
                <p className="mt-1 text-sm text-slate-600">{doctor.title}</p>
                <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">{text}</p>
                <DoctorAchievements awards={awards} doctorId={doctor.id}/>
              </>}
            </div>
          </article>
        ))}
      </div>
      {overview && (
        <div className="mt-5 text-center">
          <Link prefetch={false} href="/about/leadership" className="text-sm font-semibold text-teal-800 hover:underline">
            Meet Our Leadership <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </section>
  );
}
