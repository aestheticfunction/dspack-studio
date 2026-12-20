// Wrapper (outside the repository): the repository's own config, unchanged, with this container's browser.
import base from "/home/user/dspack-studio/playwright.composer-experimental.config";
const root = "/home/user/dspack-studio";
const only = process.env.L2_ONLY ? process.env.L2_ONLY.split(",") : null;
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/688853027030/scratchpad/pw/results-experimental",
  reporter: [["list"], ["json", { outputFile: process.env.L2_JSON ?? "/tmp/claude-0/s/688853027030/scratchpad/pw/last-experimental.json" }]],
  use: { ...base.use, trace: "off", launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  projects: (base.projects ?? []).map((p) => ({ ...p, testMatch: only ?? p.testMatch })),
  webServer: (Array.isArray(base.webServer) ? base.webServer : [base.webServer]).map((x) => ({ ...x, cwd: root, reuseExistingServer: false })),
};
