import assert from "node:assert/strict";
import env from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import ts from "typescript";

env.loadEnvConfig(process.cwd(), true);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
}

const source = readFileSync(new URL("../src/data/hospitalData.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const hospitalDataModule = { exports: {} };
const loadDataDependency = (specifier) => {
  if (specifier === "@/lib/centreHref") {
    return { centreHref: (id) => `/#centre-${id}` };
  }
  throw new Error(`Unexpected hospital data dependency: ${specifier}`);
};
new Function("exports", "require", "module", compiled)(
  hospitalDataModule.exports,
  loadDataDependency,
  hospitalDataModule,
);
const { departments, DOCTORS, archivedDoctors, CAREER_OPENINGS, BLOG_POSTS } = hospitalDataModule.exports;
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});


const departmentRows = departments.map((department, index) => ({
  id: department.id,
  slug: department.id,
  name: department.name,
  is_bookable: department.enquiryOnly !== true,
  is_active: true,
  display_order: index,
}));
const allDoctors = [...DOCTORS, ...archivedDoctors];
const doctorRows = allDoctors.map((doctor, index) => ({
  id: doctor.id,
  slug: doctor.id,
  department_id: doctor.departmentId,
  full_name: doctor.name,
  qualifications: doctor.qualification ?? "",
  specialty_label: doctor.title,
  role_badge: doctor.role ?? "",
  opd_schedule: doctor.schedule,
  portrait_url: doctor.image || null,
  online_booking_enabled: doctor.onlineBooking !== false && doctor.published !== false && doctor.archived !== true,
  is_active: doctor.published !== false && doctor.archived !== true,
  display_order: index,
}));
const careerRows = CAREER_OPENINGS.map((opening) => ({
  id: opening.id,
  slug: opening.id,
  title: opening.title,
  category: opening.category,
  department_name: opening.department,
  qualification: opening.qualification,
  experience_range: opening.experience,
  shift_type: opening.shiftType,
  location: opening.location,
  summary: opening.summary,
  responsibilities: opening.responsibilities,
  status: "open",
}));
const blogRows = BLOG_POSTS.map((post) => ({
  id: post.slug,
  slug: post.slug,
  title: post.title,
  category: post.category,
  summary: post.summary,
  read_time: post.readTime,
  cover_image_url: post.coverImage,
  author_doctor_id: post.authorId,
  key_takeaways: post.keyTakeaways,
  content_sections: post.sections.map((section) => ({
    heading: section.heading,
    body: [...section.paragraphs, ...(section.bullets ?? []).map((bullet) => `- ${bullet}`)].join("\n\n"),
  })),
  status: "published",
  published_at: new Date(`${post.publishedAt}T00:00:00.000Z`).toISOString(),
}));

const reviewed = [];
for (const [table, rows] of [
  ["departments", departmentRows],
  ["doctors", doctorRows],
  ["career_openings", careerRows],
  ["blogs", blogRows],
]) {
  const catalogOnly = process.argv.includes("--booking-catalog");
  if (catalogOnly && !["departments","doctors"].includes(table)) continue;
  const live = await supabaseAdmin.from(table).select("id,slug");
  if(live.error) throw new Error("Could not read catalog metadata for "+table);
  const missing = rows.filter(row=>!live.data.some(item=>item.id===row.id));
  const conflicts = rows.filter(row=>live.data.some(item=>
    (item.id===row.id)!==(item.slug===row.slug)));
  console.log(table,{source:rows.length,existing:live.data.length,missing:missing.length,identityConflicts:conflicts.length});
  if(conflicts.length) { process.exitCode=2; continue; }
  // Only reviewed additions. Never rewrite roster, archived identities or publication states.
  if (!process.argv.includes("--apply-reviewed-editorial") || process.argv.includes("--dry-run") ||
      !["blogs","career_openings"].includes(table) || !missing.length) continue;
  if (process.env.HMS_APPROVED_DEV_PROJECT!==supabaseUrl || rows.length!==6)
    throw new Error("Unapproved destination or source size");
  reviewed.push({table,rows,missing});
}
if(process.exitCode) throw new Error("Resolve identity conflicts before inserting");
for(const {table,rows,missing} of reviewed) {
  const result=await supabaseAdmin.from(table).insert(missing);
  if(result.error) throw new Error("Insertion stopped for "+table+" ("+result.error.code+")");
  const check=await supabaseAdmin.from(table).select("*").in("id",rows.map(row=>row.id));
  if(check.error || check.data.length!==rows.length) throw new Error("Verification failed for "+table);
  for(const row of rows){
    const stored=check.data.find(item=>item.id===row.id);
    for (const [key,value] of Object.entries(row)) {
      const actual=key==="published_at"?new Date(stored[key]).toISOString():stored[key];
      assert.deepEqual(actual,value,table+" mismatch: "+key);
    }
  }
  console.log(table, "inserted",missing.length,"verified",check.data.length);
}
