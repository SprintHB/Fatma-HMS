import "server-only";
import { revalidatePath } from "next/cache";
import { legacyReview } from "./localReview";
import { reviewItems, saveReviewItem } from "./reviewContent";
import {mobile,slots,today,validDate} from "./requests";
import {currentCatalog,eligible} from "./requestIntake";
import { randomBytes, randomUUID } from "node:crypto";
import { resolveBlogCover } from "@/data/hospitalData";
import { sanitizePublicUrl, slugifyText, toIstYmd } from "./announcements";

import { requireAnyStaffPermission, requireStaffPermission } from "./adminAuth";
import { supabaseAdmin } from "./supabase/admin";
import {
  findOrCreatePatient,
  normalizeIndianPhone,
  patientRequestSummaries,
  patientRequestViewIds,
  type PatientRequest,
} from "./patientRegistry";
import type {
  BlogArticle,
  CareerApplication,
  CareerOpening,
  EnquiryMessage,
  EnquiryStatus,
  EnquiryType,
  HospitalEvent,
  PatientBooking,
  StaffUser,
  Role,
  Department,
  Doctor,
} from "@/types/adminSchema";

type TableName =
  | "roles" | "permissions" | "role_permissions" | "staff_users" | "activity_logs"
  | "departments" | "doctors" | "patient_bookings" | "enquiry_messages"
  | "career_openings" | "career_applications" | "events" | "blogs";

function assertResult<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("Supabase returned no record.");
  return result.data;
}

function pageArgs(page = 1, pageSize = 20) {
  const size = Math.min(100, Math.max(1, Math.trunc(Number.isFinite(pageSize) ? pageSize : 20)));
  const current = Math.max(1, Math.trunc(Number.isFinite(page) ? page : 1));
  return { from: (current - 1) * size, to: current * size - 1, page: current, pageSize: size };
}

function escapeSearch(value: string) {
  return value.replace(/[%,()]/g, " ").trim();
}

async function activity(actorId: string, moduleName: string, action: string, table: TableName, id: string, metadata: Record<string, unknown> = {}) {
  if (table === "career_openings") {
    revalidatePath("/careers");
    revalidatePath("/announcements");
    revalidatePath("/");
  }
  if (table === "blogs") {
    revalidatePath("/blogs");
    revalidatePath("/blogs/[slug]", "page");
    revalidatePath("/");
  }
  if (table === "events") {
    revalidatePath("/announcements");
    revalidatePath("/announcements/[slug]", "page");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
  }
  assertResult(await supabaseAdmin.from("activity_logs").insert({
    actor_id: actorId,
    module: moduleName,
    action,
    target_table: table,
    target_id: id,
    metadata,
  }).select("id").single());
}

