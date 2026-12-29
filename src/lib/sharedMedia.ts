import "server-only";
import sharp from "sharp";
import { createHash } from "node:crypto";

export const sharedWrites = () => process.env.HMS_MEDIA_STORAGE === "supabase";
export const doctorKey = (name: string) => {
  const match = /^shared-([a-z0-9-]{1,80})-([0-9a-f-]{36}\.webp)$/.exec(name);
  return match && `portraits/${match[1]}/${match[2]}`;
};

let processing = 0;
export async function optimizeMedia(bytes: Buffer, mime: string, portrait: boolean) {
  if (!bytes.length || bytes.length > 5242880 || processing >= 2)
    throw new Error("Invalid size or image processor busy.");
  processing++;
  try {
    const source = sharp(bytes, { limitInputPixels: 24000000, failOn: "warning" });
    const meta = await source.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format) || mime !== "image/" + meta.format ||
        (meta.pages ?? 1) !== 1 || Math.max(meta.width, meta.height) > 8192) throw new Error();
    const resized = source.rotate().resize(portrait
      ? { width: 800, height: 800, fit: "contain", background: "#ffffff" }
      : { width: 1920, height: 1440, fit: "inside", withoutEnlargement: true });
    let output = await resized.clone().webp({ quality: 84 }).toBuffer();
    if (portrait && output.length > 81920) output = await resized.webp({ quality: 77 }).toBuffer();
    if (output.length > 5242880) throw new Error();
    return output;
  } catch {
    throw new Error("Use a single PNG, JPEG or WebP up to 24 megapixels and 8192 pixels per side.");
  } finally {
    processing--;
  }
}

const privateBucket = "fatma-private-media";

async function bucket() {
  const { supabaseAdmin } = await import("./supabase/admin");
  return supabaseAdmin.storage.from(privateBucket);
}

async function download(key: string) {
  const { data, error } = await (await bucket()).download(key);
  if (error || !data || data.size > 5242880) throw new Error("Media unavailable.");
  return Buffer.from(await data.arrayBuffer());
}

export async function uploadVerified(key: string, bytes: Buffer) {
  const { supabaseAdmin } = await import("./supabase/admin");
  const info = await supabaseAdmin.storage.getBucket(privateBucket);
  if (info.error || info.data?.id !== privateBucket || info.data.public !== false)
    throw new Error("Private media storage unavailable.");
  const { error } = await (await bucket()).upload(key, bytes, {
    contentType: "image/webp", upsert: false, cacheControl: "0",
  });
  if (error || !(await download(key)).equals(bytes)) throw new Error("Media upload could not be verified.");
  // Keep uncertain commits for offline reconciliation. Never compensate by deleting a referenced object.
  return Buffer.from("storage:v1:" + key + ":" + createHash("sha256").update(bytes).digest("hex"));
}

export function mediaPointer(id: string, body: Uint8Array) {
  if (body.length > 256) return null;
  const match = /^storage:v1:((?:gallery|portraits\/[a-z0-9-]{1,80})\/([a-f0-9]{64})\.webp):([a-f0-9]{64})$/.exec(Buffer.from(body).toString());
  return match && match[2] === id ? { key: match[1], hash: match[3] } : null;
}

// Authorization always runs before this per-worker source cache.
export function sourceCache(load: (key: string) => Promise<Buffer>, limit = 32 * 1024 * 1024) {
  const cache = new Map<string, Buffer>();
  const pending = new Map<string, Promise<Buffer>>();
  let size = 0;
  function evict(key: string) {
    size -= cache.get(key)?.length ?? 0;
    cache.delete(key);
    pending.delete(key);
  }
  const read = async (key: string, visible: boolean): Promise<Buffer> => {
    if (!visible) {
      evict(key);
      return load(key);
    }
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }
    const existing = pending.get(key);
    if (existing) return existing;
    const request: Promise<Buffer> = load(key).then(bytes => {
      if (pending.get(key) !== request) return bytes;
      cache.set(key, bytes);
      size += bytes.length;
      while (size > limit) {
        const oldest = cache.keys().next().value!;
        size -= cache.get(oldest)!.length;
        cache.delete(oldest);
      }
      return bytes;
    }).finally(() => { if (pending.get(key) === request) pending.delete(key); });
    pending.set(key, request);
    return request;
  };
  return Object.assign(read, { evict });
}
export const readShared = sourceCache(download);
export async function mediaBytes(id: string, body: Uint8Array, visible: boolean) {
  const pointer = mediaPointer(id, body);
  if (!pointer) return Buffer.from(body);
  const bytes = await readShared(pointer.key, visible);
  if (createHash("sha256").update(bytes).digest("hex") !== pointer.hash) throw new Error("Media mismatch.");
  return bytes;
}
export const imagePolicy = (visible: boolean) => visible
  ? "public, max-age=86400, s-maxage=0, must-revalidate"
  : "private, no-store";

// A selected upload must belong to the edited profile, even if the client
// supplies a valid media ID from another editor.
export async function portraitForProfile(profile: string, url: string) {
  const id = /^\/api\/media\/([a-f0-9]{64})$/.exec(url)?.[1];
  if (!id || !sharedWrites()) return false;
  const { rows } = await import("./database");
  const [row] = await rows<{body: Uint8Array}>(
    "SELECT body FROM hms.media WHERE id=? AND mime='image/webp'", id);
  return !!row && mediaPointer(id, row.body)?.key === "portraits/" + profile + "/" + id + ".webp";
}
