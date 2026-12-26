import { defineConfig } from "@playwright/test";

/**
 * D1.1b: the LOCAL-ONLY Composer artifact (apps/composer/out-local, built with NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER=1 by
 * `pnpm --filter composer build:local`) against the local demonstration runner (apps/composer-runner), which serves
 * it with the local test authority on loopback. Never the deployable artifact; never a deployed authority.
 *
 *   pnpm --filter composer build:local && \
 *   pnpm exec playwright test --config playwright.composer-local.config.ts
 *
 * D1.2's Agents view has its own spec (composer-local-agents.spec.ts), against the same runner.
 *
 * One worker: the specs share the runner, and each resets the demonstration (a fresh seed) before it starts.
 */
export const PRODUCT_PORT = 4517;
export const HARNESS_PORT = 4518;

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 30_000 },
  retries: 0,
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${PRODUCT_PORT}`,
    contextOptions: { reducedMotion: "reduce" },
    trace: "off",
  },
  projects: [{ name: "composer-local", testMatch: ["composer-local.spec.ts", "composer-local-agents.spec.ts", "composer-local-d13a.spec.ts", "composer-local-v6d.spec.ts", "composer-local-a6-3a.spec.ts", "composer-local-confirm-dialogs.spec.ts"] }],
  webServer: [
    {
      command: `pnpm --filter composer-runner start -- --product-port ${PRODUCT_PORT} --harness-port ${HARNESS_PORT}`,
      url: `http://127.0.0.1:${PRODUCT_PORT}/`,
      timeout: 180_000,
      reuseExistingServer: false,
      stdout: "pipe",
    },
  ],
});
