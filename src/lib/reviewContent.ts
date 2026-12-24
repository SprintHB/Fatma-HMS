import "server-only";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type {
  BlogArticle,
  CareerOpening,
  Doctor,
  HospitalEvent,
} from "@/types/adminSchema";
import type { Content } from "./catalog";
import { db, rows, transaction } from "./database";
import { legacyReview } from "./localReview";
import { mapDbDoctorToPublic } from "./publicDoctors";
import { revisions } from "./store";
import { blank } from "./announcements";
import { resolveBlogCover } from "@/data/hospitalData";

// Per-item changes keep untouched bundled content live during Fast Refresh.
// Never materialize seed records or copy remote administrative data into SQLite.
type Records = {
  doctors: Doctor;
  blogs: BlogArticle;
  careers: CareerOpening;
  events: HospitalEvent;
};
type Kind = keyof Records;
const timestamps = { created_at: "", updated_at: "" };
function baseline(data: Content) {
  const doctors: Doctor[] = data.DOCTORS.filter((d) => !d.archived).map(
    (d, i) => ({
      ...timestamps,
      id: d.id,
      slug: d.id,
      department_id: d.departmentId,
      full_name: d.name,
      qualifications: d.qualification,
      specialty_label: d.title,
      role_badge: d.role || "",
      opd_schedule: d.schedule,
      portrait_url: d.image,
      online_booking_enabled: d.onlineBooking,
      is_active: d.published,
      display_order: i,
      team_group:
        d.medicalTeam === "resident"
          ? "rmo"
          : d.medicalTeam === "intensivist"
            ? "intensivist"
            : "consultant",
      highlight: d.highlights[0] || "",
    }),
  );
  const blogs: BlogArticle[] = data.BLOG_POSTS.map((b) => ({
    ...timestamps,
    id: b.slug,
    slug: b.slug,
    title: b.title,
    category: b.category,
    summary: b.summary,
    read_time: b.readTime,
    cover_image_url: b.coverImage,
    author_doctor_id: b.authorId,
    key_takeaways: b.keyTakeaways,
    content_sections: b.sections.map((s) => ({
      heading: s.heading,
      body: [...s.paragraphs, ...(s.bullets ?? [])].join("\n\n"),
    })),
    status: "published",
    published_at: b.publishedAt,
    created_by_staff_id: null,
    updated_by_staff_id: null,
  }));
  const careers: CareerOpening[] = data.CAREER_OPENINGS.map((c) => ({
    ...timestamps,
    id: c.id,
    slug: c.id,
    title: c.title,
    category: c.category,
    department_name: c.department,
    qualification: c.qualification,
    experience_range: c.experience,
    shift_type: c.shiftType,
    location: c.location,
    summary: c.summary,
    responsibilities: c.responsibilities,
    status: "open",
    eligibility: "",
    application_start_date: null,
    application_deadline: null,
    application_url: null,
    show_in_ticker: true,
    published_at: null,
    created_by_staff_id: null,
  }));
  return { doctors, blogs, careers };
}

export async function reviewItems<K extends Kind>(
  kind: K,
  source?: ReturnType<typeof baseline>,
): Promise<Records[K][]> {
  if (!legacyReview) throw new Error("Local review is disabled");
  const items = (
    kind === "events"
      ? []
      : (source ?? baseline(await revisions()))[
          kind as keyof ReturnType<typeof baseline>
        ]
  ) as Records[K][];
  const result = new Map(items.map((item) => [item.id, item]));
  const changes = await rows<{ content: string }>(
    "SELECT content FROM hms.revisions WHERE id IN (SELECT MAX(id) FROM hms.revisions WHERE section LIKE ? GROUP BY section) ORDER BY id",
    "review:" + kind + ":%",
  );
  for (const row of changes) {
    const { id, item } = JSON.parse(row.content);
    if (item) result.set(id, item);
    else result.delete(id);
  }
  return [...result.values()];
}

export async function saveReviewItem<K extends Kind>(
  kind: K,
  input: Partial<Records[K]>,
  actor: string,
  remove = false,
  create = false,
) {
  const saved = await transaction(async () => {
    const items = await reviewItems(kind);
    const id = input.id || randomUUID();
    const current = items.find((item) => item.id === id);
    if (create && current) throw new Error("Identifier already in use");
    if (remove && !current) throw new Error("Item not found");
    if (kind === "doctors" && !create && !current)
      throw new Error("Doctor not found");
    const now = Date.now();
    const stamp = new Date(now).toISOString();
    const item = {
      ...current,
      ...input,
      id,
      created_at: current?.created_at || stamp,
      updated_at: stamp,
    } as Records[K];
    if (
      !remove &&
      (!item.slug || items.some((i) => i.id !== id && i.slug === item.slug))
    )
      throw new Error("Check the unique slug");
    if (
      kind !== "doctors" &&
      !remove &&
      (!("status" in item) || !("title" in item) || !item.title?.trim())
    )
      throw new Error("Enter a title and publication status");
    if (
      !remove &&
      "content_sections" in item &&
      (!Array.isArray(item.content_sections) ||
        item.content_sections.some(
          (s) => typeof s?.body !== "string" || typeof s.heading !== "string",
        ))
    )
      throw new Error("Check article sections");
    if (
      !remove &&
      "key_takeaways" in item &&
      (!Array.isArray(item.key_takeaways) ||
        item.key_takeaways.some((value) => typeof value !== "string"))
    )
      throw new Error("Check article takeaways");
    if (
      !remove &&
      "responsibilities" in item &&
      (!Array.isArray(item.responsibilities) ||
        item.responsibilities.some((value) => typeof value !== "string"))
    )
      throw new Error("Check responsibilities");
    if ("status" in item) {
      if (!remove && !("status" in input))
        throw new Error("Select a publication status");
      if (item.status === "published" || item.status === "open")
        item.published_at ||= stamp;
    }
    if (
      remove &&
      kind === "careers" &&
      (await db
        .prepare(
          "SELECT 1 FROM hms.career_applications WHERE opening_id=? LIMIT 1",
        )
        .get(id))
    )
      throw new Error("Close openings with applications instead.");
    const visible = (r?: Records[Kind]) =>
      r &&
      ("is_active" in r
        ? r.is_active
        : r.status === "published" || r.status === "open");
    const changed = visible(current) || (!remove && visible(item));
    const section = "review:" + kind + ":" + id;
    await db
      .prepare(
        "INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,?)",
      )
      .run(
        section,
        JSON.stringify({ id, item: remove ? null : item }),
        actor,
        now,
        changed ? now : null,
      );
    await db
      .prepare("INSERT INTO hms.audit(actor,action,subject,at) VALUES(?,?,?,?)")
      .run(actor, remove ? "delete" : "save", section, now);
    return item;
  });
  revalidatePath("/", "layout");
  return saved;
}

