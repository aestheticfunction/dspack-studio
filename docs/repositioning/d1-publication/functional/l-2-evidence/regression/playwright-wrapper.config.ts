// Local-only wrapper (not committed; a copy is kept in l-2-evidence/regression): a repository config named by CFG,
// unchanged except for the browser this container has (@playwright/test 1.61.1 expects chromium_headless_shell-1228;
// this container provides /opt/pw-browsers/chromium), trace off, and an output directory outside the repository.
// Webservers run from the repository. Adapted from a6-3b-evidence/regression/playwright-wrapper.config.ts.
const root = "/home/user/dspack-studio";
const cfg = process.env.CFG!;
const base = (await import(`${root}/${cfg}`)).default;
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/688853027030/scratchpad/pw/results-" + cfg.replace(/\W+/g, "-"),
  reporter: [["line"], ["json", { outputFile: "/tmp/claude-0/s/688853027030/scratchpad/pw/" + cfg.replace(/\W+/g, "-") + ".json" }]],
  use: { ...base.use, trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  webServer: (Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : []).map((w: Record<string, unknown>) => ({ ...w, cwd: root })),
};
