"use client";

import AchievementCard from "@/components/AchievementCard";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Megaphone,
  Paperclip,
  Pause,
  Play,
} from "lucide-react";
import {
  ANNOUNCEMENT_CATEGORIES,
  EVENT_CATEGORIES,
  UPDATE_CATEGORIES,
  formatIstDate,
  formatIstDateTime,
  instant,
  isAchievement,
  safeLink,
  type Announcement,
  type PublicFeedItem,
  type PublicFeedSection,
} from "@/lib/announcements";
import { photoUrl } from "@/lib/achievementPhotos";

export function AnnouncementStrip({
  items,
  samples = false,
}: {
  items: PublicFeedItem[];
  samples?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [hoverOrFocusPaused, setHoverOrFocusPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const isPaused = manualPaused || hoverOrFocusPaused || reducedMotion;

  useEffect(() => {
    if (items.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [items.length, isPaused]);

  const safeIndex = items.length ? index % items.length : 0;
  const activeItem = items[safeIndex];
  if (!activeItem) return null;

  const badgeStyle = activeItem.isUrgent
    ? "bg-[#DC2626] text-white"
    : activeItem.sectionGroup === "events"
      ? "bg-[#0F172A] text-white"
      : "bg-[#0F766E] text-white";

  const BadgeIcon = activeItem.isUrgent
    ? AlertTriangle
    : activeItem.sectionGroup === "hiring"
      ? BriefcaseBusiness
      : activeItem.sectionGroup === "events"
        ? CalendarDays
        : Megaphone;

  return (
    <section
      aria-label="Latest hospital announcements and alerts"
      onMouseEnter={() => setHoverOrFocusPaused(true)}
      onMouseLeave={() => setHoverOrFocusPaused(false)}
      onFocusCapture={() => setHoverOrFocusPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHoverOrFocusPaused(false);
        }
      }}
      className="border-b border-teal-100 bg-teal-50/90 text-sm text-[#0F172A]"
    >
      <div className="section-wrap flex flex-wrap items-center justify-between gap-2 py-2 md:flex-nowrap md:gap-4">
        <Link
          prefetch={false}
          href={activeItem.href}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold tracking-wide shadow-sm transition-opacity hover:opacity-95 ${badgeStyle}`}
        >
          <BadgeIcon aria-hidden size={14} />
          {activeItem.badgeLabel}
        </Link>

        <Link
          prefetch={false}
          href={activeItem.href}
          aria-live="polite"
          aria-atomic="true"
          className="group order-3 flex w-full min-w-0 items-center justify-between gap-2.5 rounded-lg py-0.5 transition-colors hover:text-[#0F766E] md:order-2 md:w-auto md:flex-1"
        >
          <span className="flex min-w-0 flex-1 items-center gap-2.5">
            {activeItem.imageUrl && (
              <Image
                src={activeItem.imageUrl}
                alt=""
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 shrink-0 rounded-md border border-teal-100 bg-white object-cover"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-[#0F172A] group-hover:text-[#0F766E] group-hover:underline sm:text-sm">
                {activeItem.tickerText}
              </span>
              {activeItem.summary && activeItem.source !== "career" && (
                <span className="hidden truncate text-xs text-slate-600 lg:block">
                  {activeItem.summary}
                </span>
              )}
            </span>
          </span>
          {activeItem.ctaLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-[#0F766E] group-hover:text-[#115E59] group-hover:underline">
              {activeItem.ctaLabel}
              <ArrowRight size={13} aria-hidden />
            </span>
          )}
        </Link>

        <div className="order-2 flex shrink-0 items-center gap-1.5 md:order-3">
          {items.length > 1 && (
            <div className="inline-flex items-center rounded-lg border border-teal-200/80 bg-white/80 px-1 py-0.5">
              <button
                type="button"
                aria-label="Previous announcement"
                onClick={() =>
                  setIndex((current) => (current - 1 + items.length) % items.length)
                }
                className="rounded p-1 text-[#0F172A] hover:bg-teal-50 hover:text-[#0F766E]"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="px-1.5 text-[11px] font-semibold tabular-nums text-slate-600">
                {safeIndex + 1} / {items.length}
              </span>
              <button
                type="button"
                aria-label="Next announcement"
                onClick={() => setIndex((current) => (current + 1) % items.length)}
                className="rounded p-1 text-[#0F172A] hover:bg-teal-50 hover:text-[#0F766E]"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                aria-label={manualPaused ? "Resume announcement rotation" : "Pause announcement rotation"}
                onClick={() => setManualPaused((prev) => !prev)}
                className="rounded p-1 text-slate-600 hover:bg-teal-50 hover:text-[#0F766E]"
              >
                {manualPaused ? <Play size={13} /> : <Pause size={13} />}
              </button>
            </div>
          )}

          <Link
            prefetch={false}
            href={samples ? "/announcements?samples=1" : "/announcements"}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-bold text-[#0F766E] hover:bg-teal-100/70 hover:text-[#115E59] sm:text-sm"
          >
            View All <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function AnnouncementCard({ item: a }: { item: Announcement }) {
  if (isAchievement(a)) return <AchievementCard item={a} />;
  return (
    <article
      id={a.id || undefined}
      className="clinical-card scroll-mt-36 break-words p-5 [overflow-wrap:anywhere] target:ring-2 target:ring-teal-600"
    >
      <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-teal-800">
        <span>
          {a.category}
          {a.priority !== "Normal" && " · " + a.priority}
        </span>
        {Number.isFinite(instant(a.start)) && (
          <time className="text-slate-600" dateTime={a.start + "+05:30"}>
            {new Date(instant(a.start)).toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
            })}
          </time>
        )}
      </div>
      <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
        {a.title}
      </h2>
      <p className="mt-1 text-sm font-medium">{a.summary}</p>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
        {a.description}
      </p>
      <div className="flex flex-wrap gap-x-5 text-sm font-bold text-teal-800">
        {a.attachment && (
          <a
            className="mt-3 inline-flex items-center gap-1 underline"
            href={a.attachment}
          >
            <Paperclip size={15} />
            {a.attachment.endsWith(".pdf") ? "Download PDF" : "View attachment"}
          </a>
        )}
        {safeLink(a.href) && (
          <a className="mt-3 underline" href={a.href}>
            {a.label}
          </a>
        )}
      </div>
    </article>
  );
}

function PublicFeedCard({ item }: { item: PublicFeedItem }) {
  if (item.award) {
    return (
      <article
        id={item.slug || item.id}
        className="clinical-card flex scroll-mt-36 items-center gap-4 overflow-hidden p-4 sm:gap-6 sm:p-5"
      >
        <div className="relative h-36 w-24 shrink-0 rounded-lg bg-slate-50 sm:h-44 sm:w-28">
          <Image
            fill
            sizes="112px"
            src={photoUrl(item.award.featured)}
            alt={item.title}
            className="rounded-lg object-contain"
          />
        </div>
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
              {item.categoryLabel}
            </span>
          </div>
          <h3 className="mt-2 font-display text-base font-bold leading-snug text-[#0F172A] sm:text-xl">
            <Link prefetch={false} href={item.href} className="hover:text-[#0F766E] hover:underline">
              {item.title}
            </Link>
          </h3>
          {item.summary && (
            <p className="mt-1.5 text-sm leading-5 text-slate-600">{item.summary}</p>
          )}
          <Link
            prefetch={false}
            href={item.href}
            className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#0F766E] hover:underline"
          >
            View Achievement <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </article>
    );
  }

  const dateText =
    item.sectionGroup === "hiring"
      ? item.endsAt
        ? `Apply by ${formatIstDate(item.endsAt)}`
        : "Open Position"
      : formatIstDateTime(item.startsAt || item.publishedAt);

  const sectionBadge =
    item.isUrgent
      ? "border-red-200 bg-red-50 text-[#DC2626]"
      : item.sectionGroup === "events"
        ? "border-indigo-200 bg-indigo-50 text-indigo-800"
        : item.sectionGroup === "hiring"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-teal-200 bg-teal-50 text-[#0F766E]";

  return (
    <article
      id={item.slug || item.id}
      className="clinical-card flex h-full scroll-mt-36 flex-col justify-between p-5 [overflow-wrap:anywhere]"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${sectionBadge}`}
          >
            {item.categoryLabel}
          </span>
          {dateText && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <CalendarDays size={13} className="text-[#0F766E]" />
              {dateText}
            </span>
          )}
        </div>

        <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#0F172A]">
          <Link prefetch={false} href={item.href} className="hover:text-[#0F766E] hover:underline">
            {item.title}
          </Link>
        </h3>

        {item.summary && (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
            {item.summary}
          </p>
        )}

        {item.venue && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <MapPin size={13} className="shrink-0 text-[#0F766E]" />
            {item.venue}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <Link
          prefetch={false}
          href={item.href}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E] hover:text-[#115E59] hover:underline"
        >
          {item.sectionGroup === "hiring" ? "View Opening & Apply" : "Read Details"}
          <ArrowRight size={15} aria-hidden />
        </Link>
        {item.attachmentUrl && (
          <a
            href={item.attachmentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0F766E]"
          >
            <Paperclip size={13} />
            Attachment
          </a>
        )}
      </div>
    </article>
  );
}

const SECTION_TABS: { key: "all" | PublicFeedSection; label: string }[] = [
  { key: "all", label: "All" },
  { key: "updates", label: "Updates" },
  { key: "events", label: "Events" },
  { key: "hiring", label: "Hiring" },
];

export function AnnouncementList({ items }: { items: PublicFeedItem[] }) {
  const [sectionTab, setSectionTab] = useState<"all" | PublicFeedSection>("all");
  const [categoryFilter, setCategoryFilter] = useState("");

  const sectionCounts = useMemo(
    () => ({
      all: items.length,
      updates: items.filter((i) => i.sectionGroup === "updates").length,
      events: items.filter((i) => i.sectionGroup === "events").length,
      hiring: items.filter((i) => i.sectionGroup === "hiring").length,
    }),
    [items],
  );

  const categoryOptions = useMemo(() => {
    if (sectionTab === "updates") return UPDATE_CATEGORIES;
    if (sectionTab === "events") return EVENT_CATEGORIES;
    if (sectionTab === "hiring") {
      return [{ slug: "hiring_alert", label: "Hiring Alert", group: "hiring" as const }];
    }
    return [
      ...ANNOUNCEMENT_CATEGORIES,
      { slug: "hiring_alert", label: "Hiring Alert", group: "hiring" as const },
    ];
  }, [sectionTab]);

  const visible = useMemo(() => {
    return items.filter((item) => {
      if (sectionTab !== "all" && item.sectionGroup !== sectionTab) return false;
      if (categoryFilter && item.categorySlug !== categoryFilter) return false;
      return true;
    });
  }, [items, sectionTab, categoryFilter]);

  const updateItems = visible.filter((i) => i.sectionGroup === "updates");
  const eventItems = visible.filter((i) => i.sectionGroup === "events");
  const hiringItems = visible.filter((i) => i.sectionGroup === "hiring");

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Announcement sections">
          {SECTION_TABS.map((tab) => {
            const activeTab = sectionTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab}
                onClick={() => {
                  setSectionTab(tab.key);
                  setCategoryFilter("");
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab
                    ? "bg-[#0F766E] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-[#0F172A] hover:border-[#0F766E]"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                    activeTab ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {sectionCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <span className="shrink-0">Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
          >
            <option value="">All categories</option>
            {categoryOptions.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Megaphone className="mx-auto text-[#0F766E]" size={28} />
          <p className="mt-3 text-base font-semibold text-[#0F172A]">
            No active items{categoryFilter ? " in this category" : ""} at present.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Check back soon for new hospital notices, camps, and career opportunities.
          </p>
        </div>
      ) : sectionTab === "all" ? (
        <div className="space-y-8">
          {updateItems.length > 0 && (
            <section aria-labelledby="section-updates-heading" className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 id="section-updates-heading" className="font-display text-xl font-bold text-[#0F172A]">
                  Updates &amp; Public Notices
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {updateItems.length} {updateItems.length === 1 ? "item" : "items"}
                </span>
              </div>
              <div className="grid items-stretch gap-4 md:grid-cols-2">
                {updateItems.map((item) => (
                  <PublicFeedCard key={`${item.source}-${item.id}`} item={item} />
                ))}
              </div>
            </section>
          )}

          {eventItems.length > 0 && (
            <section aria-labelledby="section-events-heading" className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 id="section-events-heading" className="font-display text-xl font-bold text-[#0F172A]">
                  Events, Health Camps &amp; Achievements
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {eventItems.length} {eventItems.length === 1 ? "item" : "items"}
                </span>
              </div>
              <div className="grid items-stretch gap-4 md:grid-cols-2">
                {eventItems.map((item) => (
                  <PublicFeedCard key={`${item.source}-${item.id}`} item={item} />
                ))}
              </div>
            </section>
          )}

          {hiringItems.length > 0 && (
            <section aria-labelledby="section-hiring-heading" className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 id="section-hiring-heading" className="font-display text-xl font-bold text-[#0F172A]">
                  Current Hiring Alerts
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {hiringItems.length} {hiringItems.length === 1 ? "opening" : "openings"}
                </span>
              </div>
              <div className="grid items-stretch gap-4 md:grid-cols-2">
                {hiringItems.map((item) => (
                  <PublicFeedCard key={`${item.source}-${item.id}`} item={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div aria-live="polite" className="grid items-stretch gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <PublicFeedCard key={`${item.source}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
