import "server-only";
import { postgres, publicOnly, rows } from "./database";
import { communicate, communicationHistory } from "./communicationService";
import { getCurrentStaffActor } from "./adminAuth";
import { supabaseAdmin as db } from "./supabase/admin";
import { permissionFor, statuses, today, transitions, validDate } from "./requests";
import { eligible, currentCatalog, hiddenTests } from "./requestIntake";
import {
  patientRequestHistory,
  patientRequestSummaries,
  patientRequestViewIds,
  type PatientRequest,
} from "./patientRegistry";
import type { PatientRequestHistory } from "@/types/adminSchema";

type Body = Record<string, unknown>;
export async function manageRequests(b: Body) {
  const actor = await getCurrentStaffActor();
  if (!actor) throw 401;
  if (actor.mustChangePassword) throw 403;
  const lab = b.queue === "labs",
    prefix = lab ? "labs." : "bookings.",
    table = lab ? "lab_report_requests" : "patient_bookings",
    user = actor.staffUser.id;
  const can = (p: string) => actor.permissions.includes(prefix + p);
  if (!can("view") && !(can("assigned") && user)) throw 403;
  const messaging = ["messagePreview", "messageDraft", "messageStatus", "messageHistory"].includes(
    String(b.action),
  );
  if (messaging && !can("update")) throw 403;
  if (b.action === "messageHistory") return communicationHistory(lab, user, can("view"));
  const read = (k: string) => (typeof b[k] === "string" ? b[k].trim() : "");
  if (lab && b.action === "catalog") {
    if (!can("catalog")) throw 403;
    if (
      typeof b.visible !== "boolean" ||
      !(await currentCatalog()).tests.some((t) => t.category === "test" && t.id === read("service"))
    )
      throw 400;
    const result = await db
      .from("diagnostic_visibility")
      .upsert({ test_id: read("service"), visible: b.visible, changed_by: user })
      .select("test_id")
      .single();
    if (result.error) throw 503;
    return result.data;
  }
  const query = (head = false) => {
    const q = db.from(table).select("*", { head, count: "exact" });
    return can("view") ? q : q.eq("assigned_to_staff_id", user);
  };
  function filter(q: ReturnType<typeof query>, status: string) {
    if (status === "today" && !lab)
      return q.in("status", ["confirmed", "rescheduled"]).eq("confirmed_date", today());
    if (status === "unresolved" && lab) return q.not("status", "in", "(closed,rejected,delivered)");
    return status ? q.eq("status", status) : q;
  }
  if (b.action === "metrics") {
    // One snapshot per queue. Scope before grouping, including assigned-only staff.
    if (postgres && !publicOnly) {
      const extra = lab ? "unresolved" : "today";
      const predicate = lab ? "status NOT IN ('closed','rejected','delivered')" :
        "status IN ('confirmed','rescheduled') AND confirmed_date = ?::date";
      const counts = await rows<{ status: string; n: string; extra: string }>(
        `SELECT status, count(*) AS n, count(*) FILTER (WHERE ${predicate}) AS extra
         FROM public.${table} ${can("view") ? "" : "WHERE assigned_to_staff_id = ?::uuid"}
         GROUP BY status`,
        ...(lab ? [] : [today()]), ...(can("view") ? [] : [user]),
      );
      const metrics: Record<string, number> = Object.fromEntries(
        ["total", ...statuses(lab), extra].map(key => [key, 0]),
      );
      for (const row of counts) {
        metrics[row.status] = Number(row.n);
        metrics.total += Number(row.n);
        metrics[extra] += Number(row.extra);
      }
      return metrics;
    }
    const keys = ["", ...statuses(lab), lab ? "unresolved" : "today"];
    return Object.fromEntries(
      await Promise.all(
        keys.map(async (key) => {
          const r = await filter(query(true), key);
          if (r.error || r.count === null) throw 503;
          return [key || "total", r.count];
        }),
      ),
    );
  }
  if (b.action === "list") {
    const page = Math.max(1, Math.min(100000, Math.floor(Number(b.page) || 1)));
    let q = filter(query(), read("status"));
    const view = read("view");
    if (!lab && ["unique", "duplicates", "returning"].includes(view)) {
      const ids = await patientRequestViewIds(
        "patient_bookings",
        view as "unique" | "duplicates" | "returning",
        actor.permissions,
        user,
      );
      q = q.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    }
    if (!lab && read("doctor")) q = q.eq("doctor_id", read("doctor"));
    if (read("service")) q = q.eq("service_id", read("service"));
    if (read("date")) q = q.eq(lab ? "test_date" : "preferred_date", read("date"));
    const search = read("search")
      .replace(/[^\p{L}\p{M}\d -]/gu, "")
      .slice(0, 80);
    const catalog = await currentCatalog();
    if (search) {
      const cols = [
        "patient_name",
        "patient_phone",
        "booking_ref",
        "service_name",
        ...(lab ? ["other_test"] : ["doctor_id", "department_id"]),
      ];
      const clauses = cols.map((k) => k + ".ilike.%" + search + "%");
      if (!lab)
        for (const d of catalog.doctors)
          if (d.name.toLowerCase().includes(search.toLowerCase()) && /^[\w-]+$/.test(d.id))
            clauses.push("doctor_id.eq." + d.id);
      q = q.or(clauses.join(","));
    }
    const r = await q
      .order("created_at", { ascending: false })
      .order("id")
      .range((page - 1) * 15, page * 15 - 1);
    if (r.error) throw 503;
    const summaries = await patientRequestSummaries(
      r.data as PatientRequest[],
      actor.permissions,
      user,
    );
    const staffQuery = db.from("staff_users").select("id,full_name").eq("is_active", true);
    const ids = r.data.map((row) => row.assigned_to_staff_id).filter(Boolean);
    const staff = can("assign")
      ? await staffQuery
      : ids.length
        ? await staffQuery.in("id", ids)
        : { data: [], error: null };
    if (staff.error) throw 503;
    return {
      hidden: lab && can("catalog") ? await hiddenTests() : [],
      items: r.data.map((item) => ({
        ...item,
        repeat_count: summaries.get(item.id)?.repeat_count ?? 1,
      })),
      total: r.count,
      staff: staff.data,
      options: lab ? catalog.tests : catalog.services,
      doctors: lab ? [] : catalog.doctors,
    };
  }
  if (!/^[0-9a-f-]{36}$/i.test(read("id"))) throw 400;
  const result = await query().eq("id", read("id")).maybeSingle();
  if (result.error) throw 503;
  const row = result.data;
  if (!row) throw 404;
  if (messaging) return communicate(b, user, row, !lab && can("confirm"));
  if (b.action === "patientHistory") {
    if (!row.patient_id) {
      const empty: PatientRequestHistory = { uhid: "", bookings: [], emergencies: [], enquiries: [], labs: [] };
      return empty;
    }
    return patientRequestHistory(
      row.patient_id,
      actor.permissions,
      user,
      { table, id: row.id },
    );
  }
  if (b.action === "history") {
    const h = await db
      .from("activity_logs")
      .select("actor_id,action,created_at,metadata")
      .eq("target_table", table)
      .eq("target_id", row.id)
      .order("created_at", { ascending: false });
    if (h.error) throw 503;
    return h.data;
  }
  if (b.action !== "update" || b.revision !== row.updated_revision) throw 409;
  const status = read("status") || row.status;
  const patch: Body = { changed_by: user };
  if ("notes" in b && read("notes") !== row.staff_remarks) {
    if (!can("update")) throw 403;
    if (read("notes").length > 2000) throw 400;
    patch.staff_remarks = read("notes");
  }
  if ("staff" in b && read("staff") !== (row.assigned_to_staff_id || "")) {
    if (!can("assign")) throw 403;
    if (read("staff")) {
      const s = await db
        .from("staff_users")
        .select("id")
        .eq("id", read("staff"))
        .eq("is_active", true)
        .maybeSingle();
      if (!s.data) throw 400;
    }
    patch.assigned_to_staff_id = read("staff") || null;
  }
  const now = new Date().toISOString();
  if (lab && b.verify === true) {
    if (!can("verify")) throw 403;
    if (!["under_verification", "ready", "not_ready"].includes(row.status) || row.verified_at) throw 409;
    patch.verified_at = now;
    patch.verified_by = user;
  }
  const doctor = read("doctor") || row.doctor_id;
  if (!lab && doctor !== row.doctor_id) {
    if (!can("assign")) throw 403;
    if (["completed", "cancelled", "no_show"].includes(row.status)) throw 409;
    patch.doctor_id = doctor;
  }
  const schedule = !lab && ["confirmed", "rescheduled"].includes(status);
  const changingSchedule =
    schedule &&
    (status !== row.status ||
      ("date" in b && (read("date") !== row.confirmed_date || read("time") !== row.confirmed_slot)));
  if (status !== row.status || changingSchedule) {
    if (!transitions[row.status]?.includes(status)) throw 409;
    if (!actor.permissions.includes(permissionFor(status, lab))) throw 403;
    patch.status = status;
    if (lab && status === "delivered") {
      if (!row.verified_at || !row.verified_by || b.delivered !== true) throw 409;
      patch.delivered_at = now;
    }
    if (lab && ["patient_not_found", "under_verification"].includes(status)) {
      patch.verified_at = null;
      patch.verified_by = null;
    }
    if (schedule) {
      if (
        !validDate(read("date")) ||
        read("date") < today() ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(read("time")) ||
        Date.parse(read("date") + "T" + read("time") + ":00+05:30") <= Date.now()
      )
        throw 400;
      Object.assign(patch, {
        confirmed_date: read("date"),
        confirmed_slot: read("time"),
        confirmed_by_staff_id: user,
        confirmed_at: now,
      });
    }
  }
  if (!lab && (changingSchedule || patch.doctor_id)) {
    const doctors = (await currentCatalog()).doctors.filter(
      (d) => !row.department_id || d.departmentId === row.department_id,
    );
    const d = doctors.find((d) => d.id === doctor);
    if (doctor ? !d || !(await eligible(d.departmentId, d.id)) : row.department_id && doctors.length)
      throw 400;
  }
  if (Object.keys(patch).length === 1) throw 400;
  let update = db.from(table).update(patch).eq("id", row.id).eq("updated_revision", row.updated_revision);
  if (!can("view")) update = update.eq("assigned_to_staff_id", user);
  const saved = await update.select("id").maybeSingle();
  if (saved.error?.code === "23505" || (!saved.error && !saved.data)) throw 409;
  if (saved.error) throw 503;
  return saved.data;
}