export async function getDashboardStats() {
  const actor = await requireStaffPermission("dashboard.view");
  const [statsResult, pendingResult, activityResult] = await Promise.all([
    supabaseAdmin.from("v_admin_dashboard_stats").select("*").single(),
    actor.permissions.includes("bookings.view")
      ? supabaseAdmin
          .from("patient_bookings")
          .select("id,booking_ref,patient_name,preferred_date,status")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(8)
      : { data: [], error: null },
    supabaseAdmin
      .from("activity_logs")
      .select("id,actor_id,module,action,target_table,target_id,metadata,created_at")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const stats = assertResult(statsResult) as Record<string, number>;
  if (!actor.permissions.includes("bookings.view")) {
    delete stats.pending_confirmations;
    delete stats.todays_bookings;
  }
  if (!actor.permissions.includes("enquiries.view")) {
    delete stats.unread_enquiries;
  }
  if (
    !actor.permissions.includes("careers.manage") &&
    !actor.permissions.includes("applications.view") &&
    !actor.permissions.includes("events.manage")
  ) {
    delete stats.open_careers_upcoming_events;
  }
  if (!actor.permissions.includes("blogs.manage")) {
    delete stats.published_blogs;
  }
  return {
    stats,
    pendingBookings: assertResult(pendingResult),
    recentActivity: assertResult(activityResult).filter((row) => {
      if (row.target_table === "patient_bookings") return actor.permissions.includes("bookings.view");
      if (row.target_table === "lab_report_requests") return actor.permissions.includes("labs.view");
      if (row.target_table === "enquiry_messages") return actor.permissions.includes("enquiries.view");
      if (row.target_table === "doctors") {
        return actor.permissions.includes("doctors.view") || actor.permissions.includes("doctors.manage");
      }
      if (row.target_table === "roles" || row.target_table === "staff_users") {
        return actor.permissions.includes("users.manage") || actor.permissions.includes("roles.manage");
      }
      if (row.target_table === "career_openings") return actor.permissions.includes("careers.manage");
      if (row.target_table === "career_applications") return actor.permissions.includes("applications.view");
      if (row.target_table === "events") return actor.permissions.includes("events.manage");
      if (row.target_table === "blogs") return actor.permissions.includes("blogs.manage");
      return true;
    }),
    actor: { name: actor.staffUser.full_name, role: actor.role.name },
  };
}

export async function listDepartments() {
  await requireAnyStaffPermission(["bookings.view", "enquiries.view"]);
  return assertResult(await supabaseAdmin.from("departments")
    .select("id,slug,name,is_bookable,is_active,display_order,created_at")
    .eq("is_active", true).order("display_order")) as Department[];
}

export async function listDoctors() {
  await requireStaffPermission("bookings.view");
  return assertResult(await supabaseAdmin.from("doctors")
    .select("id,slug,department_id,full_name,qualifications,specialty_label,role_badge,opd_schedule,portrait_url,online_booking_enabled,is_active,display_order,created_at,updated_at")
    .eq("is_active", true).order("display_order")) as Doctor[];
}

export async function listBookings(filters: {
  status?: string; date?: string; department?: string; doctor?: string;
  source?: string; search?: string; page?: number; pageSize?: number; view?: string;
} = {}) {
  const actor = await requireStaffPermission("bookings.view");
  const { from, to, page, pageSize } = pageArgs(filters.page, filters.pageSize);
  let query = supabaseAdmin.from("patient_bookings")
    .select("id,booking_ref,patient_name,patient_phone,patient_email,patient_age,patient_gender,department_id,doctor_id,preferred_date,preferred_slot,confirmed_date,confirmed_slot,booking_source,status,patient_notes,staff_remarks,dpdp_consent,consent_at,created_by_staff_id,confirmed_by_staff_id,confirmed_at,created_at,updated_at,updated_revision,patient_id,phone_normalized,is_possible_duplicate,duplicate_of_id", { count: "exact" });
  if (["unique", "duplicates", "returning"].includes(filters.view || "")) {
    const ids = await patientRequestViewIds(
      "patient_bookings",
      filters.view as "unique" | "duplicates" | "returning",
      actor.permissions,
      actor.staffUser.id,
    );
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);
  if (filters.date) query = query.eq("preferred_date", filters.date);
  if (filters.department) query = query.eq("department_id", filters.department);
  if (filters.doctor) query = query.eq("doctor_id", filters.doctor);
  if (filters.source) query = query.eq("booking_source", filters.source);
  const search = filters.search && escapeSearch(filters.search);
  if (search) query = query.or(`booking_ref.ilike.%${search}%,patient_name.ilike.%${search}%,patient_phone.ilike.%${search}%`);
  const result = await query.order("created_at", { ascending: false }).range(from, to);
  const items = assertResult(result) as (PatientBooking & PatientRequest)[];
  const summaries = await patientRequestSummaries(items, actor.permissions, actor.staffUser.id);
  return {
    items: items.map((item) => ({
      ...item,
      repeat_count: summaries.get(item.id)?.repeat_count ?? 1,
    })) as PatientBooking[],
    total: result.count ?? 0,
    page,
    pageSize,
  };
}

export async function createBooking(input: Partial<PatientBooking>, actorId: string) {
  await requireStaffPermission("bookings.create");
  const phone = mobile(String(input.patient_phone ?? ""));
  const notes = String(input.patient_notes ?? "").trim();
  if (
    !phone ||
    !notes ||
    notes.length > 1000 ||
    !input.patient_name?.trim() ||
    input.patient_name.length > 120 ||
    !input.preferred_date ||
    !validDate(input.preferred_date) ||
    input.preferred_date < today() ||
    !slots.includes(input.preferred_slot || "") ||
    !input.department_id ||
    !input.doctor_id ||
    !(await currentCatalog()).doctors.some(
      (d) => d.id === input.doctor_id && d.departmentId === input.department_id,
    ) ||
    !(await eligible(input.department_id, input.doctor_id))
  )
    throw new Error("Check appointment details.");
  input = { ...input, patient_phone: phone, patient_notes: notes };
  const patient = await findOrCreatePatient({
    fullName: input.patient_name!,
    phone,
    email: input.patient_email,
    age: input.patient_age,
    gender: input.patient_gender,
  });
  const payload = {
    ...input,
    patient_id: patient.id,
    phone_normalized: normalizeIndianPhone(phone),
    booking_ref: input.booking_ref || `FH-OPD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    booking_source: input.booking_source || "front_desk",
    status: input.status || "pending",
    created_by_staff_id: actorId,
    changed_by: actorId,
  };
  const saved = assertResult(
    await supabaseAdmin.from("patient_bookings").insert(payload).select("id,booking_ref").single(),
  ) as { id: string; booking_ref: string };
  return saved;
}

const ENQUIRY_STATUSES = new Set<EnquiryStatus>(["new", "contacted", "in_progress", "resolved", "spam"]);
const ENQUIRY_TYPES = new Set<EnquiryType>([
  "general",
  "opd_appointment",
  "admission",
  "health_package",
  "insurance_tpa",
  "feedback",
  "hr_careers",
  "callback",
  "others",
]);

function generateEnquiryReferenceCode() {
  const istDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/-/g, "");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `FH-MSG-${istDate}-${suffix}`;
}

export async function listEnquiries(filters: {
  type?: string;
  status?: string;
  view?: string;
  search?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  const actor = await requireStaffPermission("enquiries.view");
  const { from, to, page, pageSize } = pageArgs(filters.page, filters.pageSize);
  let query = supabaseAdmin
    .from("enquiry_messages")
    .select(
      "id,reference_code,enquiry_type,sender_name,sender_phone,sender_email,preferred_callback_time,department_id,message,dpdp_consent,status,assigned_to_staff_id,internal_notes,resolved_at,created_at,updated_at,patient_id,phone_normalized,is_possible_duplicate,duplicate_of_id",
      { count: "exact" },
    );
  if (["unique", "duplicates", "returning"].includes(filters.view || "")) {
    const ids = await patientRequestViewIds(
      "enquiry_messages",
      filters.view as "unique" | "duplicates" | "returning",
      actor.permissions,
      actor.staffUser.id,
    );
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (filters.type && filters.type !== "all" && ENQUIRY_TYPES.has(filters.type as EnquiryType)) {
    query = query.eq("enquiry_type", filters.type);
  }
  if (filters.status && filters.status !== "all" && ENQUIRY_STATUSES.has(filters.status as EnquiryStatus)) {
    query = query.eq("status", filters.status);
  }
  const search = filters.search && escapeSearch(filters.search);
  if (search) {
    query = query.or(
      `reference_code.ilike.%${search}%,sender_name.ilike.%${search}%,sender_phone.ilike.%${search}%,sender_email.ilike.%${search}%,message.ilike.%${search}%`,
    );
  }
  const result = await query.order("created_at", { ascending: false }).range(from, to);
  const items = assertResult(result) as (EnquiryMessage & PatientRequest)[];
  const summaries = await patientRequestSummaries(items, actor.permissions, actor.staffUser.id);
  return {
    items: items.map((item) => ({
      ...item,
      repeat_count: summaries.get(item.id)?.repeat_count ?? 1,
    })) as EnquiryMessage[],
    total: result.count ?? 0,
    page,
    pageSize,
  };
}

export async function updateEnquiry(
  id: string,
  input: {
    status?: EnquiryMessage["status"];
    assigned_to_staff_id?: string | null;
    internal_notes?: string;
  },
  actorId: string,
  options?: { actionName?: string },
) {
  await requireStaffPermission("enquiries.manage");
  if (!id) throw new Error("Missing enquiry identifier.");
  const patch: Record<string, unknown> = {};
  if (input.status !== undefined) {
    if (!ENQUIRY_STATUSES.has(input.status)) {
      throw new Error("Invalid enquiry status.");
    }
    patch.status = input.status;
    patch.resolved_at = input.status === "resolved" ? new Date().toISOString() : null;
  }
  if (input.assigned_to_staff_id !== undefined) {
    patch.assigned_to_staff_id = input.assigned_to_staff_id;
  }
  if (input.internal_notes !== undefined) {
    patch.internal_notes = input.internal_notes;
  }
  if (Object.keys(patch).length === 0) {
    throw new Error("No enquiry fields provided to update.");
  }

  const result = assertResult(
    await supabaseAdmin
      .from("enquiry_messages")
      .update(patch)
      .eq("id", id)
      .select(
        "id,reference_code,enquiry_type,sender_name,sender_phone,sender_email,preferred_callback_time,department_id,message,dpdp_consent,status,assigned_to_staff_id,internal_notes,resolved_at,created_at,updated_at",
      )
      .single(),
  ) as EnquiryMessage;

  await activity(
    actorId,
    "Enquiry Messages",
    options?.actionName || (input.status ? "enquiry.status_updated" : "enquiry.updated"),
    "enquiry_messages",
    id,
    {
      reference_code: result.reference_code,
      ...(input.status !== undefined ? { status: result.status } : {}),
    },
  );
  return result;
}

export async function deleteEnquiry(id: string, actorId: string) {
  await requireStaffPermission("enquiries.manage");
  if (!id) throw new Error("Missing enquiry identifier.");
  const deleted = assertResult(
    await supabaseAdmin
      .from("enquiry_messages")
      .delete()
      .eq("id", id)
      .select("id,reference_code")
      .single(),
  ) as { id: string; reference_code: string };
  await activity(actorId, "Enquiry Messages", "enquiry.deleted", "enquiry_messages", id, {
    reference_code: deleted.reference_code,
  });
  return { ok: true, id: deleted.id };
}

export async function createPublicEnquiry(
  input: Partial<EnquiryMessage> & { idempotency_key: string; phone_normalized: string },
) {
  const table = supabaseAdmin.from("enquiry_messages");
  const existing = await table
    .select("reference_code")
    .eq("idempotency_key", input.idempotency_key)
    .maybeSingle();
  if (existing.error) throw new Error("Enquiry storage unavailable.");
  if (existing.data?.reference_code) return existing.data.reference_code;

  const recent = await table
    .select("id,sender_name")
    .eq("phone_normalized", normalizeIndianPhone(input.phone_normalized))
    .eq("message", input.message ?? "")
    .gte("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString());
  if (recent.error) throw new Error("Enquiry storage unavailable.");
  const duplicate = recent.data.find(
    (row) => row.sender_name.trim().toLowerCase() === input.sender_name?.trim().toLowerCase(),
  );
  const inserted = await supabaseAdmin
    .from("enquiry_messages")
    .insert({
      ...input,
      reference_code: generateEnquiryReferenceCode(),
      status: "new",
      is_possible_duplicate: !!duplicate,
      duplicate_of_id: duplicate?.id ?? null,
    })
    .select("reference_code")
    .single();
  if (!inserted.error && inserted.data?.reference_code) return inserted.data.reference_code;
  const error = inserted.error;
  if (
    error?.code === "23505" &&
    [error.message, error.details, error.hint].join(" ").includes("uq_enquiry_messages_idempotency_key")
  ) {
    const retry = await table
      .select("reference_code")
      .eq("idempotency_key", input.idempotency_key)
      .maybeSingle();
    if (retry.error) throw new Error("Enquiry storage unavailable.");
    if (retry.data?.reference_code) return retry.data.reference_code;
  }
  throw new Error("Enquiry storage unavailable.");
}

export async function listStaffUsers(search = "") {
  await requireAnyStaffPermission(["users.manage", "roles.manage"]);
  let query = supabaseAdmin.from("staff_users")
    .select("id,auth_user_id,role_id,staff_code,full_name,email,phone,designation,is_active,last_login_at,created_at,updated_at,roles(name,slug)")
    .order("full_name");
  const term = search && escapeSearch(search);
  if (term) query = query.or(`staff_code.ilike.%${term}%,full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  return assertResult(await query) as unknown as (StaffUser & { roles: Pick<Role, "name" | "slug"> })[];
}

export async function listEnquiryAssignees() {
  await requireStaffPermission("enquiries.manage");
  return assertResult(await supabaseAdmin.from("staff_users")
    .select("id,full_name")
    .eq("is_active", true)
    .order("full_name")) as { id: string; full_name: string }[];
}

export async function createStaffUser(input: Partial<StaffUser> & { password: string }, actorId: string) {
  await requireStaffPermission("users.manage");
  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    throw new Error("Enter a valid staff email address.");
  }
  if (!input.password || input.password.length < 8) throw new Error("Staff passwords must be at least 8 characters.");
  if (!input.full_name?.trim() || !input.phone?.trim() || !input.designation?.trim() || !input.staff_code?.trim() || !input.role_id) {
    throw new Error("Complete all required staff profile fields.");
  }
  const { data: createdData, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.full_name },
    app_metadata: { must_change_password: true },
  });
  if (createError) throw new Error(createError.message);
  if (!createdData.user) throw new Error("Supabase Auth did not return the new user.");
  const created = createdData.user;
  const inserted = await supabaseAdmin.from("staff_users").insert({
    auth_user_id: created.id,
    role_id: input.role_id,
    staff_code: input.staff_code,
    full_name: input.full_name,
    email: input.email,
    phone: input.phone,
    designation: input.designation,
    is_active: true,
  }).select("id").single();
  if (inserted.error) {
    const cleanup = await supabaseAdmin.auth.admin.deleteUser(created.id);
    if (cleanup.error) throw new Error(`${inserted.error.message}; failed to remove the unlinked auth account: ${cleanup.error.message}`);
    throw new Error(inserted.error.message);
  }
  const staff = assertResult(inserted) as { id: string };
  await activity(actorId, "Access Management", "staff.created", "staff_users", staff.id, {
    staff_code: input.staff_code,
    role_id: input.role_id,
  });
  return staff.id;
}

