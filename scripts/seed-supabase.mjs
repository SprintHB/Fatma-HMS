import env from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import ts from "typescript";

env.loadEnvConfig(process.cwd());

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

function assertNoError({ error }, table) {
  if (error) throw new Error(`Seeding ${table} failed: ${error.message}`);
}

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

for (const [table, rows] of [
  ["departments", departmentRows],
  ["doctors", doctorRows],
  ["career_openings", careerRows],
  ["blogs", blogRows],
]) {
  const catalogOnly = process.argv.includes("--booking-catalog");
  if (catalogOnly && !["departments","doctors"].includes(table)) continue;
  if (process.argv.includes("--dry-run")) {
    console.log(table, rows.length, rows.map(row=>row.id).join(", "));
    continue;
  }
  const result = await supabaseAdmin.from(table).upsert(rows, { onConflict: "id", ignoreDuplicates:catalogOnly });
  assertNoError(result, table);
  console.log(`Processed ${rows.length} ${table}.`);
}
