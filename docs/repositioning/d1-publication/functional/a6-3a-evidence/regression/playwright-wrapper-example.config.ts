// Local-only wrapper (not committed): the repository's config, unchanged, with the browser this container has.
// @playwright/test 1.61.1 expects chromium_headless_shell-1228; this container provides /opt/pw-browsers/chromium.
import base from "/home/user/dspack-studio/playwright.composer-experimental.config";
const root = "/home/user/dspack-studio";
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/168696164418/scratchpad/pw/results-composer-experimental",
  use: { ...base.use, launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  webServer: (Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : []).map((w) => ({ ...w, cwd: root })),
};
