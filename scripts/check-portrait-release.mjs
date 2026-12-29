// Run with node --conditions=react-server. No external connections or private files.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";

const project = "https://whzibkbpqdzjtxnykpeq.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_URL = project;

const drafts = JSON.parse(readFileSync("docs/hostinger-team-drafts.json"));
assert.equal(drafts.management.length, 8);
assert.equal(drafts.clinicalStaff.length, 1);
assert.deepEqual(
  drafts.management.map(profile => profile.id),
  [
    "mr-abhinaba-chanda",
    "ajay-prasad-rai",
    "gopal-kumar-mishra",
    "raman-kumar-jha",
    "umesh-kumar",
    "shobha-topno",
    "md-anwarul",
    "priti-mehta",
  ],
);
assert.equal(drafts.clinicalStaff[0].id, "md-talha-salim");
assert.equal(drafts.management.every(profile => profile.approved === false && profile.published === false), true);
assert.equal(drafts.clinicalStaff.every(profile => profile.approved === false && profile.published === false), true);

globalThis.releaseFixture = {
  db: {
    prepare: () => ({
      run: async () => {
        throw new Error("A stale release attempt must not write.");
      },
    }),
  },
  rows: async (sql) => {
    if (sql.includes("FROM hms.revisions") && sql.includes("ORDER BY id DESC"))
      return [{ id: "18", content: JSON.stringify(drafts.management), live: null }];
    if (sql.includes("FROM hms.revisions") && sql.includes("live IS NOT NULL"))
      return [{ id: "16", content: JSON.stringify(drafts.management), live: 179853 }];
    throw new Error("Unexpected release query.");
  },
  supabaseAdmin: {
    storage: {
      getBucket: async () => ({ data: { public: true } }),
      from: () => ({
        list: async () => ({ data: [] }),
        upload: async () => { throw new Error("Stale attempts must not upload."); },
      }),
    },
  },
};

registerHooks({
  resolve(name, ctx, next) {
    if (["./database", "./localReview", "./store", "./supabase/admin"].includes(name))
      return {
        shortCircuit: true,
        url: "data:text/javascript," + encodeURIComponent(`
          export const {db,rows,supabaseAdmin}=globalThis.releaseFixture;
          export const developmentWritesEnabled=true;
          export const revisions=async()=>globalThis.releaseFixture.defaults||{};
        `),
      };
    if (name.startsWith("@/")) return next(new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href, ctx);
    if (name.startsWith("./") && !name.endsWith(".ts") && ctx.parentURL?.includes("/src/"))
      return next(name + ".ts", ctx);
    return next(name, ctx);
  },
});

const release = await import("../src/lib/teamPortraitRelease.ts");
await assert.rejects(
  () => release.publishManagementPair("test", "19"),
  /changed|Reload|live/i,
);

console.log("Portrait release fixture passed: exact draft roster, no private-file dependency and stale pair refusal.");
