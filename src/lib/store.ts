import { legacyReview, localReview } from "@/lib/localReview";
import "server-only";
import { db, postgres, publicOnly, rows, transaction } from "./database";
export { db, rows, transaction };
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDynamicPublicDoctors } from "./publicDoctors";
import { catalog, sections, defaults, upgrade, type Section } from "./catalog";
import {
  initialRoles,
  PERMISSION_DEFINITIONS,
  type DataScope,
} from "@/components/portal/admin/permissions";

export const modules = {
  opd: [
    "OPD queue",
    "opd.queue.read",
    "opd.queue.write",
    ["Waiting", "In consultation", "Complete"],
  ],
  appointments: [
    "Appointments",
    "appointments.book",
    "appointments.book",
    ["Requested", "Confirmed", "Completed", "Cancelled"],
  ],
  notes: [
    "Clinical notes",
    "clinical_notes.read_assigned",
    "clinical_notes.write",
    ["Recorded"],
  ],
  reports: [
    "Lab reports",
    "lab_reports.read_patient",
    "lab_reports.upload",
    ["Available"],
  ],
  beds: ["Beds", "beds.read", "beds.allocate", ["Allocated", "Released"]],
  tpa: [
    "Insurance & TPA",
    "tpa_claims.read",
    "tpa_claims.verify",
    ["Pending", "Verified"],
  ],
  leads: [
    "Website leads",
    "leads.read",
    "leads.update_status",
    ["New", "Contacted", "Closed"],
  ],
} as const;
export type Kind = keyof typeof modules;
export const kinds = Object.keys(modules) as Kind[];
export const grants = [
  ...PERMISSION_DEFINITIONS.filter(
    (p) =>
      ![
        "roles.create",
        "roles.assign_permissions",
        "users.assign_role",
        "doctors.manage",
      ].includes(p.code),
  ),
  ...sections.map((section) => ({
    code: "cms." + section,
    label: "Edit " + section,
    module: "CMS",
  })),
  { code: "cms.publish", label: "Publish editable sections", module: "CMS" },
  { code: "cms.media", label: "Manage public media", module: "CMS" },
];
export type Role = { id: string; name: string; grants: string };
export type User = {
  id: string;
  name: string;
  role: string;
  dept: string;
  enabled: number;
};
export type Actor = User & {
  permissions: Record<string, DataScope>;
  roleName: string;
};
export type Entry = {
  id: string;
  kind: Kind;
  patient: string;
  dept: string;
  owner: string;
  assigned: string;
  detail: string;
  status: string;
  at: number;
  attachment: number;
};
export type Revision = {
  id: number;
  section: Section;
  content: string;
  author: string;
  at: number;
  live: number | null;
};
let seeded: Promise<void> | undefined;
export function seedRoles() {
  return (seeded ??= transaction(async () => {
    if (
      (
        await db
          .prepare(
            "INSERT INTO hms.settings VALUES('roles-seeded') ON CONFLICT DO NOTHING",
          )
          .run()
      ).changes &&
      !(await db.prepare("SELECT 1 FROM hms.roles LIMIT 1").get())
    ) {
      for (const role of initialRoles.slice(1)) {
        const permissions = Object.fromEntries(
          role.permissions.map((p) => [p.permission, p.dataScope]),
        );
        if (permissions["doctors.read"]) permissions["doctors.read"] = "all";
        if (role.id === "role-hospital-admin")
          permissions["cms.DOCTORS"] = "all";
        await db
          .prepare("INSERT INTO hms.roles VALUES(?,?,?)")
          .run(role.id, role.name, JSON.stringify(permissions));
      }
      await db.prepare("INSERT INTO hms.roles VALUES(?,?,?)").run(
        "lab",
        "Lab Technician",
        JSON.stringify({
          "lab_reports.read_patient": "department",
          "lab_reports.upload": "department",
        }),
      );
    }
  }).catch((error) => {
    seeded = undefined;
    throw error;
  }));
}
export function random() {
  return randomBytes(32).toString("hex");
}
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function password(value: string, salt = random()) {
  return salt + ":" + scryptSync(value, salt, 64).toString("hex");
}
export function matches(value: string, hash: string) {
  return timingSafeEqual(
    Buffer.from(password(value, hash.split(":")[0])),
    Buffer.from(hash),
  );
}
export const cookieName = "fh_session";
// Keep the root account ID stable for sessions, ownership and audit history.
const loginPrefix = "admin-login:";
export async function adminLogin() {
  const [setting] = await rows<{key: string}>(
    "SELECT key FROM hms.settings WHERE key LIKE ?", loginPrefix + "%",
  );
  return setting?.key.slice(loginPrefix.length) ?? "admin";
}
export async function setAdminLogin(login: string) {
  await db.prepare("DELETE FROM hms.settings WHERE key LIKE ?").run(loginPrefix + "%");
  await db.prepare("INSERT INTO hms.settings(key) VALUES(?)").run(loginPrefix + login);
}
export async function actor(token: string) {
  const row = (
    await rows<User & { grants: string; roleName: string }>(
      `SELECT u.id,u.name,u.role,u.dept,u.enabled,r.grants,r.name "roleName"
 FROM hms.sessions s JOIN hms.users u ON u.id=s.uid LEFT JOIN hms.roles r ON r.id=u.role
 WHERE s.token=? AND s.expires>? AND u.enabled=1`,
      digest(token),
      Date.now(),
    )
  )[0];
  if (!row || (!row.grants && !["root", "patient"].includes(row.role))) return;
  return {
    ...row,
    permissions: JSON.parse(row.grants || "{}"),
    roleName:
      row.roleName ||
      (row.role === "root" ? "System Administrator" : "Patient"),
  } as Actor;
}
export async function current() {
  if (publicOnly) return;
  const token = (await cookies()).get(cookieName)?.value;
  return token ? actor(token) : undefined;
}
export function can(
  a: Actor,
  code: string,
  e?: Pick<Entry, "owner" | "assigned" | "dept">,
) {
  if (a.role === "root") return true;
  const scope = a.permissions[code];
  if (!scope) return false;
  if (!e || scope === "all") return true;
  if (scope === "department") return !!a.dept && a.dept === e.dept;
  return scope === "assigned" ? e.assigned === a.id : e.owner === a.id;
}
export function visible(a: Actor, e: Entry) {
  return a.role === "patient"
    ? e.patient === a.id && !["notes", "leads"].includes(e.kind)
    : can(a, modules[e.kind][1], e);
}
export async function audit(
  a: Pick<Actor, "id">,
  action: string,
  subject: string,
) {
  await db
    .prepare("INSERT INTO hms.audit VALUES(?,?,?,?)")
    .run(a.id, action, subject, Date.now());
}
export async function revisions(now = Date.now()) {
  const data = await rows<Revision>(
    "SELECT section,content FROM (SELECT section,content,row_number() OVER (PARTITION BY section ORDER BY live DESC,id DESC) AS pos FROM hms.revisions WHERE live<=? AND section NOT LIKE 'review:%') latest WHERE pos=1",
    now,
  );
  const content = { ...defaults };
  for (const row of data) {
    const section = row.section as Section;
    if (sections.includes(section))
      Object.assign(content, { [section]: upgrade(section, JSON.parse(row.content)) });
  }
  return content;
}
export async function published(now = Date.now()) {
  if (legacyReview) {
    const rev = await revisions(now);
    const { reviewCatalog } = await import("./reviewContent");
    await reviewCatalog(rev);
    return catalog(rev);
  }
  const [rev, dynamicDoctors] = await Promise.all([publicOnly ? { ...defaults } : revisions(now), getDynamicPublicDoctors()]);
  if (postgres) {
    const { applyEditorialContent } = await import("./reviewContent");
    const { supabaseAdmin } = await import("./supabase/admin");
    const [posts, jobs] = await Promise.all([
      supabaseAdmin.from("blogs")
        .select("id,slug,title,category,summary,read_time,cover_image_url,author_doctor_id,key_takeaways,content_sections,status,published_at,updated_at")
        .eq("status","published").order("published_at",{ascending:false}),
      supabaseAdmin.from("career_openings")
        .select("id,title,category,department_name,qualification,experience_range,shift_type,location,summary,responsibilities,status")
        .eq("status","open").order("created_at",{ascending:false}),
    ]);
    if (posts.error || jobs.error) throw new Error("Supabase editorial content unavailable");
    const blogs = posts.data as import("@/types/adminSchema").BlogArticle[];
    const careers = jobs.data as import("@/types/adminSchema").CareerOpening[];
    applyEditorialContent(rev, blogs, careers);
  }
  return catalog({
    ...rev,
    ...(dynamicDoctors ? { DOCTORS: dynamicDoctors } : {}),
  });
}
// An installation without a CMS uses the same catalog as a new database
// with zero revisions. Never discard errors from a configured database.
export const site = cache(async () => {
  try {
    const data = await published();
    if (localReview) {
      // Only overlay the prepared examples on the original local baseline.
      // Never read private drafts or reintroduce withdrawn sections.
      const live = publicOnly ? [] : await rows<{section:string; id:number}>(
        "SELECT section,id FROM hms.revisions WHERE section IN ('awards','ivf') AND live<=? ORDER BY live DESC,id DESC",
        Date.now(),
      );
      if (!live.some(row => row.section === "awards")) {
        const { awardDraft } = await import("./awardDraft");
        data.awards = awardDraft();
      }
      if (!live.some(row => row.section === "ivf")) {
        const { initial } = await import("./ivfDraft");
        const { ivfCopy } = await import("./ivf");
        data.ivf = { ...ivfCopy(initial), published: true, education: null };
      }
      if (data.ivf.published && !data.ivf.education) {
        const { educationDraft } = await import("./ivfDraft");
        data.ivf.education = educationDraft;
      }
    }
    return data;
  } catch (error) {
    console.error("Published site content is unavailable; using bundled hospital data.", error);
    return catalog();
  }
});

export function unavailableService() {
  if (publicOnly) {
    return new Response("Hospital online services are temporarily unavailable.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
