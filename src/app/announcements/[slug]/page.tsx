import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  ExternalLink,
  MapPin,
  Paperclip,
} from "lucide-react";
import TopUtilityBar from "@/components/layout/TopUtilityBar";
import { Navbar, Footer } from "@/components/layout/PublicNavigation";
import AchievementPhotos from "@/components/AchievementPhotos";
import { photoUrl } from "@/lib/achievementPhotos";
import { formatIstDateTime } from "@/lib/announcements";
import { getPublicAnnouncementBySlug } from "@/lib/publicAnnouncements";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const item = await getPublicAnnouncementBySlug(slug);
  if (!item) {
    return pageMetadata("/announcements", "Announcement Not Found", "This announcement is unavailable.");
  }
  const description = item.summary || item.body.slice(0, 160) || item.title;
  const ogImage = item.award
    ? photoUrl(item.award.featured)
    : item.imageUrl || undefined;
  return pageMetadata(`/announcements/${item.slug}`, item.title, description, {
    image: ogImage,
    index: true,
  });
}

export default async function AnnouncementDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = await getPublicAnnouncementBySlug(slug);
  if (!item) notFound();

  if (item.award) {
    const award = item.award;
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
                  {item.title}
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
                  {item.body}
                </p>
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4 sm:p-5">
                  <Award size={26} className="shrink-0 text-teal-700" aria-hidden />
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
                        Conference theme <em className="font-semibold">{award.theme}</em>
                      </p>
                    )}
                  </div>
                </div>
                {item.attachmentUrl && (
                  <a
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E] underline"
                    href={item.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Paperclip size={15} /> View attachment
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

  const isEventsGroup = item.sectionGroup === "events";
  const badgeClasses = item.isUrgent
    ? "border-red-200 bg-red-50 text-[#DC2626]"
    : isEventsGroup
      ? "border-indigo-200 bg-indigo-50 text-indigo-800"
      : "border-teal-200 bg-teal-50 text-[#0F766E]";

  const isExternalCta = item.ctaUrl.startsWith("http://") || item.ctaUrl.startsWith("https://");

  return (
    <>
      <TopUtilityBar />
      <Navbar />
      <main className="section-wrap min-h-[55vh] py-8 md:py-12">
        <article className="mx-auto max-w-4xl">
          <Link
            prefetch={false}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E] hover:underline"
            href="/announcements"
          >
            <ArrowLeft size={16} />
            Back to Announcements &amp; Updates
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${badgeClasses}`}
              >
                {isEventsGroup ? "Events" : "Updates"} · {item.categoryLabel}
              </span>
              {item.isUrgent && (
                <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                  Urgent Notice
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-bold leading-tight text-[#0F172A] sm:text-4xl">
              {item.title}
            </h1>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {item.startsAt && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={16} className="text-[#0F766E]" />
                  {formatIstDateTime(item.startsAt)}
                  {item.endsAt ? ` — ${formatIstDateTime(item.endsAt)}` : ""}
                </span>
              )}
              {!item.startsAt && item.publishedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={16} className="text-[#0F766E]" />
                  Published {formatIstDateTime(item.publishedAt)}
                </span>
              )}
              {item.venue && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={16} className="text-[#0F766E]" />
                  {item.venue}
                </span>
              )}
            </div>

            {item.imageUrl && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]">
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  width={1200}
                  height={675}
                  unoptimized
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
            )}

            {item.summary && (
              <p className="mt-6 rounded-xl border border-teal-100 bg-[#F8FAFC] p-4 text-base font-medium leading-7 text-[#0F172A]">
                {item.summary}
              </p>
            )}

            {item.body && (
              <div className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
                {item.body}
              </div>
            )}

            {(item.attachmentUrl || (item.ctaUrl && item.ctaLabel)) && (
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
                {item.ctaUrl && item.ctaLabel && (
                  isExternalCta ? (
                    <a
                      href={item.ctaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#115E59]"
                    >
                      {item.ctaLabel}
                      <ExternalLink size={15} />
                    </a>
                  ) : (
                    <Link
                      prefetch={false}
                      href={item.ctaUrl}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#115E59]"
                    >
                      {item.ctaLabel}
                      <ArrowRight size={15} />
                    </Link>
                  )
                )}
                {item.attachmentUrl && (
                  <a
                    href={item.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:border-[#0F766E]"
                  >
                    <Paperclip size={15} className="text-[#0F766E]" />
                    {item.attachmentUrl.toLowerCase().endsWith(".pdf")
                      ? "Download Official PDF"
                      : "View Attachment"}
                  </a>
                )}
              </div>
            )}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
