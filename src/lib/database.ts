import { isolatedFixture } from "./localReview";
import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { AsyncLocalStorage } from "node:async_hooks";
import type { PoolClient, Pool } from "pg";
import { createPool } from "./connection.mjs";

function openLocal() {
  const dir = process.env.HMS_DIR || ".hms";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const sqlite = process.getBuiltinModule(
    "node:sqlite",
  ) as typeof import("node:sqlite");
  const db = new sqlite.DatabaseSync(join(dir, "hospital.sqlite"));
  db.exec(`
 PRAGMA busy_timeout=5000;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS bootstrap(id INTEGER PRIMARY KEY CHECK(id=1),hash TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS roles(id TEXT PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,grants TEXT);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,hash TEXT,role TEXT,dept TEXT,enabled INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,count INTEGER,until INTEGER);
 CREATE TABLE IF NOT EXISTS audit(actor TEXT,action TEXT,subject TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS revisions(id INTEGER PRIMARY KEY,section TEXT,content TEXT,author TEXT,at INTEGER,live INTEGER);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,name TEXT,mime TEXT,body BLOB);
 CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,kind TEXT,patient TEXT,dept TEXT,owner TEXT,assigned TEXT,detail TEXT,status TEXT,at INTEGER,file BLOB);
 CREATE TABLE IF NOT EXISTS roles(id TEXT PRIMARY KEY,slug TEXT UNIQUE,name TEXT,description TEXT,is_system INTEGER,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS permissions(id TEXT PRIMARY KEY,code TEXT UNIQUE,module TEXT,description TEXT);
 CREATE TABLE IF NOT EXISTS role_permissions(role_id TEXT,permission_id TEXT,PRIMARY KEY(role_id,permission_id));
 CREATE TABLE IF NOT EXISTS staff_users(id TEXT PRIMARY KEY,auth_user_id TEXT,role_id TEXT,staff_code TEXT UNIQUE,full_name TEXT,email TEXT,phone TEXT,designation TEXT,is_active INTEGER,last_login_at TEXT,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS activity_logs(id TEXT PRIMARY KEY,actor_id TEXT,module TEXT,action TEXT,target_table TEXT,target_id TEXT,metadata TEXT,created_at TEXT);
 CREATE TABLE IF NOT EXISTS departments(id TEXT PRIMARY KEY,slug TEXT UNIQUE,name TEXT,is_bookable INTEGER,is_active INTEGER,display_order INTEGER,created_at TEXT);
 CREATE TABLE IF NOT EXISTS doctors(id TEXT PRIMARY KEY,slug TEXT UNIQUE,department_id TEXT,full_name TEXT,qualifications TEXT,specialty_label TEXT,role_badge TEXT,opd_schedule TEXT,portrait_url TEXT,online_booking_enabled INTEGER,is_active INTEGER,display_order INTEGER,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS patient_bookings(id TEXT PRIMARY KEY,booking_ref TEXT UNIQUE,patient_name TEXT,patient_phone TEXT,patient_email TEXT,patient_age INTEGER,patient_gender TEXT,department_id TEXT,doctor_id TEXT,preferred_date TEXT,preferred_slot TEXT,confirmed_date TEXT,confirmed_slot TEXT,booking_source TEXT,status TEXT,patient_notes TEXT,staff_remarks TEXT,dpdp_consent INTEGER,consent_at TEXT,created_by_staff_id TEXT,confirmed_by_staff_id TEXT,confirmed_at TEXT,created_at TEXT,updated_at TEXT,updated_revision INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS enquiry_messages(id TEXT PRIMARY KEY,reference_code TEXT UNIQUE,enquiry_type TEXT,sender_name TEXT,sender_phone TEXT,sender_email TEXT,preferred_callback_time TEXT,department_id TEXT,message TEXT,dpdp_consent INTEGER,status TEXT,assigned_to_staff_id TEXT,internal_notes TEXT,resolved_at TEXT,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS career_openings(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,category TEXT,department_name TEXT,qualification TEXT,experience_range TEXT,shift_type TEXT,location TEXT,summary TEXT,responsibilities TEXT,status TEXT,application_deadline TEXT,created_by_staff_id TEXT,published_at TEXT,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS career_applications(id TEXT PRIMARY KEY,application_ref TEXT UNIQUE,opening_id TEXT,is_talent_pool INTEGER,applicant_name TEXT,applicant_phone TEXT,applicant_email TEXT,current_role TEXT,experience_years INTEGER,resume_url TEXT,cover_note TEXT,status TEXT,reviewed_by_staff_id TEXT,hr_notes TEXT,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,event_type TEXT,summary TEXT,description TEXT,banner_image_url TEXT,venue TEXT,starts_at TEXT,ends_at TEXT,is_featured INTEGER,status TEXT,created_by_staff_id TEXT,published_at TEXT,created_at TEXT,updated_at TEXT);
 CREATE TABLE IF NOT EXISTS blogs(id TEXT PRIMARY KEY,slug TEXT UNIQUE,title TEXT,category TEXT,summary TEXT,read_time TEXT,cover_image_url TEXT,author_doctor_id TEXT,key_takeaways TEXT,content_sections TEXT,status TEXT,created_by_staff_id TEXT,updated_by_staff_id TEXT,published_at TEXT,created_at TEXT,updated_at TEXT);
 CREATE INDEX IF NOT EXISTS idx_patient_bookings_status ON patient_bookings(status);
 CREATE INDEX IF NOT EXISTS idx_patient_bookings_date ON patient_bookings(preferred_date);
 CREATE INDEX IF NOT EXISTS idx_enquiry_status ON enquiry_messages(status);
 CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
 CREATE INDEX IF NOT EXISTS idx_career_status ON career_openings(status);
 CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
 CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
 INSERT OR IGNORE INTO users SELECT 'admin','System Administrator',hash,'root','',1 FROM bootstrap;
`);

  return db;
}
type State = { local?: ReturnType<typeof openLocal>; pool?: Pool };
const globalDb = globalThis as typeof globalThis & { hmsDatabase?: State };
const state = (globalDb.hmsDatabase ??= {});
export const postgres = !isolatedFixture;
if (postgres && process.env.HMS_DATABASE && process.env.HMS_DATABASE !== "supabase")
  throw new Error("SQLite is restricted to disposable automated tests.");
