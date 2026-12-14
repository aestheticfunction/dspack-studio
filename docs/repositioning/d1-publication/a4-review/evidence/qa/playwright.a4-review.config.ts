import { defineConfig } from "@playwright/test";

/**
 * The EXPERIMENTAL composer artifact (interface blocks, docs/BLOCKS.md):
 * apps/composer/out-experimental, built with NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1
 * by `pnpm --filter composer build:experimental`. It is a sibling of the deploy
 * artifact and never replaces it; the default suites (smoke, agent, production)
 * keep running against apps/composer/out, unchanged.
 *
 *   pnpm --filter composer build:experimental && \
 *   pnpm exec playwright test --config playwright.composer-experimental.config.ts
 *
 * Agent-free: every spec stubs /api/models and /api/propose, so no model is
 * called and the block-mode request shapes are asserted from the stubs.
 */
const PORT = 3399;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: 0,
  workers: 1,
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
  projects: [{ name: "composer-experimental", testMatch: ["a4-review-qa.spec.ts"] },
    // P2b: the same journeys at A2UI 1.0, the experimental opt-in (e2e/a2ui-version.ts). The default project above
    // is the historical 0.9.1 behaviour.
    {
      name: "composer-experimental-a2ui-1.0",
      metadata: { a2uiVersion: "1.0" },
      testMatch: ["a4-review-qa.spec.ts"],
    },
  ],
  webServer: [
    {
      command: "node e2e/serve-composer.mjs",
      port: PORT,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" },
    },
  ],
});
