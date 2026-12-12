import { defaults, type Catalog, type Section } from "./catalog";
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
export function validate(section: Section, value: unknown, data: Catalog) {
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
  const next = { ...data, [section]: value } as Catalog;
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
    next.BLOG_POSTS.every((p) => next.DOCTORS.some((d) => d.id === p.authorId)),
    "A blog references a missing doctor.",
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
