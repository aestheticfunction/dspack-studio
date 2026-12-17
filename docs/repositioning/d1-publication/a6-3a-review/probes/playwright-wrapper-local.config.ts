// Review wrapper (outside the repository): the worktree's own local-only config, unchanged, with this container's browser.
import base from "<scratch>/wt/cand/playwright.composer-local.config";
const root = "<scratch>/wt/cand";
const only = process.env.REVIEW_ONLY ? process.env.REVIEW_ONLY.split(",") : null;
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "<scratch>/pw/results-local-cand",
  reporter: [["line"], ["json", { outputFile: process.env.REVIEW_JSON ?? "<scratch>/pw/last.json" }]],
  use: { ...base.use, trace: "off", launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  projects: (base.projects ?? []).map((p) => ({ ...p, testMatch: only ?? p.testMatch })),
  webServer: (Array.isArray(base.webServer) ? base.webServer : [base.webServer]).map((x) => ({ ...x, cwd: root, reuseExistingServer: false })),
};