// Netlify Functions expose SITE_ID and SITE_NAME at runtime. NETLIFY alone
// is a build flag. A function cannot host a persistent SQLite database.
const netlifyFunction =
  process.env.NETLIFY_DEV !== "true" &&
  (process.env.NETLIFY === "true" ||
    Boolean(process.env.SITE_ID && process.env.SITE_NAME));

export const publicOnly =
  (postgres && !process.env.SUPABASE_DB_URL) || (netlifyFunction && !postgres);
if (publicOnly) {
  console.warn(
    "Private HMS services need SUPABASE_DB_URL. Public Supabase APIs remain available.",
  );
}

const local = () => {
  if (netlifyFunction)
    throw new Error("SQLite is not supported on Netlify Functions");
  return (state.local ??= openLocal());
};
const pool = () => (state.pool ??= createPool());
const context = new AsyncLocalStorage<PoolClient>();
type Param = string | number | Uint8Array | null;
async function query(sql: string, args: Param[], read: boolean) {
  if (!postgres) {
    const stmt = local().prepare(sql.replaceAll("hms.", ""));
    if (read) return { rows: stmt.all(...args), changes: 0 };
    return { rows: [], changes: Number(stmt.run(...args).changes) };
  }
  let index = 0;
  const result = await (context.getStore() ?? pool()).query(
    sql.replace(/\?/g, () => "$" + ++index),
    args,
  );
  for (const row of result.rows) {
    for (const key of ["live", "at", "expires", "until"])
      if (typeof row[key] === "string") row[key] = Number(row[key]);
  }
  return { rows: result.rows, changes: result.rowCount ?? 0 };
}
export async function rows<T>(sql: string, ...args: Param[]): Promise<T[]> {
  return (await query(sql, args, true)).rows as T[];
}
export const db = {
  exec: (sql: string) => query(sql, [], false),
  prepare(sql: string) {
    return {
      get: async (...args: Param[]) => (await rows(sql, ...args))[0],
      run: (...args: Param[]) => query(sql, args, false),
    };
  },
};
export async function transaction<T>(fn: () => Promise<T>) {
  if (!postgres) {
    const connection = local();
    connection.exec("BEGIN IMMEDIATE");
    try {
      const result = await fn();
      connection.exec("COMMIT");
      return result;
    } catch (error) {
      connection.exec("ROLLBACK");
      throw error;
    }
  }
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    // Serialize account, grant and login changes across app instances.
    await client.query("SELECT pg_advisory_xact_lock(5720318)");
    const result = await context.run(client, fn);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
