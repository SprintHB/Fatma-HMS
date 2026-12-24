import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { PARTNER_ENQUIRY_STATUSES } from "@/lib/partnerEnquiries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { PartnerEnquiry, PartnerEnquiryStatus } from "@/types/adminSchema";

export const dynamic = "force-dynamic";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PARTNER_SELECT =
  "id, reference_code, institute_name, contact_person_name, contact_designation, official_phone, official_email, institute_address, official_website, placement_cell_phone, tpo_name, dpdp_consent, status, assigned_to_staff_id, internal_notes, resolved_at, created_at, updated_at";
const STATUS_SET = new Set<PartnerEnquiryStatus>(PARTNER_ENQUIRY_STATUSES);

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  try {
    return !!origin && new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function authorize(requireManage: boolean) {
  const actor = await getCurrentStaffActor();
  if (!actor) {
    return {
      actor: null,
      response: NextResponse.json({ error: "Sign in again." }, { status: 401, headers: PRIVATE_HEADERS }),
    };
  }
  if (actor.mustChangePassword) {
    return {
      actor: null,
      response: NextResponse.json(
        { error: "Password change required before accessing hospital operations." },
        { status: 403, headers: PRIVATE_HEADERS },
      ),
    };
  }
  const hasPermission = requireManage
    ? actor.permissions.includes("partner_enquiries.manage")
    : actor.permissions.includes("partner_enquiries.view") ||
      actor.permissions.includes("partner_enquiries.manage");
  if (!hasPermission) {
    return {
      actor: null,
      response: NextResponse.json(
        { error: "You do not have permission to access partner enquiries." },
        { status: 403, headers: PRIVATE_HEADERS },
      ),
    };
  }
  return { actor, response: null };
}

function escapeSearch(value: string) {
  return value.replace(/[%,()]/g, " ").trim();
}

export async function GET(request: Request) {
  const auth = await authorize(false);
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const statusParam = (url.searchParams.get("status") || "all").trim();
  const searchParam = (url.searchParams.get("search") || "").trim().slice(0, 120);
  const page = Math.max(1, Math.trunc(Number(url.searchParams.get("page") || 1) || 1));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(Number(url.searchParams.get("pageSize") || 20) || 20)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    let listQuery = supabaseAdmin
      .from("partner_enquiries")
      .select(PARTNER_SELECT, { count: "exact" })
      .order("created_at", { ascending: false });

    if (statusParam !== "all" && STATUS_SET.has(statusParam as PartnerEnquiryStatus)) {
      listQuery = listQuery.eq("status", statusParam);
    }

    const cleanedSearch = searchParam ? escapeSearch(searchParam) : "";
    if (cleanedSearch) {
      listQuery = listQuery.or(
        [
          `reference_code.ilike.%${cleanedSearch}%`,
          `institute_name.ilike.%${cleanedSearch}%`,
          `contact_person_name.ilike.%${cleanedSearch}%`,
          `tpo_name.ilike.%${cleanedSearch}%`,
          `official_email.ilike.%${cleanedSearch}%`,
          `official_phone.ilike.%${cleanedSearch}%`,
          `placement_cell_phone.ilike.%${cleanedSearch}%`,
        ].join(","),
      );
    }

    const [listRes, allStatusesRes, assigneesRes] = await Promise.all([
      listQuery.range(from, to),
      supabaseAdmin.from("partner_enquiries").select("status"),
      supabaseAdmin
        .from("staff_users")
        .select("id, full_name, staff_code")
        .eq("is_active", true)
        .order("full_name", { ascending: true }),
    ]);

    if (listRes.error) throw new Error(listRes.error.message);
    if (allStatusesRes.error) throw new Error(allStatusesRes.error.message);
    if (assigneesRes.error) throw new Error(assigneesRes.error.message);

    const counts: Record<"total" | PartnerEnquiryStatus, number> = {
      total: 0,
      new: 0,
      contacted: 0,
      in_progress: 0,
      partnered: 0,
      closed: 0,
      spam: 0,
    };
    for (const row of (allStatusesRes.data ?? []) as { status: PartnerEnquiryStatus }[]) {
      counts.total += 1;
      if (row.status in counts) {
        counts[row.status] += 1;
      }
    }

    return NextResponse.json(
      {
        items: (listRes.data ?? []) as PartnerEnquiry[],
        total: listRes.count ?? 0,
        page,
        pageSize,
        counts,
        assignees: (assigneesRes.data ?? []) as { id: string; full_name: string; staff_code: string }[],
      },
      { headers: PRIVATE_HEADERS },
    );
  } catch (error) {
    console.error("Failed to load partner enquiries:", error);
    return NextResponse.json(
      { error: "Could not load partner enquiries." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403, headers: PRIVATE_HEADERS });
  }

  const auth = await authorize(true);
  if (auth.response || !auth.actor) return auth.response;

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Expected a JSON object." }, { status: 400, headers: PRIVATE_HEADERS });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Expected JSON request body." }, { status: 400, headers: PRIVATE_HEADERS });
  }

  const id = String(body.id ?? "").trim();
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid partner enquiry ID." }, { status: 400, headers: PRIVATE_HEADERS });
  }

  try {
    const { data: existing, error: findError } = await supabaseAdmin
      .from("partner_enquiries")
      .select("id, reference_code, status")
      .eq("id", id)
      .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (!existing) {
      return NextResponse.json({ error: "Partner enquiry not found." }, { status: 404, headers: PRIVATE_HEADERS });
    }

    const patch: Record<string, unknown> = {};
    let statusChanged = false;
    let nextStatus: PartnerEnquiryStatus | undefined;

    if (body.status !== undefined) {
      const candidate = String(body.status).trim() as PartnerEnquiryStatus;
      if (!STATUS_SET.has(candidate)) {
        return NextResponse.json({ error: "Invalid partnership status." }, { status: 400, headers: PRIVATE_HEADERS });
      }
      nextStatus = candidate;
      statusChanged = candidate !== existing.status;
      patch.status = candidate;
      patch.resolved_at =
        candidate === "partnered" || candidate === "closed" ? new Date().toISOString() : null;
    }

    if ("assigned_to_staff_id" in body) {
      const assigned = body.assigned_to_staff_id ? String(body.assigned_to_staff_id).trim() : null;
      if (assigned !== null) {
        if (!UUID_RE.test(assigned)) {
          return NextResponse.json({ error: "Invalid assigned staff ID." }, { status: 400, headers: PRIVATE_HEADERS });
        }
        const { data: staffRow, error: staffError } = await supabaseAdmin
          .from("staff_users")
          .select("id")
          .eq("id", assigned)
          .eq("is_active", true)
          .maybeSingle();
        if (staffError) throw new Error(staffError.message);
        if (!staffRow) {
          return NextResponse.json({ error: "Selected assignee is not an active staff member." }, { status: 400, headers: PRIVATE_HEADERS });
        }
      }
      patch.assigned_to_staff_id = assigned;
    }

    if ("internal_notes" in body) {
      patch.internal_notes = String(body.internal_notes ?? "").trim().slice(0, 2000);
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "No fields provided to update." }, { status: 400, headers: PRIVATE_HEADERS });
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("partner_enquiries")
      .update(patch)
      .eq("id", id)
      .select(PARTNER_SELECT)
      .single();

    if (updateError || !updated) throw new Error(updateError?.message || "Update failed.");

    const action = statusChanged ? "partner_enquiry.status_updated" : "partner_enquiry.updated";
    const { error: logError } = await supabaseAdmin.from("activity_logs").insert({
      actor_id: auth.actor.staffUser.id,
      module: "Partner Enquiries",
      action,
      target_table: "partner_enquiries",
      target_id: id,
      metadata: {
        reference_code: existing.reference_code,
        ...(statusChanged && nextStatus
          ? { previous_status: existing.status, status: nextStatus }
          : {}),
      },
    });
    if (logError) {
      console.error("Failed to log partner enquiry update:", logError.message);
    }

    return NextResponse.json(updated as PartnerEnquiry, { headers: PRIVATE_HEADERS });
  } catch (error) {
    console.error("Failed to update partner enquiry:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update partner enquiry." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403, headers: PRIVATE_HEADERS });
  }

  const auth = await authorize(true);
  if (auth.response || !auth.actor) return auth.response;

  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid partner enquiry ID." }, { status: 400, headers: PRIVATE_HEADERS });
  }

  try {
    const { data: deleted, error: deleteError } = await supabaseAdmin
      .from("partner_enquiries")
      .delete()
      .eq("id", id)
      .select("id, reference_code")
      .maybeSingle();

    if (deleteError) throw new Error(deleteError.message);
    if (!deleted) {
      return NextResponse.json({ error: "Partner enquiry not found." }, { status: 404, headers: PRIVATE_HEADERS });
    }

    const { error: logError } = await supabaseAdmin.from("activity_logs").insert({
      actor_id: auth.actor.staffUser.id,
      module: "Partner Enquiries",
      action: "partner_enquiry.deleted",
      target_table: "partner_enquiries",
      target_id: id,
      metadata: {
        reference_code: deleted.reference_code,
      },
    });
    if (logError) {
      console.error("Failed to log partner enquiry deletion:", logError.message);
    }

    return NextResponse.json({ ok: true, id: deleted.id }, { headers: PRIVATE_HEADERS });
  } catch (error) {
    console.error("Failed to delete partner enquiry:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete partner enquiry." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }
}
