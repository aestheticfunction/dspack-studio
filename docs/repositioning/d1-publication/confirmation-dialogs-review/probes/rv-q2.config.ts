import { defineConfig } from "@playwright/test";
// The reviewer's own configuration: the candidate's helpers, the reviewer's probes, against a build named by RV_ROOT (the candidate's by default).
const PORT = Number(process.env.RV_PORT ?? 3391);
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  retries: 0,
  workers: Number(process.env.RV_WORKERS ?? 2),
  reporter: [["line"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", launchOptions: { executablePath: process.env.RV_CHROME ?? "/opt/pw-browsers/chromium_headless_shell" } },
  projects: [
    { name: "rv-0.9.1", testMatch: [process.env.RV_SPEC ?? "composer-confirmations.spec.ts"] },
    { name: "rv-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: [process.env.RV_SPEC ?? "composer-confirmations.spec.ts"] },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: process.env.RV_ROOT ?? process.cwd(), port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" } }],
});
