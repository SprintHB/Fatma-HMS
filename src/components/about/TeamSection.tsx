import Image from "next/image";
import type { TeamProfile } from "@/lib/teamProfiles";

export default function TeamSection({
  title, profiles, horizontal = false,
}: { title: string; profiles: TeamProfile[]; horizontal?: boolean }) {
  if (!profiles.length) return null;
  const layout = horizontal
    ? profiles.length === 1 ? "max-w-lg" : "max-w-4xl md:grid-cols-2"
    : "max-w-[868px] sm:grid-cols-2 lg:grid-cols-3";
  const card = horizontal ? "flex items-center" : "mx-auto w-full max-w-[276px]";
  const photo = horizontal ? "w-[34%] max-w-36 shrink-0" : "w-full";
  return (
    <section aria-label={title} className="section-wrap section-compact">
      <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
      <div className={`mx-auto mt-6 grid auto-rows-fr gap-5 ${layout}`}>
        {profiles.map(person => (
          <article key={person.id} className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${card}`}>
            <div className={`relative aspect-square bg-slate-50 ${photo}`}>
              {/^\/(images|api\/media|api\/portraits)\//.test(person.photo) && (
                <Image src={person.photo} alt={person.imageAlt || person.name} fill loading="lazy"
                  unoptimized={person.photo.startsWith("/api/portraits/")}
                  sizes={horizontal ? "(max-width: 460px) 32vw, 144px" : "276px"}
                  className="object-contain" />
              )}
            </div>
            <div className="min-w-0 break-words p-4 text-sm leading-6 text-slate-600">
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
