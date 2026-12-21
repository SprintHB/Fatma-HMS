import { AnnouncementList } from "@/components/AnnouncementViews";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import { publicAnnouncements } from "@/lib/announcementStore";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "/announcements",
  "Announcements & Updates",
  "Read current Fatma Hospital announcements, public notices and service updates in Purnea.",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ samples?: string }>;
}) {
  const items = await publicAnnouncements((await searchParams).samples === "1");
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main className="section-wrap min-h-[50vh] py-10">
        <h1 className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">
          Announcements &amp; Updates
        </h1>
        <AnnouncementList items={items} />
      </main>
      <Footer />
    </>
  );
}
