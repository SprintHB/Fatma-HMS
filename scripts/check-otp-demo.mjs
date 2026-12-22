import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { portalFixture } from "./portal-fixture.mjs";
const require = createRequire(import.meta.url);
const fixture = await portalFixture();
const root = mkdtempSync(join(tmpdir(), "fh-otp-"));
Object.assign(process.env, fixture.env, {
  NODE_ENV: "development",
  NEXT_TELEMETRY_DISABLED: "1",
  ENABLE_LOCAL_OTP_DEMO: "true",
  HMS_ISOLATED_TEST:"1", HMS_DATABASE: "sqlite",
  HMS_DIR: root,
});
const app = require("next")({ dev: true, hostname: "127.0.0.1" });
const server = createServer(app.getRequestHandler());
let browser;
try {
  await app.prepare();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await require("playwright-core").chromium.launch({ executablePath: process.env.FH_BROWSER });
  const page = await browser.newPage();
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(origin + "/")
      ? r.continue()
      : r.abort(),
  );
  await page.goto(origin + "/dev/otp", { waitUntil: "networkidle", timeout: 90000 });
  await page.getByLabel("Mobile number").fill("9000000000");
  await page.getByText("Request OTP", { exact: true }).click();
  await page.getByText(/Resend in/).waitFor();
  const code = (await page.getByText(/Simulated code/).innerText()).slice(-6);
  await page.getByLabel("Enter OTP").fill("000000");
  await page.getByText("Verify", { exact: true }).click();
  await page.getByText("Incorrect code").waitFor();
  await page.getByText("English / हिन्दी").click();
  await page.getByLabel("ओटीपी भरें").fill(code);
  await page.getByText("सत्यापित करें").click();
  await page.getByText(/डेमो सफल/).waitFor();
  assert.equal((await page.context().cookies()).filter((c) => c.name.startsWith("sb-")).length, 0);
  console.log("OTP demo countdown, error, Hindi switch and sessionless verification passed");
} catch {
  console.error("OTP demo check failed");
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
  await app.close();
  fixture.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
// Next development watchers can keep this standalone test alive.
process.exit(process.exitCode || 0);
