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
 INSERT OR IGNORE INTO users SELECT 'admin','System Administrator',hash,'root','',1 FROM bootstrap;
`);

  return db;
}
type State = { local?: ReturnType<typeof openLocal>; pool?: Pool };
const globalDb = globalThis as typeof globalThis & { hmsDatabase?: State };
const state = (globalDb.hmsDatabase ??= {});
const postgres = process.env.HMS_DATABASE === "supabase";
if (
  process.env.HMS_DATABASE &&
  !postgres &&
  process.env.HMS_DATABASE !== "sqlite"
)
  throw new Error("Unknown HMS_DATABASE");
// Netlify Functions expose SITE_ID and SITE_NAME at runtime. NETLIFY alone
// is a build flag. A function cannot host a persistent SQLite database.
const netlifyFunction =
  process.env.NETLIFY_DEV !== "true" &&
  (process.env.NETLIFY === "true" ||
    Boolean(process.env.SITE_ID && process.env.SITE_NAME));

export const publicOnly =
  netlifyFunction && (!postgres || !process.env.SUPABASE_DB_URL);
if (publicOnly) {
  console.warn(
    "Serving the bundled hospital catalog. Set HMS_DATABASE=supabase and SUPABASE_DB_URL for Netlify Functions to enable persistent HMS services.",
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
