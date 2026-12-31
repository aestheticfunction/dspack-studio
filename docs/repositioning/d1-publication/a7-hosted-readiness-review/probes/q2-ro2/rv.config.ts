// The review's own Playwright configuration (A7 independent review, Q2 and RO-2): the candidate's experimental configuration with the folder of tests,
// the artifact served and the port chosen by the environment, so that an original and a corrected test file, and a deliberately faulty artifact, can each
// be run without touching the candidate's files. Timeout, retries (0), reduced motion and the two A2UI projects are the candidate's.
import { defineConfig } from "@playwright/test";
const PORT = Number(process.env.RV_PORT ?? 3415);
const OUT = process.env.RV_OUT ?? "out-experimental";
const SPECS = (process.env.RV_SPECS ?? "composer-confirmations.spec.ts,composer-v6d.spec.ts").split(",");
export default defineConfig({
  testDir: process.env.RV_TESTDIR ?? "e2e-fixed",
  outputDir: `test-results-rv-${PORT}`,
  timeout: 60_000,
  retries: 0,
  workers: Number(process.env.RV_WORKERS ?? 1),
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "composer-experimental", testMatch: SPECS },
    { name: "composer-experimental-a2ui-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: SPECS },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", port: PORT, reuseExistingServer: false, env: { PORT: String(PORT), COMPOSER_OUT_DIR: OUT } }],
});
