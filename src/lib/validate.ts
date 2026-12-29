import { hospitalVideoEmbed } from "@/lib/hospitalVideo";
import { awardAsset, verifiedAward } from "./awards";
import { readyForDisplay } from "./feedback";
import { ivfIssue } from "./ivf";
import { medicalTeams } from "./doctorServices";
import { canDisplay } from "./teamDefaults";
import { defaults, type Content, type Section } from "./catalog";
export class Invalid extends Error {}
export function check(
  value: unknown,
  message = "Access denied.",
): asserts value {
  if (!value) throw new Invalid(message);
}
function shape(value: unknown, example: unknown, key = "", depth = 0) {
  check(depth < 14, "Too many nested fields.");
  const error = "Check the format of " + key;
  if (key === "image" && value === null) return;
  if (Array.isArray(example)) {
    check(Array.isArray(value), error);
    for (const item of value) shape(item, example[0] ?? "", key, depth + 1);
  } else if (example && typeof example === "object") {
    check(value && typeof value === "object" && !Array.isArray(value), error);
    const item = value as Record<string, unknown>;
    for (const [k, v] of Object.entries(example)) {
      if (
        !(k in item) &&
        [
          "role",
          "bullets",
          "isSummary",
          "image",
          "logo",
          "href",
          "links",
          "phone",
          "alternatePhone",
          "badge",
        ].includes(k)
      )
        continue;
      shape(item[k], v, k, depth + 1);
    }
    for (const [k, v] of Object.entries(item)) {
      check(!["__proto__", "constructor", "prototype"].includes(k), error);
      if (!(k in example)) {
        if (k === "links") shape(v, [{ label: "", href: "" }], k, depth + 1);
        else if (k === "bullets") shape(v, [""], k, depth + 1);
        else if (typeof v !== "boolean" && typeof v !== "number")
          shape(v, "", k, depth + 1);
      }
    }
  } else {
    check(
      typeof value === typeof example ||
        (example === null && typeof value === "string"),
      error,
    );
    if (typeof value === "string") {
      check(
        !/^(javascript|data|vbscript):/i.test(
          value.replace(/[\s\x00-\x20]/g, ""),
        ),
        error,
      );
      if (/^(href|.*url)$/i.test(key) && !((key === "youtubeUrl" || key === "videoUrl") && value === ""))
        check(/^(\/(?![\/\\])|#|https:\/\/|tel:|mailto:)/.test(value), error);
      if (/^(hero|signature|photos)$/i.test(key) && value)
        check(/^\/(images|api\/media)\/[a-zA-Z0-9_&./ -]+$/.test(value) && !value.includes(".."), error);
      if (key === "photo" && /^https:\/\/whzibkbpqdzjtxnykpeq\.supabase\.co\/storage\/v1\/object\/public\/fatma-public-media\/portraits\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.webp$/.test(value)) return;
      if (key === "photo" && /^\/api\/portraits\/[a-z0-9-]+$/.test(value)) return;
      if (/^(image|logo|coverImage|photo|gallery)$/i.test(key) && value)
        check(
          /^\/(images|api\/media)\/|^https:\/\/images\.unsplash\.com\//.test(
            value,
          ),
          error,
        );
    }
  }
}
export function validate(section: Section, value: unknown, data: Content, publishing = true, clinicianApproved = false) {
  shape(value, defaults[section], section);
  if (Array.isArray(value)) {
    const ids = value
      .map((r) => r.id ?? r.slug)
      .filter((id) => id !== undefined);
    check(
      new Set(ids).size === ids.length &&
        ids.every((id) => /^[a-zA-Z0-9_-]+$/.test(id)),
      "Check duplicate or invalid IDs and slugs.",
    );
  }
  const next = { ...data, [section]: value } as Content;
  if (section === "HOSPITAL_CONFIG" && publishing) {
    const contacts = next.HOSPITAL_CONFIG.contacts;
    check(!contacts.followUp.whatsapp, "Patient follow-up cannot be a WhatsApp destination.");
    const { facebookUrl, instagramUrl, linkedinUrl, youtubeUrl } = next.HOSPITAL_CONFIG;
    for (const [domain, url] of Object.entries({ facebook: facebookUrl, instagram: instagramUrl, linkedin: linkedinUrl, youtube: youtubeUrl })) {
      if (domain === "youtube" && !url) continue;
      check(URL.canParse(url), "Check the " + domain + " URL.");
      const target = new URL(url);
      check(target.protocol === "https:" && !target.username && !target.password && !target.port &&
        [domain + ".com", "www." + domain + ".com"].includes(target.hostname) && target.pathname !== "/",
        "Enter a secure " + domain + " profile URL.");
      if (domain === "youtube")
        check(/^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/?$/.test(target.pathname), "Enter a YouTube channel URL or leave it blank.");
    }
    const entries = Object.entries(contacts);
    check(entries.length === Object.keys(defaults.HOSPITAL_CONFIG.contacts).length, "Use the existing public desks.");
    check(contacts.emergency.visible && contacts.helpline.visible, "Emergency and patient helpline must remain available.");
    check(entries.filter(([, c]) => c.visible && c.whatsapp).length <= 1, "Select one public WhatsApp destination.");
    for (const [key, c] of entries) {
      const original = defaults.HOSPITAL_CONFIG.contacts[key as keyof typeof contacts];
      check(original && c.purpose.trim() && /^\+91[0-9]{10}$/.test(c.number), "Enter a purpose and +91 followed by ten digits.");
      if (c.visible && (original.number !== c.number || (c.whatsapp && !original.whatsapp)))
        check(c.verified, "Verify new public numbers and WhatsApp assignments before publishing.");
    }
  }
  if (section === "hospitalImages" && publishing) {
    check(next.hospitalImages.hero.trim() && next.hospitalImages.heroAlt.trim(), "Choose a hero photograph and enter alternative text.");
    if (next.hospitalImages.hero !== defaults.hospitalImages.hero)
      check(next.hospitalImages.heroAlt !== defaults.hospitalImages.heroAlt, "Describe the selected hero photograph.");
  }
  if (section === "testimonials" && publishing) {
    check(next.testimonials.every(item => !item.published || readyForDisplay(item)),
      "Confirm hospital collection, consent and approval for each visible review. Check the name, verbatim text (up to 650 characters), date and rating from 1 to 5. Exclude contact details.");
  }
  if (section === "ivf" && publishing && next.ivf.published) {
    if (next.ivf.educationApproved) {
      const education = next.ivf.education;
      const unchanged = data.ivf.educationApproved && JSON.stringify(data.ivf.education) === JSON.stringify(education);
      check(clinicianApproved || unchanged, "Confirm clinician approval in the IVF editor.");
      for (const text of Object.values(education)) {
        check(text.trim() && text.length <= 500, "Complete all education fields within 500 characters each.");
        const problem = ivfIssue({ ...next.ivf, overview: text });
        check(!problem, problem);
      }
    }
    const issue = ivfIssue(next.ivf);
    check(!issue, issue);
  }
  if (section === "awards") {
    for (const award of next.awards) {
      check([...award.photos, award.certificate].every(path => !path || awardAsset(path)),
        "Choose a local WebP image or a hospital media path.");
      if (publishing && award.published)
        check(verifiedAward(award), "Complete the award title, description and image, confirm hospital approval and check the optional date.");
    }
  }
  if (section === "institution" && next.institution.videoUrl)
    check(hospitalVideoEmbed(next.institution.videoUrl), "Enter a valid YouTube video URL or leave it blank.");
  if (section === "institution" && publishing) {
    for (const item of [next.institution.vision, next.institution.mission])
      check(!item.published || item.text.trim(), "Complete vision or mission before publishing.");
    for (const leader of next.institution.leadership.filter(l => l.published))
      check(leader.heading.trim() && leader.name.trim() && leader.designation.trim() && leader.message.trim() && leader.photo.trim(), "Complete the leadership message and photograph.");
  }
  if (section === "institution")
    check(next.institution.leadership.every(person => !person.photo.startsWith("/api/portraits/")), "Choose a public photograph.");
  if (section === "clinicalStaff" || section === "management") {
    const names = new Set<string>();
    for (const person of [...next.clinicalStaff, ...next.management]) {
      const name = person.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      check(name && !names.has(name), "Check missing or duplicate team names.");
      names.add(name);
      check(Number.isSafeInteger(person.displayOrder) && person.displayOrder > 0, "Use a positive whole number for display order.");
      if (person.photo && person.photo !== "/api/portraits/" + person.id) check(
        /^\/(images|api\/media)\/[a-zA-Z0-9_&./ -]+$/.test(person.photo) ||
        /^https:\/\/whzibkbpqdzjtxnykpeq\.supabase\.co\/storage\/v1\/object\/public\/fatma-public-media\/portraits\/[a-zA-Z0-9._/-]+\.webp$/.test(person.photo),
        "Choose an approved public portrait.");
      if (publishing && person.published && !person.archived && next[section].includes(person))
        check(canDisplay(section, person),
          "Complete the team profile and confirm client approval for the details and portrait.");
    }
  }
  if (section === "DOCTORS") {
    check(next.DOCTORS.every(d => !/\d{10}/.test(d.schedule + d.availability)), "Use {hospitalPhone} instead of a number in availability or schedules.");
    const names = new Set<string>();
    for (const d of next.DOCTORS) {
      const name = d.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/^dr/, "");
      check(name && !names.has(name), "Check for missing or duplicate doctor names.");
      names.add(name);
      check(Object.hasOwn(medicalTeams, d.medicalTeam), "Select a medical team.");
      if (publishing && d.published) {
        check(!/\b(?:visiting consultant|(?:full|part)[ -]time|on[ -]call|duty doctor)\b/i.test(
          [d.name, d.title, d.qualification, d.role].join(" ")), "Keep employment details internal.");
        check(d.title.trim() && d.qualification.trim() &&
          (!d.onlineBooking || d.schedule.trim() || d.availability.trim()), "Complete each published doctor profile.");
      }
    }
  }
  const departments = [...next.SPECIALITIES, ...next.CENTRES_OF_EXCELLENCE];
  check(
    next.hospitalStats.every((s) =>
      ["calendar", "stethoscope", "bed", "patients"].includes(s.icon),
    ),
    "Unknown statistic icon.",
  );
  check(
    next.SPECIALITIES.length && next.DOCTORS.length,
    "Keep at least one speciality and doctor.",
  );
  check(
    next.DOCTORS.every((d) =>
      (!d.published && !d.departmentId) || departments.some((dep) => !dep.enquiryOnly && dep.id === d.departmentId),
    ),
    "A doctor references a missing department.",
  );
  check(
    next.BLOG_POSTS.every((p) => next.DOCTORS.some((d) => d.id === p.authorId && d.published)),
    "Reassign blog authors before removing or unpublishing a doctor.",
  );
  check(
    departments.every((d) =>
      [
        "heart",
        "baby",
        "bone",
        "scissors",
        "activity",
        "stethoscope",
        "eye",
        "cardiac",
        "blood",
        "dialysis",
        "monitoring",
        "brain",
        "smile",
        "syringe",
        "face",
        "ambulance",
        "medical",
      ].includes(d.icon),
    ),
    "Unknown department icon.",
  );
}
