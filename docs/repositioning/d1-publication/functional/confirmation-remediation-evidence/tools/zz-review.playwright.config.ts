import { defineConfig } from "@playwright/test";
// Independent acceptance review of CSA-1 (PR #203). Not part of the candidate: lives only in the review's scratch checkout.
// RV_GREP: titles to run (the candidate's own tests, a targeted few). RV_PORT: port; RV_OUT: artifact directory under apps/composer; RV_MATCH: spec glob(s), comma separated.
const PORT = Number(process.env.RV_PORT ?? 3415);
const match = (process.env.RV_MATCH ?? "zz-review/*.spec.ts").split(",");
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  retries: 0,
  grep: process.env.RV_GREP ? new RegExp(process.env.RV_GREP) : undefined,
  workers: Number(process.env.RV_WORKERS ?? 2),
  reporter: [["list"]],
  outputDir: process.env.RV_RESULTS ?? "test-results-review",
  use: { baseURL: `http://localhost:${PORT}`, launchOptions: { executablePath: "/opt/pw-browsers/chromium" }, contextOptions: { reducedMotion: process.env.RV_MOTION === "on" ? "no-preference" : "reduce" } },
  projects: [
    { name: "rv-091", testMatch: match },
    { name: "rv-10", metadata: { a2uiVersion: "1.0" }, testMatch: match },
  ],
  webServer: [{ command: "node /tmp/claude-0/s/651311929823/scratchpad/serve/e2e/serve-composer.mjs", port: PORT, reuseExistingServer: false, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.RV_OUT ?? "out-experimental" } }],
});
