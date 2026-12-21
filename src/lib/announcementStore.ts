import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { rows, publicOnly } from "./database";
import { active, blank, type Announcement } from "./announcements";

export async function latestAnnouncements() {
  const records = await rows<{ id: number; content: string }>(
    "SELECT id,content FROM hms.revisions WHERE id IN (SELECT MAX(id) FROM hms.revisions WHERE section LIKE 'announcement:%' GROUP BY section) ORDER BY id DESC",
  );
  return records.map(({ id, content }): Announcement => ({
    ...JSON.parse(content),
    revision: id,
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
    return active(await latestAnnouncements());
  } catch {
    console.error("Announcements unavailable.");
    return [];
  }
});
