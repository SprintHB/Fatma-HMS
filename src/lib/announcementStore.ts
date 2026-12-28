import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import {
  achievementPath,
  active,
  awardCategory,
  awardDefaults,
  blank,
  instant,
  isAchievement,
  type Announcement,
} from "./announcements";
import { getPublicAnnouncementsFeed } from "./publicAnnouncements";
import { localReview } from "./localReview";
import { fertivisionDraft } from "./fertivisionDraft";

export async function latestAnnouncements(): Promise<Announcement[]> {
  const feed = await getPublicAnnouncementsFeed();
  return feed
    .filter((item) => item.source !== "career")
    .map((item) => ({
      ...blank,
      id: item.id,
      title: item.title,
      summary: item.summary,
      description: item.body,
      category: item.categoryLabel,
      priority: item.isUrgent ? "Urgent" : item.priority === 1 ? "Important" : "Normal",
      homepage: item.showInTicker,
      pinned: item.isPinned,
      status: "published" as const,
      attachment: item.attachmentUrl || "",
      label: item.ctaLabel || "",
      href: item.ctaUrl || item.href,
      award:
        item.award ??
        (item.categorySlug === "awards_recognition"
          ? {
              ...awardDefaults,
              slug: item.slug,
              approved: true,
            }
          : undefined),
    }));
}

export const publicAnnouncements = cache(async (samples = false) => {
  if (process.env.NODE_ENV === "development" && samples) {
    const h = await headers();
    if (
      !h.has("x-team-preview") &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h.get("host") || "")
    )
      return active(
        ["Hospital Updates", "Public Notices", "Events"].map((category, i) => ({
          ...blank,
          id: "sample-" + i,
          category,
          title: "Local sample · " + category,
          summary: "Example summary for layout review.",
          description: "For visual testing only. This is not a hospital notice.",
          homepage: true,
          status: "published",
          start: "2026-01-01T00:00",
          expiry: "2099-01-01T00:00",
          label: i ? "" : "Contact page",
          href: i ? "" : "/contact",
          attachment: i ? "" : "/images/fatma_hospital_logo.webp",
        })),
      );
  }
  try {
    if (!localReview) return await latestAnnouncements();
    const feed = await getPublicAnnouncementsFeed();
    const mapped = await latestAnnouncements();
    const hasFertivision = feed.some((item) => item.slug === fertivisionDraft.award.slug);
    if (hasFertivision && !mapped.some((item) => item.award?.slug === fertivisionDraft.award.slug)) {
      mapped.push(fertivisionDraft);
    }
    return mapped;
  } catch {
    console.error("Announcements unavailable.");
    return [];
  }
});

export const achievements = cache(async () => {
  const feed = await getPublicAnnouncementsFeed();
  const awardItems = feed.filter(
    (item) => item.categorySlug === "awards_recognition" || item.award,
  );
  if (awardItems.some((item) => item.source === "award_fallback")) {
    const others = awardItems
      .filter((item) => item.source !== "award_fallback")
      .map((item) => ({
        ...blank,
        id: item.id,
        title: item.title,
        summary: item.summary,
        description: item.body,
        category: awardCategory,
        status: "published" as const,
        start: item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 16) : fertivisionDraft.start,
        expiry: "",
        award: {
          ...awardDefaults,
          slug: item.slug,
          approved: true,
        },
      }));
    return [fertivisionDraft, ...others];
  }
  return awardItems.map((item) => ({
    ...blank,
    id: item.id,
    title: item.title,
    summary: item.summary,
    description: item.body,
    category: awardCategory,
    status: "published" as const,
    award: item.award ?? {
      ...awardDefaults,
      slug: item.slug,
      approved: true,
    },
  }));
});

export async function doctorAwards() {
  const now = Date.now();
  return (await achievements())
    .filter(
      (a) =>
        isAchievement(a) &&
        Boolean(a.award.doctorId) &&
        (!a.start || !Number.isFinite(instant(a.start)) || instant(a.start) <= now),
    )
    .map(({ award }) => ({
      doctorId: award.doctorId,
      name: award.name,
      href: achievementPath(award),
    }));
}
