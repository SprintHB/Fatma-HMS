// node --conditions=react-server scripts/check-emergency-alerts.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { createHmac } from "node:crypto";
import { emergencyFixture } from "./emergency-fixture.mjs";

const actor = crypto.randomUUID();
const { db } = await emergencyFixture(actor);
const query = async (sql, args = []) => (await db.query(sql, args)).rows;
const one = async (sql, args) => (await query(sql, args))[0];
try {
  for (const file of [
    "20261226_whatsapp_outbox",
    "20261227_emergency_alert_contacts",
    "20261228_emergency_text",
  ])
    await db.exec(readFileSync("supabase/" + file + ".sql", "utf8"));
  const manage = async (op, p) =>
    (
      await one("select emergency_alert_manage($1,$2,$3) id", [
        actor,
        op,
        JSON.stringify(p),
      ])
    ).id;
  const sample = {
    name: "Desk",
    phone: "15555550123",
    enabled: true,
    consent: true,
    designation: "",
  };
  const id = await manage("add", sample);
  await assert.rejects(manage("add", sample), { code: "PT409" });
  await assert.rejects(
    manage("add", { ...sample, phone: "15555550129", consent: false }),
    { code: "23514" },
  );
  await manage("add", { ...sample, phone: "15555550124" });
  await manage("add", { ...sample, phone: "15555550125", enabled: false });
  await db.exec("set role anon");
  await assert.rejects(query("select * from emergency_alert_contacts"), {
    code: "42501",
  });
  await db.exec("reset role");
  const tasks = [];
  globalThis.tasks = tasks;
  globalThis.fixtureDB = {
    async rpc(name, params) {
      const keys = {
        emergency_submit_alert: [
          "k",
          "n",
          "a",
          "m",
          "d",
          "alert_kind",
          "verified",
          "template",
        ],
        emergency_submit: ["k", "n", "a", "m", "d"],
        emergency_alert_claim: ["job_id", "kind", "verified", "template"],
        emergency_text_claim: ["job_id", "verified"],
      }[name];
      const row = await one(
        "select " +
          name +
          "(" +
          keys.map((_, i) => "$" + (i + 1)).join(",") +
          ") result",
        keys.map((k) => params[k]),
      );
      return { data: row.result };
    },
    from(table) {
      if (table === "emergency_settings") {
        let wording;
        return {
          select() {
            return this;
          },
          update(v) {
            wording = v.test_alert_wording;
            return this;
          },
          eq() {
            return this;
          },
          async single() {
            if (wording !== undefined)
              await db.query(
                "update emergency_settings set test_alert_wording=$1",
                [wording],
              );
            return {
              data: await one(
                "select test_alert_wording from emergency_settings where singleton",
              ),
            };
          },
        };
      }
      assert.equal(table, "whatsapp_outbox");
      let values;
      const filters = {};
      return {
        select() {
          return this;
        },
        update(v) {
          values = v;
          return this;
        },
        eq(k, v) {
          filters[k] = v;
          return this;
        },
        in() {
          return this;
        },
        async then(resolve, reject) {
          try {
            const data = values
              ? await query(
                  "update whatsapp_outbox set status=$1,provider_message_id=coalesce($2,provider_message_id),error_code=$3 where (id=$4 or provider_message_id=$5) and status=$6 returning id",
                  [
                    values.status,
                    values.provider_message_id ?? null,
                    values.error_code,
                    filters.id ?? null,
                    filters.provider_message_id ?? null,
                    filters.status,
                  ],
                )
              : await query(
                  "select id from whatsapp_outbox where source_id=$1 and status=$2 and alert_mode=$3",
                  [filters.source_id, filters.status, filters.alert_mode],
                );
            resolve({ data });
          } catch (e) {
            reject(e);
          }
        },
      };
    },
  };
  registerHooks({
    resolve(name, ctx, next) {
      const code = {
        "next/server": "export const after=fn=>globalThis.tasks.push(fn)",
        "@/lib/adminAuth":
          "export const getCurrentStaffActor=async()=>globalThis.actor",
        "@/lib/localReview":
          "export const localReview=true,developmentWritesEnabled=true",
        "./localReview": "export const developmentWritesEnabled=true",
        "./supabase/admin": "export const supabaseAdmin=globalThis.fixtureDB",
        "@/lib/supabase/admin":
          "export const supabaseAdmin=globalThis.fixtureDB",
      }[name];
      if (code)
        return {
          shortCircuit: true,
          url: "data:text/javascript," + encodeURIComponent(code),
        };
      if (name.startsWith("@/lib/"))
        return next(
          new URL("../src/lib/" + name.slice(6) + ".ts", import.meta.url).href,
          ctx,
        );
      if (
        ["./requests", "./metaTest", "./emergency", "./emergencyText"].includes(
          name,
        )
      )
        return next(name + ".ts", ctx);
      return next(name, ctx);
    },
  });
  Object.assign(process.env, {
    NODE_ENV: "development",
    WHATSAPP_ENABLED: "true",
    WHATSAPP_PROVIDER: "meta",
    WHATSAPP_TEST_MODE: "true",
    WHATSAPP_AUTO_SEND: "false",
    WHATSAPP_EMERGENCY_TEST_AUTO_SEND: "true",
    WHATSAPP_TEST_RECIPIENT: "+1 (555) 555-0123",
    WHATSAPP_ACCESS_TOKEN: "fixture",
    WHATSAPP_GRAPH_API_VERSION: "v23.0",
    WHATSAPP_PHONE_NUMBER_ID: "123",
    WHATSAPP_BUSINESS_ACCOUNT_ID: "456",
    META_APP_SECRET: "fixture",
  });
  const { POST } = await import("../src/app/api/emergency/route.ts");
  const { emergencyDummy } = await import("../src/lib/emergency.ts");
  const { alertAction } = await import("../src/lib/emergencyAlerts.ts");
  await assert.rejects(
    alertAction(
      new Request("http://localhost"),
      { action: "contacts" },
      actor,
      false,
    ),
    (e) => e === 403,
  );
  const dummy = {
    ...emergencyDummy,
    alertTest: true,
    key: crypto.randomUUID(),
  };
  delete process.env.HMS_REQUEST_MODE;
  const submit = (body, teamPreview = false) =>
    POST(
      new Request("http://localhost:3000/api/emergency", {
        method: "POST",
        headers: {
          host: "localhost:3000",
          ...(teamPreview ? { "x-team-preview": "1" } : {}),
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      }),
    );
  let sends = 0;
  const { defaultEmergencyText, renderEmergencyText, wordingError } =
    await import("../src/lib/emergencyText.ts");
  assert.match(
    renderEmergencyText(defaultEmergencyText, "EMG-X", "2026-12-26T19:41:00Z"),
    /27 Dec 2026\nTime: 01:11 AM IST/,
  );
  assert(wordingError("{patient_name}"));
  assert(wordingError("   "));
  globalThis.fetch = async (url, init) => {
    sends++;
    const booking = await one(
      "select reference_number,created_at from emergency_requests where idempotency_key=$1",
      [dummy.key],
    );
    assert.deepEqual(JSON.parse(init.body), {
      messaging_product: "whatsapp",
      to: sample.phone,
      type: "text",
      text: {
        preview_url: false,
        body: renderEmergencyText(
          defaultEmergencyText,
          booking.reference_number,
          booking.created_at,
        ),
      },
    });
    return Response.json({ messages: [{ id: "wamid.fixture" }] });
  };
  assert.equal((await submit(dummy)).status, 403);
  const normal = { ...emergencyDummy, name: "Other", phone: "9000000002", key: crypto.randomUUID() };
  assert.deepEqual(await (await submit(normal, true)).json(), { simulated: true });
  assert.equal((await query("select id from emergency_requests")).length, 0);
  globalThis.actor = { permissions: ["emergency.view", "emergency.settings"] };
  assert.equal((await submit({ ...dummy, name: "Other" })).status, 403);
  const response = await submit(normal);
  assert.equal(response.status, 201);
  const receipt = await response.json();
  assert.equal(receipt.success, true);
  assert.match(receipt.referenceNumber, /^EMG-[A-F0-9]{32}$/);
  assert.equal((await one("select reference_number from emergency_requests where idempotency_key=$1", [normal.key])).reference_number, receipt.referenceNumber);
  assert.equal(tasks.length, 0);
  assert.equal((await submit(dummy)).status, 201);
  assert.equal((await submit(dummy)).status, 201);
  assert.equal(sends, 0);
  assert.equal(tasks.length, 2);
  for (const task of tasks) await task();
  assert.equal(sends, 1);
  const jobs = () =>
    query("select * from whatsapp_outbox where event_type='emergency.alert'");
  const rows = await jobs();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "accepted");
  const { POST: webhook } =
    await import("../src/app/api/whatsapp/webhook/route.ts");
  const raw = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "456",
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "123" },
              statuses: [{ id: "wamid.fixture", status: "delivered" }],
            },
          },
        ],
      },
    ],
  });
  const callback = (secret, payload = raw) =>
    webhook(
      new Request("http://localhost", {
        method: "POST",
        body: payload,
        headers: {
          "content-length": String(Buffer.byteLength(payload)),
          "x-hub-signature-256":
            "sha256=" +
            createHmac("sha256", secret).update(payload).digest("hex"),
        },
      }),
    );
  assert.equal((await callback("wrong")).status, 403);
  assert.equal((await callback("fixture")).status, 200);
  assert.equal((await jobs())[0].status, "delivered");
  const admin = await import("../src/app/api/admin/whatsapp/[action]/route.ts");
  const editor = (body) => {
    const serialized = JSON.stringify(body);
    const method = body ? "POST" : "GET";
    return admin[method](
      new Request("http://localhost:3000/api/admin/whatsapp/wording", {
        method,
        body: serialized,
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(serialized || "")),
        },
      }),
      { params: Promise.resolve({ action: "wording" }) },
    );
  };
  assert.equal((await editor({ wording: "Unauthorized" })).status, 403);
  globalThis.actor.permissions.push("roles.manage", "labs.view", "labs.update");
  assert.equal((await (await editor()).json()).wording, defaultEmergencyText);
  assert.equal((await editor({ wording: "{patient_phone}" })).status, 400);
  assert.equal((await editor({ wording: "Test", to: "invalid" })).status, 400);
  const wording = "Alert {booking_reference} — {status}";
  assert.equal((await editor({ wording })).status, 200);
  assert.equal((await (await editor()).json()).wording, wording);
  globalThis.fetch = async () =>
    Response.json({ messages: [{ id: "wamid.expired" }] });
  assert.equal(
    (await submit({ ...dummy, key: crypto.randomUUID() })).status,
    201,
  );
  await tasks.at(-1)();
  const expired = JSON.parse(raw);
  expired.entry[0].changes[0].value.statuses = [
    { id: "wamid.expired", status: "failed", errors: [{ code: 131047 }] },
  ];
  assert.equal(
    (await callback("fixture", JSON.stringify(expired))).status,
    200,
  );
  assert.equal(
    (await jobs()).find((j) => j.provider_message_id === "wamid.expired")
      .error_code,
    "WINDOW_CLOSED",
  );
  let sentBody = "";
  globalThis.fetch = async (url, init) => {
    sentBody = JSON.parse(init.body).text.body;
    return Response.json({ error: { code: 131047 } }, { status: 400 });
  };
  const nextBooking = await submit({ ...dummy, key: crypto.randomUUID() });
  await tasks.at(-1)();
  assert.equal(
    sentBody,
    "Alert " +
      (await nextBooking.json()).referenceNumber +
      " — Awaiting acknowledgement",
  );
  assert.equal(
    (await jobs()).filter((j) => j.error_code === "WINDOW_CLOSED").length,
    2,
  );
  assert.equal(
    (await submit({ ...dummy, key: crypto.randomUUID() })).status,
    201,
  );
  globalThis.fetch = async () =>
    Response.json({ error: { code: 190 } }, { status: 401 });
  await tasks.at(-1)();
  const failed = (await jobs()).find((j) => j.error_code === "TOKEN_INVALID");
  assert.equal(failed.error_code, "TOKEN_INVALID");
  await manage("retry", {
    id: failed.id,
    mode: "test",
    verified: sample.phone,
  });
  await manage("edit", {
    ...sample,
    id,
    revision: 1,
    enabled: false,
    consent: false,
  });
  await tasks.at(-1)();
  assert.equal(
    (await jobs()).find((j) => j.id === failed.id).error_code,
    "INELIGIBLE",
  );
  await manage("delete", { id, revision: 2 });
  assert.equal(
    (await one("select count(*)::int n from emergency_alert_audit")).n,
    6,
  );
  const replacement = await manage("add", sample);
  const testParams = {
    id: replacement,
    revision: 1,
    mode: "test",
    key: crypto.randomUUID(),
  };
  await assert.rejects(
    manage("test", { ...testParams, verified: "15555550124" }),
    { code: "PT403" },
  );
  const testJob = await manage("test", {
    ...testParams,
    verified: sample.phone,
  });
  assert.equal(
    (await one("select status from whatsapp_outbox where id=$1", [testJob]))
      .status,
    "pending",
  );
  await assert.rejects(
    manage("test", { ...testParams, verified: sample.phone }),
    { code: "PT429" },
  );
  const production = await one(
    "select emergency_submit_alert($1,'Fixture',30,'9000000001','Synthetic','production',null,'desk_notice') result",
    [crypto.randomUUID()],
  );
  const recipients = await query(
    "select contact_id from whatsapp_outbox where source_id=$1 and status='pending'",
    [production.result.source],
  );
  assert.equal(recipients.length, 2);
  assert(recipients.some((r) => r.contact_id === replacement));
  await db.exec(
    "alter table whatsapp_outbox add constraint simulate_failure check(event_type <> 'emergency.alert') not valid",
  );
  const saved = await submit({ ...dummy, key: crypto.randomUUID() });
  assert.equal(saved.status, 201);
  assert.match((await saved.json()).referenceNumber, /^EMG-/);
  console.log(
    "Emergency intake, access, consent, duplicate prevention, automatic dispatch, webhook, failure, retry and revocation passed",
  );
} finally {
  await db.close();
}
