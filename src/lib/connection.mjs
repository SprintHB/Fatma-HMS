import { Pool } from "pg";

export function createPool() {
  const connectionString = process.env.SUPABASE_DB_URL;
  if (!connectionString) throw new Error("Set SUPABASE_DB_URL in .env.local.");
  const url = new URL(connectionString);
  // Keep certificate verification independent of URL parameters.
  for (const name of [...url.searchParams.keys()])
    if (name.startsWith("ssl")) url.searchParams.delete(name);
  const pool = new Pool({
    connectionString: url.toString(),
    max: 4,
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
