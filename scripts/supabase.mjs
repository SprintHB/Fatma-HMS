// Default to a read-only reconciliation. Schema changes are reviewed separately.
import env from "@next/env";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createPool } from "../src/lib/connection.mjs";

env.loadEnvConfig(process.cwd(), true);
const apply = process.argv.includes("--apply-reviewed-content");
const tables = {
  settings: ["key"],
  roles: ["id", "name", "grants"],
  revisions: ["id", "section", "content", "author", "at", "live"],
  media: ["id", "name", "mime", "body"],
  audit: ["actor", "action", "subject", "at"],
};
const normalize = (row) =>
  Object.values(row).map((value) =>
    value instanceof Uint8Array ? Buffer.from(value) : value,
  );
async function reconcile() {
  const source = new DatabaseSync(
    join(process.env.HMS_DIR || ".hms", "hospital.sqlite"),
    { readOnly: true },
  );
  source.exec("BEGIN");
  let pool, client;
  try {
    const data = Object.entries(tables).map(([name, columns]) => {
      const records = source
        .prepare("SELECT " + columns.join(",") + " FROM " + name)
        .all();
      console.log("Source", name, records.length);
      return { name, columns, records };
    });
    console.log(
      "Excluded operational records",
      source.prepare("SELECT count(*) AS n FROM records").get().n,
    );
    console.log("Excluded credentials, users, sessions and attempts.");
    if (!process.env.SUPABASE_DB_URL) {
      console.error(
        "Destination comparison blocked: SUPABASE_DB_URL is absent.",
      );
      process.exitCode = 2;
      return;
    }
    const url = new URL(process.env.SUPABASE_DB_URL);
    const project = new URL(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ).hostname.split(".")[0];
    const direct = url.hostname === "db." + project + ".supabase.co";
    const pooler =
      url.hostname.endsWith(".pooler.supabase.com") &&
      url.username.endsWith("." + project);
    if (!direct && !pooler) throw new Error("project");
    if (
      apply &&
      process.env.HMS_APPROVED_DEV_PROJECT !==
        process.env.NEXT_PUBLIC_SUPABASE_URL
    )
      throw new Error("approval");
    pool = createPool();
    client = await pool.connect();
    if (!client.connection.stream.authorized) throw new Error("tls");
    console.log(
      "Authenticated with verified TLS",
      pooler ? "pooler" : "direct",
      url.port || 5432,
    );
    await client.query(
      apply
        ? "BEGIN ISOLATION LEVEL SERIALIZABLE"
        : "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY",
    );
    await client.query("SET LOCAL statement_timeout='15s'");
    const { rows: relations } = await client.query(`
      SELECT n.nspname,c.relname,c.relrowsecurity,
        has_table_privilege(c.oid,'select') AS readable,has_table_privilege(c.oid,'insert') AS insertable,
        has_table_privilege(c.oid,'update') AS updatable,
        (SELECT count(*) FROM pg_constraint WHERE conrelid=c.oid) AS constraints,
        (SELECT count(*) FROM pg_index WHERE indrelid=c.oid) AS indexes,
        (SELECT count(*) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal) AS triggers,
        (SELECT count(*) FROM pg_policy WHERE polrelid=c.oid) AS policies
      FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
      WHERE n.nspname IN ('public','hms') AND c.relkind IN ('r','v') ORDER BY 1,2`);
    console.table(relations);
    console.table(
      (
        await client.query(`SELECT n.nspname, count(*) AS functions, count(*) FILTER (WHERE p.prosecdef) AS definer
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','hms') GROUP BY 1`)
      ).rows,
    );
    const pending = [];
    let conflicts = 0;
    for (const { name, columns, records } of data) {
      if (
        !relations.some(
          (r) => r.nspname === "hms" && r.relname === name && r.readable,
        )
      ) {
        console.log("Missing or inaccessible", name);
        conflicts++;
        continue;
      }
      if (apply)
        await client.query(
          "LOCK TABLE hms." + name + " IN SHARE ROW EXCLUSIVE MODE NOWAIT",
        );
      const existing = (
        await client.query("SELECT " + columns.join(",") + " FROM hms." + name)
      ).rows;
      const before = pending.length;
      let matched = 0;
      const used = new Set();
      for (const record of records) {
        const values = normalize(record);
        const index = existing.findIndex(
          (row, i) =>
            !used.has(i) &&
            isDeepStrictEqual(
              normalize(row).map((v, j) =>
                typeof values[j] === "number" && typeof v === "string"
                  ? Number(v)
                  : v,
              ),
              values,
            ),
        );
        if (index >= 0) {
          used.add(index);
          matched++;
          continue;
        }
        const clash = existing.some((row) =>
          name === "audit"
            ? row.actor === record.actor &&
              String(row.at) === String(record.at) &&
              row.subject === record.subject
            : row[columns[0]] === values[0] ||
              (name === "roles" &&
                row.name.toLowerCase() === record.name.toLowerCase()) ||
              (name === "revisions" && row.section === record.section),
        );
        if (
          clash ||
          (name === "revisions" &&
            ![
              "ivf",
              "announcement:dr-nikhat-fatma-fertivision-2026-award",
            ].includes(record.section))
        ) {
          conflicts++;
          continue;
        }
        pending.push({ name, columns, values });
      }
      console.log(name, {
        destination: existing.length,
        matched,
        planned: pending.length - before,
      });
    }
    console.log({ conflicts, planned: pending.length });
    if (conflicts) {
      process.exitCode = 2;
      return;
    }
    if (!apply) {
      console.log("Dry run only");
      return;
    }
    for (const { name, columns, values } of pending) {
      const result = await client.query(
        "INSERT INTO hms." +
          name +
          " (" +
          columns.join(",") +
          ") VALUES (" +
          values.map((_, i) => "$" + (i + 1)).join(",") +
          ")",
        values,
      );
      if (result.rowCount !== 1) throw new Error("insert");
    }
    if (pending.some((r) => r.name === "revisions")) {
      const {
        rows: [{ next }],
      } = await client.query(
        "SELECT greatest(max(id)+1,(SELECT last_value+1 FROM hms.revisions_id_seq)) AS next FROM hms.revisions",
      );
      if (!/^\d+$/.test(next)) throw new Error("sequence");
      await client.query(
        "ALTER TABLE hms.revisions ALTER COLUMN id RESTART WITH " + next,
      );
    }
    await client.query("COMMIT");
    console.log("Committed reviewed rows", pending.length);
  } finally {
    source.close();
    if (client) {
      if (!apply || process.exitCode)
        await client.query("ROLLBACK").catch(() => {});
      client.release(true);
    }
    if (pool) await pool.end();
  }
}
reconcile().catch((error) => {
  const code = /^[A-Z0-9_]{3,48}$/.test(error.code || "")
    ? error.code
    : "configuration or verification";
  console.error("Reconciliation stopped:", code);
  process.exitCode = 1;
});
