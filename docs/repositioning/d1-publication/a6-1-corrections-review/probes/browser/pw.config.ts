import { defineConfig } from "@playwright/test";
// Independent review probe (A6.1 corrections review). Serves the revised candidate's experimental build, unchanged.
const S = process.env.SCRATCH!;
export default defineConfig({
  testDir: ".",
  testMatch: [/.*\.rspec\.ts/],
  timeout: 240_000,
  retries: 0,
  workers: 1,
  outputDir: `${S}/rb2/test-results`,
  use: { baseURL: "http://localhost:3393", contextOptions: { reducedMotion: "reduce" } },
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: `${S}/w2-new`, port: 3393, reuseExistingServer: true, env: { PORT: "3393", COMPOSER_OUT_DIR: "out-experimental" } }],
});
