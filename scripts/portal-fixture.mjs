// Disposable HTTP boundary for the Supabase clients. No real credentials or data.
import { createServer } from "node:http";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import assert from "node:assert/strict";

export async function portalFixture() {
  const announcements = [];
  const history=[];
  const writes = [];
  const secret = randomBytes(24).toString("hex");
  const user = { id: crypto.randomUUID(), email: "test@example.invalid" };
  const requests = [],
    patients = [],
    staffId = crypto.randomUUID();
  const fixture = {
    requests,
    patients,
    staffId,
    writes,
    bookingEnabled: true,
    failInsert: false,
    permissions: ["users.manage"],
  };
  const server = createServer(async (req, res) => {
    const { pathname, searchParams: query } = new URL(req.url, "http://localhost");
    const reply = (data, status = 200) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw && JSON.parse(raw);
    if (pathname === "/auth/v1/token" && body.email === user.email && body.password === secret)
      return reply({ user, access_token: secret, refresh_token: secret, token_type: "bearer", expires_in: 3600 });
    if (pathname === "/auth/v1/user" && req.headers.authorization === "Bearer " + secret) return reply(user);
    if (req.headers.apikey !== secret) return reply({}, 401);
    if (fixture.emergency && req.method === "GET" && pathname === "/rest/v1/emergency_alert_contacts") {
      return reply((await fixture.emergency.db.query("select * from emergency_alert_contacts where removed_at is null order by name")).rows);
    }
    if (fixture.emergency && req.method === "GET" && pathname === "/rest/v1/whatsapp_outbox") {
      return reply((await fixture.emergency.db.query("select * from whatsapp_outbox where contact_id is not null")).rows);
    }
    if (fixture.emergency && req.method === "GET" && pathname === "/rest/v1/emergency_requests") {
      const key = query.get("idempotency_key");
      const rows = key?.startsWith("eq.")
        ? await fixture.emergency.db.query(
            "select reference_number,is_possible_duplicate from emergency_requests where idempotency_key=$1",
            [key.slice(3)],
          )
        : { rows: [] };
      return reply(rows.rows);
    }
    if (fixture.emergency && pathname.startsWith("/rest/v1/rpc/emergency_")) {
      if (fixture.failEmergency) return reply({message:"Fixture outage"},503);
      try {
        return reply(await fixture.emergency.rpc(pathname.split("/").pop(),body));
      } catch (error) {
        return reply({code:error.code,message:"Fixture RPC rejected"},400);
      }
    }
    if (pathname === "/rest/v1/rpc/patient_request_view_ids") return reply([]);
    if (pathname === "/rest/v1/rpc/patient_request_repeat_counts") return reply([]);
    if (pathname === "/rest/v1/patients") {
      if (req.method === "POST") {
        const name = String(body.full_name || "").trim();
        const normalizedName = name.toLowerCase();
        const existing = patients.find(
          (row) => row.phone_normalized === body.phone_normalized && row.full_name_normalized === normalizedName,
        );
        if (existing) return reply({ code: "23505", message: "Duplicate patient" }, 409);
        const row = {
          ...body,
          id: crypto.randomUUID(),
          uhid: "FH-PAT-" + String(patients.length + 1).padStart(6, "0"),
          full_name_normalized: normalizedName,
        };
        patients.push(row);
        return reply(row, 201);
      }
      const rows = patients.filter((row) => [...query].every(([key, value]) =>
        !value.startsWith("eq.") || String(row[key]) === value.slice(3),
      ));
      return reply(rows);
    }
    if (
      pathname === "/rest/v1/staff_users" &&
      query.get("auth_user_id") === "eq." + user.id &&
      query.get("is_active") === "eq.true"
    )
      return reply([
        {
          id: staffId,
          full_name: "Fixture Admin",
          roles: {
            name: "Test role",
            role_permissions: fixture.permissions.map((code) => ({ permissions: { code } })),
          },
        },
      ]);
    if (pathname === "/rest/v1/staff_users") return reply([{ id: staffId, full_name: "Fixture Admin" }]);
    if (pathname === "/rest/v1/v_admin_dashboard_stats") return reply({pending_confirmations:1,todays_bookings:1,unread_enquiries:0});
    if(pathname==="/rest/v1/communication_history"){
      if(req.method==="POST"){
        const item={...body,id:crypto.randomUUID(),created_at:new Date().toISOString()};
        history.push(item);return reply(item,201);
      }
      const items=history.filter(item=>{
        for(const [k,v] of query){
          if(k==="select"&&v.includes("!inner")&&!item[v.includes("lab_report_requests")?"lab_id":"booking_id"])return false;
          if(k.includes(".assigned_to_staff_id")&&!requests.some(r=>r.id===(item.lab_id||item.booking_id)&&r.assigned_to_staff_id===v.slice(3)))return false;
          if(!k.includes(".")&&v.startsWith("eq.")&&String(item[k])!==v.slice(3))return false;
          if(v.startsWith("in.")&&!v.includes(item[k]))return false;
        }
        return true;
      });
      if(req.method==="PATCH")items.forEach(r=>Object.assign(r,body));
      return reply(items);
    }
    if (pathname === "/rest/v1/career_openings" && query.has("id"))
      return reply(query.get("id") === "eq.fixture-open" && query.get("status") === "eq.open" ? [{ id: "fixture-open" }] : []);
    if (pathname === "/rest/v1/events" && fixture.events) return reply(fixture.events);
    if (pathname === "/rest/v1/announcements") {
      if (req.method === "POST") {
        const row = { ...body, id: crypto.randomUUID(), created_at: new Date().toISOString() };
        announcements.push(row);
        return reply(row, 201);
      }
      const rows = announcements.filter(row => [...query].every(([key, value]) => {
        if (value.startsWith("eq.")) return row[key] === value.slice(3);
        if (value.startsWith("in.(")) return value.slice(4, -1).split(",").includes(row[key]);
        return true;
      }));
      if (req.method === "PATCH") return reply(Object.assign(rows[0], body));
      return reply(rows);
    }
    if (pathname === "/rest/v1/activity_logs") {
      if (req.method === "POST" && body.action === "report.exported")
        (fixture.exportFormats ??= []).push(body.metadata.format);
      return reply([]);
    }
    if (
      ["/rest/v1/lab_report_requests", "/rest/v1/patient_bookings", "/rest/v1/enquiry_messages"].includes(pathname) &&
      req.method !== "POST"
    ) {
      let rows = requests.filter((r) => r.path === pathname);
      for (const bound of query.getAll("created_at")) {
        const cutoff = Date.parse(bound.slice(4));
        if (bound.startsWith("gte.")) rows = rows.filter(row => Date.parse(row.created_at) >= cutoff);
        if (bound.startsWith("lte.")) rows = rows.filter(row => Date.parse(row.created_at) <= cutoff);
      }
      for (const [k, v] of query) {
        if (v.startsWith("eq.")) rows = rows.filter((r) => String(r[k]) === v.slice(3));
        if(v.startsWith("in.("))rows=rows.filter(r=>v.slice(4,-1).split(",").includes(r[k]));
        if(v.startsWith("not.in.("))rows=rows.filter(r=>!v.slice(8,-1).split(",").includes(r[k]));
        if (k === "or")
          rows = rows.filter((r) =>
            v
              .slice(1, -1)
              .split(",")
              .some((c) => {
                const [field, , term] = c.split(".");
                return String(r[field] || "")
                  .toLowerCase()
                  .includes(term.replaceAll("%", "").toLowerCase());
              }),
          );
      }
      if (req.method === "PATCH")
        for (const r of rows) Object.assign(r, body, { updated_revision: r.updated_revision + 1 });
      res.setHeader("content-range", "*/" + rows.length);
      const offset = Number(query.get("offset"));
      return reply(rows.slice(offset, offset + Number(query.get("limit") || 100)));
    }
    if (pathname === "/rest/v1/diagnostic_visibility") {
      if (req.method === "POST") {
        fixture.hidden = body.visible ? [] : [{ test_id: body.test_id }];
        return reply(body, 201);
      }
      return reply(fixture.hidden || []);
    }
    if (pathname === "/rest/v1/departments") {
      if (!query.has("id"))
        return reply([{ id: "nephrology" }, { id: "general-surgery-urology" }, { id: "obstetrics-gynaecology" }]);
      const available =
        query.get("id") === "eq.nephrology" &&
        (!query.has("is_active") ||
          (query.get("is_active") === "eq.true" && query.get("is_bookable") === "eq.true"));
      return reply(available ? [{ id: "nephrology" }] : []);
    }
    if (pathname === "/rest/v1/doctors") {
      if (query.has("portrait_url")) return reply([]);
      // This fixture has only booking IDs. Model the legacy schema explicitly so
      // the production portal suite exercises its SQLite CMS roster revisions.
      if (query.get("select")?.includes("team_group")) return reply({message:"Legacy schema lacks team_group"},400);
      if (!query.has("id"))
        return reply([
          { id: "dr-manoj-gupta", department_id: "nephrology" },
          { id: "dr-md-tanweer-alam", department_id: "general-surgery-urology" },
          { id: "dr-nikhat-fatma", department_id: "obstetrics-gynaecology" },
        ]);
      const available =
        fixture.bookingEnabled &&
        query.get("id") === "eq.dr-manoj-gupta" &&
        query.get("department_id") === "eq.nephrology" &&
        query.get("is_active") === "eq.true" &&
        query.get("online_booking_enabled") === "eq.true";
      return reply(available ? [{ id: "dr-manoj-gupta" }] : []);
    }
    if (
      req.method === "POST" &&
      ["/rest/v1/lab_report_requests", "/rest/v1/patient_bookings", "/rest/v1/enquiry_messages", "/rest/v1/career_applications", "/rest/v1/partner_enquiries"].includes(pathname)
    ) {
      if (fixture.failInsert) return reply({ message: "Simulated storage failure" }, 503);
      if (body.idempotency_key) {
        const existing = requests.find(
          (r) => r.path === pathname && r.idempotency_key === body.idempotency_key,
        );
        if (existing)
          return reply({
            code: "23505",
            message: `Duplicate key value violates unique constraint "uq_${pathname.split("/").pop()}_idempotency_key"`,
          }, 409);
      }
      if (pathname === "/rest/v1/patient_bookings") {
        const conflict = requests.find(
          (r) =>
            r.path === pathname &&
            r.patient_id === body.patient_id &&
            body.doctor_id &&
            body.preferred_date &&
            r.doctor_id === body.doctor_id &&
            r.preferred_date === body.preferred_date &&
            ["pending", "contacted", "confirmed", "rescheduled"].includes(r.status),
        );
        if (conflict)
          return reply({
            code: "23505",
            message: 'Duplicate key value violates unique constraint "uq_active_patient_doctor_date"',
          }, 409);
      }
      if (body.idempotency_key || body.submission_id) {
        requests.push({
          ...body,
          id: crypto.randomUUID(),
          path: pathname,
          updated_revision: 0,
          staff_remarks: "",
          created_at: new Date().toISOString(),
        });
      }
      writes.push({ pathname, body });
      const field = pathname.endsWith("career_applications") ? "application_ref"
        : pathname.endsWith("enquiries") || pathname.endsWith("enquiry_messages") ? "reference_code" : "booking_ref";
      return reply({ [field]: body[field] }, 201);
    }
    reply({}, 404);
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  return Object.assign(fixture, {
    env: { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test", SUPABASE_SERVICE_ROLE_KEY: secret, SUPABASE_DB_URL: "" },
    async login() {
      const jar = new Map();
      const client = createServerClient(url, "test", { cookies: {
        getAll: () => [], setAll: entries => entries.forEach(({name,value}) => jar.set(name,value)),
      } });
      const { error } = await client.auth.signInWithPassword({ email: user.email, password: secret });
      assert.ifError(error);
      return Array.from(jar, ([key,value]) => key + "=" + value).join("; ");
    },
    close() { server.close(); server.closeAllConnections(); },
  });
}