async function isLastActiveSuperAdmin(staffId: string) {
  const target = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .select("id,is_active,roles(slug)")
      .eq("id", staffId)
      .single(),
  ) as unknown as { id: string; is_active: boolean; roles: { slug: string } | null };

  if (!target.is_active || target.roles?.slug !== "super_admin") {
    return false;
  }

  const { data: superAdmins, error } = await supabaseAdmin
    .from("staff_users")
    .select("id,roles!inner(slug)")
    .eq("is_active", true)
    .eq("roles.slug", "super_admin");
  if (error) throw new Error(error.message);
  return (superAdmins ?? []).length <= 1;
}

export async function updateStaffUser(
  id: string,
  input: {
    full_name?: string;
    phone?: string;
    designation?: string;
    role_id?: string;
    is_active?: boolean;
  },
  actorId: string,
) {
  await requireStaffPermission("users.manage");
  if (!id) throw new Error("Missing staff user ID.");

  const current = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .select("id,auth_user_id,role_id,staff_code,full_name,is_active,roles(slug,name)")
      .eq("id", id)
      .single(),
  ) as unknown as {
    id: string;
    auth_user_id: string | null;
    role_id: string;
    staff_code: string;
    full_name: string;
    is_active: boolean;
    roles: { slug: string; name: string } | null;
  };

  if (input.is_active === false && id === actorId) {
    throw new Error("You cannot deactivate your own active account.");
  }

  if (input.role_id && input.role_id !== current.role_id) {
    const nextRole = assertResult(
      await supabaseAdmin.from("roles").select("id,slug,name").eq("id", input.role_id).single(),
    ) as Pick<Role, "id" | "slug" | "name">;
    if (current.roles?.slug === "super_admin" && nextRole.slug !== "super_admin") {
      if (await isLastActiveSuperAdmin(id)) {
        throw new Error("At least one active Super Admin account is required.");
      }
    }
  }

  if (input.is_active === false && (await isLastActiveSuperAdmin(id))) {
    throw new Error("At least one active Super Admin account is required.");
  }

  const patch: Record<string, unknown> = {};
  if (input.full_name !== undefined) {
    if (!input.full_name.trim()) throw new Error("Full name is required.");
    patch.full_name = input.full_name.trim();
  }
  if (input.phone !== undefined) {
    if (!input.phone.trim()) throw new Error("Phone number is required.");
    patch.phone = input.phone.trim();
  }
  if (input.designation !== undefined) {
    if (!input.designation.trim()) throw new Error("Designation is required.");
    patch.designation = input.designation.trim();
  }
  if (input.role_id !== undefined) patch.role_id = input.role_id;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const updated = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .update(patch)
      .eq("id", id)
      .select("id,auth_user_id,role_id,staff_code,full_name,email,phone,designation,is_active,last_login_at,created_at,updated_at,roles(name,slug)")
      .single(),
  ) as unknown as StaffUser & { roles: Pick<Role, "name" | "slug"> };

  if (input.is_active !== undefined && current.auth_user_id) {
    const authRes = await supabaseAdmin.auth.admin.updateUserById(current.auth_user_id, {
      ban_duration: input.is_active ? "none" : "876000h",
    });
    if (authRes.error) throw new Error(authRes.error.message);
  }

  const statusChanged = input.is_active !== undefined && input.is_active !== current.is_active;
  const roleChangedOnly =
    input.role_id !== undefined &&
    input.role_id !== current.role_id &&
    input.full_name === undefined &&
    input.is_active === undefined;
  const actionName = statusChanged
    ? input.is_active
      ? "staff.reactivated"
      : "staff.deactivated"
    : roleChangedOnly
      ? "staff.role_reassigned"
      : "staff.updated";

  await activity(
    actorId,
    "Access Management",
    actionName,
    "staff_users",
    id,
    {
      staff_code: updated.staff_code,
      ...(input.role_id !== undefined && input.role_id !== current.role_id
        ? { previous_role: current.roles?.name ?? current.role_id, new_role: updated.roles?.name ?? input.role_id }
        : {}),
      ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
    },
  );
  return updated;
}

