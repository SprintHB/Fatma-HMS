import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

export async function emergencyFixture(actor) {
  const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");
  const db = new PGlite();
  const sql = (file) => readFileSync("supabase/" + file, "utf8");
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create publication supabase_realtime;
    create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid',true)::uuid $$;
    ` + sql("admin_schema.sql").replace("create extension if not exists pgcrypto;", ""),
  );
  for (const file of [
    "20261221_requests.sql",
    "20261221_whatsapp.sql",
    "20261222_emergency.sql",
    "20261222_emergency.sql",
  ])
    await db.exec(sql(file));
  const role = crypto.randomUUID();
  await db.query("insert into roles(id,slug,name) values ($1,'test-desk','Test desk')", [role]);
  await db.query("insert into role_permissions select $1,id from permissions where code like 'emergency.%'", [
    role,
  ]);
  await db.query(
    "insert into staff_users(id,auth_user_id,role_id,staff_code,full_name,email,phone,designation) values($1,$1,$2,'desk','Fixture Desk','fixture@example.invalid','','Desk')",
    [actor, role],
  );
  const rpc = async (name, b) => {
    const args = {
      emergency_submit: [b.k, b.n, b.a, b.m, b.d],
      emergency_alert_manage: [b.actor, b.op, JSON.stringify(b.p)],
      emergency_desk: [b.actor, JSON.stringify(b.params)],
      emergency_change: [b.actor, b.request_id, b.expected, b.operation, b.assignee, b.note],
    }[name];
    if (!Array.isArray(args)) throw Error("Invalid RPC");
    const query = "select public." + name + "(" + args.map((_, i) => "$" + (i + 1)).join(",") + ") as result";
    return (await db.query(query, args)).rows[0].result;
  };
  return { db, rpc };
}

export async function checkEmergency() {
  const actor = crypto.randomUUID();
  const { db, rpc } = await emergencyFixture(actor);
  const submit = { k: crypto.randomUUID(), n: "परीक्षण", a: 0, m: "9000000000", d: "line one\nपरीक्षण" };
  const desk = (params) => rpc("emergency_desk", { actor, params });
  try {
    assert.deepEqual(
      (await db.query("select tablename from pg_publication_tables where pubname='supabase_realtime'")).rows,
      [{ tablename: "emergency_signal" }],
    );
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(db.query("select * from emergency_requests"), /permission denied/);
      await assert.rejects(db.query("update emergency_requests set status='resolved'"), /permission denied/);
      await assert.rejects(rpc("emergency_submit", submit), /permission denied/);
      if (role === "authenticated") {
        assert.equal((await db.query("select * from emergency_signal")).rows.length, 0);
        await db.query("select set_config('test.uid',$1,false)", [actor]);
        assert.equal((await db.query("select * from emergency_signal")).rows.length, 1);
      }
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    for (const patch of [
      { a: -1 },
      { a: 121 },
      { m: "123" },
      { d: "  " },
      { n: " " },
      { d: "x".repeat(1001) },
    ])
      await assert.rejects(rpc("emergency_submit", { ...submit, ...patch }), /check constraint/);
    const ref = await rpc("emergency_submit", submit);
    assert.match(ref, /^EMG-[A-F0-9]{32}$/);
    assert.equal(await rpc("emergency_submit", submit), ref);
    await assert.rejects(rpc("emergency_submit", { ...submit, a: 1 }), /Conflicting/);
    const list = await desk({ action: "list", search: "परीक्षण", page: 0 });
    assert.equal(list.total, 1);
    const id = list.items[0].id;
    const change = (expected, operation, note = "", assignee = null) =>
      rpc("emergency_change", { actor, request_id: id, expected, operation, note, assignee });
    await assert.rejects(change(0, "arrived"));
    const results = await Promise.allSettled([change(0, "acknowledged"), change(0, "acknowledged")]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    await assert.rejects(change(1, "assign", "", crypto.randomUUID()));
    await change(1, "assign", "", actor);
    await change(2, "contact_attempted");
    await change(3, "contacted");
    await change(4, "awaiting_arrival");
    await change(5, "arrived");
    await assert.rejects(change(6, "resolved"));
    await change(6, "resolved", "Complete");
    await assert.rejects(change(7, "contacted"));
    assert.equal((await desk({ action: "review", id })).logs.length, 8);
    assert.equal((await desk({ action: "summary" })).resolved, 1);
    assert.notEqual(await rpc("emergency_submit", { ...submit, k: crypto.randomUUID() }), ref);
    const fresh = await desk({
      action: "list",
      status: "new",
      search: "9000000000",
      from: "2020-01-01",
      to: "2100-01-01",
      page: 0,
    });
    assert.equal(fresh.total, 1);
    const cancel = (expected, operation, note) =>
      rpc("emergency_change", {
        actor,
        request_id: fresh.items[0].id,
        expected,
        operation,
        note,
        assignee: null,
      });
    await cancel(0, "acknowledged", "");
    await assert.rejects(cancel(1, "cancelled", " "));
    await cancel(1, "cancelled", "Fixture duplicate");
    assert.equal((await desk({ action: "list", assigned: actor, page: 0 })).total, 1);
    await assert.rejects(db.exec("delete from emergency_activity_logs"), /permission denied/);
    await db.exec("reset role");
    assert.equal(
      (await db.query("select count(*)::int n from emergency_notification_outbox where status='disabled'"))
        .rows[0].n,
      2,
    );
    console.log(
      "Emergency migration, grants, RLS signal, retries, constraints, revisions, transitions, audit and disabled outbox passed",
    );
  } finally {
    await db.close();
  }
}
