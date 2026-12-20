// Local-only wrapper (not committed; a copy is kept in the evidence tools): a repository config named by CFG, unchanged
// except for the browser this container has (@playwright/test 1.61.1 expects chromium_headless_shell-1228; this container
// provides /opt/pw-browsers/chromium), trace off, and an output directory outside the repository. ONLY (comma-separated
// spec names) narrows every project's testMatch; EXTRA adds spec names to every project; PROJECT keeps one project.
// Adapted from recovery-ux-evidence/tools/wrapper.config.ts.
const root = "/home/user/dspack-studio";
const cfg = process.env.CFG ?? "playwright.composer-experimental.config.ts";
const base = (await import(`${root}/${cfg}`)).default;
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const extra = process.env.EXTRA ? process.env.EXTRA.split(",") : [];
const tag = cfg.replace(/\W+/g, "-") + (process.env.TAG ? "-" + process.env.TAG : "");
const S = "/tmp/claude-0/s/888723837667/scratchpad/pw";
const projects = (base.projects ?? [])
  .map((p: Record<string, unknown>) => ({ ...p, testMatch: [...(p.testMatch as string[]).filter((m) => !only || only.includes(m)), ...extra] }))
  .filter((p: { testMatch: string[]; name: string }) => p.testMatch.length && (!process.env.PROJECT || p.name === process.env.PROJECT));
export default {
  ...base,
  testDir: root + "/e2e",
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : base.workers,
  outputDir: S + "/results-" + tag,
  reporter: [["list"], ["json", { outputFile: S + "/" + tag + ".json" }]],
  use: { ...base.use, trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects,
  webServer: (Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : []).map((w: Record<string, unknown>) => ({ ...w, cwd: root, reuseExistingServer: false })),
};