export async function reassignStaffRole(id: string, roleId: string, actorId: string) {
  await requireAnyStaffPermission(["users.manage", "roles.manage"]);
  if (!id || !roleId) throw new Error("Select both a staff member and a role.");

  const current = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .select("id,role_id,staff_code,roles(slug,name)")
      .eq("id", id)
      .single(),
  ) as unknown as { id: string; role_id: string; staff_code: string; roles: { slug: string; name: string } | null };

  const nextRole = assertResult(
    await supabaseAdmin.from("roles").select("id,slug,name").eq("id", roleId).single(),
  ) as Pick<Role, "id" | "slug" | "name">;

  if (current.roles?.slug === "super_admin" && nextRole.slug !== "super_admin") {
    if (await isLastActiveSuperAdmin(id)) {
      throw new Error("At least one active Super Admin account is required.");
    }
  }

  const updated = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .update({ role_id: roleId })
      .eq("id", id)
      .select("id,auth_user_id,role_id,staff_code,full_name,email,phone,designation,is_active,last_login_at,created_at,updated_at,roles(name,slug)")
      .single(),
  ) as unknown as StaffUser & { roles: Pick<Role, "name" | "slug"> };

  await activity(actorId, "Access Management", "staff.role_reassigned", "staff_users", id, {
    staff_code: updated.staff_code,
    previous_role: current.roles?.name ?? current.role_id,
    new_role: nextRole.name,
  });
  return updated;
}

export async function setStaffActive(id: string, isActive: boolean, actorId: string) {
  await requireStaffPermission("users.manage");
  if (!isActive && id === actorId) {
    throw new Error("You cannot deactivate your own active account.");
  }
  if (!isActive && (await isLastActiveSuperAdmin(id))) {
    throw new Error("At least one active Super Admin account is required.");
  }
  const staff = assertResult(await supabaseAdmin.from("staff_users")
    .update({ is_active: isActive }).eq("id", id)
    .select("id,auth_user_id,staff_code").single()) as Pick<StaffUser, "id" | "auth_user_id" | "staff_code">;
  if (staff.auth_user_id) {
    const result = await supabaseAdmin.auth.admin.updateUserById(staff.auth_user_id, {
      ban_duration: isActive ? "none" : "876000h",
    });
    if (result.error) throw new Error(result.error.message);
  }
  await activity(
    actorId,
    "Access Management",
    isActive ? "staff.reactivated" : "staff.deactivated",
    "staff_users",
    id,
    {
      staff_code: staff.staff_code,
      is_active: isActive,
    },
  );
  return { ok: true, id: staff.id, is_active: isActive };
}

