// Review-only wrapper. It runs the PR's own experimental Playwright configuration unchanged except for the
// browser binary (this container's pre-installed Chromium) and an optional port/artifact for mutated builds.
import base from "./playwright.composer-experimental.config";
import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.REVIEW_PORT ?? 3315);
const OUT = process.env.REVIEW_OUT_DIR ?? "out-experimental";
const workers = process.env.REVIEW_WORKERS ? Number(process.env.REVIEW_WORKERS) : base.workers;

export default defineConfig({
  ...base,
  workers,
  testMatch: undefined,
  projects: (base.projects ?? []).map((p) => ({
    ...p,
    testMatch: process.env.REVIEW_EXTRA ? [...(p.testMatch as string[]), ...process.env.REVIEW_EXTRA.split(",")] : p.testMatch,
  })),
  use: {
    ...base.use,
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
  webServer: [
    {
      command: "node e2e/serve-composer.mjs",
      port: PORT,
      reuseExistingServer: false,
      env: { PORT: String(PORT), COMPOSER_OUT_DIR: OUT },
    },
  ],
});
