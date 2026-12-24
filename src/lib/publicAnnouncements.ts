import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CAREER_OPENINGS } from "@/data/hospitalData";
import { fertivisionDraft } from "./fertivisionDraft";
import { photoUrl } from "./achievementPhotos";
import {
  getCareerWindowState,
  getCategoryLabel,
  getCategorySlug,
  getSectionGroupForCategory,
  getTodayIstYmd,
  instant,
  sanitizePublicUrl,
  toIstYmd,
  type PublicCareerOpening,
  type PublicFeedItem,
} from "./announcements";
import type { CareerOpening, HospitalAnnouncement, HospitalEvent } from "@/types/adminSchema";

function hasSupabaseEnv() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function isAnnouncementLive(row: HospitalAnnouncement, nowMs: number): boolean {
  if (row.status !== "published" && row.status !== "scheduled") return false;
  const startMs = row.starts_at ? Date.parse(row.starts_at) : null;
  const endMs = row.ends_at ? Date.parse(row.ends_at) : null;
  if (row.status === "scheduled" && (startMs === null || !Number.isFinite(startMs))) {
    return false;
  }
  if (startMs !== null && Number.isFinite(startMs) && startMs > nowMs) {
    return false;
  }
  if (endMs !== null && Number.isFinite(endMs) && endMs <= nowMs) {
    return false;
  }
  return true;
}

function isEventLive(row: HospitalEvent, nowMs: number): boolean {
  if (row.status !== "published") return false;
  const endMs = row.ends_at ? Date.parse(row.ends_at) : null;
  if (endMs !== null && Number.isFinite(endMs) && endMs <= nowMs) {
    return false;
  }
  return true;
}

function mapAnnouncementRow(row: HospitalAnnouncement): PublicFeedItem {
  const categorySlug = getCategorySlug(row.category);
  const sectionGroup =
    row.section_group === "events" || getSectionGroupForCategory(categorySlug) === "events"
      ? "events"
      : "updates";
  const categoryLabel = getCategoryLabel(categorySlug);
  const isUrgent = categorySlug === "important_alerts" || (row.priority ?? 0) >= 2;
  const ctaUrl = sanitizePublicUrl(row.cta_url) || "";
  return {
    id: row.id,
    slug: row.slug,
    source: "announcement",
    sectionGroup,
    categorySlug,
    categoryLabel,
    title: row.title,
    tickerText: row.title,
    badgeLabel: isUrgent ? "Important Alert" : categoryLabel,
    summary: row.summary || "",
    body: row.body || "",
    venue: row.venue || null,
    imageUrl: sanitizePublicUrl(row.image_url),
    attachmentUrl: sanitizePublicUrl(row.attachment_url),
    ctaLabel: row.cta_label || (ctaUrl ? "Read Details" : ""),
    ctaUrl,
    href: `/announcements/${encodeURIComponent(row.slug)}`,
    isPinned: Boolean(row.is_pinned),
    showInTicker: Boolean(row.show_in_ticker),
    isUrgent,
    priority: Number.isFinite(row.priority) ? row.priority : 0,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    publishedAt: row.published_at || row.created_at,
  };
}

function eventCategorySlug(eventType: HospitalEvent["event_type"]) {
  if (eventType === "health_camp" || eventType === "eye_camp") return "health_camps";
  if (eventType === "award") return "awards_recognition";
  return "events";
}

function mapEventRow(row: HospitalEvent): PublicFeedItem {
  const categorySlug = eventCategorySlug(row.event_type);
  const categoryLabel = getCategoryLabel(categorySlug);
  const ctaUrl = sanitizePublicUrl(row.cta_url) || "";
  return {
    id: row.id,
    slug: row.slug,
    source: "event",
    sectionGroup: "events",
    categorySlug,
    categoryLabel,
    title: row.title,
    tickerText: row.title,
    badgeLabel: categoryLabel,
    summary: row.summary || "",
    body: row.description || "",
    venue: row.venue || null,
    imageUrl: sanitizePublicUrl(row.banner_image_url),
    attachmentUrl: null,
    ctaLabel: row.cta_label || (ctaUrl ? "More Details" : ""),
    ctaUrl,
    href: `/announcements/${encodeURIComponent(row.slug)}`,
    isPinned: Boolean(row.is_pinned || row.is_featured),
    showInTicker: row.show_in_ticker !== false,
    isUrgent: false,
    priority: row.is_featured ? 1 : 0,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    publishedAt: row.published_at || row.created_at,
  };
}

