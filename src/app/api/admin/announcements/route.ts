import { revalidatePath } from "next/cache";
import { getCurrentStaffActor } from "@/lib/adminAuth";
import { db, rows, transaction, publicOnly } from "@/lib/database";
import {
  awardCategory,
  awardDefaults,
  type AwardDetails,
  blank,
  categories,
  priorities,
  instant,
  safeLink,
  type Announcement,
} from "@/lib/announcements";
import { latestAnnouncements } from "@/lib/announcementStore";
import { check, Invalid } from "@/lib/validate";
import { photoLibrary } from "@/lib/achievementPhotos";
import sharp from "sharp";

function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
function validateAward(
  input: AwardDetails | undefined,
  status: Announcement["status"],
) {
  check(input && typeof input === "object", "Complete the award details.");
  const award = { ...awardDefaults };
  for (const key of Object.keys(awardDefaults) as (keyof AwardDetails)[]) {
    const value = input[key];
    if (key === "gallery") continue;
    check(
      typeof value === typeof awardDefaults[key],
      "Invalid award field: " + key,
    );
    if (typeof value === "string") check(value.length <= 240, "Shorten " + key);
    Object.assign(award, {
      [key]: typeof value === "string" ? value.trim() : value,
    });
  }
  check(
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(award.slug) && award.slug.length <= 120,
    "Enter a URL slug with lowercase letters, numbers and hyphens.",
  );
  check(
    Array.isArray(input.gallery) && input.gallery.length <= 6,
    "Select up to six gallery images.",
  );
  award.gallery = input.gallery;
  const keys = [award.featured, ...award.gallery];
  check(
    keys.every(
      (key) => typeof key === "string" && Object.hasOwn(photoLibrary, key),
    ) && new Set(keys).size === keys.length,
    "Choose distinct photographs from the image library.",
  );
  if (status !== "draft") award.review = false;
  if (status === "published")
    check(award.approved, "Approval is required before publishing an award.");
  if (award.review || award.approved)
    check(
      award.recipient &&
        award.name &&
        award.event &&
        award.dates &&
        award.location,
      "Complete the award, recipient, event, dates and location.",
    );
  return award;
}
function validate(input: Announcement) {
  const a: Announcement = { ...blank };
  for (const key of Object.keys(blank) as (keyof typeof blank)[]) {
    const v = input?.[key];
    check(typeof v === typeof blank[key], "Invalid " + key);
    Object.assign(a, { [key]: typeof v === "string" ? v.trim() : v });
  }
  check(
    ["draft", "published", "archived"].includes(a.status) &&
      categories.includes(a.category) &&
      priorities.includes(a.priority),
    "Invalid status, category or priority.",
  );
  check(
    a.title &&
      a.title.length <= 120 &&
      a.summary.length <= 240 &&
      a.description.length <= 5000 &&
      a.label.length <= 40,
    "Enter a title and check text limits.",
  );
  check(
    Number.isSafeInteger(a.order) && a.order >= 0,
    "Use a non-negative whole display order.",
  );
  check(
    (!a.start || isFinite(instant(a.start))) &&
      (!a.expiry || isFinite(instant(a.expiry))) &&
      (!a.start || !a.expiry || instant(a.start) < instant(a.expiry)),
    "Expiry must follow start in IST.",
  );
  check(
    (!a.href && !a.label) || (a.label && safeLink(a.href)),
    "Provide a button label and a site path or HTTPS URL.",
  );
  if (a.category === awardCategory) {
    a.award = validateAward(input.award, a.status);
    if (a.award.review)
      check(
        a.start && a.summary && a.description,
        "Complete the schedule and text for review.",
      );
  }
  if (a.status === "published")
    check(
      a.summary && a.description && a.start && instant(a.expiry) > Date.now(),
      "Complete both descriptions and set a start and future expiry.",
    );
  return a;
}
async function handle(request?: Request) {
  try {
    const actor = await getCurrentStaffActor();
    if (!actor) return reply({ error: "Sign in again." }, 401);
    if (actor.mustChangePassword) return reply({ error: "Password change required." }, 403);
    if (!actor.permissions.includes("events.manage"))
      return reply({ error: "Access denied." }, 403);
    if (publicOnly) return reply({ error: "CMS storage unavailable." }, 503);
    if (!request) return reply(await latestAnnouncements());
    const origin = request.headers.get("origin");
    if (
      !["https://", "http://"].some(
        (p) => origin === p + request.headers.get("host"),
      ) ||
      !request.headers.get("content-type")?.startsWith("multipart/form-data")
    )
      return reply({ error: "Invalid origin or format." }, 403);
    check(
      Number(request.headers.get("content-length")) <= 5300000,
      "Maximum upload is 5 MB.",
    );
    const form = await request.formData();
    const raw = String(form.get("item"));
    check(raw.length < 20000, "Reduce the announcement length.");
    const a = validate(JSON.parse(raw));
    const file = form.get("file");
    let media;
    if (file instanceof File && file.size) {
      check(file.size <= 5242880, "Maximum upload is 5 MB.");
      const bytes = Buffer.from(await file.arrayBuffer());
      const pdf = bytes.subarray(0, 5).toString() === "%PDF-";
      const id = crypto.randomUUID() + (pdf ? ".pdf" : ".webp");
      try {
        const image = sharp(bytes, { limitInputPixels: 25000000 });
        if (!pdf)
          check(
            ["jpeg", "png", "webp"].includes(
              (await image.metadata()).format || "",
            ),
          );
        media = {
          id,
          name: file.name.slice(0, 150),
          mime: pdf ? "application/pdf" : "image/webp",
          body: pdf
            ? bytes
            : await image
                .rotate()
                .resize({ width: 1400, withoutEnlargement: true })
                .webp()
                .toBuffer(),
        };
      } catch {
        throw new Invalid(
          "Choose a PDF, JPEG, PNG or WebP up to 25 megapixels.",
        );
      }
      a.attachment = "/api/media/" + id;
    } else if (a.attachment) {
      check(
        /^\/api\/media\/[\w.-]+$/.test(a.attachment) &&
          (
            await rows(
              "SELECT id FROM hms.media WHERE id=?",
              a.attachment.slice(11),
            )
          ).length,
        "Choose an existing CMS attachment.",
      );
    }
    const upload = media;
    const response = await transaction(async () => {
      const items = await latestAnnouncements();
      const current = items.find((item) => item.id === a.id);
      if (
        a.award &&
        items.some(
          (item) => item.id !== a.id && item.award?.slug === a.award?.slug,
        )
      )
        return reply({ error: "This achievement URL is already in use." }, 409);
      if ((a.id && !current) || a.revision !== (current?.revision ?? 0))
        return reply({ error: "Record changed. Reload before saving." }, 409);
      if (
        (a.status === "published" ||
          current?.status === "published" ||
          a.award?.approved ||
          current?.award?.approved) &&
        !actor.permissions.includes("events.publish")
      )
        return reply({ error: "Publishing permission required." }, 403);
      if (upload)
        await db
          .prepare("INSERT INTO hms.media VALUES(?,?,?,?)")
          .run(upload.id, upload.name, upload.mime, upload.body);
      a.id = current?.id ?? crypto.randomUUID();
      const section = "announcement:" + a.id,
        now = Date.now();
      await db
        .prepare(
          "INSERT INTO hms.revisions(section,content,author,at,live) VALUES(?,?,?,?,NULL)",
        )
        .run(section, JSON.stringify(a), actor.user.id, now);
      await db
        .prepare(
          "INSERT INTO hms.audit(actor,action,subject,at) VALUES(?,?,?,?)",
        )
        .run(actor.user.id, a.status, section, now);
      return reply(await latestAnnouncements());
    });
    if (response.ok) revalidatePath("/", "layout");
    return response;
  } catch (e) {
    if (e instanceof Invalid || e instanceof SyntaxError)
      return reply(
        { error: e instanceof Invalid ? e.message : "Invalid content." },
        400,
      );
    return reply({ error: "Unable to access announcements." }, 503);
  }
}
export const GET = () => handle();
export const POST = (request: Request) => handle(request);
