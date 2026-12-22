import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Award } from "lucide-react";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import AchievementPhotos from "@/components/AchievementPhotos";
import { achievements } from "@/lib/announcementStore";
import { achievementPath } from "@/lib/announcements";
import { photoUrl } from "@/lib/achievementPhotos";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
async function find({ params }: Props) {
  const { slug } = await params;
  return (
    (await achievements()).find((a) => a.award.slug === slug) ?? notFound()
  );
}
export async function generateMetadata(props: Props) {
  const { award, title, description, status } = await find(props);
  return pageMetadata(achievementPath(award), title, description, {
    image: photoUrl(award.featured),
    index: status === "published",
  });
}
export default async function AchievementPage(props: Props) {
  const { award, title, description, attachment, label, href } =
    await find(props);
  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main className="section-wrap py-6 md:py-9">
        <article className="mx-auto max-w-6xl">
          <Link
            prefetch={false}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline"
            href="/announcements"
          >
            <ArrowLeft size={16} />
            Announcements &amp; Updates
          </Link>
          <div className="grid items-center gap-7 md:grid-cols-[minmax(0,1fr)_34%] lg:gap-x-16">
            <header className="min-w-0 [overflow-wrap:anywhere]">
              <p className="eyebrow">Awards &amp; Recognition</p>
              <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-[2.8rem] lg:leading-[1.14]">
                {title}
              </h1>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="text-teal-700" size={17} />
                  {award.dates}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="text-teal-700" size={17} />
                  {award.location}
                </span>
              </div>
              <p className="mt-6 whitespace-pre-line leading-7 text-slate-700 lg:text-lg lg:leading-8">
                {description}
              </p>
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4 sm:p-5">
                <Award
                  size={26}
                  className="shrink-0 text-teal-700"
                  aria-hidden
                />
                <div>
                  <h2 className="font-display text-lg font-bold text-teal-950">
                    {award.name}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-teal-900">
                    {award.recipient}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {award.event}
                    {award.conference && " · " + award.conference}
                  </p>
                  {award.theme && (
                    <p className="mt-1 text-sm text-slate-600">
                      Conference theme{" "}
                      <em className="font-semibold">{award.theme}</em>
                    </p>
                  )}
                </div>
              </div>
              {attachment && (
                <a className="mt-3 block underline" href={attachment}>
                  View attachment
                </a>
              )}
              {href && (
                <a className="mt-3 block underline" href={href}>
                  {label}
                </a>
              )}
            </header>
            <AchievementPhotos photos={[award.featured, ...award.gallery]} />
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