function mapFertivisionFallback(): PublicFeedItem {
  const awardStartMs = instant(fertivisionDraft.start);
  return {
    id: fertivisionDraft.id,
    slug: fertivisionDraft.award.slug,
    source: "award_fallback",
    sectionGroup: "events",
    categorySlug: "awards_recognition",
    categoryLabel: "Awards & Recognition",
    title: fertivisionDraft.title,
    tickerText: fertivisionDraft.title,
    badgeLabel: "Awards & Recognition",
    summary: fertivisionDraft.summary,
    body: fertivisionDraft.description,
    venue: fertivisionDraft.award.location,
    imageUrl: photoUrl(fertivisionDraft.award.featured),
    attachmentUrl: null,
    ctaLabel: "View Achievement",
    ctaUrl: `/announcements/${fertivisionDraft.award.slug}`,
    href: `/announcements/${fertivisionDraft.award.slug}`,
    isPinned: Boolean(fertivisionDraft.pinned),
    showInTicker: Boolean(fertivisionDraft.homepage),
    isUrgent: false,
    priority: 1,
    startsAt: Number.isFinite(awardStartMs) ? new Date(awardStartMs).toISOString() : null,
    endsAt: null,
    publishedAt: Number.isFinite(awardStartMs) ? new Date(awardStartMs).toISOString() : null,
    award: fertivisionDraft.award,
  };
}

function mapCareerToFeedItem(row: CareerOpening, nowMs: number): PublicFeedItem | null {
  if (row.status !== "open") return null;
  const todayYmd = getTodayIstYmd(nowMs);
  const deadlineYmd = toIstYmd(row.application_deadline);
  if (deadlineYmd && todayYmd > deadlineYmd) return null;
  const windowState = getCareerWindowState(row, nowMs);
  const href = `/careers#${encodeURIComponent(row.slug || row.id)}`;
  return {
    id: row.id,
    slug: row.slug || row.id,
    source: "career",
    sectionGroup: "hiring",
    categorySlug: "hiring_alert",
    categoryLabel: "Hiring Alert",
    title: row.title,
    tickerText: `Hiring Alert: ${row.title} — Apply Now`,
    badgeLabel: "Hiring Alert",
    summary: row.summary || `${row.department_name} · ${row.qualification}`,
    body: row.eligibility || row.summary || "",
    venue: row.location || "NH-31, Purnea, Bihar",
    imageUrl: null,
    attachmentUrl: null,
    ctaLabel: windowState === "upcoming" ? "View Details" : "Apply Now",
    ctaUrl: href,
    href,
    isPinned: false,
    showInTicker: Boolean(row.show_in_ticker),
    isUrgent: false,
    priority: 0,
    startsAt: row.application_start_date
      ? `${row.application_start_date}T00:00:00+05:30`
      : row.published_at || row.created_at,
    endsAt: row.application_deadline,
    publishedAt: row.published_at || row.created_at,
  };
}

function sortFeedItems(items: PublicFeedItem[]): PublicFeedItem[] {
  return [...items].sort((a, b) => {
    const pinnedDiff = Number(b.isPinned) - Number(a.isPinned);
    if (pinnedDiff !== 0) return pinnedDiff;
    const urgentDiff = Number(b.isUrgent) - Number(a.isUrgent);
    if (urgentDiff !== 0) return urgentDiff;
    const priorityDiff = (b.priority ?? 0) - (a.priority ?? 0);
    if (priorityDiff !== 0) return priorityDiff;
    const aTime = Date.parse(a.startsAt || a.publishedAt || "") || 0;
    const bTime = Date.parse(b.startsAt || b.publishedAt || "") || 0;
    return bTime - aTime;
  });
}

