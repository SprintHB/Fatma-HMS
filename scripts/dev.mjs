import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

process.env.HMS_DATABASE = "supabase";
const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd(), true);
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
  throw new Error("Supabase API configuration is missing.");
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [next, "dev", "--hostname", "127.0.0.1", "--port", "3000"], {
  stdio: "inherit",
  env: {
    ...process.env,
    FATMA_LOCAL_REVIEW: "1",
    HMS_DATABASE: "supabase",
    WHATSAPP_PROVIDER: "click-to-chat",
    SITE_URL: "http://localhost:3000",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
