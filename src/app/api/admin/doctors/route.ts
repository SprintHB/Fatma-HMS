import { legacyReview } from "@/lib/localReview";
import { reviewRoster, saveReviewItem } from "@/lib/reviewContent";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { deleteDoctorPortraitFile, saveDoctorPortraitWebp } from "@/lib/doctorImageStorage";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Doctor, DoctorTeamGroup } from "@/types/adminSchema";

export const dynamic = "force-dynamic";

const RESERVED_DOCTOR_IDS = new Set(["dr-sumit-kumar"]);
const ALLOWED_TEAM_GROUPS = new Set<DoctorTeamGroup>(["consultant", "rmo", "intensivist"]);

const DOCTOR_SELECT =
  "id, slug, department_id, full_name, qualifications, specialty_label, role_badge, opd_schedule, portrait_url, online_booking_enabled, is_active, display_order, team_group, highlight, created_at, updated_at";

async function authorizeDoctors(requireManage: boolean) {
  const actor = await getCurrentStaffActor();
  if (!actor) {
    return { actor: null, response: NextResponse.json({ error: "Sign in again." }, { status: 401 }) };
  }
  if (actor.mustChangePassword) {
    return {
      actor: null,
      response: NextResponse.json({ error: "Password change required before accessing hospital operations." }, { status: 403 }),
    };
  }
  const hasPermission = requireManage
    ? actor.permissions.includes("doctors.manage")
    : actor.permissions.includes("doctors.view") || actor.permissions.includes("doctors.manage");
  if (!hasPermission) {
    return {
      actor: null,
      response: NextResponse.json({ error: "You do not have permission to access the doctors module." }, { status: 403 }),
    };
  }
  return { actor, response: null };
}

function textValue(form: FormData, key: string, maxLength = 300): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, maxLength) : "";
}

function boolValue(raw: unknown, fallback = false): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "off", ""].includes(normalized)) return false;
  }
  return fallback;
}

function intValue(raw: unknown, fallback = 0): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(9999, Math.trunc(parsed))) : fallback;
}

function slugifyDoctorName(name: string): string {
  const normalized = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");
  return normalized || "dr-fatma-specialist";
}

