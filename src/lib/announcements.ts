export const awardCategory = "Awards & Recognition";
export const categories = [
  "Health Camps",
  "Doctor Availability",
  "Hospital Updates",
  "Health Packages",
  "Public Notices",
  "Important Alerts",
  "Events",
  "Government Schemes",
  awardCategory,
];
export const priorities = ["Normal", "Important", "Urgent"];

export type PublicFeedSection = "updates" | "events" | "hiring";

export type AnnouncementCategoryOption = {
  slug:
    | "public_notices"
    | "important_alerts"
    | "doctor_availability"
    | "hospital_updates"
    | "health_packages"
    | "government_schemes"
    | "events"
    | "health_camps"
    | "awards_recognition";
  label: string;
  group: "updates" | "events";
};

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategoryOption[] = [
  { slug: "public_notices", label: "Public Notices", group: "updates" },
  { slug: "important_alerts", label: "Important Alerts", group: "updates" },
  { slug: "doctor_availability", label: "Doctor Availability", group: "updates" },
  { slug: "hospital_updates", label: "Hospital Updates", group: "updates" },
  { slug: "health_packages", label: "Health Packages", group: "updates" },
  { slug: "government_schemes", label: "Government Schemes", group: "updates" },
  { slug: "events", label: "Events", group: "events" },
  { slug: "health_camps", label: "Health Camps", group: "events" },
  { slug: "awards_recognition", label: "Awards & Recognition", group: "events" },
];

export const UPDATE_CATEGORIES = ANNOUNCEMENT_CATEGORIES.filter((c) => c.group === "updates");
export const EVENT_CATEGORIES = ANNOUNCEMENT_CATEGORIES.filter((c) => c.group === "events");

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function getCategoryOption(category: string): AnnouncementCategoryOption | undefined {
  const normalized = category.trim().toLowerCase();
  return ANNOUNCEMENT_CATEGORIES.find(
    (item) => item.slug === normalized || item.label.toLowerCase() === normalized,
  );
}

export function getCategorySlug(category: string): AnnouncementCategoryOption["slug"] {
  return getCategoryOption(category)?.slug ?? "hospital_updates";
}

export function getSectionGroupForCategory(category: string): "updates" | "events" {
  return getCategoryOption(category)?.group ?? "updates";
}

export function getCategoryLabel(category: string): string {
  if (category === "hiring_alert" || category.toLowerCase() === "hiring alert") {
    return "Hiring Alert";
  }
  return getCategoryOption(category)?.label ?? category;
}

export function sanitizePublicUrl(
  url: string | null | undefined,
  options: { allowRelative?: boolean } = { allowRelative: true },
): string | null {
  const raw = typeof url === "string" ? url.trim() : "";
  if (!raw || /[\s\\\u0000-\u001f]/.test(raw)) return null;
  if (options.allowRelative !== false && /^\/(?!\/)/.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getTodayIstYmd(nowMs = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(nowMs));
}

export function toIstYmd(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return getTodayIstYmd(parsed);
}

export function formatIstDate(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? Date.parse(`${trimmed}T00:00:00+05:30`)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(parsed));
}

export function formatIstDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)
    ? instant(trimmed)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return "";
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(parsed)) + " IST"
  );
}

export function toIstDateTimeLocal(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return trimmed;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(parsed));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

export function fromIstDateTimeLocal(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    const ms = instant(trimmed);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

export function getCareerWindowState(
  opening: {
    status?: string | null;
    applicationStartDate?: string | null;
    application_start_date?: string | null;
    applicationDeadline?: string | null;
    application_deadline?: string | null;
  },
  nowMs = Date.now(),
): "open" | "upcoming" | "closed" {
  if (opening.status && opening.status !== "open") return "closed";
  const today = getTodayIstYmd(nowMs);
  const startYmd = toIstYmd(opening.applicationStartDate ?? opening.application_start_date);
  const deadlineYmd = toIstYmd(opening.applicationDeadline ?? opening.application_deadline);
  if (deadlineYmd && today > deadlineYmd) return "closed";
  if (startYmd && today < startYmd) return "upcoming";
  return "open";
}

export interface PublicFeedItem {
  id: string;
  slug: string;
  source: "announcement" | "event" | "career" | "award_fallback";
  sectionGroup: PublicFeedSection;
  categorySlug: string;
  categoryLabel: string;
  title: string;
  tickerText: string;
  badgeLabel: string;
  summary: string;
  body: string;
  venue: string | null;
  imageUrl: string | null;
  attachmentUrl: string | null;
  ctaLabel: string;
  ctaUrl: string;
  href: string;
  isPinned: boolean;
  showInTicker: boolean;
  isUrgent: boolean;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  publishedAt: string | null;
  award?: AwardDetails;
}

export interface PublicCareerOpening {
  id: string;
  slug: string;
  title: string;
  category: string;
  department: string;
  qualification: string;
  experience: string;
  shiftType: string;
  location: string;
  summary: string;
  responsibilities: string[];
  eligibility: string;
  applicationStartDate: string | null;
  applicationDeadline: string | null;
  applicationUrl: string | null;
  showInTicker: boolean;
  status: string;
}

export const blank = {
  id: "",
  revision: 0,
  title: "",
  summary: "",
  description: "",
  category: categories[2],
  priority: priorities[0],
  start: "",
  expiry: "",
  attachment: "",
  label: "",
  href: "",
  pinned: false,
  homepage: false,
  order: 0,
  status: "draft" as "draft" | "published" | "archived",
};
export type Announcement = typeof blank & { award?: AwardDetails };
export function instant(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return NaN;
  const wall = Date.parse(value + "Z");
  return Number.isFinite(wall) &&
    new Date(wall).toISOString().slice(0, 16) === value
    ? Date.parse(value + "+05:30")
    : NaN;
}
export function safeLink(url: string) {
  if (!url || /[\s\\\u0000-\u001f]/.test(url)) return false;
  if (/^\/(?!\/)/.test(url)) return true;
  try {
    const u = new URL(url);
    return url.startsWith("https://") && !u.username && !u.password;
  } catch {
    return false;
  }
}
export function active(items: Announcement[], now = Date.now()) {
  return items
    .filter(
      (a) =>
        a.status === "published" &&
        (a.category !== awardCategory || a.award?.approved === true) &&
        instant(a.start) <= now &&
        now < instant(a.expiry),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        priorities.indexOf(b.priority) - priorities.indexOf(a.priority) ||
        a.order - b.order ||
        instant(b.start) - instant(a.start) ||
        b.revision - a.revision,
    );
}

export const awardDefaults = {
  slug: "",
  recipient: "",
  name: "",
  event: "",
  conference: "",
  dates: "",
  location: "",
  theme: "",
  doctorId: "",
  featured: "",
  gallery: [] as string[],
  approved: false,
  review: false,
  about: true,
  ivf: false,
};
export type AwardDetails = typeof awardDefaults;
export type Achievement = Announcement & { award: AwardDetails };
export function isAchievement(a: Announcement): a is Achievement {
  return a.category === awardCategory && !!a.award;
}
export const achievementPath = (award: AwardDetails) =>
  "/announcements/" + award.slug;
