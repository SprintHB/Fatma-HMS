import { notFound, redirect } from "next/navigation";
import { Awards } from "@/components/about/HospitalContent";
import AboutTrustSection from "@/components/home/AboutTrustSection";
import { latestAwards } from "@/lib/awardDraft";
import { can, current } from "@/lib/store";

export const metadata = { title: "Private award review", robots: { index: false, follow: false } };

export default async function AwardPreview() {
  const user = await current();
  if (!user) redirect("/staff?tab=cms&section=awards");
  if (!can(user, "cms.awards")) notFound();
  const items = await latestAwards();
  return (
    <main>
      <nav className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-x-5 bg-slate-900 px-3 text-sm text-white">
        <strong>Private draft preview</strong>
        <a className="py-3 underline" href="#milestones">Home</a>
        <a className="py-3 underline" href="#awards">About Us</a>
        <a className="py-3 underline" href="/staff?tab=cms&section=awards">Editor</a>
      </nav>
      <AboutTrustSection review={items} />
      <div className="border-t bg-slate-50 pb-10">
        {items.length ? <Awards items={items} preview /> : <p className="section-wrap py-8">No saved awards.</p>}
      </div>
    </main>
  );
}
