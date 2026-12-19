const PORT = Number(process.env.PORT ?? 3315);
export default ({
  testDir: process.env.TESTDIR ?? "/tmp/claude-0/s/011906504873/scratchpad/pw",
  timeout: 120_000,
  retries: 0,
  workers: Number(process.env.WORKERS ?? 2),
  outputDir: "/tmp/claude-0/s/011906504873/scratchpad/pw/results",
  use: { baseURL: `http://localhost:${PORT}`, contextOptions: { reducedMotion: "reduce" }, launchOptions: { executablePath: "/opt/pw-browsers/chromium" }, trace: "off" },
  projects: [{ name: "x", testMatch: (process.env.MATCH ?? "explore.spec.ts").split(",") }],
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: "/home/user/dspack-studio", port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: process.env.OUT ?? "out-experimental" } }],
});
