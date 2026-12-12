import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  testMatch: ".badge-shots.spec.ts",
  workers: 1,
  timeout: 120_000,
  use: { deviceScaleFactor: 2 },
  projects: [
    { name: "default", use: { baseURL: "http://localhost:3401" }, grep: /^default/ },
    { name: "experimental", use: { baseURL: "http://localhost:3402" }, grep: /^experimental/ },
  ],
  webServer: [
    { command: `COMPOSER_OUT_DIR=${process.env.DEFAULT_OUT ?? "out"} PORT=3401 node e2e/serve-composer.mjs`, port: 3401, reuseExistingServer: false },
    { command: "COMPOSER_OUT_DIR=out-experimental PORT=3402 node e2e/serve-composer.mjs", port: 3402, reuseExistingServer: false },
  ],
});
