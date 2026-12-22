import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { legacyReview } from "./localReview";

const managedName = /^managed-[a-f0-9-]{36}\.webp$/;
const bucket = process.env.HMS_PORTRAIT_BUCKET;


export const MAX_DOCTOR_IMAGE_BYTES = 5 * 1024 * 1024;
export const DOCTOR_IMAGE_API_PREFIX = "/api/doctor-images/";
const DOCTOR_STATIC_ASSET_PREFIX = "/images/assets/doctor/";
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+\.(webp|png|jpg|jpeg)$/i;
const ALLOWED_INPUT_FORMATS = new Set(["png", "jpeg", "jpg", "webp", "avif", "tiff"]);

export function getDoctorImagesDir(): string {
  const configured = process.env.DOCTOR_IMAGES_DIR?.trim();
  return path.resolve(configured || path.join(process.cwd(), "public", "images", "assets", "doctor"));
}

function sanitizeDoctorSlug(doctorSlug: string): string {
  const cleaned = doctorSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "doctor";
}

export function resolveDoctorImagePath(filename: string): string | null {
  if (!filename || filename.includes("..") || !SAFE_FILENAME_RE.test(filename)) return null;
  const dir = getDoctorImagesDir();
  const resolved = path.resolve(dir, filename);
  if (!resolved.startsWith(dir + path.sep)) return null;
  return resolved;
}

export function extractDoctorPortraitFilename(portraitUrl: string | null | undefined): string | null {
  if (!portraitUrl) return null;
  const trimmed = portraitUrl.trim();
  let filename = "";
  if (trimmed.startsWith(DOCTOR_IMAGE_API_PREFIX)) {
    filename = trimmed.slice(DOCTOR_IMAGE_API_PREFIX.length);
  } else if (trimmed.startsWith(DOCTOR_STATIC_ASSET_PREFIX)) {
    filename = trimmed.slice(DOCTOR_STATIC_ASSET_PREFIX.length);
  } else {
    return null;
  }
  return !filename.includes("..") && SAFE_FILENAME_RE.test(filename) ? filename : null;
}

export async function readDoctorPortraitFile(filename: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (managedName.test(filename)) {
    if (!bucket) return null;
    const { supabaseAdmin } = await import("./supabase/admin");
    const { data, error } = await supabaseAdmin.storage.from(bucket).download("portraits/" + filename);
    if (error || !data) return null;
    return { buffer: Buffer.from(await data.arrayBuffer()), contentType: "image/webp" };
  }
  const resolved = resolveDoctorImagePath(filename);
  if (!resolved) return null;

  try {
    const buffer = await readFile(resolved);
    const ext = path.extname(filename).toLowerCase();
    const contentType =
      ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/webp";
    return { buffer, contentType };
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return null;
    throw error;
  }
}

export async function saveDoctorPortraitWebp(file: File, doctorSlug: string): Promise<string> {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Please select an image file.");
  }
  if (file.size > MAX_DOCTOR_IMAGE_BYTES) {
    throw new Error("Portrait image must be 5 MB or smaller.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(inputBuffer).metadata();
  } catch {
    throw new Error("Uploaded file is not a supported PNG, JPG, JPEG, WebP, or AVIF image.");
  }

  if (!meta.format || !ALLOWED_INPUT_FORMATS.has(meta.format) || !meta.width || !meta.height) {
    throw new Error("Unsupported portrait format. Use PNG, JPG, JPEG, WebP, or AVIF.");
  }

  const webpBuffer = await sharp(inputBuffer)
    .rotate()
    .resize(800, 800, { fit: "cover", position: "top" })
    .webp({ quality: 84, effort: 4 })
    .toBuffer();

  if (!legacyReview && process.env.HMS_DATABASE === "supabase") {
    if (!bucket) throw new Error("The private portrait bucket is not configured.");
    const { supabaseAdmin } = await import("./supabase/admin");
    const filename = "managed-" + crypto.randomUUID() + ".webp";
    const { error } = await supabaseAdmin.storage.from(bucket).upload(
      "portraits/" + filename, webpBuffer, { contentType: "image/webp", upsert: false },
    );
    if (error) throw new Error("Could not store the portrait.");
    return DOCTOR_IMAGE_API_PREFIX + filename;
  }
  const dir = getDoctorImagesDir();
  await mkdir(dir, { recursive: true });

  const safeSlug = sanitizeDoctorSlug(doctorSlug);
  const filename = `${safeSlug}-${Date.now()}.webp`;
  const targetPath = resolveDoctorImagePath(filename);
  if (!targetPath) {
    throw new Error("Could not generate a safe filename for the portrait.");
  }

  await writeFile(targetPath, webpBuffer);
  return `${DOCTOR_IMAGE_API_PREFIX}${filename}`;
}

export async function deleteDoctorPortraitFile(
  portraitUrl: string | null | undefined,
  supabaseAdmin: SupabaseClient,
): Promise<void> {
  const filename = extractDoctorPortraitFilename(portraitUrl);
  // Static originals and historical managed uploads are retained for review.
  if (!filename || managedName.test(filename) || portraitUrl?.startsWith(DOCTOR_STATIC_ASSET_PREFIX)) return;

  const targetPath = resolveDoctorImagePath(filename);
  if (!targetPath) return;

  const apiUrl = `${DOCTOR_IMAGE_API_PREFIX}${filename}`;
  const staticUrl = `${DOCTOR_STATIC_ASSET_PREFIX}${filename}`;
  const { count, error } = await supabaseAdmin
    .from("doctors")
    .select("id", { count: "exact", head: true })
    .or(`portrait_url.eq.${apiUrl},portrait_url.eq.${staticUrl}`);

  if (error) {
    throw new Error(`Could not verify portrait references before delete: ${error.message}`);
  }
  if ((count ?? 0) > 0) {
    return;
  }

  try {
    await unlink(targetPath);
  } catch (unlinkError) {
    if ((unlinkError as NodeJS.ErrnoException)?.code !== "ENOENT") {
      throw unlinkError;
    }
  }
}
