import { AnnouncementList } from "@/components/AnnouncementViews";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import { getPublicAnnouncementsFeed } from "@/lib/publicAnnouncements";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata(
  "/announcements",
  "Announcements, Updates & Events",
  "Read current Fatma Hospital announcements, public notices, health camps, events, and hiring updates in Purnea.",
);

export default async function Page() {
  const items = await getPublicAnnouncementsFeed();
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main className="section-wrap min-h-[55vh] py-10">
        <div className="max-w-3xl">
          <p className="eyebrow">FATMA HOSPITAL · PURNEA</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#0F172A] sm:text-4xl">
            Announcements, Updates &amp; Events
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            Official hospital notices, OPD schedule alerts, upcoming health camps, recognitions, and active career openings.
          </p>
        </div>
        <AnnouncementList items={items} />
      </main>
      <Footer />
    </>
  );
}
