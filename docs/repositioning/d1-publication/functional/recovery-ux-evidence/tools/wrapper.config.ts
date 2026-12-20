// Local-only wrapper (not committed; a copy is kept in recovery-ux-evidence/tools): a repository config named by CFG,
// unchanged except for the browser this container has (@playwright/test 1.61.1 expects chromium_headless_shell-1228;
// this container provides /opt/pw-browsers/chromium), trace off, and an output directory outside the repository.
// ONLY (comma-separated spec names) narrows every project's testMatch. Adapted from l-2-evidence/regression.
const root = "/home/user/dspack-studio";
const cfg = process.env.CFG ?? "playwright.composer-experimental.config.ts";
const base = (await import(`${root}/${cfg}`)).default;
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const tag = cfg.replace(/\W+/g, "-") + (process.env.TAG ? "-" + process.env.TAG : "");
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/100099755910/scratchpad/pw/results-" + tag,
  reporter: [["list"], ["json", { outputFile: "/tmp/claude-0/s/100099755910/scratchpad/pw/" + tag + ".json" }]],
  use: { ...base.use, trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects: only ? (base.projects ?? []).map((p: Record<string, unknown>) => ({ ...p, testMatch: (p.testMatch as string[]).filter((m) => only.includes(m)) })).filter((p: { testMatch: string[] }) => p.testMatch.length) : base.projects,
  webServer: (Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : []).map((w: Record<string, unknown>) => ({ ...w, cwd: root, reuseExistingServer: false })),
};
