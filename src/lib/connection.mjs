import { Pool } from "pg";

export function createPool() {
  const connectionString = process.env.SUPABASE_DB_URL;
  if (!connectionString) throw new Error("Set SUPABASE_DB_URL in .env.local.");
  let url;
  try {
    url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error();
  } catch {
    // URL parser errors may include the connection string.
    throw new Error("Invalid PostgreSQL configuration.");
  }
  if (process.env.HMS_APPROVED_DEV_PROJECT) {
    const project = new URL(process.env.HMS_APPROVED_DEV_PROJECT).hostname.split(".")[0];
    const matches = url.hostname === "db." + project + ".supabase.co" ||
      (url.hostname.endsWith(".pooler.supabase.com") && url.username.endsWith("." + project));
    if (!matches || process.env.NEXT_PUBLIC_SUPABASE_URL !== process.env.HMS_APPROVED_DEV_PROJECT)
      throw new Error("Development database does not match the approved project.");
  }
  // Keep certificate verification independent of URL parameters.
  url.search = "";
  const pool = new Pool({
    connectionString: url.toString(),
    max: process.env.NETLIFY || process.env.SITE_ID ? 1 : 4,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
    ssl: {
      rejectUnauthorized: true,
      ca: process.env.SUPABASE_DB_CA?.replaceAll("\\n", "\n"),
    },
  });
  pool.on("error", (e) => console.error("Database connection closed", e.code));
  return pool;
}
