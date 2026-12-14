import Image from "next/image";
import type { TeamProfile } from "@/lib/teamProfiles";

export default function TeamSection({ title, profiles }: { title: string; profiles: TeamProfile[] }) {
  if (!profiles.length) return null;
  const single = profiles.length === 1;
  return (
    <section aria-label={title} className="section-wrap section-space">
      <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
      <div className={single ? "mx-auto mt-6 max-w-lg" : "mx-auto mt-7 grid max-w-5xl auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
        {profiles.map(person => (
          <article key={person.id} className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${single ? "flex items-center" : "mx-auto w-full max-w-sm"}`}>
            <div className={`relative aspect-square shrink-0 bg-slate-50 ${single ? "w-2/5" : "w-full"}`}>
              {/^\/(images|api\/media|api\/portraits)\//.test(person.photo) && (
                <Image src={person.photo} alt={person.imageAlt || person.name} fill loading="lazy"
                  unoptimized={person.photo.startsWith("/api/portraits/")}
                  sizes={single ? "(max-width: 540px) 40vw, 205px" : "(min-width: 1024px) 328px, (min-width: 640px) 48vw, 95vw"}
                  className="object-contain" />
              )}
            </div>
            <div className="min-w-0 break-words p-4 text-sm leading-6 text-slate-600 sm:p-5">
              <h3 className="text-lg font-bold text-slate-900">{person.name}</h3>
              {person.designation && <p className="font-semibold text-teal-800">{person.designation}</p>}
              {person.department && <p>{person.department}</p>}
              {person.qualifications && <p>{person.qualifications}</p>}
              {person.biography && <p className="mt-3">{person.biography}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
