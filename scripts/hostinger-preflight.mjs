// Run as the app user with host-injected environment variables. No .env loading.
import { link, mkdtemp, realpath, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { createPool } from "../src/lib/connection.mjs";

const env = process.env;
let stage = "configuration";
function check(condition) {
  if (!condition) throw new Error();
}
try {
  const canonical = "https://www.fatmahospitalpurnea.com";
  const staging = process.argv.includes("--staging");
  check(env.NODE_ENV === "production" && env.NODE_TLS_REJECT_UNAUTHORIZED !== "0");
  if (staging) {
    const url = new URL(env.SITE_URL);
    check(url.protocol === "https:" && url.origin === env.SITE_URL &&
      !["www.fatmahospitalpurnea.com", "fatmahospitalpurnea.com"].includes(url.hostname));
    check(env.SITE_URL === env.STAGING_EXPECTED_ORIGIN && env.NEXT_PUBLIC_SUPABASE_URL === env.STAGING_EXPECTED_SUPABASE_URL);
    // Independent deny-list for the live project, without using any live credentials.
    const live = new URL(env.STAGING_FORBIDDEN_SUPABASE_URL);
    check(live.protocol === "https:" && /^[a-z0-9-]+\.supabase\.co$/.test(live.hostname) &&
      live.hostname !== new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname);
    check(env.WHATSAPP_ENABLED === "false" && env.WHATSAPP_AUTO_SEND === "false" &&
      env.WHATSAPP_TEST_MODE === "false" && env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND === "false" &&
      env.WHATSAPP_PROVIDER === "click-to-chat" && !env.WHATSAPP_ACCESS_TOKEN && !env.META_ACCESS_TOKEN &&
      !env.META_APP_SECRET && !env.META_WEBHOOK_VERIFY_TOKEN && !env.SUPABASE_SEND_SMS_HOOK_SECRET);
  } else check(env.SITE_URL === canonical);
  check(env.HMS_DATABASE === "supabase" && (!env.HMS_REQUEST_MODE || env.HMS_REQUEST_MODE === "supabase"));
  check(env.HMS_MEDIA_STORAGE === "supabase");
  check(!env.HMS_DIR && !env.HMS_ISOLATED_TEST && !env.FATMA_LOCAL_REVIEW && !env.HMS_APPROVED_DEV_PROJECT);
  check(env.ENABLE_LOCAL_OTP_DEMO !== "true" && env.WHATSAPP_EMERGENCY_TEST_AUTO_SEND !== "true");
  check(["click-to-chat", "meta-cloud"].includes(env.WHATSAPP_PROVIDER) && env.WHATSAPP_TEST_MODE !== "true");
  check(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_SERVICE_ROLE_KEY &&
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY !== env.SUPABASE_SERVICE_ROLE_KEY);
  const api = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
  const db = new URL(env.SUPABASE_DB_URL);
  check(api.origin === env.NEXT_PUBLIC_SUPABASE_URL && api.protocol === "https:" && /^[a-z0-9-]+\.supabase\.co$/.test(api.hostname));
  check(["postgres:", "postgresql:"].includes(db.protocol) && db.password &&
    (!db.port || db.port === "5432") && db.pathname === "/postgres" &&
    (db.hostname === "db." + api.hostname ||
      (db.hostname.endsWith(".pooler.supabase.com") && db.username.endsWith("." + api.hostname.split(".")[0]))));

  check(db.username === (db.hostname === "db." + api.hostname ? "fh_runtime" : "fh_runtime." + api.hostname.split(".")[0]));
  stage = "portrait storage and Sharp";
  const dir = await realpath(env.DOCTOR_IMAGES_DIR);
  const root = await realpath(process.cwd());
  check(dir === env.DOCTOR_IMAGES_DIR && dir !== "/" && dir !== root && !dir.startsWith(root + path.sep));
  check(((await stat(dir)).mode & 0o077) === 0);
  const { default: sharp } = await import("sharp");
  const probe = await mkdtemp(path.join(dir, ".probe-"));
  try {
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: "black" } }).webp().toBuffer();
    await writeFile(path.join(probe, "temp"), bytes, { flag: "wx", mode: 0o600 });
    await link(path.join(probe, "temp"), path.join(probe, "final"));
    check((await sharp(path.join(probe, "final")).metadata()).format === "webp");
  } finally {
    await rm(probe, { recursive: true, force: true });
  }
  console.log("Storage probe passed", process.platform, process.arch, process.version);
  if (process.argv.includes("--database")) {
    stage = "verified PostgreSQL connection and private schema";
    const pool = createPool();
    try {
      const { rows } = await pool.query(`
        SELECT current_user = 'fh_runtime' AND session_user = current_user
          AND rolcanlogin AND rolconnlimit = 8
          AND NOT (rolinherit OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
          AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid)
          AND NOT has_database_privilege(current_database(),'CREATE')
          AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname !~ '^pg_(toast_)?temp_'
            AND has_schema_privilege(oid,'CREATE'))
          AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='hms'::regnamespace
            AND CASE WHEN relkind='S' THEN has_sequence_privilege(oid,'USAGE,SELECT,UPDATE') ELSE false END)
          AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='hms'::regnamespace
            AND CASE WHEN relkind IN ('r','p') THEN NOT row_security_active(oid) ELSE false END)
          AND NOT has_table_privilege('public.patient_bookings','SELECT,INSERT,UPDATE,DELETE')
          AND NOT has_column_privilege('hms.records','file','UPDATE')
          AND NOT has_column_privilege('hms.revisions','content','UPDATE')
          AND NOT has_table_privilege('hms.audit','UPDATE,DELETE,TRUNCATE')
          AND has_column_privilege('hms.revisions','live','UPDATE')
          AND has_column_privilege('hms.revisions','content','INSERT')
          AND has_table_privilege('hms.sessions','INSERT')
          AND has_table_privilege('hms.sessions','DELETE')
          AND NOT has_table_privilege('hms.records','DELETE,TRUNCATE')
          AND NOT has_table_privilege('hms.doctor_registration','SELECT')
          AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='hms'::regnamespace AND relowner=r.oid)
          AND has_schema_privilege(current_user,'hms','USAGE')
          AND NOT has_schema_privilege('anon','hms','USAGE')
          AND NOT has_schema_privilege('authenticated','hms','USAGE')
          AND has_table_privilege(current_user,'hms.revisions','SELECT')
          AND has_table_privilege(current_user,'hms.records','SELECT')
          AND has_table_privilege(current_user,'hms.media','SELECT')
          AND has_table_privilege(current_user,'hms.users','SELECT') AS ok FROM pg_roles r WHERE rolname=current_user`);
      check(rows[0]?.ok);
      console.log("Verified TLS connection and schema privilege checks passed");
    } finally {
      await pool.end();
    }
  } else console.log("Database skipped. Use --database for read-only verification.");
} catch {
  console.error("Preflight failed at " + stage + ".");
  process.exitCode = 1;
}
