// Disposable HTTP boundary for the Supabase clients. No real credentials or data.
import { createServer } from "node:http";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import assert from "node:assert/strict";

export async function portalFixture() {
  const writes = [];
  const secret = randomBytes(24).toString("hex");
  const user = { id: crypto.randomUUID(), email: "test@example.invalid" };
  const fixture = { writes, bookingEnabled: true, failInsert: false, permissions: ["users.manage"] };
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
    if (pathname === "/auth/v1/user" && req.headers.authorization === "Bearer " + secret)
      return reply(user);
    if (req.headers.apikey !== secret) return reply({}, 401);
    if (pathname === "/rest/v1/staff_users" && query.get("auth_user_id") === "eq." + user.id && query.get("is_active") === "eq.true")
      return reply([{ full_name: "Fixture Admin", roles: { name: "Test role",
        role_permissions: fixture.permissions.map(code => ({ permissions: { code } })) } }]);
    if (pathname === "/rest/v1/departments") {
      const available = query.get("id") === "eq.nephrology" &&
        (!query.has("is_active") || (query.get("is_active") === "eq.true" && query.get("is_bookable") === "eq.true"));
      return reply(available ? [{ id: "nephrology" }] : []);
    }
    if (pathname === "/rest/v1/doctors") {
      const available = fixture.bookingEnabled && query.get("id") === "eq.dr-manoj-gupta" &&
        query.get("department_id") === "eq.nephrology" && query.get("is_active") === "eq.true" &&
        query.get("online_booking_enabled") === "eq.true";
      return reply(available ? [{ id: "dr-manoj-gupta" }] : []);
    }
    if (req.method === "POST" && ["/rest/v1/patient_bookings", "/rest/v1/enquiry_messages"].includes(pathname)) {
      if (fixture.failInsert) return reply({ message: "Simulated storage failure" }, 503);
      writes.push({ pathname, body });
      const field = pathname.endsWith("patient_bookings") ? "booking_ref" : "reference_code";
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
