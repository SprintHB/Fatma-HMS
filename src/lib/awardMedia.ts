import "server-only";
import { readFile } from "node:fs/promises";
import { awardAsset, type Recognition } from "./awards";
import { rows } from "./database";
import { check } from "./validate";

// Only allow existing local WebP assets or WebP uploads from the hospital's media library.
async function isWebp(path: string) {
  if (!awardAsset(path)) return false;
  let bytes: Buffer;
  if (path.startsWith("/api/media/")) {
    const [media] = await rows<{body: Uint8Array; mime: string}>(
      "SELECT mime,body FROM hms.media WHERE id=?", path.slice("/api/media/".length),
    );
    if (media?.mime !== "image/webp") return false;
    bytes = await (await import("./sharedMedia")).mediaBytes(path.slice("/api/media/".length), media.body, false);
  } else {
    try { bytes = await readFile("public" + path); }
    catch { return false; }
  }
  return bytes.length >= 20 && bytes.toString("ascii",0,4) === "RIFF" &&
    bytes.toString("ascii",8,12) === "WEBP" && ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii",12,16));
}

export async function checkAwardMedia(items: Recognition[]) {
  for (const item of items.filter(a => a.published)) {
    for (const path of [...item.photos, item.certificate].filter(Boolean))
      check(await isWebp(path), "Use an existing hospital-approved WebP photograph or certificate.");
  }
}
