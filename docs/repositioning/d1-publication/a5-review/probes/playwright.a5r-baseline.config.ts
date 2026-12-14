// A5 INDEPENDENT REVIEW (reviewer's wrapper; not part of the candidate or of main). Runs the candidate's A5 browser spec
// (e2e/composer-a5-agents.spec.ts, copied from 69b5c18) against main's experimental artifact (caae8de), to reproduce the
// implementer's failing-first browser evidence. Differences from the candidate's experimental config: only the A5 spec,
// in both projects; port 3399 and reuseExistingServer false, so it can never be served the candidate's artifact; a
// 15-second action timeout, as the implementer's scratch wrapper (A5.md 8.2); this container's Chromium.
import { defineConfig } from "@playwright/test";

const PORT = 3399;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: 0,
  workers: 2,
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: "reduce" },
    actionTimeout: 15_000,
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
  projects: [
    { name: "composer-experimental", testMatch: ["composer-a5-agents.spec.ts"] },
    { name: "composer-experimental-a2ui-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: ["composer-a5-agents.spec.ts"] },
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
