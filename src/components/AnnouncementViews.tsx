"use client";
import AchievementCard from "@/components/AchievementCard";
import Image from "next/image";
import { isAchievement } from "@/lib/announcements";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Megaphone, Paperclip } from "lucide-react";
import {
  categories,
  instant,
  safeLink,
  type Announcement,
} from "@/lib/announcements";

export function AnnouncementStrip({
  items,
  samples,
}: {
  items: (Pick<Announcement, "id" | "title" | "href" | "label"> & {
    image?: string;
    summary?: string;
  })[];
  samples: boolean;
}) {
  const [index, setIndex] = useState(0);
  const a = items[index % items.length];
  if (!a) return null;
  return (
    <section
      aria-label="Latest announcement"
      className="border-b border-teal-100 bg-teal-50 text-sm text-slate-900"
    >
      <div className="section-wrap grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 py-1.5 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:gap-x-4">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-teal-700 px-2 py-1.5 text-xs font-bold text-white sm:text-sm">
          <Megaphone aria-hidden size={17} />
          Latest Announcement
        </span>
        <div
          aria-live="polite"
          aria-atomic="true"
          className={`row-start-2 flex min-w-0 items-center gap-2 md:col-span-1 md:col-start-2 md:row-start-1 md:gap-4 ${items.length === 1 ? "col-span-2" : ""}`}
        >
          {a.image && (
            <Image
              src={a.image}
              width={40}
              height={64}
              sizes="40px"
              alt=""
              className="h-16 w-10 shrink-0 rounded object-contain"
            />
          )}
          <div className="min-w-0 flex-1">
            <a
              className={`text-xs leading-4 hover:underline sm:text-sm ${a.image ? "block font-bold" : "line-clamp-2 font-medium md:block md:truncate"}`}
              href={
                a.image
                  ? a.href
                  : "/announcements" +
                    (samples ? "?samples=1" : "") +
                    "#" +
                    a.id
              }
            >
              {a.title}
            </a>
            {a.summary && (
              <p className="mt-0.5 text-xs text-slate-600">{a.summary}</p>
            )}
            {a.image && (
              <a
                className="text-xs font-bold text-teal-800 underline md:hidden"
                href={a.href}
              >
                {a.label}
              </a>
            )}
          </div>
          {a.href && (
            <a
              className={`max-w-[45%] truncate text-xs font-bold text-teal-800 underline sm:text-sm ${a.image ? "hidden md:block" : ""}`}
              href={a.href}
            >
              {a.label}
            </a>
          )}
        </div>
        <a
          href={samples ? "/announcements?samples=1" : "/announcements"}
          className="col-start-2 row-start-1 justify-self-end whitespace-nowrap py-1 text-xs font-bold text-teal-800 hover:underline md:col-start-4 sm:text-sm"
        >
          View All <span aria-hidden="true">→</span>
        </a>
        {items.length > 1 && (
          <div className="col-start-2 row-start-2 flex justify-end md:col-start-3 md:row-start-1">
            {[-1, 1].map((step) => (
              <button
                key={step}
                className="rounded-full p-2 text-teal-900 hover:bg-teal-100"
                aria-label={
                  step === 1 ? "Next announcement" : "Previous announcement"
                }
                onClick={() =>
                  setIndex((index + step + items.length) % items.length)
                }
              >
                {step === 1 ? (
                  <ChevronRight size={16} />
                ) : (
                  <ChevronLeft size={16} />
                )}
              </button>
            ))}
          </div>
        )}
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
export function AnnouncementList({ items }: { items: Announcement[] }) {
  const [category, set] = useState("");
  const visible = items.filter((a) => !category || category === a.category);
  return (
    <>
      <label className="my-6 flex flex-wrap items-center gap-3 text-sm font-semibold">
        Category
        <select
          value={category}
          onChange={(e) => set(e.target.value)}
          className="max-w-full rounded-lg border border-slate-300 bg-white p-3"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div aria-live="polite" className="grid items-start gap-4 md:grid-cols-2">
        {visible.length ? (
          visible.map((a) => <AnnouncementCard item={a} key={a.id} />)
        ) : (
          <p>
            No active announcements{category ? " in this category" : ""} at
            present.
          </p>
        )}
      </div>
    </>
  );
}