export async function deleteStaffUser(id: string, actorId: string) {
  await requireStaffPermission("users.manage");
  if (!id) throw new Error("Missing staff user ID.");
  if (id === actorId) {
    throw new Error("You cannot delete your own active account.");
  }
  if (await isLastActiveSuperAdmin(id)) {
    throw new Error("At least one active Super Admin account is required.");
  }

  const target = assertResult(
    await supabaseAdmin
      .from("staff_users")
      .select("id,auth_user_id,staff_code,email")
      .eq("id", id)
      .single(),
  ) as Pick<StaffUser, "id" | "auth_user_id" | "staff_code" | "email">;

  // Detach nullable audit/assignment foreign keys so deleting the staff record succeeds cleanly.
  await Promise.all([
    supabaseAdmin.from("patient_bookings").update({ created_by_staff_id: null }).eq("created_by_staff_id", id),
    supabaseAdmin.from("patient_bookings").update({ confirmed_by_staff_id: null }).eq("confirmed_by_staff_id", id),
    supabaseAdmin.from("enquiry_messages").update({ assigned_to_staff_id: null }).eq("assigned_to_staff_id", id),
    supabaseAdmin.from("career_openings").update({ created_by_staff_id: null }).eq("created_by_staff_id", id),
    supabaseAdmin.from("career_applications").update({ reviewed_by_staff_id: null }).eq("reviewed_by_staff_id", id),
    supabaseAdmin.from("events").update({ created_by_staff_id: null }).eq("created_by_staff_id", id),
    supabaseAdmin.from("blogs").update({ created_by_staff_id: null }).eq("created_by_staff_id", id),
    supabaseAdmin.from("blogs").update({ updated_by_staff_id: null }).eq("updated_by_staff_id", id),
  ]);

  const deleted = await supabaseAdmin.from("staff_users").delete().eq("id", id).select("id").single();
  if (deleted.error) throw new Error(deleted.error.message);

  if (target.auth_user_id) {
    const authDelete = await supabaseAdmin.auth.admin.deleteUser(target.auth_user_id);
    if (authDelete.error) {
      throw new Error(`Staff record removed, but auth cleanup failed: ${authDelete.error.message}`);
    }
  }

  await activity(actorId, "Access Management", "staff.deleted", "staff_users", id, {
    staff_code: target.staff_code,
    email: target.email,
  });
  return { ok: true, id };
}

export async function resetStaffPassword(id: string, password: string, actorId: string) {
  await requireStaffPermission("users.manage");
  if (!id) throw new Error("Missing staff user ID.");
  if (password.length < 8) throw new Error("Passwords must be at least 8 characters.");
  const staff = assertResult(await supabaseAdmin.from("staff_users")
    .select("id,auth_user_id,staff_code").eq("id", id).single()) as Pick<StaffUser, "id" | "auth_user_id" | "staff_code">;
  if (!staff.auth_user_id) throw new Error("Staff account is not linked to Supabase Auth.");
  const existingAuth = await supabaseAdmin.auth.admin.getUserById(staff.auth_user_id);
  if (existingAuth.error) throw new Error(existingAuth.error.message);
  const rawMeta = existingAuth.data?.user?.app_metadata;
  const existingAppMetadata: Record<string, unknown> =
    rawMeta && typeof rawMeta === "object" && !Array.isArray(rawMeta)
      ? { ...(rawMeta as Record<string, unknown>) }
      : {};
  const result = await supabaseAdmin.auth.admin.updateUserById(staff.auth_user_id, {
    password,
    app_metadata: { ...existingAppMetadata, must_change_password: true },
  });
  if (result.error) throw new Error(result.error.message);
  await activity(actorId, "Access Management", "staff.password_reset", "staff_users", id, {
    staff_code: staff.staff_code,
    must_change_password: true,
  });
  return { ok: true, id: staff.id, must_change_password: true };
}

export async function listRoles() {
  await requireStaffPermission("roles.manage");
  const result = await supabaseAdmin.from("roles")
    .select("id,slug,name,description,is_system,created_at,updated_at,role_permissions(permission_id,permissions(code))")
    .order("name");
  return assertResult(result) as unknown as (Role & { role_permissions: { permission_id: string; permissions: { code: string } }[] })[];
}

export async function listAssignableRoles() {
  await requireAnyStaffPermission(["users.manage", "roles.manage"]);
  return assertResult(await supabaseAdmin.from("roles")
    .select("id,slug,name,description,is_system,created_at,updated_at")
    .order("name")) as Role[];
}

export async function upsertRole(input: Partial<Role> & { permission_ids?: string[] }, actorId: string) {
  await requireStaffPermission("roles.manage");
  const isEdit = Boolean(input.id);
  const name = input.name?.trim() || "";
  if (!name) throw new Error("Role display name is required.");

  let slug = (input.slug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!slug) throw new Error("System identifier slug is required.");

  let isSystem = input.is_system ?? false;
  if (isEdit && input.id) {
    const existing = assertResult(
      await supabaseAdmin.from("roles").select("id,slug,is_system").eq("id", input.id).single(),
    ) as Pick<Role, "id" | "slug" | "is_system">;
    isSystem = existing.is_system;
    if (existing.is_system) {
      slug = existing.slug;
    }
  }

  const roleId = input.id || randomUUID();
  const saved = assertResult(await supabaseAdmin.from("roles").upsert({
    id: roleId,
    slug,
    name,
    description: (input.description ?? "").trim(),
    is_system: isSystem,
  }).select("id,slug,name").single()) as { id: string; slug: string; name: string };
  if (input.permission_ids) {
    const removed = await supabaseAdmin.from("role_permissions").delete().eq("role_id", saved.id);
    if (removed.error) throw new Error(removed.error.message);
    if (input.permission_ids.length) {
      const added = await supabaseAdmin.from("role_permissions").insert(
        input.permission_ids.map(permission_id => ({ role_id: saved.id, permission_id })),
      );
      if (added.error) throw new Error(added.error.message);
    }
  }
  await activity(actorId, "Access Management", isEdit ? "role.updated" : "role.created", "roles", saved.id, {
    name: saved.name,
    slug: saved.slug,
    permission_count: input.permission_ids?.length ?? 0,
  });
  return saved.id;
}

