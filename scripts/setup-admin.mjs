import env from "@next/env";
import { createPool } from "../src/lib/connection.mjs";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

env.loadEnvConfig(process.cwd());
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = salt + ":" + scryptSync(password, salt, 64).toString("hex");
let created;
if (process.env.HMS_DATABASE === "supabase") {
  const pool = createPool();
  try {
    created = (
      await pool.query(
        "INSERT INTO hms.bootstrap VALUES (1,$1) ON CONFLICT DO NOTHING",
        [hash],
      )
    ).rowCount;
  } finally {
    await pool.end();
  }
} else {
  if (process.env.HMS_DATABASE && process.env.HMS_DATABASE !== "sqlite")
    throw new Error("Unknown HMS_DATABASE");
  const dir = process.env.HMS_DIR || ".hms";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "hospital.sqlite"));
  db.exec(
    "CREATE TABLE IF NOT EXISTS bootstrap (id INTEGER PRIMARY KEY CHECK(id=1), hash TEXT NOT NULL)",
  );
  created = db
    .prepare("INSERT OR IGNORE INTO bootstrap VALUES(1,?)")
    .run(hash).changes;
  db.close();
}
if (!created) {
  console.error("Administrator already initialized. No credentials changed.");
  process.exitCode = 1;
} else {
  console.log("Open /admin with ID admin and password", password);
  console.log("Store this password securely. It will not be shown again.");
}
