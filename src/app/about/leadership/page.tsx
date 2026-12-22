import { doctorAwards } from "@/lib/announcementStore";
import Link from "next/link";
import { LeadershipMessages } from "@/components/about/HospitalContent";
import MedicalLeadership from "@/components/about/MedicalLeadership";
import TeamSection from "@/components/about/TeamSection";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import StructuredData from "@/components/StructuredData";
import { absolute, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/store";

const crumbs = [
  { name: "Home", path: "/" },
  { name: "About Us", path: "/about" },
  { name: "Our Leadership", path: "/about/leadership" },
];

export const metadata = pageMetadata(
  "/about/leadership",
  "Our Leadership | Fatma Hospital, Purnea",
  "Meet the medical leaders, management and clinical support team at Fatma Hospital in Purnea, Bihar.",
);

export default async function LeadershipPage() {
  const { DOCTORS, institution, management, clinicalStaff } = await site();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <StructuredData nodes={[{
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map(({ name, path }, index) => ({
          "@type": "ListItem", position: index + 1, name, item: absolute(path),
        })),
      }]} />
      <main>
        <header className="border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-teal-50">
          <div className="section-wrap section-compact">
            <nav aria-label="Breadcrumb" className="mb-4">
              <ol className="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                {crumbs.map(({ name, path }, index) => (
                  <li key={path} className="flex items-center gap-2">
                    {index > 0 && <span aria-hidden="true" className="text-slate-300">/</span>}
                    {index === crumbs.length - 1 ? <span aria-current="page" className="text-teal-800">{name}</span>
                      : <Link prefetch={false} href={path} className="hover:text-teal-700">{name}</Link>}
                  </li>
                ))}
              </ol>
            </nav>
            <p className="eyebrow">ABOUT FATMA HOSPITAL</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">Our Leadership</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Meet the dedicated professionals behind our commitment to quality healthcare and patient care.
            </p>
          </div>
        </header>
        <MedicalLeadership doctors={DOCTORS} awards={await doctorAwards()} />
        <LeadershipMessages messages={institution.leadership} />
        <TeamSection title="Leadership &amp; Management Team" profiles={management} />
        <TeamSection title="Clinical Support Team" profiles={clinicalStaff} horizontal />
        <div className="section-wrap pb-8 text-center">
          <Link prefetch={false} href="/doctors" className="text-sm font-semibold text-teal-800 hover:underline">
            Meet Our Medical Team <span aria-hidden="true">→</span>
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
