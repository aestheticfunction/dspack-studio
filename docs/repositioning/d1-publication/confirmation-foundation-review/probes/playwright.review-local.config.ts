import { defineConfig } from "@playwright/test";
// Independent acceptance review of CSA-1 (PR #203): the LOCAL-ONLY artifact (apps/composer/out-local) served by the repository's own local
// demonstration runner, as playwright.composer-local.config.ts does; other ports, this sandbox's browser, the specs and titles from RV_MATCH / RV_GREP.
const PRODUCT_PORT = 4617;
const HARNESS_PORT = 4618;
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  expect: { timeout: 30_000 },
  retries: 0,
  workers: 1,
  grep: process.env.RV_GREP ? new RegExp(process.env.RV_GREP) : undefined,
  reporter: [["list"]],
  outputDir: process.env.RV_RESULTS ?? "test-results-review-local",
  use: { baseURL: `http://127.0.0.1:${PRODUCT_PORT}`, launchOptions: { executablePath: "/opt/pw-browsers/chromium" }, contextOptions: { reducedMotion: process.env.RV_MOTION === "on" ? "no-preference" : "reduce" }, trace: "off" },
  projects: [
    { name: "rv-local-091", testMatch: (process.env.RV_MATCH ?? "zz-review/*.spec.ts").split(",") },
    { name: "rv-local-10", metadata: { a2uiVersion: "1.0" }, testMatch: (process.env.RV_MATCH ?? "zz-review/*.spec.ts").split(",") },
  ],
  webServer: [{ command: `pnpm --filter composer-runner start -- --product-port ${PRODUCT_PORT} --harness-port ${HARNESS_PORT}`, url: `http://127.0.0.1:${PRODUCT_PORT}/`, timeout: 180_000, reuseExistingServer: false, stdout: "pipe" }],
});
