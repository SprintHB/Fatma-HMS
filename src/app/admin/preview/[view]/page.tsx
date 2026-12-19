import Campaign from "@/components/Campaign";
import { campaign } from "@/lib/campaignStore";
import { site } from "@/lib/store";
import IvfEducation from "@/components/about/IvfEducation";
import { latestIvf, reviewEducation } from "@/lib/ivfDraft";
import { ivfCopy, ivfIssue } from "@/lib/ivf";
import { FertilityHighlight } from "@/components/about/HospitalContent";
import CentresOfExcellence from "@/components/home/CentresOfExcellence";
import HospitalStatsBar from "@/components/home/HospitalStatsBar";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import { defaults, publicDoctor } from "@/lib/catalog";
import Link from "next/link";
import { notFound } from "next/navigation";
import TeamSection from "@/components/about/TeamSection";
import DoctorsPageClient from "@/components/doctors/DoctorsPageClient";
import DoctorsDirectory from "@/components/home/DoctorsDirectory";
import { SiteProvider } from "@/lib/site-context";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import type { TeamProfile } from "@/lib/teamProfiles";

export const metadata = { title: "Private profile review", robots: { index: false, follow: false } };

function ordered(profiles: TeamProfile[]) {
  return profiles.filter(p => !p.archived).sort((a,b) => a.displayOrder - b.displayOrder);
}

export default async function Preview({ params, searchParams }: {searchParams:Promise<{lang?:string}>;params: Promise<{view:string}>}) {
  const { view } = await params;
  const actor = await getCurrentStaffActor();
  if (view === "ayushman" || view === "ayushman-page") {
    if (!actor?.permissions.includes("users.manage")) notFound();
    const draft = await campaign(true);
    if (!draft) notFound();
    return <><nav className="text-center bg-slate-900 text-white p-3">Private preview · <a href="/admin?tab=ayushman">Editor</a></nav>
      <TopUtilityBar/><Navbar/><main><Campaign address={(await site()).HOSPITAL_CONFIG.address} copy={draft.copy} hindi={(await searchParams).lang==="hi"} preview detail={view==="ayushman-page"}/></main><Footer/></>;
  }
  if (view === "ivf" || view === "ivf-page") {
    if (!actor?.permissions.includes("cms.ivf")) notFound();
    const { value } = await latestIvf();
    const issue = ivfIssue(value);
    const detail = view === "ivf-page";
    const { hospitalImages } = await site();
    return <>
      <nav className="flex flex-wrap justify-center gap-4 bg-slate-900 px-4 py-3 text-sm text-white">
        <strong>Private preview</strong>
        <a href="/admin?tab=ivf">Editor</a>
        <a href={detail ? "/admin/preview/ivf#ivf" : "/admin/preview/ivf-page"}>{detail ? "Homepage" : "Service page"}</a>
      </nav>
      <TopUtilityBar /><Navbar />
      <main>
        {!detail && <SiteProvider value={{ hospitalImages }}><CentresOfExcellence /></SiteProvider>}
        {issue ? <p id="ivf" className="section-wrap section-compact">{issue}</p>
          : <FertilityHighlight service={ivfCopy(value)} detail={detail} preview />}
        {detail && !issue && <IvfEducation copy={reviewEducation(value)} label={value.appointmentCTA} preview />}
        {!detail && <HospitalStatsBar />}
      </main>
      <Footer />
    </>;
  }
  if (!["about", "doctors", "home"].includes(view) ||
    !actor?.permissions.includes("users.manage")) notFound();
  const banner = <nav className="flex flex-wrap justify-center gap-4 bg-slate-900 px-4 py-3 text-sm text-white">
    <strong>Private preview · Includes drafts</strong>
    <Link prefetch={false} href="/admin/preview/home">Carousel</Link>
    <Link prefetch={false} href="/admin/preview/doctors">Doctors</Link>
    <Link prefetch={false} href="/admin/preview/about">About Us teams</Link>
    <Link prefetch={false} href="/admin?tab=cms&section=DOCTORS">CMS</Link>
  </nav>;
  if (view === "about") {
    const management = defaults.management;
    const clinical = defaults.clinicalStaff;
    return <>{banner}<main>
      <TeamSection title="Leadership &amp; Management Team" profiles={ordered(management)} />
      <TeamSection title="Clinical Support Team" profiles={ordered(clinical)} horizontal />
    </main></>;
  }
  const doctors = defaults.DOCTORS.filter(d => !d.archived).map(d => ({
    ...publicDoctor(d),
    showInDirectory: true,
    showOnHomepage: d.showOnHomepage && d.published,
    onlineBooking: d.published && d.onlineBooking,
  }));
  return <SiteProvider value={{ DOCTORS: doctors }}>{banner}
    {view === "home" ? <main><DoctorsDirectory /></main> : <DoctorsPageClient />}
  </SiteProvider>;
}
