import base from "/home/user/dspack-studio/playwright.composer-experimental.config";
export default {
  ...base,
  testDir: "/tmp/claude-0/s/688853027030/scratchpad/diag",
  outputDir: "/tmp/claude-0/s/688853027030/scratchpad/diag/results",
  reporter: [["list"]],
  workers: 1,
  use: { ...base.use, trace: "off", launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  projects: [{ ...(base.projects ?? [])[0], testMatch: ["l13-order.spec.ts"] }],
  webServer: (Array.isArray(base.webServer) ? base.webServer : [base.webServer]).map((x: Record<string, unknown>) => ({ ...x, cwd: "/home/user/dspack-studio", reuseExistingServer: false })),
};
