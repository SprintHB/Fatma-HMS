// node --conditions=react-server scripts/check-hostinger.mjs
import assert from "node:assert/strict";
import { mkdtemp, realpath, rm, symlink } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { resolveTestModule } from "./resolve-test-module.mjs";
import sharp from "sharp";
import nextConfig from "../next.config.mjs";

assert.ok(nextConfig && typeof nextConfig === "object" && !Array.isArray(nextConfig));
assert.ok(nextConfig.serverExternalPackages?.includes("exceljs"));
assert.equal(nextConfig.output, undefined);
assert.equal(nextConfig.reactStrictMode, true);
assert.equal(nextConfig.outputFileTracingRoot, process.cwd());
assert.deepEqual(nextConfig.experimental.optimizePackageImports, ["lucide-react"]);
const configuredHeaders = await nextConfig.headers();
const privateHeaders = configuredHeaders.filter(({ source }) => source !== "/images/assets/doctor/dr_rajeev_kumar.png");
assert.equal(privateHeaders.length, 12);
for (const rule of privateHeaders) {
  assert.deepEqual(rule.headers, [
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
    { key: "Cache-Control", value: "private, no-store" },
  ]);
}
assert.deepEqual(
  configuredHeaders.find(({ source }) => source === "/images/assets/doctor/dr_rajeev_kumar.png")?.headers,
  [
    { key: "Content-Type", value: "image/jpeg" },
    { key: "X-Content-Type-Options", value: "nosniff" },
  ],
);
assert.deepEqual(await nextConfig.redirects(), [
  { source: "/portal/admin", destination: "/admin", permanent: false },
  { source: "/portal/patient", destination: "/patient", permanent: false },
  { source: "/staff/login", destination: "/admin/login", permanent: false },
  { source: "/staff/dashboard", destination: "/admin", permanent: false },
]);
registerHooks({
  resolve(name, context, next) {
    return resolveTestModule(name, context, next);
  },
});
const dir = await realpath(await mkdtemp(path.join(tmpdir(), "fh-images-")));
Object.assign(process.env, {
  NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1",
  SUPABASE_SERVICE_ROLE_KEY: "fixture", DOCTOR_IMAGES_DIR: dir, HMS_PORTRAIT_BUCKET: "",
  // Exercise the local Hostinger filesystem portrait store even when CI sets HMS_MEDIA_STORAGE=supabase.
  HMS_MEDIA_STORAGE: "",
});
try {
  const { saveDoctorPortraitWebp: save, readDoctorPortraitFile: read } = await import("../src/lib/doctorImageStorage.ts");
  const source = sharp({ create: { width: 240, height: 320, channels: 3, background: "orange" } });
  const file = (bytes, type) => new File([bytes], "test", { type });
  const png = await source.png().toBuffer();
  const input = file(png, "image/png");
  const urls = [
    await save(input, "../test"),
    await save(file(await source.jpeg().toBuffer(), "image/jpeg"), "../test"),
    await save(input, "../test"),
  ];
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
const today = reports.getIstYmd();
const report = {
  filters: { dataset: "all", preset: "today", from: today, to: today, status: "", departmentId: "", search: "" },
  dailyBreakdown: [{ dateIst: today, total: 3, bookings: 1, enquiries: 1, labs: 1 }],
  allowedDatasets: ["bookings", "labs", "enquiries"],
  summary: {
    totalFootfall: 3,
    bookingsTotal: 1,
    bookingsPending: 1,
    bookingsConfirmed: 0,
    bookingsCompleted: 0,
    bookingsWebsiteCount: 1,
    enquiriesTotal: 1,
    enquiriesNew: 1,
    enquiriesResolved: 0,
    labsTotal: 1,
    labsDelivered: 0,
  },
  departments: [],
  bookings: [{
    reference: "SYN-BOOKING-001", submittedIst: `${today} 09:00 AM`, patientName: "Synthetic Test Patient",
    phone: "0000000000", email: "fixture@example.invalid", department: "Synthetic Department",
    doctor: "Synthetic Doctor", preferredDate: today, preferredSlot: "Morning", confirmedDate: "",
    confirmedSlot: "", source: "Website", status: "pending", assignedStaff: "Synthetic Staff",
    patientNotes: "Synthetic fixture only", staffRemarks: "",
  }],
  enquiries: [{
    reference: "SYN-ENQUIRY-001", submittedIst: `${today} 10:00 AM`, type: "General Enquiry",
    senderName: "Synthetic Enquirer", phone: "0000000001", email: "enquiry@example.invalid",
    callbackTime: "", department: "Synthetic Department", status: "new", assignedStaff: "Synthetic Staff",
    message: "Synthetic enquiry fixture", internalNotes: "", resolvedAtIst: "",
  }],
  labs: [{
    reference: "SYN-LAB-001", submittedIst: `${today} 11:00 AM`, patientName: "Synthetic Lab Patient",
    phone: "0000000002", testDate: today, testService: "Synthetic Test", patientReference: "SYN-PATIENT-001",
    status: "pending", assignedStaff: "Synthetic Staff", verifiedBy: "", verifiedAtIst: "",
    deliveredAtIst: "", staffRemarks: "",
  }],
  items: [],
  totalCount: 3,
  page: 1,
  pageSize: 5000,
  truncated: false,
};
const bytes = await reports.generateFootfallXlsx(report, "Fixture");
const { default: Excel } = await import("exceljs");
const workbook = await new Excel.Workbook().xlsx.load(bytes);
assert.equal(workbook.worksheets[0].name, "Footfall Summary");
assert.deepEqual(
  workbook.worksheets.map(sheet => sheet.name),
  ["Footfall Summary", "Patient Bookings", "Enquiry Messages", "Lab Report Requests"],
);
assert.equal(workbook.getWorksheet("Patient Bookings").getCell(2, 3).value, "Synthetic Test Patient");
const pdf = Buffer.from(reports.generateFootfallPdf(report, "Fixture"));
assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
assert.ok(pdf.includes(Buffer.from("Synthetic Test Patient")));
console.log("IST ranges and synthetic XLSX/PDF generation passed");
