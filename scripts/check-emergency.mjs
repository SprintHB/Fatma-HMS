import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { emergencyFixture, checkEmergency } from "./emergency-fixture.mjs";

export async function checkEmergencyPortal(origin, fixture) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  await checkEmergency();
  fixture.emergency = await emergencyFixture(fixture.staffId);
  const previous = fixture.permissions;
  const cookie = await fixture.login();
  const post = (body, admin = false, auth = cookie) =>
    fetch(origin + (admin ? "/api/admin/emergency" : "/api/emergency"), {
      method: "POST",
      headers: { origin, "Content-Type": "application/json", cookie: admin ? auth : "" },
      body: JSON.stringify(body),
    });
  const sample = {
    name: "Fixture Patient",
    phone: "+91 9000000000",
    age: "0",
    problem: "परीक्षण\nTest & <example>",
    key: crypto.randomUUID(),
  };
  let browser;
  try {
    for (const patch of [
      { phone: "123" },
      { age: "-1" },
      { name: "  " },
      { problem: " " },
      { problem: "x".repeat(1001) },
    ])
      assert.equal((await post({ ...sample, ...patch })).status, 400);
    assert.equal((await post({ action: "summary" }, true, "")).status, 401);
    assert.equal((await post({ action: "summary" }, true)).status, 403);
    fixture.permissions = ["emergency.view"];
    assert.equal((await post({ action: "change", id: crypto.randomUUID() }, true)).status, 403);
    fixture.permissions.push("emergency.manage", "emergency.settings");
    assert.equal(
      (await post({ action: "settings", desk: fixture.staffId, reminder_minutes: "15" }, true)).status,
      200,
    );
    if (!process.env.FH_BROWSER) return;
    browser = await createRequire(import.meta.url)("playwright-core").chromium.launch({
      executablePath: process.env.FH_BROWSER,
    });
    const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
    p.setDefaultTimeout(25000);
    await p.route("**/*", (route) =>
      route
        .request()
        .url()
        .startsWith(origin + "/")
        ? route.continue()
        : route.abort(),
    );
    const shot = async (name, locator = p) => {
      if (!process.env.FH_EMERGENCY_SHOTS) return;
      mkdirSync(process.env.FH_EMERGENCY_SHOTS, { recursive: true });
      await locator.screenshot({ path: join(process.env.FH_EMERGENCY_SHOTS, name + ".png") });
    };
    const button = (name, scope = p) => scope.getByRole("button", { name, exact: true });
    const d = p.getByRole("dialog");
    await p.goto(origin, { waitUntil: "domcontentloaded" });
    assert.equal(await p.locator("header").getByRole("link", { name: /Packages/ }).count(), 0);
    assert.equal(await p.locator("footer").getByRole("link", { name: "Health Packages" }).count(), 1);
    assert.equal(await p.locator("footer").getByRole("button", { name: "Emergency Booking" }).count(), 1);
    const header = p.locator("header");
    const desktopBooking = button("Book Appointment", header);
    const desktopEmergency = button("Emergency Booking", header);
    const bookingBox = await desktopBooking.boundingBox();
    const emergencyBox = await desktopEmergency.boundingBox();
    assert(bookingBox && emergencyBox && emergencyBox.x > bookingBox.x);
    assert(emergencyBox.height >= 44 && emergencyBox.height <= 48);

    const quickContact = p.getByRole("group", { name: "Quick contact" });
    const floatingEmergency = button("Emergency Booking", quickContact);
    const whatsapp = quickContact.getByRole("link", { name: "Chat with Fatma Hospital on WhatsApp" });
    for (const width of [320, 375, 390, 430, 640, 768, 1024, 1280, 1440, 1920]) {
      await p.setViewportSize({ width, height: 920 });
      assert(await header.evaluate((e) => e.scrollWidth <= e.clientWidth), `Navbar overflow at ${width}px`);
      const emergency = await floatingEmergency.boundingBox();
      const chat = await whatsapp.boundingBox();
      assert(emergency && chat && emergency.y + emergency.height <= chat.y);
      const size = width >= 1024 ? 54 : 48;
      assert.equal(emergency.width, size);
      assert.equal(emergency.height, size);
      const phone = await quickContact.getByRole("link", { name: "Call Fatma Hospital" }).boundingBox();
      assert(phone && chat.y + chat.height <= phone.y);
      assert.equal(chat.width, size);
      assert.equal(phone.width, size);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert(emergency.x >= 0 && emergency.x + emergency.width <= width);
      assert(chat.x >= 0 && chat.x + chat.width <= width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await button("Open navigation menu", header).click();
    const mobileNavigation = p.getByRole("dialog", { name: "Mobile navigation" });
    const mobileBooking = button("Book Appointment", mobileNavigation);
    const mobileEmergency = button("Emergency Booking", mobileNavigation);
    const mobileBookingBox = await mobileBooking.boundingBox();
    const mobileEmergencyBox = await mobileEmergency.boundingBox();
    assert(mobileBookingBox && mobileEmergencyBox && mobileEmergencyBox.x > mobileBookingBox.x);
    assert.equal(await mobileNavigation.getByRole("link", { name: "Call Emergency" }).count(), 1);
    await mobileNavigation.getByRole("button", { name: "Close navigation menu" }).click();
    await p.setViewportSize({ width: 1440, height: 920 });

    await desktopEmergency.click();
    await d.locator("textarea").waitFor();
    await p.keyboard.press("Escape");
    await d.waitFor({ state: "detached" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert(await floatingEmergency.evaluate(e => {
      const style = getComputedStyle(e);
      return style.animationName === "none" && style.boxShadow !== "none";
    }));
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await floatingEmergency.click();
    await d.locator("textarea").waitFor();
    await p.keyboard.press("Escape");
    await d.waitFor({ state: "detached" });

    await button("Emergency Booking", p.locator("main")).click();
    await d.locator("textarea").waitFor();
    assert.equal(await quickContact.isVisible(), false);
    assert.equal(await d.locator("form").getAttribute("autocomplete"), "off");
    assert.equal(await d.locator("input,textarea").count(), 4);
    assert.ok(!(await d.innerText()).includes("9297933313"));
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 920 });
      assert(await d.evaluate((e) => e.scrollWidth <= e.clientWidth));
    }
    const age = await d.locator("[name=age]").boundingBox();
    const mobile = await d.locator("[name=phone]").boundingBox();
    assert.equal(age.y, mobile.y);
    assert(Math.abs(age.width / mobile.width - 3 / 7) < 0.01);
    await shot("form", d);
    await button("Submit Emergency Request", d).click();
    await d.getByRole("alert").waitFor();
    assert.equal(await d.getByRole("heading", { name: "Need immediate help?" }).count(), 0);
    for (const name of ["name", "age", "phone", "problem"]) {
      if (name !== "name") await button("Submit Emergency Request", d).click();
      await d.locator(`[name="${name}"][aria-invalid="true"]:focus`).waitFor();
      await d.locator("[name=" + name + "]").fill(sample[name]);
    }
    await button("हिन्दी", d).click();
    assert.equal(await d.locator("textarea").inputValue(), sample.problem);
    await button("English", d).click();
    const submit = button("Submit Emergency Request", d);
    await p.context().setOffline(true);
    await submit.click();
    await d.getByText(/could not confirm/).waitFor();
    await p.context().setOffline(false);
    assert.equal(
      await d.getByRole("link", { name: "Call Emergency Department" }).getAttribute("href"),
      "tel:+919297933313",
    );
    fixture.failEmergency = true;
    await Promise.all([
      p.waitForResponse((r) => r.url().endsWith("/api/emergency") && r.status() === 503),
      submit.click(),
    ]);
    fixture.failEmergency = false;
    let reference;
    await p.route(
      "**/api/emergency",
      async (route) => {
        const response = await route.fetch();
        reference = (await response.json()).referenceNumber;
        await route.abort();
      },
      { times: 1 },
    );
    await submit.click();
    await submit.waitFor();
    await p.waitForFunction(
      () =>
        document.querySelector("dialog button[type=submit], [role=dialog] form button:not([type])")
          ?.disabled === false,
    );
    assert.ok(reference);
    await submit.evaluate((b) => {
      b.click();
      b.click();
    });
    await d.getByText("Request Sent Successfully!").waitFor();
    assert.ok((await d.innerText()).includes(reference));
    assert.equal(
      await d.getByRole("link", { name: "Call Emergency Department" }).getAttribute("href"),
      "tel:+919297933313",
    );
    await shot("success", d);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      assert(await d.evaluate((e) => e.scrollWidth <= e.clientWidth));
    }
    assert.equal(await d.getByRole("link", { name: "Visit Emergency Section" }).getAttribute("href"), "/specialities#emergency-general-medicine-rmo");
    await p.keyboard.press("Escape");
    await d.waitFor({ state: "detached" });
    console.log("Public emergency intake, validation, network loss, retry and success passed");
    await p
      .context()
      .addCookies(
        cookie
          .split("; ")
          .map((c) => ({ name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1), url: origin })),
      );
    // Emulate only the Realtime invalidation channel. Every subsequent read uses the real API.
    let signal,
      disconnect,
      joins = 0;
    await p.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
      ws.onMessage((text) => {
        const [join, ref, topic, event, payload] = JSON.parse(text.toString());
        const send = (kind, data, reply = null) => ws.send(JSON.stringify([join, reply, topic, kind, data]));
        if (event === "phx_join") {
          const binding = payload.config.postgres_changes[0];
          assert.equal(binding.table, "emergency_signal");
          joins++;
          send("phx_reply", { status: "ok", response: { postgres_changes: [{ ...binding, id: 1 }] } }, ref);
          signal = () =>
            send("postgres_changes", {
              ids: [1],
              data: {
                type: "UPDATE",
                schema: "public",
                table: "emergency_signal",
                columns: [],
                record: { version: 2 },
                old_record: {},
              },
            });
          disconnect = () => ws.close({ code: 1012, reason: "Fixture reconnect" });
        } else if (event === "heartbeat") send("phx_reply", { status: "ok", response: {} }, ref);
      });
    });
    await p.goto(origin + "/admin?tab=emergency", { waitUntil: "domcontentloaded" });
    await button("Review").first().waitFor();
    assert.equal(await button("Review").count(), 1);
    const admin = async (fields) => (await post(fields, true)).json();
    const list = await admin({ action: "list", search: reference, page: 0 });
    assert.equal(list.total, 1);
    await button("Enable sound").click();
    await p.getByText("Realtime connected").waitFor();
    assert.equal(
      (await post({ ...sample, age: "45", name: "Second Fixture", key: crypto.randomUUID() })).status,
      201,
    );
    signal();
    signal();
    await p.getByText(/New emergency request received/).waitFor({ timeout: 8500 });
    await p
      .getByText(/2 unacknowledged/)
      .first()
      .waitFor();
    await p.getByText(/New emergency request received/).waitFor({ state: "hidden" });
    await shot("dashboard");
    await disconnect();
    await p.getByText(/polling every/).waitFor();
    await p.getByText("Realtime connected").waitFor();
    assert.ok(joins >= 2);
    console.log("Mock Realtime signal and reconnect passed");
    await p.getByLabel("Reference, patient or mobile").fill(reference);
    await button("Search").click();
    await p.getByText(/1 results/).waitFor();
    await button("Review").click();
    const review = p.getByRole("dialog", { name: "Emergency review" });
    await review.getByText(sample.problem).waitFor();
    await shot("review", review);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      assert(await review.evaluate((e) => e.scrollWidth <= e.clientWidth));
    }
    assert.equal(await review.locator("a").getAttribute("href"), "tel:+919000000000");
    await button("Acknowledge Request", review).click();
    await review.getByText(/Acknowledged by Fixture Desk/).waitFor();
    await review.getByLabel("Choose staff").selectOption(fixture.staffId);
    await button("Assign Staff", review).click();
    await review.getByText("Assigned to Fixture Desk").waitFor();
    await button("Mark Contact Attempted", review).click();
    await review.getByText(/Contact attempts 1/).waitFor();
    await button("Mark Patient Contacted", review).click();
    await review.getByText("Contacted", { exact: true }).waitFor();
    await review.locator("textarea").fill("Fixture complete");
    await button("Resolve Request", review).click();
    await review.getByText("Resolved", { exact: true }).waitFor();
    await p.context().clearCookies();
    await button("Reload details", review).click();
    await p.getByText(/Emergency access ended/).waitFor();
    console.log("Emergency queue, alert, review, assignment, contact, resolution and logout passed");
  } finally {
    await browser?.close();
    fixture.permissions = previous;
    await fixture.emergency.db.close();
    delete fixture.emergency;
  }
}
