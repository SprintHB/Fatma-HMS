import type { PartnerEnquiryStatus } from "@/types/adminSchema";

export const PARTNER_ENQUIRY_STATUSES: PartnerEnquiryStatus[] = [
  "new",
  "contacted",
  "in_progress",
  "partnered",
  "closed",
  "spam",
];

export const PARTNER_ENQUIRY_STATUS_LABELS: Record<PartnerEnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In Progress",
  partnered: "Partnered",
  closed: "Closed",
  spam: "Spam",
};

export interface PartnerEnquiryInput {
  institute_name: string;
  contact_person_name: string;
  contact_designation: string;
  official_phone: string;
  official_email: string;
  institute_address: string;
  official_website: string | null;
  placement_cell_phone: string;
  tpo_name: string;
  dpdp_consent: boolean;
}

export type PartnerFieldKey = keyof PartnerEnquiryInput;

export type PartnerValidationResult =
  | { ok: true; data: PartnerEnquiryInput }
  | { ok: false; error: string; fieldErrors: Partial<Record<PartnerFieldKey, string>> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizePartnerPhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let cleaned = raw.trim().replace(/[\s()-]+/g, "");
  if (cleaned.startsWith("+91")) {
    cleaned = cleaned.slice(3);
  }
  if (!/^\d{10,13}$/.test(cleaned)) return null;
  if (/^(\d)\1+$/.test(cleaned)) return null;
  return cleaned;
}

export function normalizePartnerWebsite(raw: unknown): { ok: true; value: string | null } | { ok: false } {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw !== "string") return { ok: false };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > 300 || /\s/.test(trimmed)) return { ok: false };

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false };
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return { ok: false };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false };
  }
}

function cleanText(raw: unknown): string {
  return typeof raw === "string" ? raw.trim() : "";
}

export function validatePartnerEnquiryInput(raw: unknown): PartnerValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      error: "Please check all required partnership form fields.",
      fieldErrors: {},
    };
  }

  const input = raw as Record<string, unknown>;
  const fieldErrors: Partial<Record<PartnerFieldKey, string>> = {};

  const instituteName = cleanText(input.institute_name);
  if (instituteName.length < 3 || instituteName.length > 200) {
    fieldErrors.institute_name = "Enter an institute name between 3 and 200 characters.";
  }

  const contactPersonName = cleanText(input.contact_person_name);
  if (contactPersonName.length < 2 || contactPersonName.length > 120) {
    fieldErrors.contact_person_name = "Enter your full name (2–120 characters).";
  }

  const contactDesignation = cleanText(input.contact_designation);
  if (contactDesignation.length < 2 || contactDesignation.length > 120) {
    fieldErrors.contact_designation = "Enter your designation (e.g., Principal, HOD, Coordinator).";
  }

  const officialPhone = normalizePartnerPhone(input.official_phone);
  if (!officialPhone) {
    fieldErrors.official_phone = "Enter a valid 10–13 digit mobile or STD landline number.";
  }

  const officialEmail = cleanText(input.official_email).toLowerCase();
  if (!officialEmail || officialEmail.length > 160 || !EMAIL_RE.test(officialEmail)) {
    fieldErrors.official_email = "Enter a valid official email address.";
  }

  const instituteAddress = cleanText(input.institute_address);
  if (instituteAddress.length < 5 || instituteAddress.length > 400) {
    fieldErrors.institute_address = "Enter the complete institute address (5–400 characters).";
  }

  const websiteResult = normalizePartnerWebsite(input.official_website);
  if (!websiteResult.ok) {
    fieldErrors.official_website = "Enter a valid http:// or https:// website URL, or leave blank.";
  }

  const placementCellPhone = normalizePartnerPhone(input.placement_cell_phone);
  if (!placementCellPhone) {
    fieldErrors.placement_cell_phone = "Enter a valid 10–13 digit placement cell contact number.";
  }

  const tpoName = cleanText(input.tpo_name);
  if (tpoName.length < 2 || tpoName.length > 120) {
    fieldErrors.tpo_name = "Enter the Training & Placement Officer (TPO) name (2–120 characters).";
  }

  const dpdpConsent = input.dpdp_consent === true;
  if (!dpdpConsent) {
    fieldErrors.dpdp_consent = "Consent is required before submitting your partnership request.";
  }

  const firstError = Object.values(fieldErrors)[0];
  if (firstError || !officialPhone || !placementCellPhone || !websiteResult.ok) {
    return {
      ok: false,
      error: firstError || "Please check all highlighted partnership fields.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      institute_name: instituteName,
      contact_person_name: contactPersonName,
      contact_designation: contactDesignation,
      official_phone: officialPhone,
      official_email: officialEmail,
      institute_address: instituteAddress,
      official_website: websiteResult.value,
      placement_cell_phone: placementCellPhone,
      tpo_name: tpoName,
      dpdp_consent: true,
    },
  };
}
