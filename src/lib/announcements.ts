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