export function buildHomepageTickerItems(feed: PublicFeedItem[]): PublicFeedItem[] {
  const tickerUpdatesAndEvents = feed.filter(
    (item) => item.sectionGroup !== "hiring" && item.showInTicker,
  );
  const eligibleHiring = feed.filter(
    (item) => item.sectionGroup === "hiring" && item.showInTicker,
  );

  if (eligibleHiring.length === 0) {
    return tickerUpdatesAndEvents;
  }

  const count = eligibleHiring.length;
  const hiringHeadline =
    count === 1
      ? "We are hiring — 1 open position available"
      : `We are hiring — ${count} open positions available`;

  const consolidatedHiringSlide: PublicFeedItem = {
    id: "careers-hiring-summary",
    slug: "careers",
    source: "career",
    sectionGroup: "hiring",
    categorySlug: "hiring_alert",
    categoryLabel: "Hiring Alert",
    title: hiringHeadline,
    tickerText: hiringHeadline,
    badgeLabel: "Hiring Alert",
    summary: "",
    body: "",
    venue: null,
    imageUrl: null,
    attachmentUrl: null,
    ctaLabel: "View Careers",
    ctaUrl: "/careers",
    href: "/careers",
    isPinned: false,
    showInTicker: true,
    isUrgent: false,
    priority: 0,
    startsAt: eligibleHiring[0]?.startsAt ?? null,
    endsAt: null,
    publishedAt: eligibleHiring[0]?.publishedAt ?? null,
  };

  return [...tickerUpdatesAndEvents, consolidatedHiringSlide];
}

export async function getHomepageTickerItems(): Promise<PublicFeedItem[]> {
  const feed = await getPublicAnnouncementsFeed();
  return buildHomepageTickerItems(feed);
}

export async function getPublicAnnouncementsFeed(): Promise<PublicFeedItem[]> {
  noStore();
  const nowMs = Date.now();
  if (!hasSupabaseEnv()) {
    return [mapFertivisionFallback()];
  }

  try {
    const [announcementsRes, eventsRes, careersRes, awardAnnSlugRes, awardEventSlugRes] = await Promise.all([
      supabaseAdmin
        .from("announcements")
        .select("id,slug,title,section_group,category,summary,body,image_url,attachment_url,venue,cta_label,cta_url,is_pinned,show_in_ticker,priority,status,starts_at,ends_at,created_by_staff_id,published_at,created_at,updated_at")
        .in("status", ["published", "scheduled"]),
      supabaseAdmin
        .from("events")
        .select("id,slug,title,event_type,summary,description,banner_image_url,venue,starts_at,ends_at,is_featured,show_in_ticker,is_pinned,cta_label,cta_url,status,created_by_staff_id,published_at,created_at,updated_at")
        .eq("status", "published"),
      supabaseAdmin
        .from("career_openings")
        .select("id,slug,title,category,department_name,qualification,experience_range,shift_type,location,summary,responsibilities,status,eligibility,application_start_date,application_deadline,application_url,show_in_ticker,created_by_staff_id,published_at,created_at,updated_at")
        .eq("status", "open"),
      supabaseAdmin
        .from("announcements")
        .select("slug")
        .eq("slug", fertivisionDraft.award.slug)
        .maybeSingle(),
      supabaseAdmin
        .from("events")
        .select("slug")
        .eq("slug", fertivisionDraft.award.slug)
        .maybeSingle(),
    ]);

    const feed: PublicFeedItem[] = [];

    if (!announcementsRes.error && announcementsRes.data) {
      for (const row of announcementsRes.data as HospitalAnnouncement[]) {
        if (isAnnouncementLive(row, nowMs)) {
          feed.push(mapAnnouncementRow(row));
        }
      }
    }

    if (!eventsRes.error && eventsRes.data) {
      for (const row of eventsRes.data as HospitalEvent[]) {
        if (isEventLive(row, nowMs)) {
          feed.push(mapEventRow(row));
        }
      }
    }

    const hasSupabaseAwardOverride =
      Boolean(awardAnnSlugRes.data) || Boolean(awardEventSlugRes.data);
    if (!hasSupabaseAwardOverride) {
      feed.push(mapFertivisionFallback());
    }

    if (!careersRes.error && careersRes.data) {
      for (const row of careersRes.data as CareerOpening[]) {
        const mapped = mapCareerToFeedItem(row, nowMs);
        if (mapped) feed.push(mapped);
      }
    }

    return sortFeedItems(feed);
  } catch (error) {
    console.error("Failed to load public announcements feed.", error);
    return [mapFertivisionFallback()];
  }
}

