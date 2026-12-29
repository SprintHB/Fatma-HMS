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
      emergency_submit: [b.k, b.n, b.a, b.m, b.d, b.p_patient_id],
      emergency_submit_alert: [
        b.k,
        b.n,
        b.a,
        b.m,
        b.d,
        b.p_patient_id,
        b.alert_kind,
        b.verified,
        b.template,
      ],
      emergency_submit_form_test: [b.k, b.n, b.a, b.m, b.d, b.p_patient_id, b.verified],
      emergency_alert_manage: [b.actor, b.op, JSON.stringify(b.p)],
      emergency_desk_list: [b.actor, JSON.stringify(b.params)],
      emergency_desk: [b.actor, JSON.stringify(b.params)],
      emergency_change: [b.actor, b.request_id, b.expected, b.operation, b.assignee, b.note],
    }[name];
    if (!Array.isArray(args)) throw Error("Invalid RPC");
    if (name.startsWith("emergency_submit") && b.p_patient_id) {
      await db.query(
        `insert into public.patients(id,full_name,phone,phone_normalized,age)
        values($1,$2,$3,public.normalize_indian_phone($3),$4) on conflict(id) do nothing`,
        [b.p_patient_id, b.n, b.m, b.a],
      );
    }
    const query = "select public." + name + "(" + args.map((_, i) => "$" + (i + 1)).join(",") + ") as result";
    return (await db.query(query, args)).rows[0].result;
  };
  return { db, rpc };
}

export async function installPatientRegistry(db) {
  for (const file of [
    "20261226_whatsapp_outbox",
    "20261227_emergency_alert_contacts",
    "20261228_emergency_text",
    "20261229_whatsapp_receipts",
    "20261230_whatsapp_events",
    "20261231_emergency_form_test",
  ])
    await db.exec(readFileSync("supabase/" + file + ".sql", "utf8"));
  await db.exec(`
    create sequence public.patient_uhid_seq;
    create table public.patients (
      id uuid primary key default gen_random_uuid(),
      uhid text not null unique default ('FH-PAT-' || lpad(nextval('public.patient_uhid_seq')::text, 6, '0')),
      full_name text not null,
      phone_normalized text not null,
      phone_display text not null,
      email text not null default '',
      age smallint,
      gender text not null default '',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );
    create index idx_patients_phone on public.patients(phone_normalized);
    create unique index idx_patients_phone_name on public.patients(phone_normalized, full_name);
    alter table public.patient_bookings
      add column patient_id uuid constraint patient_bookings_patient_id_fkey references public.patients(id);
    alter table public.lab_report_requests
      add column patient_id uuid constraint lab_report_requests_patient_id_fkey references public.patients(id);
    alter table public.enquiry_messages
      add column patient_id uuid constraint enquiry_messages_patient_id_fkey references public.patients(id);
    alter table public.emergency_requests add column patient_id uuid;
  `);
  const migration = readFileSync("supabase/20261231_patient_registry.sql", "utf8");
  await db.exec(migration);
  await db.exec(migration);
  const foreignKeys = await db.query(`
    select count(*)::int as count
    from pg_constraint
    where contype = 'f' and confrelid = 'public.patients'::regclass
      and conrelid in (
        'public.patient_bookings'::regclass,
        'public.lab_report_requests'::regclass,
        'public.enquiry_messages'::regclass,
        'public.emergency_requests'::regclass
      )
  `);
  assert.equal(foreignKeys.rows[0].count, 4);
  const generatedName = await db.query(`
    select is_generated from information_schema.columns
    where table_schema = 'public' and table_name = 'patients'
      and column_name = 'full_name_normalized'
  `);
  assert.equal(generatedName.rows[0].is_generated, "ALWAYS");
  await db.query(
    `insert into public.patients(full_name,phone,phone_display,phone_normalized)
    values('Fixture Parent','9000000000','9000000000','9000000000'),
      ('Fixture Child','9000000000','9000000000','9000000000')`,
  );
  const family = await db.query(
    "select count(*)::int as count from public.patients where phone_normalized='9000000000'",
  );
  assert.equal(family.rows[0].count, 2);
}

export async function checkEmergency() {
  const actor = crypto.randomUUID();
  const { db, rpc } = await emergencyFixture(actor);
  await installPatientRegistry(db);
  const patientId = crypto.randomUUID();
  const submit = {
    k: crypto.randomUUID(),
    n: "परीक्षण",
    a: 0,
    m: "9000000000",
    d: "line one\nपरीक्षण",
    p_patient_id: patientId,
  };
  await db.query(
    "insert into public.patients(id,full_name,phone,phone_normalized,age) values($1,$2,$3,$4,$5)",
    [patientId, submit.n, submit.m, "9000000000", submit.a],
  );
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
    const urgent = { ...submit, k: crypto.randomUUID(), d: "New urgent condition" };
    const firstUrgentReference = await rpc("emergency_submit", urgent);
    const firstUrgent = (
      await db.query("select id from emergency_requests where reference_number=$1", [firstUrgentReference])
    ).rows[0];
    const duplicateReference = await rpc("emergency_submit", { ...urgent, k: crypto.randomUUID() });
    const duplicate = (
      await db.query(
        "select id,is_possible_duplicate,duplicate_of_id from emergency_requests where reference_number=$1",
        [duplicateReference],
      )
    ).rows[0];
    assert.notEqual(duplicateReference, firstUrgentReference);
    assert.equal(duplicate.is_possible_duplicate, true);
    assert.equal(duplicate.duplicate_of_id, firstUrgent.id);
    console.log(
      "Emergency migration, grants, RLS signal, retries, constraints, revisions, transitions, audit and disabled outbox passed",
    );
  } finally {
    await db.close();
  }
}
