import { defineConfig } from "@playwright/test";

/**
 * A5 CORRECTIONS REVIEW (reviewer's config; not part of the candidate): the reviewer's probes against the experimental
 * artifact the reviewer built at the revised candidate (apps/composer/out-experimental), at A2UI 0.9.1 and 1.0, Chromium
 * only, port 3397, no retries, one worker.
 */
const PORT = 3397;
const spec = process.env.CR_SPEC ?? "cr-*.spec.ts";
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
    trace: "off",
  },
  projects: [
    { name: "cr-0.9.1", testMatch: [spec] },
    { name: "cr-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: [spec] },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", port: PORT, reuseExistingServer: false, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.CR_OUT_DIR ?? "out-experimental" } }],
});
