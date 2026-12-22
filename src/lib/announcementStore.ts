import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { rows, publicOnly } from "./database";
import { localReview } from "./localReview";
import {
  achievementPath,
  active,
  blank,
  instant,
  isAchievement,
  type Announcement,
} from "./announcements";

export async function latestAnnouncements() {
  const records = await rows<{ id: number; content: string }>(
    "SELECT id,content FROM hms.revisions WHERE id IN (SELECT MAX(id) FROM hms.revisions WHERE section LIKE 'announcement:%' GROUP BY section) ORDER BY id DESC",
  );
  const items = records.map(({ id, content }): Announcement => ({
    ...JSON.parse(content),
    revision: id,
  }));
  if (localReview) {
    const { fertivisionDraft } = await import("./fertivisionDraft");
    if (
      !items.some(
        (a) =>
          a.id === fertivisionDraft.id ||
          a.award?.slug === fertivisionDraft.award.slug,
      )
    )
      items.push(fertivisionDraft);
  }
  return items;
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
          description:
            "For visual testing only. This is not a hospital notice.",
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
  if (publicOnly) return [];
  try {
    const items = await latestAnnouncements();
    const now = Date.now();
    const visible = active(items, now);
    if (localReview) {
      const h = await headers();
      if (
        !h.has("x-team-preview") &&
        /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h.get("host") || "")
      ) {
        visible.push(
          ...items.filter(
            (a) =>
              isAchievement(a) &&
              a.status === "draft" &&
              a.award.review &&
              instant(a.start) <= now &&
              (!a.expiry || instant(a.expiry) > now),
          ),
        );
      }
    }
    return visible;
  } catch {
    console.error("Announcements unavailable.");
    return [];
  }
});

export const achievements = cache(async () =>
  (await publicAnnouncements()).filter(isAchievement),
);
export async function doctorAwards() {
  return (await achievements()).map(({ award }) => ({
    doctorId: award.doctorId,
    name: award.name,
    href: achievementPath(award),
  }));
}
