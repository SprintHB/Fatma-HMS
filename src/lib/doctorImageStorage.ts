import "server-only";

import { constants } from "node:fs";
import { randomUUID } from "node:crypto";
import { link, mkdir, open, realpath, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const managedName = /^managed-[a-f0-9-]{36}\.webp$/;
const legacyBucket = process.env.HMS_PORTRAIT_BUCKET;

export const MAX_DOCTOR_IMAGE_BYTES = 5 * 1024 * 1024;
export const DOCTOR_IMAGE_API_PREFIX = "/api/doctor-images/";
const DOCTOR_STATIC_ASSET_PREFIX = "/images/assets/doctor/";
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+\.(webp|png|jpg|jpeg)$/i;
const bundled = path.resolve("public/images/assets/doctor");
const production = process.env.NODE_ENV === "production";

export function getDoctorImagesDir(): string {
  const configured = process.env.DOCTOR_IMAGES_DIR?.trim();
  if (!configured && !production) return path.resolve(".hms/doctor-images");
  if (!configured || !path.isAbsolute(configured)) throw new Error("Portrait storage unavailable.");
  return path.resolve(configured);
}

async function storageDirectory() {
  const dir = getDoctorImagesDir();
  if (!production && !process.env.DOCTOR_IMAGES_DIR) await mkdir(dir, { recursive: true, mode: 0o700 });
  const actual = await realpath(dir);
  const root = await realpath(process.cwd());
  if (actual !== dir || actual === "/" || (production && (actual === root || actual.startsWith(root + path.sep))))
    throw new Error("Invalid portrait storage directory.");
  if (production && ((await stat(dir)).mode & 0o077)) throw new Error("Unsafe portrait storage permissions.");
  return dir;
}

function sanitizeDoctorSlug(doctorSlug: string): string {
  const cleaned = doctorSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "doctor";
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
  if (!SAFE_FILENAME_RE.test(filename) || filename.includes("..")) return null;
  const dirs = production && !process.env.DOCTOR_IMAGES_DIR ? [] : [await storageDirectory()];
  for (const dir of [...dirs, bundled]) {
    try {
      const handle = await open(path.join(dir, filename), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      let buffer: Buffer;
      try {
        const stat = await handle.stat();
        if (!stat.isFile() || stat.size > 20 * 1024 * 1024) return null;
        buffer = await handle.readFile();
      } finally {
        await handle.close();
      }
      const ext = path.extname(filename).toLowerCase();
      const contentType =
        ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/webp";
      return { buffer, contentType };
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
        throw error;
      }
    }
  }

  if (managedName.test(filename) && legacyBucket) {
    const { supabaseAdmin } = await import("./supabase/admin");
    const { data, error } = await supabaseAdmin.storage.from(legacyBucket).download("portraits/" + filename);
    if (!error && data) {
      return { buffer: Buffer.from(await data.arrayBuffer()), contentType: "image/webp" };
    }
  }

  return null;
}

export async function saveDoctorPortraitWebp(file: File, doctorSlug: string): Promise<string> {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Please select an image file.");
  }
  if (file.size > MAX_DOCTOR_IMAGE_BYTES) {
    throw new Error("Portrait image must be 5 MB or smaller.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type.toLowerCase();
  const format = inputBuffer.subarray(0, 3).equals(Buffer.from([255,216,255])) ? "jpeg"
    : inputBuffer.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a","hex")) ? "png"
    : inputBuffer.toString("latin1",0,4) === "RIFF" && inputBuffer.toString("latin1",8,12) === "WEBP" ? "webp"
    : ["ftypavif","ftypavis"].includes(inputBuffer.toString("latin1",4,12)) ? "avif" : null;
  if (!format || mime !== "image/" + format) throw new Error("Invalid portrait image type.");
  if (process.env.HMS_MEDIA_STORAGE === "supabase") {
    const { doctorKey, optimizeMedia, uploadVerified } = await import("./sharedMedia");
    const filename = "shared-" + sanitizeDoctorSlug(doctorSlug).slice(0, 80) + "-" + randomUUID() + ".webp";
    const output = await optimizeMedia(inputBuffer, mime, true);
    await uploadVerified(doctorKey(filename)!, output);
    return DOCTOR_IMAGE_API_PREFIX + filename;
  }
  let webp: Buffer;
  try {
    const image = sharp(inputBuffer, { limitInputPixels: 24000000, failOn: "warning" });
    const meta = await image.metadata();
    if (meta.format !== (format === "avif" ? "heif" : format) || (meta.pages ?? 1) !== 1 ||
        !meta.width || !meta.height || Math.max(meta.width, meta.height) > 8192)
      throw new Error();
    webp = await image.rotate().resize(800, 800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90, effort: 4 }).toBuffer();
  } catch {
    throw new Error("Use a valid single portrait up to 24 megapixels and 8192 pixels per side.");
  }

  try {
    const dir = await storageDirectory();
    const filename = sanitizeDoctorSlug(doctorSlug).slice(0, 80) + "-" + randomUUID() + ".webp";
    const temp = path.join(dir, "." + randomUUID() + ".tmp");
    await writeFile(temp, webp, { flag: "wx", mode: 0o600 });
    try {
      // Publish complete bytes atomically. link fails if the destination exists.
      await link(temp, path.join(dir, filename));
    } finally {
      await unlink(temp);
    }
    // Revisions and backups can still reference replaced files. Retire manually.
    return DOCTOR_IMAGE_API_PREFIX + filename;
  } catch {
    throw new Error("Portrait storage unavailable.");
  }
}
