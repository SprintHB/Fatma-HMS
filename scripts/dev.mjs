import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [next, "dev", "--hostname", "127.0.0.1", "--port", "3000"], {
  stdio: "inherit",
  env: {
    ...process.env,
    FATMA_LOCAL_REVIEW: "1",
    HMS_DATABASE: "sqlite",
    HMS_DIR: ".hms",
    SITE_URL: "http://localhost:3000",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
