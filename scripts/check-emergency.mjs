import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { emergencyFixture, checkEmergency, installPatientRegistry } from "./emergency-fixture.mjs";

export async function checkEmergencyPortal(origin, fixture) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  await checkEmergency();
  fixture.emergency = await emergencyFixture(fixture.staffId);
  await installPatientRegistry(fixture.emergency.db);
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
    if (!process.env.FH_BROWSER) {
      const urgent = { ...sample, problem: "Repeated urgent fixture", key: crypto.randomUUID() };
      const firstUrgent = await post(urgent);
      assert.equal(firstUrgent.status, 201);
      assert.equal((await firstUrgent.json()).possibleDuplicate, false);
      const repeatedUrgent = await post({ ...urgent, key: crypto.randomUUID() });
      assert.equal(repeatedUrgent.status, 201);
      assert.equal((await repeatedUrgent.json()).possibleDuplicate, true);
      return;
    }
    browser = await createRequire(import.meta.url)("playwright-core").chromium.launch({
      executablePath: process.env.FH_BROWSER,
    });
    const context = await browser.newContext({ viewport: { width: 1440, height: 920 } });
    const p = await context.newPage();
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
    // Measure both fields in one animation frame during the modal entrance.
    const [age, mobile] = await d.evaluate(dialog =>
      ["age", "phone"].map(name => dialog.querySelector("[name=" + name + "]").getBoundingClientRect().toJSON()),
    );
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
    fixture.permissions.push("dashboard.view");
    await context.addInitScript(() => {
      window.sirens = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.sirens++;
        return start.apply(this, args);
      };
    });
    await p.evaluate(id => localStorage.setItem("emergency-sound-" + id,
      JSON.stringify({enabled:false, muted:true, volume:0, repeat:0})), fixture.staffId);
    await p.goto(origin + "/admin?tab=emergency", { waitUntil: "domcontentloaded" });
    await button("Review").first().waitFor();
    assert.equal(await button("Review").count(), 1);
    const admin = async (fields) => (await post(fields, true)).json();
    const list = await admin({ action: "list", search: reference, page: 0 });
    assert.equal(list.total, 1);
    const activate = async page => {
      await page.keyboard.press("Tab");
      await page.getByText(/Emergency sound .* Enabled/).waitFor();
      assert.equal(await page.getByRole("button", {name: /mute sound/i}).count(), 0);
    };
    await activate(p);
    await p.waitForFunction(() => window.sirens === 1);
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
    assert.equal(await p.evaluate(() => window.sirens), 2);
    const nav = p.locator(".emergency-nav");
    await button("Dashboard").click();
    const hero = p.getByRole("link", { name: /Emergency Bookings/ });
    await hero.waitFor();
    assert.match(await hero.innerText(), /2/);
    for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
      await p.setViewportSize({ width, height: 850 });
      await p.waitForTimeout(250);
      assert(await hero.evaluate(e => e.getBoundingClientRect().right <= innerWidth), "hero " + width);
      assert(await nav.evaluate(e => e.scrollWidth <= e.clientWidth), "sidebar " + width);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "dashboard " + width);
    }
    const phases = await nav.evaluate(button => {
      const animation = button.getAnimations()[0];
      animation.pause();
      const samples = [0, 990, 1000, 1990].map(ms => {
        animation.currentTime = ms;
        return [getComputedStyle(button).backgroundColor, getComputedStyle(button.querySelector("svg")).color];
      });
      animation.play();
      return samples;
    });
    const on = ["rgb(220, 38, 38)", "rgb(255, 255, 255)"];
    const off = ["rgb(15, 23, 42)", "rgb(220, 38, 38)"];
    assert.deepEqual(phases, [on, on, off, off]);
    await shot("welcome");
    await button("Collapse sidebar").click();
    await p.waitForTimeout(300);
    assert.equal(await nav.evaluate(e => getComputedStyle(e).animationName), "emergency-switch");
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await nav.evaluate(e => getComputedStyle(e).backgroundColor), "rgb(220, 38, 38)");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await button("Expand sidebar").click();
    await hero.click();
    await p.getByText(/Emergency sound .* Enabled/).click();
    assert.equal(await p.getByLabel("Repeat notification").inputValue(), "30");
    assert.equal(await p.getByRole("slider").inputValue(), "65");
    fixture.failEmergency = true;
    signal();
    await p.getByText(/Emergency updates unavailable/).waitFor();
    await p.getByLabel("Repeat notification").selectOption("15");
    await p.getByRole("slider").fill("40");
    await p.waitForFunction(() => window.sirens === 3);
    fixture.failEmergency = false;
    signal();
    await p.getByText(/Emergency updates unavailable/).waitFor({ state: "hidden" });
    assert.equal(await p.getByRole("slider").getAttribute("min"), "1");
    assert.equal(await p.getByText("Play once").count(), 0);
    assert.equal(await p.getByLabel("Sound enabled").count(), 0);
    await p.getByLabel("Repeat notification").selectOption("60");
    await button("Test Emergency Sound").click();
    await p.waitForFunction(() => window.sirens === 4);
    // A second tab has its own audio policy but shares this operator's preferences.
    const other = await p.context().newPage();
    await other.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
    await other.goto(origin + "/admin?tab=emergency", {waitUntil:"domcontentloaded"});
    await other.getByText(/Emergency sound/).waitFor();
    await activate(other);
    await other.getByText(/Emergency sound .* Enabled/).click();
    assert.equal(await other.getByRole("slider").inputValue(), "40");
    assert.equal(await other.evaluate(() => window.sirens), 0);
    await other.getByRole("slider").fill("55");
    await p.getByText("Volume 55%").waitFor();
    await other.close();
    await p.bringToFront();
    // Replace one pending request between reads. The total stays at two.
    const remaining = (await admin({ action: "list", status: "new", page: 0 })).items.find(item => item.reference_number !== reference);
    const prior = (await admin({action: "review", id: remaining.id})).record;
    await admin({action:"change", operation:"acknowledged", id:prior.id, revision:prior.revision});
    assert.equal((await post({ ...sample, name:"Third Fixture", key:crypto.randomUUID() })).status, 201);
    // No signal here. The existing polling fallback must detect the newer arrival.
    await p.waitForFunction(() => window.sirens === 5, null, {timeout:22000});
    assert.match(await nav.getAttribute("aria-label"), /2 unacknowledged/);
    await shot("dashboard");
    await disconnect();
    await p.getByText(/polling every/).waitFor();
    await p.getByText("Realtime connected").waitFor();
    assert.ok(joins >= 2);
    console.log("Mock Realtime signal and reconnect passed");
    await p.getByLabel("Reference, patient or mobile").fill(reference);
    await button("Search").click();
    await p.getByText(/1 results/).waitFor();
    await button("Manage Alert Contacts").click();
    const contacts = p.getByRole("dialog", { name: "Manage Alert Contacts" });
    await button("Add contact", contacts).click();
    await contacts.getByLabel("Contact name").fill("Fixture Contact");
    await contacts.getByLabel(/WhatsApp number/).fill("+1 (555) 555-0123");
    await contacts.getByLabel(/This contact agreed/).check();
    await contacts.getByLabel("Enable notifications").check();
    await button("Save contact", contacts).click();
    await contacts.getByText("Fixture Contact").waitFor();
    assert(await button("Send test message", contacts).isDisabled());
    for (const width of [320, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 920 });
      assert(await contacts.evaluate(e => e.scrollWidth <= e.clientWidth));
    }
    await button("Edit", contacts).click();
    await contacts.getByLabel("Enable notifications").uncheck();
    await button("Save contact", contacts).click();
    await contacts.getByText(/Disabled .* Consent recorded/).waitFor();
    p.once("dialog", dialog => dialog.accept());
    await button("Delete", contacts).click();
    await contacts.getByText("No contacts configured.").waitFor();
    await button("Close", contacts).click();
    console.log("Emergency contact creation, responsive modal, disable and removal passed");
    await button("Review").click();
    const review = p.getByRole("dialog", { name: "Emergency review" });
    await review.getByText(sample.problem).waitFor();
    await review.getByText("No alerts queued.").waitFor();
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
    await p.locator('.emergency-nav[aria-label*="1 unacknowledged"]').waitFor();
    const second = (await admin({ action: "list", status: "new", page: 0 })).items[0];
    const record = (await admin({action:"review", id:second.id})).record;
    await admin({action:"change", operation:"acknowledged", id:second.id, revision:record.revision});
    signal();
    await p.locator('.emergency-nav[data-pending="false"]').waitFor();
    assert.equal(await nav.evaluate(e => getComputedStyle(e).animationName), "none");
    await p.context().clearCookies();
    await button("Reload details", review).click();
    await p.getByText(/Emergency access ended/).waitFor();
    const urgent = { ...sample, problem: "Repeated urgent fixture", key: crypto.randomUUID() };
    const firstUrgent = await post(urgent);
    assert.equal(firstUrgent.status, 201);
    assert.equal((await firstUrgent.json()).possibleDuplicate, false);
    const repeatedUrgent = await post({ ...urgent, key: crypto.randomUUID() });
    assert.equal(repeatedUrgent.status, 201);
    assert.equal((await repeatedUrgent.json()).possibleDuplicate, true);
    console.log("Emergency queue, alert, review, assignment, contact, resolution and logout passed");
  } finally {
    await browser?.close();
    fixture.permissions = previous;
    await fixture.emergency.db.close();
    delete fixture.emergency;
  }
}