export async function listAccessActivityLogs(scope: "access" | "all" = "access") {
  await requireAnyStaffPermission(["roles.manage", "users.manage"]);
  let query = supabaseAdmin
    .from("activity_logs")
    .select("id,actor_id,module,action,target_table,target_id,metadata,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (scope === "access") {
    query = query.in("module", ["Access Management", "access"]);
  }
  const [logsResult, staffResult] = await Promise.all([
    query,
    supabaseAdmin.from("staff_users").select("id,full_name,staff_code"),
  ]);
  const logs = assertResult(logsResult) as {
    id: string;
    actor_id: string;
    module: string;
    action: string;
    target_table: string;
    target_id: string;
    metadata: Record<string, unknown>;
    created_at: string;
  }[];
  const staffMap = new Map(
    ((staffResult.data ?? []) as { id: string; full_name: string; staff_code: string }[]).map(s => [
      s.id,
      { full_name: s.full_name, staff_code: s.staff_code },
    ]),
  );
  return logs.map(log => {
    const actor = staffMap.get(log.actor_id);
    return {
      ...log,
      actor_name: actor ? `${actor.full_name} (${actor.staff_code})` : "System / Admin",
    };
  });
}

export async function deleteRole(id: string, actorId: string) {
  await requireStaffPermission("roles.manage");
  const role = assertResult(await supabaseAdmin.from("roles").select("id,is_system").eq("id", id).single()) as Pick<Role, "id" | "is_system">;
  if (role.is_system) throw new Error("System roles cannot be deleted.");
  const assigned = assertResult(await supabaseAdmin.from("staff_users").select("id").eq("role_id", id).limit(1)) as {id:string}[];
  if (assigned.length) throw new Error("Reassign staff before deleting this role.");
  const result = await supabaseAdmin.from("roles").delete().eq("id", id);
  if (result.error) throw new Error(result.error.message);
  await activity(actorId, "Access Management", "role.deleted", "roles", id);
  return { ok: true, id };
}

export async function listCareerOpenings(filters: { status?: string; search?: string; page?: number; pageSize?: number } = {}) {
  await requireStaffPermission("careers.manage");
  const {from,to,page,pageSize}=pageArgs(filters.page,filters.pageSize);
  if(legacyReview) {
    const matches=(await reviewItems("careers")).filter(item=>
      (!filters.status || item.status===filters.status) &&
      (!filters.search || (item.title+" "+item.slug).toLowerCase().includes(filters.search.toLowerCase())));
    return {items:matches.slice(from,to+1),total:matches.length,page,pageSize};
  }
  let query=supabaseAdmin.from("career_openings").select("id,slug,title,category,department_name,qualification,experience_range,shift_type,location,summary,responsibilities,status,eligibility,application_start_date,application_deadline,application_url,show_in_ticker,created_by_staff_id,published_at,created_at,updated_at",{count:"exact"});
  if(filters.status)query=query.eq("status",filters.status);
  const term=filters.search&&escapeSearch(filters.search);
  if(term)query=query.or(`title.ilike.%${term}%,slug.ilike.%${term}%,department_name.ilike.%${term}%`);
  const result=await query.order("created_at",{ascending:false}).range(from,to);
  return {items:assertResult(result) as CareerOpening[],total:result.count??0,page,pageSize};
}

export async function upsertCareerOpening(input: Partial<CareerOpening>, actorId: string) {
  await requireStaffPermission("careers.manage");
  if(legacyReview) return (await saveReviewItem("careers",input,actorId)).id;

  const existing = input.id
    ? (await supabaseAdmin.from("career_openings").select("*").eq("id", input.id).maybeSingle()).data as CareerOpening | null
    : null;

  const title = (input.title ?? existing?.title ?? "").trim();
  if (!title) throw new Error("Job title is required.");

  let slug = slugifyText(String(input.slug ?? existing?.slug ?? title));
  if (!slug) throw new Error("A valid URL slug is required.");

  let id = (input.id ?? existing?.id ?? "").trim();
  if (!id) {
    let candidate = slug;
    for (let i = 2; i < 20; i++) {
      const taken = await supabaseAdmin
        .from("career_openings")
        .select("id")
        .or(`id.eq.${candidate},slug.eq.${candidate}`)
        .maybeSingle();
      if (!taken.data) break;
      candidate = `${slug}-${i}`;
    }
    id = candidate;
    slug = candidate;
  }

  const rawUrl = input.application_url !== undefined ? input.application_url : existing?.application_url;
  const trimmedUrl = typeof rawUrl === "string" ? rawUrl.trim() : "";
  const application_url = trimmedUrl
    ? sanitizePublicUrl(trimmedUrl, { allowRelative: false })
    : null;
  if (trimmedUrl && !application_url) {
    throw new Error("Google Form / Apply URL must start with https:// or http://.");
  }

  const startDateRaw =
    input.application_start_date !== undefined
      ? input.application_start_date
      : existing?.application_start_date;
  const application_start_date = startDateRaw ? String(startDateRaw).trim().slice(0, 10) : null;
  if (application_start_date && !/^\d{4}-\d{2}-\d{2}$/.test(application_start_date)) {
    throw new Error("Invalid form opening date.");
  }

  const deadlineRaw =
    input.application_deadline !== undefined
      ? input.application_deadline
      : existing?.application_deadline;
  let application_deadline: string | null = null;
  if (deadlineRaw && String(deadlineRaw).trim()) {
    const str = String(deadlineRaw).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      application_deadline = new Date(`${str}T23:59:59+05:30`).toISOString();
    } else {
      const parsed = Date.parse(str);
      if (!Number.isFinite(parsed)) throw new Error("Invalid form closing date.");
      application_deadline = new Date(parsed).toISOString();
    }
  }

  if (application_start_date && application_deadline) {
    const deadlineYmd = toIstYmd(application_deadline);
    if (deadlineYmd && deadlineYmd < application_start_date) {
      throw new Error("Closing date must be on or after the opening date.");
    }
  }

  const responsibilitiesSource =
    input.responsibilities !== undefined ? input.responsibilities : existing?.responsibilities ?? [];
  const responsibilities = Array.isArray(responsibilitiesSource)
    ? responsibilitiesSource.map((v) => String(v).trim()).filter(Boolean)
    : [];

  const nextStatus = (input.status ?? existing?.status ?? "draft") as CareerOpening["status"];

  const record = {
    id,
    slug,
    title,
    category: (input.category ?? existing?.category ?? "Hospital Operations & TPA").trim(),
    department_name: (input.department_name ?? existing?.department_name ?? "").trim(),
    qualification: (input.qualification ?? existing?.qualification ?? "").trim(),
    experience_range: (input.experience_range ?? existing?.experience_range ?? "").trim(),
    shift_type: (input.shift_type ?? existing?.shift_type ?? "").trim(),
    location: (input.location ?? existing?.location ?? "NH-31, Purnea, Bihar").trim(),
    summary: (input.summary ?? existing?.summary ?? "").trim(),
    responsibilities,
    eligibility: (input.eligibility ?? existing?.eligibility ?? "").trim(),
    application_start_date,
    application_deadline,
    application_url,
    show_in_ticker:
      input.show_in_ticker !== undefined
        ? Boolean(input.show_in_ticker)
        : existing?.show_in_ticker ?? true,
    status: nextStatus,
    created_by_staff_id: existing?.created_by_staff_id ?? input.created_by_staff_id ?? actorId,
    published_at:
      nextStatus === "open"
        ? existing?.published_at ?? input.published_at ?? new Date().toISOString()
        : existing?.published_at ?? input.published_at ?? null,
  };

  const result=assertResult(await supabaseAdmin.from("career_openings").upsert(record).select("id,status").single()) as {id:string;status:string};
  await activity(actorId,"Announcements",result.status==="open"?"career.published":"career.updated","career_openings",result.id);
  return result.id;
}

