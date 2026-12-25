import { defineConfig } from "@playwright/test";
const PORT = Number(process.env.ZZ_PORT ?? 3415);
export default defineConfig({
  testDir: "e2e", testMatch: [/zz-.*\.spec\.ts/], timeout: 300_000, retries: 0, workers: 4, outputDir: process.env.ZZ_RES ?? "/tmp/claude-0/s/467628601796/scratchpad/res",
  use: { launchOptions: { executablePath: "/opt/pw-browsers/chromium_headless_shell" }, baseURL: `http://localhost:${PORT}`, contextOptions: { reducedMotion: process.env.ZZ_MOTION === "on" ? "no-preference" : "reduce" } },
  projects: [{ name: "zz" }],
  webServer: [{ command: "node e2e/serve-composer.mjs", port: PORT, reuseExistingServer: false, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.ZZ_OUT ?? "out-experimental" } }],
});
