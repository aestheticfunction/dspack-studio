import { defineConfig } from "@playwright/test";

/**
 * C-A1-2: the EXPERIMENTAL and LOCAL-ONLY composer artifacts against the REAL local agent and real project files.
 *
 * The experimental suite (playwright.composer-experimental.config.ts) is agent-free by design, and the local-only
 * suite runs against the demonstration runner, which has no repository agent. What a designer is told when a connected
 * agent saves a kept screen without its source record can only be seen with the agent, so this config serves each
 * artifact as static files beside the agent (the same agent the default build's agent-mode suite uses).
 *
 *   pnpm --filter composer build:experimental && pnpm --filter composer build:local && \
 *   pnpm exec playwright test --config playwright.composer-agent-experimental.config.ts
 *
 * One worker, no retries, as in the agent-mode suite: every test writes real files through a single-session agent.
 * Nothing here calls a model: drafts are scripted replays. composer-h3-agent-address.spec.ts starts agents of its own,
 * each against model servers that are stubs on this machine.
 */
const EXPERIMENTAL_PORT = 3318;
const LOCAL_PORT = 3319;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: 0,
  workers: 1,
  use: {
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "composer-agent-experimental", testMatch: ["composer-a1-warning-experimental.spec.ts", "composer-h3-agent-address.spec.ts"], use: { baseURL: `http://localhost:${EXPERIMENTAL_PORT}` } },
    { name: "composer-agent-local", testMatch: ["composer-a1-warning-experimental.spec.ts"], use: { baseURL: `http://localhost:${LOCAL_PORT}` } },
  ],
  webServer: [
    {
      command: "node e2e/serve-composer.mjs",
      port: EXPERIMENTAL_PORT,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(EXPERIMENTAL_PORT), COMPOSER_OUT_DIR: "out-experimental" },
    },
    {
      command: "node e2e/serve-composer.mjs",
      port: LOCAL_PORT,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(LOCAL_PORT), COMPOSER_OUT_DIR: "out-local" },
    },
    {
      command: "pnpm --filter agent dev",
      port: 8787,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
