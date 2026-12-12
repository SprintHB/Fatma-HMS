import env from "@next/env";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createPool } from "../src/lib/connection.mjs";

env.loadEnvConfig(process.cwd());
const pool = createPool();
try {
  const client = await pool.connect();
  try {
    await client.query(
      readFileSync(new URL("../supabase/hms.sql", import.meta.url), "utf8"),
    );
    console.log("PostgreSQL schema ready.");
    if (process.argv.includes("--import-sqlite")) {
      const { DatabaseSync } = await import("node:sqlite");
      const source = new DatabaseSync(
        join(process.env.HMS_DIR || ".hms", "hospital.sqlite"),
        { readOnly: true },
      );
      try {
        source.exec("BEGIN");
        await client.query("BEGIN");
        // Sessions and login counters deliberately do not transfer.
        const tables = [
          "settings",
          "bootstrap",
          "roles",
          "users",
          "audit",
          "revisions",
          "media",
          "records",
        ];
        await client.query(
          "LOCK TABLE " +
            tables.map((t) => "hms." + t).join(",") +
            " IN ACCESS EXCLUSIVE MODE",
        );
        for (const table of tables) {
          if (
            (await client.query("SELECT 1 FROM hms." + table + " LIMIT 1"))
              .rowCount
          )
            throw new Error("Import requires an empty destination.");
          if (
            !source
              .prepare(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
              )
              .get(table)
          )
            continue;
          let count = 0;
          for (const row of source
            .prepare("SELECT * FROM " + table)
            .iterate()) {
            const values = Object.values(row);
            await client.query(
              "INSERT INTO hms." +
                table +
                " VALUES(" +
                values.map((_, i) => "$" + (i + 1)).join(",") +
                ")",
              values,
            );
            count++;
          }
          console.log(table, count);
        }
        await client.query(
          "SELECT setval(pg_get_serial_sequence('hms.revisions','id'),COALESCE(MAX(id),0)+1,false) FROM hms.revisions",
        );
        await client.query("COMMIT");
        console.log("Import committed. Sign in again after switching.");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        source.close();
      }
    }
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
