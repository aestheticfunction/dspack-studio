import { defineConfig } from "@playwright/test";
// Pilot A readiness assessment (not part of any suite): the repository's own setup helpers, the assessment's probes, against a build named by
// RA_OUT under RA_ROOT. Modelled on recoverable-removals-review/probes/rv.config.ts.
const PORT = Number(process.env.RA_PORT ?? 3393);
const SPECS = (process.env.RA_SPECS ?? "ra-n1.spec.ts").split(",");
export default defineConfig({
  testDir: ".",
  timeout: Number(process.env.RA_TIMEOUT ?? 240_000),
  retries: 0,
  workers: Number(process.env.RA_WORKERS ?? 2),
  reporter: [["line"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", contextOptions: { reducedMotion: "reduce" }, launchOptions: { executablePath: process.env.RA_CHROME ?? "/opt/pw-browsers/chromium_headless_shell" } },
  projects: [
    { name: "ra-0.9.1", testMatch: SPECS },
    { name: "ra-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: SPECS },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: process.env.RA_ROOT ?? process.cwd(), port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.RA_OUT ?? "out-experimental" } }],
});
