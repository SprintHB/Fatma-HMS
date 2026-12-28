// node --conditions=react-server scripts/check-hostinger.mjs
import assert from "node:assert/strict";
import { mkdtemp, realpath, rm, symlink } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/lib/")) return next("../src/" + name.slice(2) + ".ts", { ...context, parentURL: import.meta.url });
    return next(name, context);
  },
});
const dir = await realpath(await mkdtemp(path.join(tmpdir(), "fh-images-")));
Object.assign(process.env, {
  NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1",
  SUPABASE_SERVICE_ROLE_KEY: "fixture", DOCTOR_IMAGES_DIR: dir, HMS_PORTRAIT_BUCKET: "",
});
try {
  const { saveDoctorPortraitWebp: save, readDoctorPortraitFile: read } = await import("../src/lib/doctorImageStorage.ts");
  const source = sharp({ create: { width: 240, height: 320, channels: 3, background: "orange" } });
  const file = (bytes, type) => new File([bytes], "test", { type });
  const png = await source.png().toBuffer();
  const input = file(png, "image/png");
  const urls = await Promise.all([input, input, file(await source.jpeg().toBuffer(), "image/jpeg")].map(f => save(f, "../test")));
  assert.equal(new Set(urls).size, 3);
  for (const url of urls) {
    assert.match(url, /^\/api\/doctor-images\/test-[\da-f-]+\.webp$/);
    const image = await read(path.basename(url));
    const meta = await sharp(image.buffer).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height], ["webp", 240, 320]);
  }
  await assert.rejects(save(file(png, "image/jpeg"), "test"));
  await assert.rejects(save(file(Buffer.alloc(5242881), "image/png"), "test"));
  await assert.rejects(save(file(png.subarray(0, 12), "image/png"), "test"));
  const wide = await sharp({ create: { width: 8193, height: 1, channels: 3, background: "red" } }).png().toBuffer();
  await assert.rejects(save(file(wide, "image/png"), "test"));
  assert.equal(await read("../private.pdf"), null);
  await symlink(path.basename(urls[0]), path.join(dir, "alias.webp"));
  await assert.rejects(read("alias.webp"));
  delete process.env.DOCTOR_IMAGES_DIR;
  await assert.rejects(save(input, "test"));
  process.env.DOCTOR_IMAGES_DIR = process.cwd();
  await assert.rejects(save(input, "test"));
  console.log("Portrait fixture passed");
} finally {
  await rm(dir, { recursive: true, force: true });
}

const reports = await import("../src/lib/footfallReports.ts");
for (const preset of ["today", "7d", "month", "custom"]) {
  const range = reports.resolveIstRange(preset, "2026-01-01", "2026-01-03");
  assert.ok(range.startIso && range.endIso && range.startIso < range.endIso);
}
const report = {
  filters: { dataset: "all", preset: "today" }, dailyBreakdown: [], allowedDatasets: ["bookings", "labs", "enquiries"],
  summary: new Proxy({}, { get: () => 0 }), departments: [], bookings: [], labs: [], enquiries: [], items: [],
};
const bytes = await reports.generateFootfallXlsx(report, "Fixture");
const { default: Excel } = await import("exceljs");
const workbook = await new Excel.Workbook().xlsx.load(bytes);
assert.equal(workbook.worksheets[0].name, "Footfall Summary");
assert.equal(Buffer.from(reports.generateFootfallPdf(report, "Fixture")).subarray(0, 4).toString(), "%PDF");
console.log("IST ranges, XLSX round trip and PDF header passed");
