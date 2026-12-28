// Local-only wrapper (not part of any suite): a repository config named by CFG, unchanged except for this container's browser, trace off and an
// output directory outside the repository. ONLY narrows every project's testMatch; EXTRA adds; PROJECT keeps one project; WPORT: an artifact already served.
const root = "/home/user/dspack-studio";
const S = "/tmp/claude-0/s/433716286638/scratchpad";
const cfg = process.env.CFG ?? "playwright.composer-experimental.config.ts";
const loaded = await import(`${root}/${cfg}`);
const base = loaded.default?.default ?? loaded.default;
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const extra = process.env.EXTRA ? process.env.EXTRA.split(",") : [];
const tag = cfg.replace(/\W+/g, "-") + (process.env.TAG ? "-" + process.env.TAG : "");
const list = (m: unknown) => (Array.isArray(m) ? (m as string[]) : m === undefined ? [] : [m as string]);
const projects = (base.projects ?? [])
  .map((p: any) => (only || extra.length ? { ...p, testMatch: [...list(p.testMatch).filter((m) => !only || only.includes(m)), ...extra] } : p))
  .filter((p: any) => (!(only || extra.length) || list(p.testMatch).length) && (!process.env.PROJECT || p.name === process.env.PROJECT));
const servers = Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : [];
const port = process.env.WPORT ? Number(process.env.WPORT) : null;
export default {
  ...base,
  testDir: root + "/e2e",
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : base.workers,
  outputDir: S + "/pw/results-" + tag,
  reporter: [["list"], ["json", { outputFile: S + "/pw/" + tag + ".json" }]],
  use: { ...base.use, ...(port ? { baseURL: `http://localhost:${port}` } : {}), trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects,
  webServer: port ? [] : servers.map((w: any) => ({ ...w, cwd: root, reuseExistingServer: true })),
};
