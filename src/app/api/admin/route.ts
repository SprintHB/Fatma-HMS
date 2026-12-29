import { NextResponse } from "next/server";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import {
  createBooking, deleteBlog, deleteCareerOpening, deleteEnquiry, deleteEvent, deleteRole, deleteStaffUser,
  getDashboardStats, listAccessActivityLogs, listBlogs,
  listBookings, listCareerApplications, listCareerOpenings, listDepartments,
  listDoctors, listEnquiries, listEvents, listPermissions, listRoles, listStaffUsers,
  listAssignableRoles, listEnquiryAssignees, reassignStaffRole, resetStaffPassword, setStaffActive, updateCareerApplication, updateEnquiry,
  updateStaffUser, upsertBlog, upsertCareerOpening, upsertEvent, upsertRole, createStaffUser,
} from "@/lib/adminRepository";
import type { EnquiryMessage, HospitalEvent, PatientBooking } from "@/types/adminSchema";
import { patientRequestHistory } from "@/lib/patientRegistry";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Body = Record<string, unknown>;
const text = (body: Body, key: string) => String(body[key] ?? "").trim();
const pick = (body: Body, keys: string[]) =>
  Object.fromEntries(keys.filter(key => body[key] !== undefined).map(key => [key, body[key]]));

function requiredGetPermission(moduleName: string) {
  if (moduleName === "dashboard") return "dashboard.view";
  if (moduleName === "doctors" || moduleName === "bookings") return "bookings.view";
  if (moduleName === "departments") return ["bookings.view", "enquiries.view"];
  if (moduleName === "enquiries") return "enquiries.view";
  if (moduleName === "patient_history")
    return ["bookings.view", "bookings.assigned", "emergency.view", "enquiries.view", "labs.view", "labs.assigned"];
  if (moduleName === "roles" || moduleName === "permissions") return "roles.manage";
  if (moduleName === "staff_roles") return ["users.manage", "roles.manage"];
  if (moduleName === "assignees") return "enquiries.manage";
  if (moduleName === "staff" || moduleName === "activity_logs") return ["users.manage", "roles.manage"];
  if (moduleName === "career_applications") return "applications.view";
  if (moduleName === "careers") return "careers.manage";
  if (moduleName === "events") return "events.manage";
  if (moduleName === "blogs") return "blogs.manage";
  return "";
}

function requiredPostPermission(action: string, body: Body) {
  if (action === "booking.create") return "bookings.create";
  if (action === "enquiry.update" || action === "enquiry.status_update" || action === "enquiry.delete") return "enquiries.manage";
  if (action === "staff.role_reassign") return ["users.manage", "roles.manage"];
  if (action.startsWith("staff.")) return "users.manage";
  if (action.startsWith("role.")) return "roles.manage";
  if (action === "career.upsert" || action === "career.delete") return "careers.manage";
  if (action === "career_application.update") return "applications.view";
  if (action === "event.upsert") return body.status === "published" ? "events.publish" : "events.manage";
  if (action === "event.delete") return "events.manage";
  if (action === "blog.upsert") return body.status === "published" ? "blogs.publish" : "blogs.manage";
  if (action === "blog.delete") return "blogs.manage";
  return "";
}

