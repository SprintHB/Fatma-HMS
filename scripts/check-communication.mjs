import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "./requests" && context.parentURL?.endsWith("communication.ts"))
      return next("./requests.ts", context);
    return next(specifier, context);
  },
});
const { provider, approvedTemplate } = await import("../src/lib/communicationProviders.ts");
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
    const url = new URL(chatUrl(p.phone, text));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/" + p.phone);
    assert.equal(url.searchParams.get("text"), text);
    assert.equal(url.searchParams.size, 1);
  }
console.log(
  "Provider selection, OTP separation, recipient normalization, template safety and encoding passed.",
);
