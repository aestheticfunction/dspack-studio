// Inspector Interaction Safety's closure (interaction readiness's closure config): the repository's specs, as merged, against the live site, in A6.1's, A6a's
// and A6.2's closure arrangement: smoke, the rendering specs and A6a's default-build spec; 2 workers, Chromium,
// reduced motion, retries 1, 90 s, --trace off on the command line. No web server: the base URL is production.
const root = "/home/user/dspack-studio";
export default {
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/425343739498/scratchpad/close/pw/results",
  timeout: 90_000,
  retries: 1,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: "https://composer.aesthetic-function.com",
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
  projects: [
    { name: "smoke", testMatch: "composer-prod-smoke.spec.ts" },
    { name: "production", testMatch: ["composer-f2-buttons.spec.ts", "composer-canvas-containment.spec.ts", "composer-dialog-rendering.spec.ts", "composer-badge-rendering.spec.ts"] },
    { name: "a6a", testMatch: "composer-a6a-default.spec.ts" },
  ],
};
