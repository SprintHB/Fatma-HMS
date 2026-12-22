import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  active,
  awardDefaults,
  awardCategory,
  blank,
  instant,
} from "../src/lib/announcements.ts";

export async function checkAnnouncements(origin, fixture) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const previous = fixture.permissions;
  const cookie = await fixture.login();
  const api = origin + "/api/admin/announcements";
  const page = async (path = "/announcements") =>
    (await fetch(origin + path)).text();
  assert.equal((await fetch(api)).status, 401);
  fixture.permissions = [];
  assert.equal((await fetch(api, { headers: { cookie } })).status, 403);
  fixture.permissions = ["events.manage"];
  async function save(item, status = 200, file) {
    const body = new FormData();
    body.set("item", JSON.stringify(item));
    if (file) body.set("file", file);
    const response = await fetch(api, {
      method: "POST",
      body,
      headers: { origin, cookie },
    });
    const result = await response.json();
    assert.equal(response.status, status, result.error);
    return result[0];
  }
  const start = "2025-01-01T00:00",
    expiry = "2099-01-01T00:00";
  const draft = await save({
    ...blank,
    title: "Fixture update",
    start,
    expiry,
  });
  const publish = {
    ...draft,
    summary: "Fixture summary",
    description: "Test only",
    homepage: true,
    status: "published",
    label: "Contact",
    href: "/contact",
  };
  await save(publish, 403);
  fixture.permissions.push("events.publish");
  await save({ ...publish, expiry: start }, 400);
  await save({ ...publish, summary: "" }, 400);
  await save({ ...publish, href: "javascript:void(0)" }, 400);
  const scheduled = await save({ ...publish, start: "2098-01-01T00:00" });
  assert.doesNotMatch(await page(), /Fixture update/);
  const visible = await save(
    { ...scheduled, start },
    200,
    new File(
      [await readFile("public/images/fatma_hospital_logo.webp")],
      "logo.webp",
    ),
  );
  assert.equal(
    (await fetch(origin + visible.attachment)).headers.get("content-type"),
    "image/webp",
  );
  assert.match(await page("/"), /Latest Announcement/);
  assert.match(await page(), /Fixture update/);
  await save(scheduled, 409);
  fixture.permissions = ["events.manage"];
  await save({ ...visible, status: "draft" }, 403);
  fixture.permissions.push("events.publish");
  const hidden = await save({ ...visible, status: "draft" });
  assert.doesNotMatch(await page("/"), /Latest Announcement/);
  const archived = await save(
    { ...hidden, status: "archived" },
    200,
    new File(["%PDF-1.4\n%%EOF"], "test.pdf"),
  );
  assert.equal(archived.status, "archived");
  assert.equal((await fetch(origin + archived.attachment)).status, 404);
  assert.equal((await fetch(origin + hidden.attachment)).status, 404);
  assert.match(
    (await fetch(origin + archived.attachment, { headers: { cookie } })).headers.get(
      "content-disposition",
    ),
    /attachment/,
  );
  assert.doesNotMatch(await page("/announcements?samples=1"), /Local sample/);
  assert.equal(instant(start), Date.parse("2024-12-31T18:30Z"));
  assert.equal(active([visible], instant(start) - 1).length, 0);
  assert.equal(active([visible], instant(expiry)).length, 0);
  const urgent = { ...visible, priority: "Urgent" },
    pin = { ...visible, pinned: true };
  assert.deepEqual(active([visible, urgent, pin, archived], instant(start)), [
    pin,
    urgent,
    visible,
  ]);
  const award = {
    ...awardDefaults,
    slug: "fixture-award",
    recipient: "Test recipient",
    name: "Fixture award",
    dates: "2026",
    event: "Fixture event",
    location: "Fixture venue",
    featured: "featured-award",
    gallery: ["award-stage"],
    review: true,
  };
  const details = "/announcements/fixture-award";
  const input = {
    ...blank,
    start,
    expiry,
    title: "Test achievement",
    summary: "Fixture only",
    description: "Award fixture",
    category: awardCategory,
    award,
  };
  const record = await save(input);
  assert.doesNotMatch(
    await page("/announcements"),
    /Test achievement|FERTIVISION/,
  );
  assert.equal((await fetch(origin + details)).status, 404);
  await save(input, 409);
  await save({ ...record, status: "published" }, 400);
  await save(
    { ...record, award: { ...award, gallery: ["featured-award"] } },
    400,
  );
  await save({ ...record, award: { ...award, featured: "../file" } }, 400);
  const approved = {
    ...record,
    award: { ...award, approved: true },
    status: "published",
  };
  fixture.permissions = ["events.manage"];
  await save(approved, 403);
  fixture.permissions.push("events.publish");
  const publishedAward = await save(approved);
  assert.match(await page(details), /Test achievement/);
  assert.match(await page("/about"), /Test achievement/);
  assert.doesNotMatch(await page("/"), /Test achievement/);
  assert.match(await page("/sitemap.xml"), /fixture-award/);
  await save({ ...publishedAward, status: "archived" });
  assert.equal((await fetch(origin + details)).status, 404);
  fixture.permissions = previous;
  console.log("Announcement lifecycle, access, media and timing passed");
}
