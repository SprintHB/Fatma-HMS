import { getCurrentStaffActor } from "@/lib/adminAuth";
import { emergencyStatuses, uuidPattern } from "@/lib/emergency";
import { emergencyBody, failure, reply } from "@/lib/emergencyApi";
import { validDate } from "@/lib/requests";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { patientRequestHistory, patientRequestSummaries, type PatientRequest } from "@/lib/patientRegistry";

export async function POST(req: Request) {
  try {
    const body = await emergencyBody(req);
    const user = await getCurrentStaffActor();
    if (!user) throw 401;
    if (!user.permissions.includes("emergency.view")) throw 403;
    const actor = user.staffUser.id;
    const read = (key: string) => (typeof body[key] === "string" ? body[key].trim() : "");
    const action = read("action");
    const id = read("id");
    if (["review", "change", "patient-history"].includes(action) && !uuidPattern.test(id)) throw 400;
    if (action === "change") {
      if (!user.permissions.includes("emergency.manage")) throw 403;
      const operation = read("operation"),
        note = read("note"),
        assignee = read("assignee");
      if (
        ![...emergencyStatuses.slice(1), "assign"].includes(operation) ||
        !Number.isSafeInteger(body.revision) ||
        (operation === "assign" && !uuidPattern.test(assignee)) ||
        note.length > 500 ||
        (["resolved", "cancelled"].includes(operation) && !note)
      )
        throw 400;
      const { data, error } = await supabaseAdmin.rpc("emergency_change", {
        actor,
        request_id: id,
        expected: body.revision,
        operation,
        note,
        assignee: operation === "assign" ? assignee : null,
      });
      if (error) throw error;
      return reply({ revision: data });
    }
    if (!["summary", "list", "review", "settings", "patient-history"].includes(action)) throw 400;
    if (action === "patient-history") {
      const { data: linked, error } = await supabaseAdmin
        .from("emergency_requests")
        .select("patient_id")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!linked) throw 404;
      if (!linked.patient_id) return reply({ uhid: "", bookings: [], emergencies: [], enquiries: [], labs: [] });
      return reply(
        await patientRequestHistory(linked.patient_id, user.permissions, actor, {
          table: "emergency_requests",
          id,
        }),
      );
    }
    if (action === "settings") {
      if (!user.permissions.includes("emergency.settings")) throw 403;
      if (
        !/^[a-z0-9_]{0,100}$/.test(read("template_name")) ||
        (read("reminder_minutes") &&
          !/^(?:[1-9]\d{0,2}|1[0-3]\d\d|14[0-3]\d|1440)$/.test(read("reminder_minutes")))
      )
        throw 400;
    }
    if (
      action === "list" &&
      (!Number.isInteger(body.page) ||
        Number(body.page) < 0 ||
        Number(body.page) > 100000 ||
        read("search").length > 100 ||
        ["from", "to"].some((k) => read(k) && !validDate(read(k))))
    )
      throw 400;
    for (const key of ["assigned", "management", "backup", "desk"])
      if (read(key) && !uuidPattern.test(read(key))) throw 400;
    if (Object.entries(body).some(([key, v]) => key !== "page" && typeof v !== "string")) throw 400;
    const { data, error } = action === "list"
      ? await supabaseAdmin.rpc("emergency_desk_list", { actor, params: { ...body, action } })
      : await supabaseAdmin.rpc("emergency_desk", { actor, params: { ...body, action } });
    if (error) throw error;
    if (action === "list" && data && Array.isArray(data.items)) {
      const page = data as { items: PatientRequest[] };
      const summaries = await patientRequestSummaries(
        page.items,
        user.permissions,
        actor,
      );
      page.items = page.items.map((row) => ({
        ...row,
        repeat_count: summaries.get(row.id)?.repeat_count ?? 1,
      }));
    }
    return reply(data);
  } catch (e) {
    return failure(e);
  }
}