export async function deleteCareerOpening(id: string, actorId: string) {
  await requireStaffPermission("careers.manage");
  if(legacyReview) { await saveReviewItem("careers",{id},actorId,true); return; }
  const applications = assertResult(await supabaseAdmin.from("career_applications")
    .select("id").eq("opening_id", id).limit(1)) as { id: string }[];
  if (applications.length) throw new Error("This opening has applications. Close it instead of deleting it.");
  const result = await supabaseAdmin.from("career_openings").delete().eq("id", id).select("id").maybeSingle();
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new Error("Career opening was not found.");
  await activity(actorId, "Announcements", "career.deleted", "career_openings", id);
}

export async function listCareerApplications(page=1,pageSize=20) {
  await requireStaffPermission("applications.view");
  const {from,to,...pagination}=pageArgs(page,pageSize);
  const result=await supabaseAdmin.from("career_applications")
    .select('id,application_ref,opening_id,is_talent_pool,applicant_name,applicant_phone,applicant_email,"current_role",experience_years,resume_url,cover_note,status,reviewed_by_staff_id,hr_notes,created_at,updated_at',{count:"exact"})
    .order("created_at",{ascending:false}).range(from,to);
  return {items:assertResult(result) as CareerApplication[],total:result.count??0,...pagination};
}

export async function updateCareerApplication(id:string,input:Partial<CareerApplication>,actorId:string) {
  await requireStaffPermission("applications.view");
  const result=assertResult(await supabaseAdmin.from("career_applications").update({
    ...input,
    reviewed_by_staff_id: actorId,
  }).eq("id",id)
    .select('id,status,"current_role"').single());
  await activity(actorId,"Announcements","career_application.updated","career_applications",id);
  return result;
}