export async function reviewRoster() {
  const data = await revisions();
  const source = baseline(data);
  const doctors = (await reviewItems("doctors", source)).sort(
    (a, b) => a.display_order - b.display_order,
  );
  const departments = [...data.CENTRES_OF_EXCELLENCE, ...data.SPECIALITIES].map(
    (d, i) => ({
      id: d.id,
      slug: d.id,
      name: d.name,
      is_active: true,
      is_bookable: !d.enquiryOnly,
      display_order: i,
      created_at: "",
    }),
  );
  const bookingsCountByDoctor = Object.fromEntries(
    (
      await rows<{ doctor_id: string; n: number }>(
        "SELECT doctor_id,count(*) AS n FROM hms.patient_bookings GROUP BY doctor_id",
      )
    ).map((r) => [r.doctor_id, r.n]),
  );
  const blogsCountByDoctor: Record<string, number> = {};
  for (const b of await reviewItems("blogs", source))
    blogsCountByDoctor[b.author_doctor_id] =
      (blogsCountByDoctor[b.author_doctor_id] || 0) + 1;
  return { doctors, departments, bookingsCountByDoctor, blogsCountByDoctor };
}

export async function reviewCatalog(data: Content) {
  const source = baseline(data);
  const doctors = await reviewItems("doctors", source);

  data.DOCTORS = doctors
    .filter((d) => d.is_active && d.id !== "dr-sumit-kumar")
    .sort((a, b) => a.display_order - b.display_order)
    .map((d) => {
      const original = data.DOCTORS.find((o) => o.id === d.id);
      if (original && !d.updated_at) return original;
      const mapped = mapDbDoctorToPublic(d);
      return {
        ...original,
        ...mapped,
        showInDirectory: original?.showInDirectory ?? mapped.showInDirectory,
        showOnHomepage: original?.showOnHomepage ?? mapped.showOnHomepage,
        role: d.role_badge || undefined,
      };
    });
  applyEditorialContent(
    data,
    await reviewItems("blogs", source),
    await reviewItems("careers", source),
  );
}

export function applyEditorialContent(
  data: Content,
  blogs: BlogArticle[],
  careers: CareerOpening[],
) {
  data.BLOG_POSTS = blogs
    .filter((b) => b.status === "published")
    .map((b) => {
      const original = data.BLOG_POSTS.find((o) => o.slug === b.id);
      if (original && !b.updated_at) return original;
      return {
        slug: b.slug,
        title: b.title,
        category: b.category,
        summary: b.summary,
        readTime: b.read_time,
        publishedAt: (b.published_at || b.updated_at).slice(0, 10),
        authorId: b.author_doctor_id,
        coverImage: resolveBlogCover(
          b.cover_image_url || "",
        ) as Content["BLOG_POSTS"][number]["coverImage"],
        keyTakeaways: b.key_takeaways || [],
        sections: (b.content_sections || []).map((s) => ({
          heading: s.heading,
          paragraphs: s.body.split("\n\n"),
        })),
      };
    });
  data.CAREER_OPENINGS = careers
    .filter((c) => c.status === "open")
    .map(
      (c) =>
        ({
          id: c.id,
          title: c.title,
          category: c.category,
          department: c.department_name,
          qualification: c.qualification,
          experience: c.experience_range,
          shiftType: c.shift_type,
          location: c.location,
          summary: c.summary,
          responsibilities: c.responsibilities || [],
        }) as Content["CAREER_OPENINGS"][number],
    );
}

export function eventAnnouncements(events: Pick<HospitalEvent, "id" | "title" | "summary" | "description" | "starts_at" | "ends_at" | "status" | "is_featured" | "updated_at">[]) {
  const ist = (stamp: string) =>
    new Date(Date.parse(stamp) + 19800000).toISOString().slice(0, 16);
  return events
    .filter(
      (e) =>
        e.status === "published" &&
        Number.isFinite(Date.parse(e.starts_at)) &&
        Number.isFinite(Date.parse(e.ends_at)),
    )
    .map((e) => ({
      ...blank,
      id: e.id,
      title: e.title,
      summary: e.summary,
      description: e.description,
      category: "Events",
      start: ist(e.starts_at),
      expiry: ist(e.ends_at),
      homepage: e.is_featured,
      status: "published" as const,
      revision: Date.parse(e.updated_at),
    }));
}