async function generateUniqueDoctorId(fullName: string): Promise<string> {
  const base = slugifyDoctorName(fullName);
  const { data, error } = legacyReview ? {data:(await reviewRoster()).doctors,error:null} : await supabaseAdmin.from("doctors").select("id, slug");
  if (error) throw new Error(`Could not inspect doctor identifiers: ${error.message}`);

  const taken = new Set<string>(RESERVED_DOCTOR_IDS);
  for (const row of data ?? []) {
    if (typeof row.id === "string") taken.add(row.id);
    if (typeof row.slug === "string") taken.add(row.slug);
  }

  let candidate = base;
  let suffix = 2;
  while (taken.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function validateDepartment(departmentId: string, onlineBookingEnabled: boolean) {
  const { data, error } = legacyReview ? {data:(await reviewRoster()).departments.find(d=>d.id===departmentId),error:null} : await supabaseAdmin
    .from("departments")
    .select("id, name, is_bookable, is_active")
    .eq("id", departmentId)
    .maybeSingle();

  if (error) throw new Error(`Could not verify department: ${error.message}`);
  if (!data) {
    return "Selected department does not exist.";
  }
  if (!data.is_active) {
    return `Department "${data.name}" is currently inactive.`;
  }
  if (onlineBookingEnabled && !data.is_bookable) {
    return `Online appointment booking cannot be enabled for enquiry-only department "${data.name}".`;
  }
  return null;
}

function revalidateDoctorPublicRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/doctors");
  revalidatePath("/about");
  revalidatePath("/about/leadership");
  revalidatePath("/blogs");
}

async function logDoctorActivity(
  actorId: string,
  action: "doctor.created" | "doctor.updated" | "doctor.deleted",
  targetId: string,
  metadata: Record<string, unknown>,
) {
  if (legacyReview) return; // Already audited in the SQLite transaction.
  const { error } = await supabaseAdmin.from("activity_logs").insert({
    actor_id: actorId,
    module: "doctors",
    action,
    target_table: "doctors",
    target_id: targetId,
    metadata,
  });
  if (error) {
    console.error("Failed to record doctor activity log:", error.message);
  }
}

export async function GET() {
  const auth = await authorizeDoctors(false);
  if (auth.response) return auth.response;

  try {
    if (legacyReview) return NextResponse.json(await reviewRoster());
    const [doctorsRes, departmentsRes, bookingsRes, blogsRes] = await Promise.all([
      supabaseAdmin
        .from("doctors")
        .select(DOCTOR_SELECT)
        .order("display_order", { ascending: true })
        .order("full_name", { ascending: true }),
      supabaseAdmin
        .from("departments")
        .select("id, slug, name, is_bookable, is_active, display_order, created_at")
        .order("display_order", { ascending: true })
        .order("name", { ascending: true }),
      supabaseAdmin.from("patient_bookings").select("doctor_id").not("doctor_id", "is", null),
      supabaseAdmin.from("blogs").select("author_doctor_id"),
    ]);

    if (doctorsRes.error) throw new Error(doctorsRes.error.message);
    if (departmentsRes.error) throw new Error(departmentsRes.error.message);
    if (bookingsRes.error) throw new Error(bookingsRes.error.message);
    if (blogsRes.error) throw new Error(blogsRes.error.message);

    const bookingsCountByDoctor: Record<string, number> = {};
    for (const row of bookingsRes.data ?? []) {
      const id = row.doctor_id as string | null;
      if (id) bookingsCountByDoctor[id] = (bookingsCountByDoctor[id] ?? 0) + 1;
    }

    const blogsCountByDoctor: Record<string, number> = {};
    for (const row of blogsRes.data ?? []) {
      const id = row.author_doctor_id as string | null;
      if (id) blogsCountByDoctor[id] = (blogsCountByDoctor[id] ?? 0) + 1;
    }

    return NextResponse.json({
      doctors: (doctorsRes.data ?? []) as Doctor[],
      departments: departmentsRes.data ?? [],
      bookingsCountByDoctor,
      blogsCountByDoctor,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load doctors roster." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeDoctors(true);
  if (auth.response || !auth.actor) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const fullName = textValue(form, "full_name", 150);
  const qualifications = textValue(form, "qualifications", 200);
  const specialtyLabel = textValue(form, "specialty_label", 150);
  const departmentId = textValue(form, "department_id", 100);
  const teamGroupRaw = textValue(form, "team_group", 32) as DoctorTeamGroup;
  const roleBadge = textValue(form, "role_badge", 80);
  const opdSchedule = textValue(form, "opd_schedule", 200);
  const highlight = textValue(form, "highlight", 300);
  const displayOrder = intValue(form.get("display_order"), 0);
  const onlineBookingEnabled = boolValue(form.get("online_booking_enabled"), false);
  const isActive = boolValue(form.get("is_active"), true);
  const portraitEntry = form.get("portrait");
  const portraitFile = portraitEntry instanceof File && portraitEntry.size > 0 ? portraitEntry : null;

  if (!fullName || !qualifications || !specialtyLabel || !departmentId) {
    return NextResponse.json(
      { error: "Full name, qualifications, specialty label, and department are required." },
      { status: 400 },
    );
  }
  if (!ALLOWED_TEAM_GROUPS.has(teamGroupRaw)) {
    return NextResponse.json({ error: "Please choose a valid medical team group." }, { status: 400 });
  }

  let savedPortraitUrl: string | null = null;
  try {
    const deptError = await validateDepartment(departmentId, onlineBookingEnabled);
    if (deptError) {
      return NextResponse.json({ error: deptError }, { status: 400 });
    }

    const doctorId = await generateUniqueDoctorId(fullName);
    if (portraitFile) {
      try {
        savedPortraitUrl = await saveDoctorPortraitWebp(portraitFile, doctorId);
      } catch (uploadError) {
        return NextResponse.json(
          { error: uploadError instanceof Error ? uploadError.message : "Could not process portrait image." },
          { status: 400 },
        );
      }
    }

    const values = {
        id: doctorId,
        slug: doctorId,
        department_id: departmentId,
        full_name: fullName,
        qualifications,
        specialty_label: specialtyLabel,
        role_badge: roleBadge,
        opd_schedule: opdSchedule,
        portrait_url: savedPortraitUrl,
        online_booking_enabled: onlineBookingEnabled,
        is_active: isActive,
        display_order: displayOrder,
        team_group: teamGroupRaw,
        highlight,
      };
    const { data: inserted, error: insertError } = legacyReview
      ? { data: await saveReviewItem("doctors", values, auth.actor.staffUser.id, false, true), error: null }
      : await supabaseAdmin.from("doctors").insert(values)
      .select(DOCTOR_SELECT)
      .single();

    if (insertError) {
      if (savedPortraitUrl) {
        if (!legacyReview) await deleteDoctorPortraitFile(savedPortraitUrl, supabaseAdmin).catch(() => {});
      }
      return NextResponse.json({ error: `Could not create doctor: ${insertError.message}` }, { status: 500 });
    }

    await logDoctorActivity(auth.actor.staffUser.id, "doctor.created", inserted.id, {
      full_name: inserted.full_name,
      department_id: inserted.department_id,
      team_group: inserted.team_group,
      online_booking_enabled: inserted.online_booking_enabled,
      is_active: inserted.is_active,
    });
    revalidateDoctorPublicRoutes();

    return NextResponse.json({ doctor: inserted as Doctor }, { status: 201 });
  } catch (error) {
    if (savedPortraitUrl) {
      if (!legacyReview) await deleteDoctorPortraitFile(savedPortraitUrl, supabaseAdmin).catch(() => {});
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not add doctor." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await authorizeDoctors(true);
  if (auth.response || !auth.actor) return auth.response;

  const contentType = request.headers.get("content-type") || "";
  let id = "";
  let hasFullName = false;
  let hasQualifications = false;
  let hasSpecialtyLabel = false;
  let hasDepartmentId = false;
  let hasTeamGroup = false;
  let hasRoleBadge = false;
  let hasOpdSchedule = false;
  let hasHighlight = false;
  let hasDisplayOrder = false;
  let hasOnlineBooking = false;
  let hasIsActive = false;

  let fullNameInput = "";
  let qualificationsInput = "";
  let specialtyLabelInput = "";
  let departmentIdInput = "";
  let teamGroupInput: DoctorTeamGroup = "consultant";
  let roleBadgeInput = "";
  let opdScheduleInput = "";
  let highlightInput = "";
  let displayOrderInput = 0;
  let onlineBookingInput = false;
  let isActiveInput = true;
  let removePortrait = false;
  let portraitFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
    }
    id = textValue(form, "id", 120);
    hasFullName = form.has("full_name");
    hasQualifications = form.has("qualifications");
    hasSpecialtyLabel = form.has("specialty_label");
    hasDepartmentId = form.has("department_id");
    hasTeamGroup = form.has("team_group");
    hasRoleBadge = form.has("role_badge");
    hasOpdSchedule = form.has("opd_schedule");
    hasHighlight = form.has("highlight");
    hasDisplayOrder = form.has("display_order");
    hasOnlineBooking = form.has("online_booking_enabled");
    hasIsActive = form.has("is_active");

    fullNameInput = textValue(form, "full_name", 150);
    qualificationsInput = textValue(form, "qualifications", 200);
    specialtyLabelInput = textValue(form, "specialty_label", 150);
    departmentIdInput = textValue(form, "department_id", 100);
    teamGroupInput = textValue(form, "team_group", 32) as DoctorTeamGroup;
    roleBadgeInput = textValue(form, "role_badge", 80);
    opdScheduleInput = textValue(form, "opd_schedule", 200);
    highlightInput = textValue(form, "highlight", 300);
    displayOrderInput = intValue(form.get("display_order"), 0);
    onlineBookingInput = boolValue(form.get("online_booking_enabled"), false);
    isActiveInput = boolValue(form.get("is_active"), true);
    removePortrait = boolValue(form.get("remove_portrait"), false);

    const entry = form.get("portrait");
    portraitFile = entry instanceof File && entry.size > 0 ? entry : null;
  } else {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
    id = String(body.id ?? "").trim();
    hasFullName = body.full_name !== undefined;
    hasQualifications = body.qualifications !== undefined;
    hasSpecialtyLabel = body.specialty_label !== undefined;
    hasDepartmentId = body.department_id !== undefined;
    hasTeamGroup = body.team_group !== undefined;
    hasRoleBadge = body.role_badge !== undefined;
    hasOpdSchedule = body.opd_schedule !== undefined;
    hasHighlight = body.highlight !== undefined;
    hasDisplayOrder = body.display_order !== undefined;
    hasOnlineBooking = body.online_booking_enabled !== undefined;
    hasIsActive = body.is_active !== undefined;

    fullNameInput = String(body.full_name ?? "").trim().slice(0, 150);
    qualificationsInput = String(body.qualifications ?? "").trim().slice(0, 200);
    specialtyLabelInput = String(body.specialty_label ?? "").trim().slice(0, 150);
    departmentIdInput = String(body.department_id ?? "").trim().slice(0, 100);
    teamGroupInput = String(body.team_group ?? "").trim().slice(0, 32) as DoctorTeamGroup;
    roleBadgeInput = String(body.role_badge ?? "").trim().slice(0, 80);
    opdScheduleInput = String(body.opd_schedule ?? "").trim().slice(0, 200);
    highlightInput = String(body.highlight ?? "").trim().slice(0, 300);
    displayOrderInput = intValue(body.display_order, 0);
    onlineBookingInput = boolValue(body.online_booking_enabled, false);
    isActiveInput = boolValue(body.is_active, true);
    removePortrait = boolValue(body.remove_portrait, false);
  }

  if (!id) {
    return NextResponse.json({ error: "Doctor ID is required." }, { status: 400 });
  }

  let newPortraitUrl: string | null = null;
  try {
    const { data: existingData, error: findError } = legacyReview
      ? {data:(await reviewRoster()).doctors.find(d=>d.id===id),error:null}
      : await supabaseAdmin
      .from("doctors")
      .select(DOCTOR_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (!existingData) {
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }
    const existing = existingData as Doctor;

    if (RESERVED_DOCTOR_IDS.has(existing.id)) {
      return NextResponse.json(
        { error: "Archived legacy record — protected until hospital confirmation." },
        { status: 403 },
      );
    }

    const nextFullName = hasFullName ? fullNameInput : existing.full_name;
    const nextQualifications = hasQualifications ? qualificationsInput : existing.qualifications;
    const nextSpecialtyLabel = hasSpecialtyLabel ? specialtyLabelInput : existing.specialty_label;
    const nextDepartmentId = hasDepartmentId ? departmentIdInput : existing.department_id;
    const nextTeamGroup = hasTeamGroup ? teamGroupInput : existing.team_group;
    const nextRoleBadge = hasRoleBadge ? roleBadgeInput : existing.role_badge;
    const nextOpdSchedule = hasOpdSchedule ? opdScheduleInput : existing.opd_schedule;
    const nextHighlight = hasHighlight ? highlightInput : existing.highlight;
    const nextDisplayOrder = hasDisplayOrder ? displayOrderInput : existing.display_order;
    const nextOnlineBooking = hasOnlineBooking ? onlineBookingInput : existing.online_booking_enabled;
    const nextIsActive = hasIsActive ? isActiveInput : existing.is_active;

    if (!nextFullName || !nextQualifications || !nextSpecialtyLabel || !nextDepartmentId) {
      return NextResponse.json(
        { error: "Full name, qualifications, specialty label, and department are required." },
        { status: 400 },
      );
    }
    if (!ALLOWED_TEAM_GROUPS.has(nextTeamGroup)) {
      return NextResponse.json({ error: "Please choose a valid medical team group." }, { status: 400 });
    }

    const deptError = await validateDepartment(nextDepartmentId, nextOnlineBooking);
    if (deptError) {
      return NextResponse.json({ error: deptError }, { status: 400 });
    }

    let nextPortraitUrl = existing.portrait_url;
    if (portraitFile) {
      try {
        newPortraitUrl = await saveDoctorPortraitWebp(portraitFile, existing.slug || existing.id);
        nextPortraitUrl = newPortraitUrl;
      } catch (uploadError) {
        return NextResponse.json(
          { error: uploadError instanceof Error ? uploadError.message : "Could not process portrait image." },
          { status: 400 },
        );
      }
    } else if (removePortrait) {
      nextPortraitUrl = null;
    }

    const values = {
        department_id: nextDepartmentId,
        full_name: nextFullName,
        qualifications: nextQualifications,
        specialty_label: nextSpecialtyLabel,
        role_badge: nextRoleBadge,
        opd_schedule: nextOpdSchedule,
        portrait_url: nextPortraitUrl,
        online_booking_enabled: nextOnlineBooking,
        is_active: nextIsActive,
        display_order: nextDisplayOrder,
        team_group: nextTeamGroup,
        highlight: nextHighlight,
      };
    const { data: updated, error: updateError } = legacyReview
      ? { data: await saveReviewItem("doctors", {...values, id:existing.id}, auth.actor.staffUser.id), error: null }
      : await supabaseAdmin.from("doctors").update(values)
      .eq("id", existing.id)
      .select(DOCTOR_SELECT)
      .single();

    if (updateError) {
      if (newPortraitUrl) {
        if (!legacyReview) await deleteDoctorPortraitFile(newPortraitUrl, supabaseAdmin).catch(() => {});
      }
      return NextResponse.json({ error: `Could not update doctor: ${updateError.message}` }, { status: 500 });
    }

    const shouldDeleteOldPortrait =
      Boolean(existing.portrait_url) &&
      ((newPortraitUrl !== null && existing.portrait_url !== newPortraitUrl) ||
        (removePortrait && nextPortraitUrl === null));
    if (shouldDeleteOldPortrait) {
      if (!legacyReview) await deleteDoctorPortraitFile(existing.portrait_url, supabaseAdmin).catch((err) => {
        console.error("Failed to remove replaced doctor portrait:", err);
      });
    }

    await logDoctorActivity(auth.actor.staffUser.id, "doctor.updated", existing.id, {
      full_name: updated.full_name,
      department_id: updated.department_id,
      team_group: updated.team_group,
      online_booking_enabled: updated.online_booking_enabled,
      is_active: updated.is_active,
      portrait_changed: Boolean(newPortraitUrl || removePortrait),
    });
    revalidateDoctorPublicRoutes();

    return NextResponse.json({ doctor: updated as Doctor });
  } catch (error) {
    if (newPortraitUrl) {
      if (!legacyReview) await deleteDoctorPortraitFile(newPortraitUrl, supabaseAdmin).catch(() => {});
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update doctor." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await authorizeDoctors(true);
  if (auth.response || !auth.actor) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Doctor ID is required." }, { status: 400 });
  }
  if (RESERVED_DOCTOR_IDS.has(id)) {
    return NextResponse.json(
      { error: "Archived legacy record — protected until hospital confirmation." },
      { status: 403 },
    );
  }

  try {
    const { data: doctor, error: findError } = legacyReview
      ? {data:(await reviewRoster()).doctors.find(d=>d.id===id),error:null}
      : await supabaseAdmin
      .from("doctors")
      .select("id, full_name, portrait_url")
      .eq("id", id)
      .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }

    const roster = legacyReview ? await reviewRoster() : null;
    const [bookingsRes, blogsRes] = roster ? [
      {count:roster.bookingsCountByDoctor[id],error:null},
      {count:roster.blogsCountByDoctor[id],error:null},
    ] : await Promise.all([
      supabaseAdmin.from("patient_bookings").select("id", { count: "exact", head: true }).eq("doctor_id", id),
      supabaseAdmin.from("blogs").select("id", { count: "exact", head: true }).eq("author_doctor_id", id),
    ]);

    if (bookingsRes.error) throw new Error(bookingsRes.error.message);
    if (blogsRes.error) throw new Error(blogsRes.error.message);

    const bookingsCount = bookingsRes.count ?? 0;
    const blogsCount = blogsRes.count ?? 0;
    if (bookingsCount > 0 || blogsCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot permanently delete ${doctor.full_name} because this profile is linked to ${bookingsCount} booking(s) and ${blogsCount} blog article(s). Set the doctor to Hidden instead.`,
          bookingsCount,
          blogsCount,
        },
        { status: 409 },
      );
    }

    const { error: deleteError } = legacyReview
      ? await saveReviewItem("doctors", { id }, auth.actor.staffUser.id, true).then(() => ({ error: null }))
      : await supabaseAdmin.from("doctors").delete().eq("id", id);
    if (deleteError) {
      return NextResponse.json({ error: `Could not delete doctor: ${deleteError.message}` }, { status: 500 });
    }

    if (!legacyReview) await deleteDoctorPortraitFile(doctor.portrait_url as string | null, supabaseAdmin).catch((err) => {
      console.error("Failed to remove deleted doctor portrait file:", err);
    });

    await logDoctorActivity(auth.actor.staffUser.id, "doctor.deleted", id, {
      full_name: doctor.full_name,
    });
    revalidateDoctorPublicRoutes();

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete doctor." },
      { status: 500 },
    );
  }
}
