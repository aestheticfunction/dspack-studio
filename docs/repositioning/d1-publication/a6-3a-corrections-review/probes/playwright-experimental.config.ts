// Review wrapper (outside the repository): the worktree's own config, unchanged, with this container's browser.
import base from "/tmp/claude-0/s/592674766503/scratchpad/pr/playwright.composer-experimental.config";
const root = "/tmp/claude-0/s/592674766503/scratchpad/pr";
const only = process.env.REVIEW_ONLY ? process.env.REVIEW_ONLY.split(",") : null;
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/592674766503/scratchpad/pw/results-exp",
  reporter: [["line"], ["json", { outputFile: process.env.REVIEW_JSON ?? "/tmp/claude-0/s/592674766503/scratchpad/pw/last.json" }]],
  use: { ...base.use, trace: "off", launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  projects: (base.projects ?? []).map((p) => ({ ...p, testMatch: only ?? p.testMatch })),
  webServer: (Array.isArray(base.webServer) ? base.webServer : [base.webServer]).map((x) => ({ ...x, cwd: root, reuseExistingServer: false })),
};