export async function getPublicAnnouncementBySlug(slug: string): Promise<PublicFeedItem | null> {
  noStore();
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;
  const nowMs = Date.now();

  if (!hasSupabaseEnv()) {
    return cleanSlug === fertivisionDraft.award.slug ? mapFertivisionFallback() : null;
  }

  try {
    const [annRes, evtRes] = await Promise.all([
      supabaseAdmin
        .from("announcements")
        .select("id,slug,title,section_group,category,summary,body,image_url,attachment_url,venue,cta_label,cta_url,is_pinned,show_in_ticker,priority,status,starts_at,ends_at,created_by_staff_id,published_at,created_at,updated_at")
        .eq("slug", cleanSlug)
        .maybeSingle(),
      supabaseAdmin
        .from("events")
        .select("id,slug,title,event_type,summary,description,banner_image_url,venue,starts_at,ends_at,is_featured,show_in_ticker,is_pinned,cta_label,cta_url,status,created_by_staff_id,published_at,created_at,updated_at")
        .eq("slug", cleanSlug)
        .maybeSingle(),
    ]);

    if (!annRes.error && annRes.data) {
      const row = annRes.data as HospitalAnnouncement;
      return isAnnouncementLive(row, nowMs) ? mapAnnouncementRow(row) : null;
    }

    if (!evtRes.error && evtRes.data) {
      const row = evtRes.data as HospitalEvent;
      return isEventLive(row, nowMs) ? mapEventRow(row) : null;
    }

    if (cleanSlug === fertivisionDraft.award.slug) {
      return mapFertivisionFallback();
    }

    return null;
  } catch (error) {
    console.error("Failed to load announcement by slug.", error);
    return cleanSlug === fertivisionDraft.award.slug ? mapFertivisionFallback() : null;
  }
}

export async function getPublicCareerOpenings(): Promise<PublicCareerOpening[]> {
  noStore();
  const fallback = (): PublicCareerOpening[] =>
    CAREER_OPENINGS.map((c) => ({
      id: c.id,
      slug: c.id,
      title: c.title,
      category: c.category,
      department: c.department,
      qualification: c.qualification,
      experience: c.experience,
      shiftType: c.shiftType,
      location: c.location,
      summary: c.summary,
      responsibilities: [...c.responsibilities],
      eligibility: "",
      applicationStartDate: null,
      applicationDeadline: null,
      applicationUrl: null,
      showInTicker: true,
      status: "open",
    }));

  if (!hasSupabaseEnv()) {
    return fallback();
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("career_openings")
      .select("id,slug,title,category,department_name,qualification,experience_range,shift_type,location,summary,responsibilities,status,eligibility,application_start_date,application_deadline,application_url,show_in_ticker,published_at,created_at")
      .eq("status", "open")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (error || !data) {
      console.error("Failed to fetch public career openings; using bundled fallback.", error?.message);
      return fallback();
    }

    return (data as CareerOpening[]).map((row) => ({
      id: row.id,
      slug: row.slug || row.id,
      title: row.title,
      category: row.category,
      department: row.department_name,
      qualification: row.qualification,
      experience: row.experience_range,
      shiftType: row.shift_type,
      location: row.location,
      summary: row.summary,
      responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
      eligibility: row.eligibility || "",
      applicationStartDate: row.application_start_date || null,
      applicationDeadline: row.application_deadline || null,
      applicationUrl: sanitizePublicUrl(row.application_url, { allowRelative: false }),
      showInTicker: row.show_in_ticker !== false,
      status: row.status,
    }));
  } catch (error) {
    console.error("Failed to load career openings.", error);
    return fallback();
  }
}
