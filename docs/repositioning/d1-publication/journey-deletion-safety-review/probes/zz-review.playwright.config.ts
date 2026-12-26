// Review: the candidate's own configs, unchanged except for the browser this container has, trace off, one spec or one
// test, and results written outside the repository. Not part of any suite.
//   RV_CFG   the repository config to start from (playwright.composer-smoke.config.ts by default)
//   RV_ROOT  the checkout whose e2e/ is run                RV_ONLY  spec file names, comma-separated
//   RV_URL   an artifact already served on loopback: then no server is started (smoke config only)
//   RV_TESTDIR  a directory of the review's own specs, run instead of the checkout's e2e/
//   RV_OUT   where results go                              RV_TAG   a name for this run
const root = process.env.RV_ROOT!;
const cfg = process.env.RV_CFG ?? "playwright.composer-smoke.config.ts";
const base = (await import(`${root}/${cfg}`)).default;
const only = process.env.RV_ONLY!.split(",");
const url = process.env.RV_URL;
if (url && !/^http:\/\/127\.0\.0\.1:\d+$/.test(url)) throw new Error("loopback only");
const servers = Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : [];
export default {
  ...base,
  testDir: process.env.RV_TESTDIR ?? `${root}/e2e`,
  workers: process.env.RV_WORKERS ? Number(process.env.RV_WORKERS) : base.workers,
  outputDir: `${process.env.RV_OUT}/results-${process.env.RV_TAG}`,
  reporter: [["list"], ["json", { outputFile: `${process.env.RV_OUT}/${process.env.RV_TAG}.json` }]],
  use: { ...base.use, ...(url ? { baseURL: url } : {}), trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects: (base.projects ?? []).map((p: { testMatch?: string | string[] }) => ({ ...p, testMatch: only })).slice(0, 1),
  webServer: url ? undefined : servers.map((w: Record<string, unknown>) => ({ ...w, cwd: root, reuseExistingServer: false })),
};
