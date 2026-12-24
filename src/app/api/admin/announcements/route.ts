import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentStaffActor, type StaffActor } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  getCategorySlug,
  getSectionGroupForCategory,
  sanitizePublicUrl,
  slugifyText,
} from "@/lib/announcements";
import type { HospitalAnnouncement } from "@/types/adminSchema";

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

function hasManagePermission(actor: StaffActor) {
  return (
    actor.role.slug === "super_admin" ||
    actor.permissions.includes("events.manage") ||
    actor.permissions.includes("events.publish")
  );
}

function hasPublishPermission(actor: StaffActor) {
  return (
    actor.role.slug === "super_admin" ||
    actor.permissions.includes("events.publish")
  );
}

const VALID_STATUSES = new Set(["draft", "scheduled", "published", "archived"]);

async function ensureUniqueSlug(desiredSlug: string, excludeId?: string) {
  const base = slugifyText(desiredSlug) || `announcement-${Date.now()}`;
  let candidate = base;
  let counter = 2;
  for (let i = 0; i < 20; i++) {
    let query = supabaseAdmin.from("announcements").select("id").eq("slug", candidate);
    if (excludeId) query = query.neq("id", excludeId);
    const { data, error } = await query.maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return candidate;
    candidate = `${base}-${counter++}`;
  }
  return `${base}-${Date.now().toString().slice(-4)}`;
}

async function listAdminAnnouncements() {
  const { data, error } = await supabaseAdmin
    .from("announcements")
    .select(
      "id,slug,title,section_group,category,summary,body,image_url,attachment_url,venue,cta_label,cta_url,is_pinned,show_in_ticker,priority,status,starts_at,ends_at,created_by_staff_id,published_at,created_at,updated_at",
    )
    .order("is_pinned", { ascending: false })
    .order("priority", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as HospitalAnnouncement[];
}

function parseAnnouncementPayload(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim();
  if (title.length < 3 || title.length > 180) {
    throw new Error("Title must be between 3 and 180 characters.");
  }

  const rawSlug = String(body.slug ?? "").trim();
  const slugInput = rawSlug ? slugifyText(rawSlug) : slugifyText(title);
  if (!slugInput || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slugInput)) {
    throw new Error("Slug may contain only lowercase letters, numbers, and hyphens.");
  }

  const category = getCategorySlug(String(body.category ?? "hospital_updates"));
  const section_group = getSectionGroupForCategory(category);
  const summary = String(body.summary ?? "").trim().slice(0, 500);
  const detailsBody = String(body.body ?? "").trim().slice(0, 10000);
  const venue = String(body.venue ?? "").trim().slice(0, 240) || null;

  const rawImage = String(body.image_url ?? "").trim();
  const image_url = rawImage ? sanitizePublicUrl(rawImage, { allowRelative: true }) : null;
  if (rawImage && !image_url) {
    throw new Error("Image URL must be an https://, http://, or site /path URL.");
  }

  const rawAttachment = String(body.attachment_url ?? "").trim();
  const attachment_url = rawAttachment ? sanitizePublicUrl(rawAttachment, { allowRelative: true }) : null;
  if (rawAttachment && !attachment_url) {
    throw new Error("Attachment URL must be an https://, http://, or site /path URL.");
  }

  const cta_label = String(body.cta_label ?? "").trim().slice(0, 60);
  const rawCtaUrl = String(body.cta_url ?? "").trim();
  const cta_url = rawCtaUrl ? sanitizePublicUrl(rawCtaUrl, { allowRelative: true }) : "";
  if (rawCtaUrl && !cta_url) {
    throw new Error("CTA URL must be an https://, http://, or site /path URL.");
  }
  if (cta_label && !cta_url) {
    throw new Error("Provide a CTA destination URL when setting a CTA label.");
  }

  const status = String(body.status ?? "draft").trim();
  if (!VALID_STATUSES.has(status)) {
    throw new Error("Invalid announcement status.");
  }

  const rawStart = body.starts_at ? String(body.starts_at).trim() : "";
  const rawEnd = body.ends_at ? String(body.ends_at).trim() : "";
  const starts_at = rawStart ? new Date(rawStart).toISOString() : null;
  const ends_at = rawEnd ? new Date(rawEnd).toISOString() : null;

  if (rawStart && (!starts_at || Number.isNaN(Date.parse(starts_at)))) {
    throw new Error("Invalid start date/time.");
  }
  if (rawEnd && (!ends_at || Number.isNaN(Date.parse(ends_at)))) {
    throw new Error("Invalid end date/time.");
  }
  if (starts_at && ends_at && Date.parse(ends_at) <= Date.parse(starts_at)) {
    throw new Error("End date/time must be after start date/time.");
  }
  if (status === "scheduled" && !starts_at) {
    throw new Error("Scheduled announcements require a Start date/time.");
  }

  const parsedPriority = Number(body.priority ?? (category === "important_alerts" ? 2 : 0));
  const priority = Number.isFinite(parsedPriority)
    ? Math.max(0, Math.min(2, Math.trunc(parsedPriority)))
    : 0;

  return {
    title,
    slugInput,
    hasExplicitSlug: Boolean(rawSlug),
    section_group,
    category,
    summary,
    body: detailsBody,
    venue,
    image_url,
    attachment_url,
    cta_label,
    cta_url: cta_url || "",
    is_pinned: Boolean(body.is_pinned),
    show_in_ticker: body.show_in_ticker !== false,
    priority,
    status: status as HospitalAnnouncement["status"],
    starts_at,
    ends_at,
  };
}

