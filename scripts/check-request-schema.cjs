/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node CommonJS test */
// Optional disposable database check. Supply @electric-sql/pglite via NODE_PATH.
const { PGlite } = require("@electric-sql/pglite");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
async function main() {
  const db = new PGlite();
  try {
    const schema = readFileSync("supabase/admin_schema.sql", "utf8").replace(
      "create extension if not exists pgcrypto;",
      "",
    );
    await db.exec("create role anon;create role authenticated;create role service_role bypassrls;" + schema);
    await db.exec(`insert into departments(id,slug,name) values('dept','dept','Test');
insert into doctors(id,slug,department_id,full_name,qualifications,specialty_label) values('doc','doc','dept','Fixture','','');
insert into patient_bookings(booking_ref,patient_name,patient_phone,department_id,doctor_id,preferred_date,preferred_slot,booking_source,status)
values ('old','Synthetic','9000000000','dept','doc','2020-01-01','Legacy','website','pending');`);
    const migration = readFileSync("supabase/20261221_requests.sql", "utf8");
    await db.exec(migration);
    await db.exec(migration);
    const wa=readFileSync("supabase/20261221_whatsapp.sql","utf8");
    await db.exec(wa);await db.exec(wa);
    await db.exec("set role anon");
    await assert.rejects(db.query("select * from communication_history"),/permission denied/);
    await assert.rejects(db.query("select * from patient_bookings"), /permission denied/);
    await assert.rejects(db.query("select * from lab_report_requests"), /permission denied/);
    await db.exec("reset role;set role service_role");
    const lab = `insert into lab_report_requests(booking_ref,submission_id,patient_name,patient_phone,test_date,service_id,service_name,preferred_language,consent_at) values('lab','11111111-1111-4111-8111-111111111111','Synthetic','9000000000',current_date,'other','Other','hi',now())`;
    await db.exec(lab);
    await assert.rejects(db.exec(lab.replace("'lab'", "'lab2'")), /duplicate key/);
    await assert.rejects(db.exec("update lab_report_requests set status='delivered'"), /check constraint/);
    await db.exec(`update lab_report_requests set status='under_verification',changed_by='staff';
update lab_report_requests set status='ready',verified_by='staff',verified_at=now(),changed_by='staff';
update lab_report_requests set status='delivered',delivered_at=now(),changed_by='staff';
insert into patient_bookings(booking_ref,patient_name,patient_phone,booking_source,status,patient_notes) values('context','Synthetic','9000000000','website','pending','परीक्षण');
update patient_bookings set status='confirmed',confirmed_date='2030-01-01',confirmed_slot='11:30',changed_by='staff' where booking_ref='old';`);
    await assert.rejects(
      db.exec(
        "update patient_bookings set doctor_id='doc',status='confirmed',confirmed_date='2030-01-01',confirmed_slot='11:30' where booking_ref='context'",
      ),
      /Schedule conflict/,
    );
    const saved = (await db.query("select * from patient_bookings order by booking_ref")).rows;
    assert.equal(saved[0].preferred_date, null);
    assert.equal(saved[0].patient_notes, "परीक्षण");
    assert.equal(saved[1].preferred_slot, "Legacy");
    assert.equal(saved[1].patient_notes, "");
    assert.equal(saved[1].updated_revision, 1);
    assert.equal((await db.query("select * from activity_logs")).rows.length, 6);
    await db.exec("insert into diagnostic_visibility values('test:sugar',false,gen_random_uuid())");
    assert.equal((await db.query("select action from activity_logs where target_table='diagnostic_visibility'")).rows[0].action,"diagnostic.visibility");
    await db.exec(`insert into roles(slug,name) values ('demo','Demo');
    insert into staff_users(role_id,staff_code,full_name,email,phone,designation)
    select id,'TEST-WA','Synthetic','test@example.invalid','9000000000','Test' from roles limit 1;
    insert into communication_history(booking_id,recipient_ref,template,language,provider,initiated_by,request_revision)
    select b.id,b.booking_ref,'general','hi','click-to-chat',s.id,b.updated_revision from patient_bookings b cross join staff_users s where b.booking_ref='old';
    update communication_history set status='opened',updated_at=now();`);
    assert.equal((await db.query("select status from communication_history")).rows[0].status,"opened");
    await assert.rejects(db.exec("update communication_history set status='delivered'"), /check constraint/);
    await assert.rejects(db.exec("update communication_history set recipient_ref='changed'"), /permission denied/);
    const repeat="insert into patient_bookings(booking_ref,submission_id,patient_name,patient_phone,booking_source,status) select gen_random_uuid()::text,gen_random_uuid(),'Synthetic','9000000000','website','pending'";
    for(let i=0;i<5;i++)await db.exec(repeat);
    await assert.rejects(db.exec(repeat),/Too many requests/);
    console.log(
      "PostgreSQL migration, repeat application, grants, legacy data, duplicate, delivery, scheduling and audit checks passed.",
    );
  } finally {
    await db.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
