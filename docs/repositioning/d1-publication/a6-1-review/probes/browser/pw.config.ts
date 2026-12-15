import { defineConfig } from "@playwright/test";
// Independent review probes (A6.1 review). TARGET=cand|main picks the worktree whose experimental build is served.
const S = process.env.SCRATCH!;
const target = process.env.TARGET ?? "cand";
const PORT = target === "main" ? 3392 : 3391;
export default defineConfig({
  testDir: ".",
  testMatch: [/.*\.rspec\.ts/],
  timeout: 240_000,
  retries: 0,
  workers: 2,
  outputDir: `${S}/review-browser/test-results-${target}`,
  use: { baseURL: `http://localhost:${PORT}`, contextOptions: { reducedMotion: "reduce" }, viewport: { width: 1440, height: 1000 } },
  projects: [
    { name: "a2ui-0.9.1" },
    { name: "a2ui-1.0", metadata: { a2uiVersion: "1.0" } },
  ],
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: `${S}/wt-${target}`, port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" } }],
});