async function authorized(permission: string | string[]) {
  const required = Array.isArray(permission) ? permission.filter(Boolean) : permission ? [permission] : [];
  if (required.length === 0) return { actor: null, response: NextResponse.json({ error: "Unknown operation." }, { status: 400 }) };
  const actor = await getCurrentStaffActor();
  if (!actor) return { actor: null, response: NextResponse.json({ error: "Sign in again." }, { status: 401 }) };
  if (actor.mustChangePassword) {
    return {
      actor: null,
      response: NextResponse.json({ error: "Password change required before accessing hospital operations." }, { status: 403 }),
    };
  }
  if (!required.some(code => actor.permissions.includes(code))) {
    return { actor: null, response: NextResponse.json({ error: "You do not have permission for this action." }, { status: 403 }) };
  }
  return { actor, response: null };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const moduleName = url.searchParams.get("module") || "";
  const access = await authorized(requiredGetPermission(moduleName));
  if (access.response) return access.response;

  const filters = {
    status: url.searchParams.get("status") || undefined,
    type: url.searchParams.get("type") || undefined,
    date: url.searchParams.get("date") || undefined,
    department: url.searchParams.get("department") || undefined,
    doctor: url.searchParams.get("doctor") || undefined,
    source: url.searchParams.get("source") || undefined,
    category: url.searchParams.get("category") || undefined,
    view: url.searchParams.get("view") || undefined,
    search: url.searchParams.get("search") || undefined,
    page: Number(url.searchParams.get("page") || 1),
    pageSize: Number(url.searchParams.get("pageSize") || 20),
  };
  try {
    if (moduleName === "patient_history") {
      const patientId = url.searchParams.get("patient_id") || "";
      const currentId = url.searchParams.get("current_id") || "";
      const currentTable = url.searchParams.get("current_table") || "";
      const tables = ["patient_bookings", "emergency_requests", "enquiry_messages", "lab_report_requests"];
      if (
        !/^[0-9a-f-]{36}$/i.test(patientId) ||
        !/^[0-9a-f-]{36}$/i.test(currentId) ||
        !tables.includes(currentTable)
      ) {
        return NextResponse.json({ error: "Invalid patient history request." }, { status: 400 });
      }
      const permissions = access.actor!.permissions;
      const tablePermission: Record<string, string> = {
        patient_bookings: "bookings.view",
        emergency_requests: "emergency.view",
        enquiry_messages: "enquiries.view",
        lab_report_requests: "labs.view",
      };
      const assignedPermission: Record<string, string> = {
        patient_bookings: "bookings.assigned",
        lab_report_requests: "labs.assigned",
      };
      const hasView = permissions.includes(tablePermission[currentTable]);
      if (!hasView && !permissions.includes(assignedPermission[currentTable] || "")) {
        return NextResponse.json({ error: "You do not have permission to view this request." }, { status: 403 });
      }
      let linked =
        currentTable === "patient_bookings"
          ? supabaseAdmin.from("patient_bookings").select("id").eq("id", currentId).eq("patient_id", patientId)
          : currentTable === "emergency_requests"
            ? supabaseAdmin.from("emergency_requests").select("id").eq("id", currentId).eq("patient_id", patientId)
            : currentTable === "enquiry_messages"
              ? supabaseAdmin.from("enquiry_messages").select("id").eq("id", currentId).eq("patient_id", patientId)
              : supabaseAdmin.from("lab_report_requests").select("id").eq("id", currentId).eq("patient_id", patientId);
      if (!hasView && (currentTable === "patient_bookings" || currentTable === "lab_report_requests")) {
        linked = linked.eq("assigned_to_staff_id", access.actor!.staffUser.id);
      }
      const current = await linked.maybeSingle();
      if (current.error) throw current.error;
      if (!current.data) return NextResponse.json({ error: "Request not found." }, { status: 404 });
      return NextResponse.json(
        await patientRequestHistory(
          patientId,
          permissions,
          access.actor!.staffUser.id,
          { table: currentTable as "patient_bookings" | "emergency_requests" | "enquiry_messages" | "lab_report_requests", id: currentId },
        ),
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (moduleName === "dashboard") return NextResponse.json(await getDashboardStats());
    if (moduleName === "departments") return NextResponse.json(await listDepartments());
    if (moduleName === "doctors") return NextResponse.json(await listDoctors());
    if (moduleName === "permissions") return NextResponse.json(await listPermissions());
    if (moduleName === "roles") return NextResponse.json(await listRoles());
    if (moduleName === "staff_roles") return NextResponse.json(await listAssignableRoles());
    if (moduleName === "assignees") return NextResponse.json(await listEnquiryAssignees());
    if (moduleName === "staff") return NextResponse.json(await listStaffUsers(filters.search));
    if (moduleName === "activity_logs") {
      const scope = url.searchParams.get("scope") === "all" ? "all" : "access";
      return NextResponse.json(await listAccessActivityLogs(scope));
    }
    if (moduleName === "bookings") return NextResponse.json(await listBookings(filters));
    if (moduleName === "enquiries") return NextResponse.json(await listEnquiries(filters));
    if (moduleName === "careers") return NextResponse.json(await listCareerOpenings(filters));
    if (moduleName === "career_applications") return NextResponse.json(await listCareerApplications(filters.page, filters.pageSize));
    if (moduleName === "events") return NextResponse.json(await listEvents(filters));
    if (moduleName === "blogs") return NextResponse.json(await listBlogs(filters));
    return NextResponse.json({ error: "Unknown module." }, { status: 400 });
  } catch (error) {
    console.error("Admin data request failed.", error);
    return NextResponse.json({ error: "Could not load admin data." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = !!origin && new URL(origin).host === request.headers.get("host");
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (Number(request.headers.get("content-length") || 0) > 1_000_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }
  let body: Body;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Expected a JSON object." }, { status: 400 });
    }
    body = parsed as Body;
  } catch {
    return NextResponse.json({ error: "Expected JSON request body." }, { status: 400 });
  }
  const action = text(body, "action");
  const permission = requiredPostPermission(action, body);
  const access = await authorized(permission);
  if (access.response || !access.actor) return access.response;

  const actorId = access.actor.staffUser.id;
  try {
    if (action === "booking.create")
      return NextResponse.json(await createBooking(pick(body, [
        "patient_name", "patient_phone", "patient_email", "patient_age", "patient_gender",
        "department_id", "doctor_id", "preferred_date", "preferred_slot", "patient_notes",
        "dpdp_consent", "consent_at",
      ]) as Partial<PatientBooking>, actorId));
    if (action === "enquiry.status_update")
      return NextResponse.json(await updateEnquiry(text(body, "id"), {
        status: body.status as EnquiryMessage["status"],
      }, actorId, { actionName: "enquiry.status_updated" }));
    if (action === "enquiry.update")
      return NextResponse.json(await updateEnquiry(text(body, "id"), {
        ...(body.status !== undefined ? { status: body.status as EnquiryMessage["status"] } : {}),
        ...("assigned_to_staff_id" in body ? { assigned_to_staff_id: text(body, "assigned_to_staff_id") || null } : {}),
        ...("internal_notes" in body ? { internal_notes: String(body.internal_notes ?? "").trim() } : {}),
      }, actorId));
    if (action === "enquiry.delete")
      return NextResponse.json(await deleteEnquiry(text(body, "id"), actorId));
    if (action === "staff.create")
      return NextResponse.json({ id: await createStaffUser(pick(body, [
        "email", "password", "full_name", "phone", "designation", "role_id", "staff_code",
      ]) as never, actorId) });
    if (action === "staff.update")
      return NextResponse.json(await updateStaffUser(text(body, "id"), {
        ...(body.full_name !== undefined ? { full_name: text(body, "full_name") } : {}),
        ...(body.phone !== undefined ? { phone: text(body, "phone") } : {}),
        ...(body.designation !== undefined ? { designation: text(body, "designation") } : {}),
        ...(body.role_id !== undefined ? { role_id: text(body, "role_id") } : {}),
        ...(body.is_active !== undefined ? { is_active: body.is_active === true } : {}),
      }, actorId));
    if (action === "staff.role_reassign")
      return NextResponse.json(await reassignStaffRole(text(body, "id"), text(body, "role_id"), actorId));
    if (action === "staff.delete")
      return NextResponse.json(await deleteStaffUser(text(body, "id"), actorId));
    if (action === "staff.password")
      return NextResponse.json(await resetStaffPassword(text(body, "id"), text(body, "password"), actorId));
    if (action === "staff.active")
      return NextResponse.json(await setStaffActive(text(body, "id"), body.is_active === true, actorId));
    if (action === "role.upsert")
      return NextResponse.json({ id: await upsertRole(pick(body, [
        "id", "slug", "name", "description", "is_system", "permission_ids",
      ]) as never, actorId) });
    if (action === "role.delete")
      return NextResponse.json(await deleteRole(text(body, "id"), actorId));
    if (action === "career.upsert")
      return NextResponse.json({ id: await upsertCareerOpening(pick(body, [
        "id", "slug", "title", "category", "department_name", "qualification", "experience_range",
        "shift_type", "location", "summary", "responsibilities", "status", "eligibility",
        "application_start_date", "application_deadline", "application_url", "show_in_ticker",
      ]) as never, actorId) });
    if (action === "career.delete") {
      await deleteCareerOpening(text(body, "id"), actorId);
      return NextResponse.json({ ok: true });
    }
    if (action === "career_application.update")
      return NextResponse.json(await updateCareerApplication(text(body, "id"), pick(body, [
        "status", "hr_notes",
      ]) as never, actorId));
    if (action === "event.upsert")
      return NextResponse.json({ id: await upsertEvent(pick(body, [
        "id", "slug", "title", "event_type", "summary", "description", "banner_image_url",
        "venue", "starts_at", "ends_at", "is_featured", "show_in_ticker", "is_pinned",
        "cta_label", "cta_url", "status",
      ]) as Partial<HospitalEvent>, actorId) });
    if (action === "event.delete") {
      await deleteEvent(text(body, "id"), actorId);
      return NextResponse.json({ ok: true });
    }
    if (action === "blog.upsert")
      return NextResponse.json({ id: await upsertBlog(pick(body, [
        "id", "slug", "title", "category", "summary", "read_time", "cover_image_url",
        "author_doctor_id", "key_takeaways", "content_sections", "status",
      ]) as never, actorId) });
    if (action === "blog.delete") {
      await deleteBlog(text(body, "id"), actorId);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    if(action==="booking.create")return NextResponse.json({error:"Check booking details and availability."},{status:409});
    console.error("Admin mutation failed.", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Admin action failed." }, { status: 409 });
  }
}
