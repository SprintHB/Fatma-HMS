import "server-only";
import { createHash } from "node:crypto";
import { publicAnnouncements } from "./announcementStore";
import { postgres, publicOnly, rows } from "./database";
import { localReview } from "./localReview";

// Only public revision identifiers, including time-based activations and withdrawals.
// Never poll records, sessions, audit logs or the database file's modification time.
export async function reviewVersion() {
  if (!localReview) return "";
  const live = publicOnly ? [] : await rows<{ id: number }>(
    "SELECT id FROM (SELECT id,section,row_number() OVER (PARTITION BY section ORDER BY live DESC,id DESC) AS pos FROM hms.revisions WHERE live<=?) latest WHERE pos=1 ORDER BY section",
    Date.now(),
  );
  const changes = postgres && !publicOnly
    ? await rows(
        `SELECT count(*) AS n, max(updated_at) AS changed FROM public.doctors WHERE is_active
      UNION ALL SELECT count(*),max(updated_at) FROM public.career_openings WHERE status='open'
      UNION ALL SELECT count(*),max(updated_at) FROM public.blogs WHERE status='published'`,
      )
    : [];
  const announcements = (await publicAnnouncements()).map((a) => [
    a.id,
    a.revision,
  ]);
  return createHash("sha256")
    .update(JSON.stringify([live, announcements, changes]))
    .digest("hex");
}