function revalidateAnnouncementRoutes(slug?: string) {
  revalidatePath("/");
  revalidatePath("/announcements");
  if (slug) revalidatePath(`/announcements/${slug}`);
  revalidatePath("/announcements/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function GET() {
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!hasManagePermission(actor)) return reply({ error: "Access denied." }, 403);

    const items = await listAdminAnnouncements();
    return reply({ items, canPublish: hasPublishPermission(actor) });
  } catch (error) {
    console.error("Failed to list announcements.", error);
    return reply({ error: "Could not load announcements." }, 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply({ error: "Invalid request origin." }, 403);
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!hasManagePermission(actor)) return reply({ error: "Access denied." }, 403);

    const body = (await request.json()) as Record<string, unknown>;
    const parsed = parseAnnouncementPayload(body);

    if (
      (parsed.status === "published" || parsed.status === "scheduled") &&
      !hasPublishPermission(actor)
    ) {
      return reply({ error: "Publishing permission required." }, 403);
    }

    let slug = parsed.slugInput;
    if (parsed.hasExplicitSlug) {
      const existing = await supabaseAdmin
        .from("announcements")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (existing.data) {
        return reply({ error: "This slug is already in use. Choose another slug." }, 409);
      }
    } else {
      slug = await ensureUniqueSlug(parsed.slugInput);
    }

    const nowIso = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .insert({
        slug,
        title: parsed.title,
        section_group: parsed.section_group,
        category: parsed.category,
        summary: parsed.summary,
        body: parsed.body,
        venue: parsed.venue,
        image_url: parsed.image_url,
        attachment_url: parsed.attachment_url,
        cta_label: parsed.cta_label,
        cta_url: parsed.cta_url,
        is_pinned: parsed.is_pinned,
        show_in_ticker: parsed.show_in_ticker,
        priority: parsed.priority,
        status: parsed.status,
        starts_at: parsed.starts_at,
        ends_at: parsed.ends_at,
        created_by_staff_id: actor.staffUser.id,
        published_at: parsed.status === "published" ? nowIso : null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return reply({ error: error?.message || "Could not create announcement." }, 400);
    }

    await supabaseAdmin.from("activity_logs").insert({
      actor_id: actor.staffUser.id,
      module: "Announcements",
      action: parsed.status === "published" ? "announcement.published" : "announcement.created",
      target_table: "announcements",
      target_id: data.id,
      metadata: {
        slug: data.slug,
        section_group: data.section_group,
        status: data.status,
      },
    });

    revalidateAnnouncementRoutes(data.slug);
    const items = await listAdminAnnouncements();
    return reply({ item: data, items, canPublish: hasPublishPermission(actor) }, 201);
  } catch (error) {
    return reply(
      { error: error instanceof Error ? error.message : "Could not create announcement." },
      400,
    );
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return reply({ error: "Invalid request origin." }, 403);
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!hasManagePermission(actor)) return reply({ error: "Access denied." }, 403);

    const body = (await request.json()) as Record<string, unknown>;
    const id = String(body.id ?? "").trim();
    if (!id) return reply({ error: "Announcement ID is required." }, 400);

    const { data: current, error: loadErr } = await supabaseAdmin
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (loadErr || !current) return reply({ error: "Announcement not found." }, 404);

    // Quick status-only toggle support
    const isStatusOnly =
      typeof body.status === "string" &&
      Object.keys(body).every((k) => k === "id" || k === "status");

    if (isStatusOnly) {
      const nextStatus = String(body.status).trim() as HospitalAnnouncement["status"];
      if (!VALID_STATUSES.has(nextStatus)) {
        return reply({ error: "Invalid announcement status." }, 400);
      }
      if (
        (nextStatus === "published" ||
          nextStatus === "scheduled" ||
          current.status === "published") &&
        !hasPublishPermission(actor)
      ) {
        return reply({ error: "Publishing permission required." }, 403);
      }
      if (nextStatus === "scheduled" && !current.starts_at) {
        return reply({ error: "Set a Start date/time before scheduling." }, 400);
      }

      const { data: updated, error: updateErr } = await supabaseAdmin
        .from("announcements")
        .update({
          status: nextStatus,
          published_at:
            nextStatus === "published" ? current.published_at || new Date().toISOString() : current.published_at,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (updateErr || !updated) {
        return reply({ error: updateErr?.message || "Could not update status." }, 400);
      }

      await supabaseAdmin.from("activity_logs").insert({
        actor_id: actor.staffUser.id,
        module: "Announcements",
        action:
          nextStatus === "published"
            ? "announcement.published"
            : nextStatus === "archived"
              ? "announcement.archived"
              : "announcement.updated",
        target_table: "announcements",
        target_id: id,
        metadata: { slug: updated.slug, status: updated.status },
      });

      revalidateAnnouncementRoutes(updated.slug);
      const items = await listAdminAnnouncements();
      return reply({ item: updated, items, canPublish: hasPublishPermission(actor) });
    }

    const parsed = parseAnnouncementPayload(body);
    if (
      (parsed.status === "published" ||
        parsed.status === "scheduled" ||
        current.status === "published") &&
      !hasPublishPermission(actor)
    ) {
      return reply({ error: "Publishing permission required." }, 403);
    }

    const slug = parsed.hasExplicitSlug
      ? parsed.slugInput
      : current.slug || (await ensureUniqueSlug(parsed.slugInput, id));

    if (slug !== current.slug) {
      const conflict = await supabaseAdmin
        .from("announcements")
        .select("id")
        .eq("slug", slug)
        .neq("id", id)
        .maybeSingle();
      if (conflict.data) {
        return reply({ error: "This slug is already in use." }, 409);
      }
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("announcements")
      .update({
        slug,
        title: parsed.title,
        section_group: parsed.section_group,
        category: parsed.category,
        summary: parsed.summary,
        body: parsed.body,
        venue: parsed.venue,
        image_url: parsed.image_url,
        attachment_url: parsed.attachment_url,
        cta_label: parsed.cta_label,
        cta_url: parsed.cta_url,
        is_pinned: parsed.is_pinned,
        show_in_ticker: parsed.show_in_ticker,
        priority: parsed.priority,
        status: parsed.status,
        starts_at: parsed.starts_at,
        ends_at: parsed.ends_at,
        published_at:
          parsed.status === "published" ? current.published_at || new Date().toISOString() : current.published_at,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return reply({ error: updateErr?.message || "Could not update announcement." }, 400);
    }

    await supabaseAdmin.from("activity_logs").insert({
      actor_id: actor.staffUser.id,
      module: "Announcements",
      action:
        parsed.status === "published"
          ? "announcement.published"
          : parsed.status === "archived"
            ? "announcement.archived"
            : "announcement.updated",
      target_table: "announcements",
      target_id: id,
      metadata: {
        slug: updated.slug,
        section_group: updated.section_group,
        status: updated.status,
      },
    });

    revalidateAnnouncementRoutes(current.slug);
    if (updated.slug !== current.slug) revalidateAnnouncementRoutes(updated.slug);
    const items = await listAdminAnnouncements();
    return reply({ item: updated, items, canPublish: hasPublishPermission(actor) });
  } catch (error) {
    return reply(
      { error: error instanceof Error ? error.message : "Could not update announcement." },
      400,
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return reply({ error: "Invalid request origin." }, 403);
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!hasManagePermission(actor)) return reply({ error: "Access denied." }, 403);

    const url = new URL(request.url);
    let id = url.searchParams.get("id")?.trim() || "";
    if (!id) {
      try {
        const body = (await request.json()) as { id?: string };
        id = String(body.id ?? "").trim();
      } catch {
        id = "";
      }
    }
    if (!id) return reply({ error: "Announcement ID is required." }, 400);

    const { data: current } = await supabaseAdmin
      .from("announcements")
      .select("id,slug,status")
      .eq("id", id)
      .maybeSingle();
    if (!current) return reply({ error: "Announcement not found." }, 404);
    if (current.status === "published" && !hasPublishPermission(actor)) {
      return reply({ error: "Publishing permission required to delete a published item." }, 403);
    }

    const { error } = await supabaseAdmin.from("announcements").delete().eq("id", id);
    if (error) return reply({ error: error.message }, 400);

    await supabaseAdmin.from("activity_logs").insert({
      actor_id: actor.staffUser.id,
      module: "Announcements",
      action: "announcement.deleted",
      target_table: "announcements",
      target_id: id,
      metadata: { slug: current.slug },
    });

    revalidateAnnouncementRoutes(current.slug);
    const items = await listAdminAnnouncements();
    return reply({ ok: true, id, items, canPublish: hasPublishPermission(actor) });
  } catch (error) {
    console.error("Failed to delete announcement.", error);
    return reply({ error: "Could not delete announcement." }, 500);
  }
}
