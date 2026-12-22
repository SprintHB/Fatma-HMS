import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
export async function checkRequests(origin, fixture) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const cookie = await fixture.login();
  async function call(queue, action, body = {}, expected = 200, auth = cookie) {
    const res = await fetch(origin + "/api/admin/requests", {
      method: "POST",
      headers: { origin, cookie: auth, "content-type": "application/json" },
      body: JSON.stringify({ queue, action, ...body }),
    });
    assert.equal(
      res.status,
      expected,
      queue + " " + action + " expected " + expected + " received " + res.status,
    );
    assert.match(res.headers.get("cache-control"), /no-store/);
    return res.json();
  }
  const dashboard=async()=> (await fetch(origin+"/api/admin?module=dashboard",{headers:{cookie}})).json()
  fixture.permissions=["dashboard.view"];
  const restricted=await dashboard();
  assert.deepEqual(restricted.pendingBookings,[]);
  assert.equal(restricted.stats.pending_confirmations,undefined);
  fixture.permissions.push("bookings.view");
  assert.equal((await dashboard()).pendingBookings.length,2);
  fixture.permissions=[];
  const booking = fixture.requests.find((r) => r.status === "pending"),
    lab = fixture.requests.find((r) => r.status === "new");
  const change = (r, fields, code = 200) =>
    call(
      r === lab ? "labs" : "bookings",
      "update",
      { id: r.id, revision: r.updated_revision, ...fields },
      code,
    );
  await call("labs", "list", {}, 401, "");
  await call("labs", "list", {}, 403);
  fixture.permissions = ["labs.assigned", "bookings.assigned"];
  for (const queue of ["labs", "bookings"]) assert.equal((await call(queue, "list")).items.length, 0);
  await change(lab, { status: "under_verification" }, 404);
  fixture.permissions = ["labs.view", "bookings.view"];
  assert.equal((await call("bookings", "list", { search: "Test enquiry" })).items.length, 2);
  assert.equal((await call("bookings", "list", { page: 2 })).items.length, 0);
  assert.equal((await call("labs", "metrics")).new, 1);
  assert.equal((await call("labs","list",{date:"2000-01-01",service:"test:sugar"})).total,1);
  assert.equal((await call("labs","list",{date:"2000-01-02"})).total,0);
  assert.equal((await fetch(origin+"/dev/otp")).status,404);
  for(const [queue,r] of [["labs",lab],["bookings",booking]]){
    const id=r.id;
    await call(queue,"messagePreview",{id},403);
    fixture.permissions.push(queue+".update");
    const consent=r.consent_at;
    assert.ok(consent);
    r.consent_at=null;
    await call(queue,"messagePreview",{id},403);
    r.consent_at=consent;
    const p=await call(queue,"messagePreview",{id});
    assert.equal(p.phone,"919000000000");
    assert.equal(p.slot,"");
    assert.equal(p.schedule,undefined);
    assert.ok(!("patient_notes" in p||"service_name" in p));
    const draft={id,revision:p.revision,language:"hi",provider:p.provider,template:p.options[0]};
    await call(queue,"messageDraft",{...draft,template:"confirmed"},400);
    const messageId=(await call(queue,"messageDraft",draft)).id;
    for(const [status,code] of [["manually_sent",409],["delivered",400],["opened",200],["manually_sent",200],["cancelled",409]])await call(queue,"messageStatus",{id,messageId,status},code);
    assert.equal((await call(queue,"messageHistory")).items[0].status,"manually_sent");
    fixture.permissions=[queue+".assigned",queue+".update"];
    assert.equal((await call(queue,"messageHistory")).items.length,0);
    await call(queue,"messagePreview",{id},404);
    fixture.permissions=["labs.view","bookings.view"];
  }
  const flag = { service: "test:sugar", visible: false };
  await call("labs", "catalog", flag, 403);
  fixture.permissions.push("labs.catalog");
  await call("labs", "catalog", flag);
  const choices = await (await fetch(origin + "/api/enquiry")).json();
  assert.ok(!choices.tests.some((o) => o.id === flag.service));
  await call("labs", "catalog", { ...flag, visible: true });
  await change(lab, { verify: true }, 403);
  await change(booking, { status: "confirmed" }, 403);
  fixture.permissions.push(
    "labs.update",
    "labs.assign",
    "labs.verify",
    "labs.release",
    "bookings.assign",
    "bookings.update",
    "bookings.confirm",
  );
  await change(lab, { status: "delivered", delivered: true }, 409);
  await change(lab, { status: "under_verification", staff: fixture.staffId });
  await change(lab, { status: "ready" });
  await change(lab, { status: "delivered", delivered: true }, 409);
  await change(lab, { verify: true });
  await change(lab, { status: "delivered" }, 409);
  await change(lab, { status: "delivered", delivered: true });
  assert.ok(lab.delivered_at);
  assert.equal((await call("labs","metrics")).unresolved,0);
  await change(booking, { status: "contacted", staff: fixture.staffId, notes: "Synthetic contact" });
  await change(booking, { status: "confirmed" }, 400);
  const date = new Date(Date.now() + 864000000).toISOString().slice(0, 10);
  const preference = booking.preferred_slot;
  await change(booking, { status: "confirmed", date, time: "10:00" });
  await change(booking, { status: "rescheduled", date, time: "11:00" });
  await change(booking, { status: "pending" }, 409);
  await change(booking, { revision: 0, notes: "Stale" }, 409);
  assert.equal(booking.preferred_slot, preference);
  assert.equal(booking.confirmed_slot, "11:00");
  const revised=await call("bookings","messagePreview",{id:booking.id});
  assert.equal(revised.slot,date+" 11:00 IST");
  assert.equal(revised.options[0],"rescheduled");
  assert.equal((await call("bookings", "list", { status: "rescheduled" })).items.length, 1);
  fixture.permissions = ["bookings.assigned", "labs.assigned"];
  for (const queue of ["labs", "bookings"]) assert.equal((await call(queue, "list")).items.length, 1);
  console.log(
    "Request API checks passed for role isolation, filters, assignment, verification, delivery and rescheduling",
  );
  if (process.env.FH_BROWSER) {
    const browser = await createRequire(import.meta.url)("playwright-core").chromium.launch({
      executablePath: process.env.FH_BROWSER,
    });
    try {
      const p = await browser.newPage();
      p.setDefaultTimeout(20000);
      await p.route("**/*", (route) =>
        route.request().resourceType() !== "image" &&
        route
          .request()
          .url()
          .startsWith(origin + "/")
          ? route.continue()
          : route.abort(),
      );
      const shot = async (name) => {
        if (process.env.FH_SHOTS)
          await p.screenshot({ path: join(process.env.FH_SHOTS, name + ".png"), fullPage: false });
      };
      for (const width of [320, 390, 768, 1024, 1440]) {
        console.log("Checking viewport", width);
        await p.setViewportSize({ width, height: 900 });
        await p.goto(origin + "/patient?tab=reports", { waitUntil: "domcontentloaded" });
        await p.locator("input[name=phone]").waitFor();
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width === 390) await shot("lab-mobile");
        await p.goto(origin + "/#open-appointment", { waitUntil: "domcontentloaded" });
        const modal = p.getByRole("dialog");
        await modal.locator("textarea").waitFor();
        assert.ok(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth));
        if (width === 1440) await shot("appointment");
      }
      const form = p.getByRole("dialog");
      await form.getByRole("combobox").first().fill("kidney care");
      await form.getByRole("combobox").first().press("Enter");
      await form.locator("select").first().selectOption("dr-manoj-gupta");
      await form.locator("[name=date]").fill(date);
      await form.locator("[name=time]").selectOption({ index: 1 });
      await form.locator("[name=name]").fill("Synthetic Patient");
      await form.locator("[name=phone]").fill("9000000001");
      await form.locator("textarea").fill("परीक्षण");
      await form.getByRole("button",{name:"Kidney stones",exact:true}).click();
      await form.getByText("हिन्दी", { exact: true }).click();
      assert.equal(await form.locator("textarea").inputValue(), "परीक्षण, Kidney stones");
      await form.getByRole("button",{name:"और विकल्प"}).click();
      await form.getByRole("button",{name:"बुखार",exact:true}).click();
      const notes="परीक्षण, Kidney stones, बुखार";
      assert.equal(await form.locator("textarea").inputValue(),notes);
      assert.equal(await form.getByRole("checkbox").count(),1);
      await form.locator("[name=consent]").check();
      await form.locator(".btn-primary").click();
      await form.getByText(/FH-OPD-/).waitFor();
      const appointmentRef=(await form.getByText(/FH-OPD-/).innerText()).match(/FH-OPD-[A-F0-9]{8}/)[0];
      await p.goto(origin + "/patient?tab=reports", { waitUntil: "domcontentloaded" });
      await p.evaluate(()=>Object.defineProperty(crypto,"randomUUID",{value:undefined}));
      await p.locator("[name=name]").fill("Synthetic Lab");
      await p.locator("[name=phone]").fill("9000000002");
      await p.locator("[name=date]").fill("2020-01-01");
      await p.getByRole("combobox").fill("blood sugar");
      await p.getByRole("combobox").press("Enter");
      assert.equal(await form.getByRole("checkbox").count(),1);
      await p.locator("[name=consent]").check();
      await form.locator(".btn-primary").click();
      await p.getByText(/FH-LAB-/).waitFor();
      const labReference=(await p.getByText(/FH-LAB-/).innerText()).match(/FH-LAB-\d{8}-[A-F0-9]{8}/)[0];
      await p.goto(origin + "/");
      const trigger = p.locator('a.quick-action[href="/patient?tab=reports"]');
      await trigger.click();
      await form.getByRole("combobox").fill("मेरी जाँच");
      await form.getByRole("combobox").press("Enter");
      await form.getByText("English",{exact:true}).click();
      assert.equal(await form.getByRole("combobox").inputValue(),"मेरी जाँच");
      assert.equal(await form.locator("textarea").count(),0);
      assert.equal(p.url(),origin+"/");
      await p.keyboard.press("Escape");
      await form.waitFor({state:"hidden"});
      await p.evaluate(() => localStorage.removeItem("fh-language"));
      for (const [route, selector, context] of [
        ["/", "header button:visible", false],
        ["/", "button:has-text('Enquire about package')", true],
        ["/", "button:has-text('Book a consultation')", true],
        ["/", "a.quick-action[href='#open-appointment']", false],
        ["/", "button[aria-label^='Book appointment with']", true],
        ["/blogs/5-golden-rules-for-normal-delivery", "button:has-text('Book OPD Consultation')", true],
        ["/doctors", "button:has-text('Book Appointment')", true],
        ["/specialities#nephrology", "button:has-text('Book a consultation')", true],
        ["/about", "button:has-text('Book an OPD Consultation')", false],
        ["/contact", "button.quick-action:has-text('Book an Appointment')", false],
      ]) {
        await p.goto(origin + route, { waitUntil: "domcontentloaded" });
        console.log("Checking CTA", route, selector);
        const button =
          route === "/doctors"
            ? p.locator("main button:has-text('Book Appointment')").first()
            : selector.startsWith("header")
              ? p.getByRole("button", { name: "Book Appointment", exact: true }).first()
              : p.locator(selector).first();
        await button.waitFor();
        await p.waitForLoadState("load");
        await button.click();
        await form.locator("textarea").waitFor();
        assert.equal(await form.locator("input[name=date]").count(), context ? 0 : 1);
        if (context) {
          assert.equal(await form.getByText("Selection unavailable").count(), 0);
          await form.getByText("Switch to general booking").click();
          await form.locator("[name=date]").waitFor();
        }
      }
      await p
        .context()
        .addCookies(
          cookie
            .split("; ")
            .map((c) => ({ name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1), url: origin })),
        );
      fixture.permissions = ["labs.view", "bookings.view", "labs.update", "labs.verify", "bookings.confirm", "bookings.update"];
      fixture.permissions.push("dashboard.view");
      await p.goto(origin+"/admin?tab=dashboard");
      const labPanel=p.getByRole("region",{name:"Lab Report Requests"});
      const bookingPanel=p.getByRole("region",{name:"Patient Bookings"});
      await labPanel.getByText("View all · 2").waitFor();
      await bookingPanel.getByText("View all · 3").waitFor();
      assert.equal(await labPanel.locator('a[href$="status=new"] span').innerText(),"1");
      assert.equal(await bookingPanel.locator('a[href$="status=pending"] span').innerText(),"2");
      await shot("request-dashboard");
      await labPanel.getByText("New",{exact:false}).click();
      await p.getByText(labReference,{exact:false}).waitFor();
      await p.goto(origin+"/admin?tab=lab-reports");
      await p.getByText(labReference,{exact:false}).waitFor();
      const incoming={...fixture.requests.find(r=>r.booking_ref===labReference),id:crypto.randomUUID(),booking_ref:"FH-LAB-REFRESH"};
      fixture.requests.push(incoming);
      await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
      await p.getByText(incoming.booking_ref,{exact:false}).waitFor();
      fixture.requests.pop();
      await p.goto(origin+"/admin?tab=bookings");
      const submitted=p.getByRole("row").filter({hasText:appointmentRef});
      await submitted.getByText(notes,{exact:true}).waitFor();
      await submitted.getByRole("button",{name:"Review"}).click();
      await p.getByRole("dialog").getByText(notes,{exact:true}).waitFor();
      await p.keyboard.press("Escape");
      await p.getByRole("button",{name:"Review",exact:true}).nth(1).click();
      await p.getByRole("button",{name:"Send WhatsApp"}).click();
      const scheduleDialog=p.getByRole("dialog",{name:"WhatsApp preview"});
      await scheduleDialog.getByLabel("Appointment date").fill(date);
      await scheduleDialog.getByLabel("Appointment time").fill("13:10");
      await scheduleDialog.getByText("Confirm appointment",{exact:true}).click();
      await scheduleDialog.getByText(/Schedule saved/).waitFor();
      assert.equal(await scheduleDialog.getByLabel("Message template").inputValue(),"confirmed");
      const later=new Date(Date.now()+950400000).toISOString().slice(0,10);
      await scheduleDialog.getByLabel("Appointment date").fill(later);
      await scheduleDialog.getByLabel("Appointment time").fill("14:25");
      await scheduleDialog.getByText("Reschedule appointment",{exact:true}).click();
      await scheduleDialog.getByText(/Schedule saved/).waitFor();
      assert.equal(await scheduleDialog.getByLabel("Message template").inputValue(),"rescheduled");
      assert.ok((await scheduleDialog.locator("p[lang]").innerText()).includes(later+" 14:25 IST"));
      await shot("rescheduled");
      await scheduleDialog.getByText(/Close/).click();
      await p.getByRole("dialog").waitFor({state:"hidden"});
      for (const tab of ["lab-reports", "bookings"]) {
        await p.goto(origin + "/admin?tab=" + tab, { waitUntil: "domcontentloaded" });
        await p.getByRole("button", { name: "Review", exact: true }).first().click();
        await p.getByRole("dialog").waitFor();
        await shot(tab);
        await p.getByRole("button",{name:"Send WhatsApp"}).click();
        const preview=p.getByRole("dialog",{name:"WhatsApp preview"});
        await preview.getByLabel("Language").selectOption("hi");
        await preview.getByLabel("Include name").check();
        await preview.getByText(/नमस्ते Test enquiry/).waitFor();
        await preview.getByText("Save draft").click();
        await preview.getByText("Open WhatsApp").waitFor();
        await shot(tab+"-preview");
        if(tab==="bookings"){
          const context=p.context();
          const original=p.url();
          const body=await preview.locator("p[lang]").textContent();
          const action=name=>preview.getByRole("button",{name,exact:true}).click();
          assert.match(body,/11:00 IST/);
          assert.ok(!body.includes(booking.patient_notes));
          await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{
            value:{writeText:async text=>{window.copiedMessage=text}},
          }));
          await action("Copy Message");
          await preview.getByText("Message copied.").waitFor();
          assert.equal(await p.evaluate(()=>window.copiedMessage),body);
          await p.evaluate(()=>{
            const open=window.open;
            window.open=()=>{window.open=open;return null};
          });
          await action("Open WhatsApp");
          await preview.getByText(/Allow popups/).waitFor();
          assert.equal(await preview.getByText("Confirm Message Sent").count(),0);
          const targets=[];
          // Intercept at context level so the first popup navigation never leaves the fixture.
          await context.route("**/*",route=>{
            const url=new URL(route.request().url());
            if(url.origin===origin)return route.continue();
            if(!["web.whatsapp.com","wa.me"].includes(url.hostname))return route.abort();
            targets.push(url);
            return route.fulfill({contentType:"text/html",body:"<title>Intercepted</title>"});
          });
          for(const [width,label,desktop] of [
            [1440,"Open WhatsApp",true],[1024,"Open WhatsApp Again",true],
            [1440,"Open in New Tab",false],[768,"Open WhatsApp Again",false],
            [390,"Open WhatsApp Again",false],[320,"Open WhatsApp Again",false],
          ]){
            await p.setViewportSize({width,height:900});
            assert.ok(await preview.evaluate(e=>e.scrollWidth<=e.clientWidth));
            const [popup]=await Promise.all([context.waitForEvent("page",{timeout:10000}),action(label)]);
            await popup.waitForFunction(()=>document.title==="Intercepted",null,{timeout:10000});
            assert.ok(await popup.evaluate(()=>window.opener===null));
            const url=targets.shift();
            assert.equal(url.origin,desktop?"https://web.whatsapp.com":"https://wa.me");
            assert.equal(url.pathname,desktop?"/send":"/919000000000");
            if(desktop)assert.equal(url.searchParams.get("phone"),"919000000000");
            assert.equal(url.searchParams.get("text"),body);
            await popup.close();
            await p.bringToFront();
            assert.equal(p.url(),original);
            await preview.getByText("WhatsApp launch attempted",{exact:true}).waitFor();
            assert.equal(await preview.locator("p[lang]").textContent(),body);
            await action("Not Yet");
          }
          await p.setViewportSize({width:1440,height:900});
          await action("Review send status");
          await action("Confirm Message Sent");
          await preview.getByText("Manually confirmed sent",{exact:true}).waitFor();
          continue;
        }
        await preview.getByText("Cancel message").click();
        await preview.getByText("Cancelled",{exact:true}).waitFor();
      }
      await p.goto(origin+"/admin?tab=communication");
      await p.getByText("Recent messages",{exact:false}).waitFor();
      await p.getByText(/Manually confirmed sent/).first().waitFor();
      await shot("communication");
      console.log("Chromium responsive forms, bilingual submission and staff review checks passed");
    } finally {
      await browser.close();
    }
  }
  fixture.permissions = ["users.manage"];
}