export async function createPublicCareerApplication(input: Partial<CareerApplication>) {
  const reference=input.is_talent_pool
    ? `FH-TP-${crypto.randomUUID().slice(0,8).toUpperCase()}`
    : `FH-HR-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
  const result=assertResult(await supabaseAdmin.from("career_applications").insert({
    ...input,
    application_ref:reference,
    status:"received",
  }).select("application_ref").single()) as {application_ref:string};
  return result.application_ref;
}

export async function listEvents(filters:{status?:string;search?:string;page?:number;pageSize?:number}={}) {
  await requireStaffPermission("events.manage");
  const {from,to,page,pageSize}=pageArgs(filters.page,filters.pageSize);
  if(legacyReview) {
    const matches=(await reviewItems("events")).filter(item=>
      (!filters.status || item.status===filters.status) &&
      (!filters.search || (item.title+" "+item.slug).toLowerCase().includes(filters.search.toLowerCase())));
    return {items:matches.slice(from,to+1),total:matches.length,page,pageSize};
  }
  let query=supabaseAdmin.from("events").select("id,slug,title,event_type,summary,description,banner_image_url,venue,starts_at,ends_at,is_featured,show_in_ticker,is_pinned,cta_label,cta_url,status,created_by_staff_id,published_at,created_at,updated_at",{count:"exact"});
  if(filters.status)query=query.eq("status",filters.status);
  const term=filters.search&&escapeSearch(filters.search);
  if(term)query=query.or(`title.ilike.%${term}%,slug.ilike.%${term}%`);
  const result=await query.order("starts_at",{ascending:false}).range(from,to);
  return {items:assertResult(result) as HospitalEvent[],total:result.count??0,page,pageSize};
}

export async function upsertEvent(input:Partial<HospitalEvent>,actorId:string) {
  await requireStaffPermission(input.status==="published"?"events.publish":"events.manage");
  if(legacyReview) return (await saveReviewItem("events",input,actorId)).id;

  const existing = input.id
    ? (await supabaseAdmin.from("events").select("*").eq("id", input.id).maybeSingle()).data as HospitalEvent | null
    : null;

  const title = (input.title ?? existing?.title ?? "").trim();
  if (!title) throw new Error("Event title is required.");

  let slug = slugifyText(String(input.slug ?? existing?.slug ?? title));
  if (!slug) throw new Error("A valid URL slug is required.");

  let id = (input.id ?? existing?.id ?? "").trim();
  if (!id) {
    let candidate = slug;
    for (let i = 2; i < 20; i++) {
      const taken = await supabaseAdmin
        .from("events")
        .select("id")
        .or(`id.eq.${candidate},slug.eq.${candidate}`)
        .maybeSingle();
      if (!taken.data) break;
      candidate = `${slug}-${i}`;
    }
    id = candidate;
    slug = candidate;
  }

  const rawBanner = input.banner_image_url !== undefined ? String(input.banner_image_url ?? "").trim() : existing?.banner_image_url ?? "";
  const banner_image_url = rawBanner ? sanitizePublicUrl(rawBanner, { allowRelative: true }) : "";
  if (rawBanner && !banner_image_url) {
    throw new Error("Banner image URL must be an https://, http://, or site /path URL.");
  }

  const rawCtaUrl = input.cta_url !== undefined ? String(input.cta_url ?? "").trim() : existing?.cta_url ?? "";
  const cta_url = rawCtaUrl ? sanitizePublicUrl(rawCtaUrl, { allowRelative: true }) : "";
  if (rawCtaUrl && !cta_url) {
    throw new Error("CTA URL must be an https://, http://, or site /path URL.");
  }

  const starts_at = input.starts_at ?? existing?.starts_at;
  const ends_at = input.ends_at ?? existing?.ends_at;
  if (!starts_at || !ends_at) throw new Error("Start and end date/times are required.");
  if (Date.parse(ends_at) <= Date.parse(starts_at)) {
    throw new Error("Event end date/time must follow start date/time.");
  }

  const nextStatus = (input.status ?? existing?.status ?? "draft") as HospitalEvent["status"];
  const record = {
    id,
    slug,
    title,
    event_type: input.event_type ?? existing?.event_type ?? "health_camp",
    summary: (input.summary ?? existing?.summary ?? "").trim(),
    description: (input.description ?? existing?.description ?? "").trim(),
    banner_image_url: banner_image_url || "",
    venue: (input.venue ?? existing?.venue ?? "").trim(),
    starts_at,
    ends_at,
    is_featured: input.is_featured !== undefined ? Boolean(input.is_featured) : existing?.is_featured ?? false,
    show_in_ticker: input.show_in_ticker !== undefined ? Boolean(input.show_in_ticker) : existing?.show_in_ticker ?? true,
    is_pinned: input.is_pinned !== undefined ? Boolean(input.is_pinned) : existing?.is_pinned ?? false,
    cta_label: (input.cta_label ?? existing?.cta_label ?? "").trim(),
    cta_url: cta_url || "",
    status: nextStatus,
    created_by_staff_id: existing?.created_by_staff_id ?? input.created_by_staff_id ?? actorId,
    published_at:
      nextStatus === "published"
        ? existing?.published_at ?? input.published_at ?? new Date().toISOString()
        : existing?.published_at ?? input.published_at ?? null,
  };

  const result=assertResult(await supabaseAdmin.from("events").upsert(record).select("id,status").single()) as {id:string;status:string};
  await activity(actorId,"Announcements",result.status==="published"?"event.published":"event.updated","events",result.id);
  return result.id;
}

export async function deleteEvent(id:string,actorId:string) {
  await requireStaffPermission("events.manage");
  if(legacyReview) { await saveReviewItem("events",{id},actorId,true); return; }
  const result=await supabaseAdmin.from("events").delete().eq("id",id).select("id").maybeSingle();
  if(result.error)throw new Error(result.error.message);
  if(!result.data)throw new Error("Event was not found.");
  await activity(actorId,"Announcements","event.deleted","events",id);
}

export async function listBlogs(filters:{status?:string;category?:string;search?:string;page?:number;pageSize?:number}={}) {
  await requireStaffPermission("blogs.manage");
  const {from,to,page,pageSize}=pageArgs(filters.page,filters.pageSize);
  if(legacyReview) {
    const matches=(await reviewItems("blogs")).filter(item=>
      (!filters.status || item.status===filters.status) &&
      (!filters.category || item.category===filters.category) &&
      (!filters.search || (item.title+" "+item.slug).toLowerCase().includes(filters.search.toLowerCase())));
    return {items:matches.slice(from,to+1),total:matches.length,page,pageSize};
  }
  let query=supabaseAdmin.from("blogs").select("id,slug,title,category,summary,read_time,cover_image_url,author_doctor_id,key_takeaways,content_sections,status,created_by_staff_id,updated_by_staff_id,published_at,created_at,updated_at",{count:"exact"});
  if(filters.status)query=query.eq("status",filters.status);
  if(filters.category)query=query.eq("category",filters.category);
  const term=filters.search&&escapeSearch(filters.search);
  if(term)query=query.or(`title.ilike.%${term}%,slug.ilike.%${term}%`);
  const result=await query.order("updated_at",{ascending:false}).range(from,to);
  const items = (assertResult(result) as BlogArticle[]).map(post => ({
    ...post, cover_image_url: resolveBlogCover(post.cover_image_url),
  }));
  return { items, total: result.count ?? 0, page, pageSize };
}

export async function upsertBlog(input:Partial<BlogArticle>,actorId:string) {
  await requireStaffPermission(input.status==="published"?"blogs.publish":"blogs.manage");
  if(legacyReview) return (await saveReviewItem("blogs",input,actorId)).id;
  const result=assertResult(await supabaseAdmin.from("blogs").upsert({
    ...input,
    ...(input.cover_image_url ? { cover_image_url: resolveBlogCover(input.cover_image_url) } : {}),
    created_by_staff_id: input.created_by_staff_id ?? actorId,
    updated_by_staff_id: actorId,
    published_at: input.status === "published" ? input.published_at ?? new Date().toISOString() : input.published_at,
  }).select("id,status").single()) as {id:string;status:string};
  await activity(actorId,"Blogs",result.status==="published"?"blog.published":"blog.updated","blogs",result.id);
  return result.id;
}

export async function deleteBlog(id:string,actorId:string) {
  await requireStaffPermission("blogs.manage");
  if(legacyReview) { await saveReviewItem("blogs",{id},actorId,true); return; }
  const result=await supabaseAdmin.from("blogs").delete().eq("id",id).select("id").maybeSingle();
  if(result.error)throw new Error(result.error.message);
  if(!result.data)throw new Error("Blog was not found.");
  await activity(actorId,"Blogs","blog.deleted","blogs",id);
}

export async function listPermissions() {
  await requireStaffPermission("roles.manage");
  return assertResult(await supabaseAdmin.from("permissions").select("id,code,module,description").order("module").order("code"));
}
