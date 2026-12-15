/**
 * A6a independent review: the scratch Playwright config for the reviewer's probes. Copied beside the probes into a
 * scratch worktree (as zz-a6a-review.config.ts). It serves that worktree's built artifacts on the reviewer's own
 * ports and touches nothing in the repository's own configs.
 */
import { defineConfig } from "@playwright/test";

const D = Number(process.env.A6A_DEFAULT_PORT ?? 4313);
const E = Number(process.env.A6A_EXPERIMENTAL_PORT ?? 4315);

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: { contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "rv-default", testMatch: "zz-a6a-review-default.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "rv-s1", testMatch: "zz-a6a-review-s1.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "rv-shots", testMatch: "zz-a6a-review-shots.spec.ts" },
    { name: "rv-experimental", testMatch: "zz-a6a-review-experimental.spec.ts", use: { baseURL: `http://localhost:${E}` } },
    { name: "rv-snapshot", testMatch: "zz-a6a-review-snapshot.spec.ts", use: { baseURL: `http://localhost:${E}` } },
  ],
  webServer: [
    { command: "node e2e/serve-composer.mjs", port: D, reuseExistingServer: true, env: { PORT: String(D), COMPOSER_OUT_DIR: "out" } },
    { command: "node e2e/serve-composer.mjs", port: E, reuseExistingServer: true, env: { PORT: String(E), COMPOSER_OUT_DIR: "out-experimental" } },
  ],
});
