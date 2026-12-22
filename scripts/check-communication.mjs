import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "./communication" && context.parentURL?.endsWith("whatsappPopup.ts"))
      return next("./communication.ts", context);
    if (specifier === "./requests" && context.parentURL?.endsWith("communication.ts"))
      return next("./requests.ts", context);
    return next(specifier, context);
  },
});
const { provider, approvedTemplate } = await import("../src/lib/communicationProviders.ts");
const emergency = { kind:"emergency.created", channel:"whatsapp", id:crypto.randomUUID(), emergency_request_id:crypto.randomUUID() };
for (const choice of ["click-to-chat","meta-cloud","mock"])
  assert.equal(await provider({WHATSAPP_PROVIDER:choice,NODE_ENV:"production"}).process(emergency),"integration-disabled");
assert.equal(await provider({WHATSAPP_PROVIDER:"mock",NODE_ENV:"test"}).process(emergency),"simulated");
const { recipient, chatUrl, choices, labels, message } = await import("../src/lib/communication.ts");
for (const phone of ["+91 90000 00000", "09000000000", "9000000000", "919000000000"])
  assert.equal(recipient(phone), "919000000000");
for (const phone of ["", "123", "9000000000?", "00123456789"]) assert.throws(() => recipient(phone));
assert.deepEqual(
  approvedTemplate(
    { META_TEMPLATES_JSON: '{"ready":"demo_ready"}', META_LANGUAGES_JSON: '{"hi":"hi"}' },
    "ready",
    "hi",
  ),
  { name: "demo_ready", code: "hi" },
);
assert.equal(approvedTemplate({ META_TEMPLATES_JSON: "{" }, "ready", "hi"), null);
assert.equal(provider({}).provider, "click-to-chat");
assert.equal(await provider({}).process({ kind: "authentication" }), "integration-disabled");
assert.equal(
  await provider({ WHATSAPP_PROVIDER: "mock", NODE_ENV: "test" }).process({ kind: "utility" }),
  "simulated",
);
assert.equal(provider({ WHATSAPP_PROVIDER: "mock", NODE_ENV: "production" }).enabled, false);
assert.equal(
  await provider({ WHATSAPP_PROVIDER: "meta-cloud" }).process({ kind: "utility" }),
  "provider-not-configured",
);
assert.deepEqual(choices(false, "confirmed", "", ""), ["general"]);
assert.equal(choices(true, "ready")[0], "ready");
assert.ok(!choices(true, "under_verification").includes("ready"));
const p = {
  name: "Synthetic",
  phone: "919000000000",
  reference: "FH-DEMO",
  slot: "2030-04-02 10:20 IST",
  hospital: "Hospital & Clinic",
  contact: "+91 9000000000",
  patient_notes: "private",
  other_test: "private",
};
for (const key of Object.keys(labels))
  for (const lang of ["hi", "en"]) {
    const text = message(p, key, lang);
    assert.equal(text.includes("नमस्ते"), lang === "hi");
    assert.ok(text.includes(p.reference) && !text.includes("private"));
    assert.equal(text.includes(p.slot), ["confirmed", "rescheduled", "reminder"].includes(key));
    const special = text + "\n& + # ? % / नमस्ते";
    const desktop = new URL(chatUrl(p.phone, special, true));
    assert.equal(desktop.origin, "https://web.whatsapp.com");
    assert.equal(desktop.pathname, "/send");
    assert.equal(desktop.searchParams.get("phone"), p.phone);
    assert.equal(desktop.searchParams.get("text"), special);
    assert.equal(desktop.searchParams.size, 2);
    const url = new URL(chatUrl(p.phone, text));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/" + p.phone);
    assert.equal(url.searchParams.get("text"), text);
    assert.equal(url.searchParams.size, 1);
  }
const { launchWhatsApp } = await import("../src/lib/whatsappPopup.ts");
let features, destination, closed, target;
globalThis.window = {
  screen: { availWidth: 1440, availHeight: 900 },
  outerWidth: 1440, outerHeight: 900, screenX: 0, screenY: 0,
  matchMedia: () => ({matches:true}),
  open(blank, name, options) {
    assert.equal(blank, "about:blank");
    assert.equal(name, "_blank");
    features = options;
    closed = false;
    destination = undefined;
    target = { opener: window, close() { closed = true; }, location: {
      replace(url) { destination = new URL(url); },
    }};
    return target;
  },
};
try {
  const approve = async () => {
    assert.equal(target.opener, null);
    assert.equal(destination, undefined);
    return {phone:p.phone,text:"Hello\nनमस्ते"};
  };
  assert.ok(await launchWhatsApp(false, approve));
  assert.match(features, /popup=yes,resizable=yes,scrollbars=yes,width=760,height=820,left=340,top=40/);
  assert.equal(destination.origin,"https://web.whatsapp.com");
  assert.ok(await launchWhatsApp(true, approve));
  assert.equal(features,"");
  assert.equal(destination.origin,"https://wa.me");
  window.matchMedia = () => ({matches:false});
  assert.ok(await launchWhatsApp(false, approve));
  assert.equal(features,"");
  assert.equal(destination.origin,"https://wa.me");
  await assert.rejects(launchWhatsApp(false, async () => { throw Error("Stale preview"); }));
  assert.ok(closed && !destination);
  await assert.rejects(launchWhatsApp(true, async () => ({phone:"invalid",text:"test"})));
  assert.ok(closed && !destination);
  window.open = () => null;
  assert.equal(await launchWhatsApp(false, async () => assert.fail()), false);
} finally {
  delete globalThis.window;
}
console.log("Popup sizing, opener isolation, authorization failures and fallbacks passed.");
console.log(
  "Provider selection, OTP separation, recipient normalization, template safety and encoding passed.",
);
