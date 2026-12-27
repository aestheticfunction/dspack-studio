import { defineConfig } from "@playwright/test";
// The reviewer's own configuration: the candidate's setup helpers, the reviewer's probes, against a build named by RV_OUT under RV_ROOT.
const PORT = Number(process.env.RV_PORT ?? 3391);
const SPECS = (process.env.RV_SPECS ?? "rv-receipts.spec.ts").split(",");
export default defineConfig({
  testDir: ".",
  timeout: 240_000,
  retries: 0,
  workers: Number(process.env.RV_WORKERS ?? 2),
  reporter: [["line"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "off", launchOptions: { executablePath: process.env.RV_CHROME ?? "/opt/pw-browsers/chromium_headless_shell" } },
  projects: [
    { name: "rv-0.9.1", testMatch: SPECS },
    { name: "rv-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: SPECS },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: process.env.RV_ROOT ?? process.cwd(), port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.RV_OUT ?? "out-experimental" } }],
});
