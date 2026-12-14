import Link from "next/link";
import { notFound } from "next/navigation";
import TeamSection from "@/components/about/TeamSection";
import DoctorsPageClient from "@/components/doctors/DoctorsPageClient";
import DoctorsDirectory from "@/components/home/DoctorsDirectory";
import { SiteProvider } from "@/lib/site-context";
import { defaults } from "@/lib/catalog";
import { latestProfiles, mayReview, portrait } from "@/lib/portraitReview";
import type { TeamProfile } from "@/lib/teamProfiles";

export const metadata = { title: "Private profile review", robots: { index: false, follow: false } };

function ordered(profiles: TeamProfile[]) {
  return profiles.filter(p => !p.archived).sort((a,b) => a.displayOrder - b.displayOrder);
}

export default async function Preview({ params }: {params: Promise<{view:string}>}) {
  const { view } = await params;
  if (!["about", "doctors", "home"].includes(view) ||
    !await mayReview(view === "about" ? ["management", "clinicalStaff"] : ["DOCTORS"])) notFound();
  const banner = <nav className="flex flex-wrap justify-center gap-4 bg-slate-900 px-4 py-3 text-sm text-white">
    <strong>Private preview · Includes drafts</strong>
    <Link prefetch={false} href="/admin/preview/home">Carousel</Link>
    <Link prefetch={false} href="/admin/preview/doctors">Doctors</Link>
    <Link prefetch={false} href="/admin/preview/about">About Us teams</Link>
    <Link prefetch={false} href="/admin?tab=cms&section=DOCTORS">CMS</Link>
  </nav>;
  if (view === "about") {
    const [management, clinical] = await Promise.all([latestProfiles("management"), latestProfiles("clinicalStaff")]);
    return <>{banner}<main>
      <TeamSection title="Leadership &amp; Management Team" profiles={ordered(management)} />
      <TeamSection title="Clinical Support Team" profiles={ordered(clinical)} />
    </main></>;
  }
  const doctors = (await latestProfiles("DOCTORS")).filter(d => !d.archived).map(d => {
    const original = defaults.DOCTORS.find(p => p.id === d.id);
    return {
      ...d,
      showInDirectory: true,
      showOnHomepage: d.showOnHomepage && d.published,
      onlineBooking: d.published && d.onlineBooking,
      image: portrait(d.id) && d.image === original?.image ? "/api/portraits/" + d.id : d.image,
    };
  });
  return <SiteProvider value={{ DOCTORS: doctors }}>{banner}
    {view === "home" ? <main><DoctorsDirectory /></main> : <DoctorsPageClient />}
  </SiteProvider>;
}
