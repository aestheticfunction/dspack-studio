import { defineConfig } from "@playwright/test";

/**
 * A5 INDEPENDENT REVIEW (reviewer's config; not part of the candidate): the reviewer's probes against the experimental
 * artifact the reviewer built at the candidate (apps/composer/out-experimental), at A2UI 0.9.1 and 1.0, Chromium only.
 * Port 3396, so nothing else running is disturbed. No retries.
 */
const PORT = 3396;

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
    { name: "a5r-0.9.1", testMatch: [process.env.A5R_SPEC ?? "a5r-*.spec.ts"] },
    { name: "a5r-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: [process.env.A5R_SPEC ?? "a5r-*.spec.ts"] },
  ],
  webServer: [
    {
      command: "node e2e/serve-composer.mjs",
      port: PORT,
      reuseExistingServer: false,
      env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" },
    },
  ],
});
