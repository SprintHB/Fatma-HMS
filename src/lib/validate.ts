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
      if (/^(href|.*url)$/i.test(key))
        check(/^(\/(?![\/\\])|#|https:\/\/|tel:|mailto:)/.test(value), error);
      if (/^(hero|signature|photos)$/i.test(key) && value)
        check(/^\/(images|api\/media)\/[a-zA-Z0-9_&./ -]+$/.test(value) && !value.includes(".."), error);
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
export function validate(section: Section, value: unknown, data: Content, publishing = true) {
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
  if (section === "ivf" && publishing && next.ivf.published)
    check(Object.entries(next.ivf).every(([k,v]) => k === "logo" || k === "published" || String(v).trim()), "Complete the IVF partnership details before publishing.");
  if (section === "awards" && publishing) {
    for (const a of next.awards.filter(a => a.published))
      check(a.title.trim() && a.recipients.trim() && a.issuingOrganization.trim() && /^\d{4}$/.test(a.year) && a.description.trim() && a.photos.every(p => p.trim()), "Complete the award details before publishing.");
  }
  if (section === "institution" && publishing) {
    for (const item of [next.institution.vision, next.institution.mission])
      check(!item.published || item.text.trim(), "Complete vision or mission before publishing.");
    for (const leader of next.institution.leadership.filter(l => l.published))
      check(leader.heading.trim() && leader.name.trim() && leader.designation.trim() && leader.message.trim() && leader.photo.trim(), "Complete the leadership message and photograph.");
  }
  if (section === "DOCTORS" && publishing) {
    check(next.DOCTORS.every(d => !/\d{10}/.test(d.schedule + d.availability)), "Use {hospitalPhone} instead of a number in availability or schedules.");
    const names = new Set<string>();
    for (const d of next.DOCTORS) {
      const name = d.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/^dr/, "");
      check(name && !names.has(name), "Check for missing or duplicate doctor names.");
      names.add(name);
      if (d.published) check(d.title.trim() && d.qualification.trim() && (d.schedule.trim() || d.availability.trim()), "Complete each published doctor profile.");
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
    next.SPECIALITIES.length && next.DOCTORS.length && next.testimonials.length,
    "Keep at least one speciality, doctor and testimonial.",
  );
  check(
    next.DOCTORS.every((d) =>
      departments.some((dep) => !dep.enquiryOnly && dep.id === d.departmentId),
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
