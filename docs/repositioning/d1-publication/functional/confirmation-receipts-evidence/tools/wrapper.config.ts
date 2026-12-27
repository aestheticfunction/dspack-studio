// Local-only wrapper for CSA-3 (not part of any suite; a copy is kept in the evidence tools): a repository config named by CFG, unchanged except
// for the browser this container has, trace off and an output directory outside the repository. ONLY (comma-separated spec names) narrows every
// project's testMatch; EXTRA adds spec names; PROJECT keeps one project. WPORT: the port of an artifact that is already served (main's, or a
// negative control's) by a copy of e2e/serve-composer.mjs. Adapted from confirmation-dialogs-evidence/tools/wrapper.config.ts.
const root = "/home/user/dspack-studio";
const S = process.env.SCRATCH ?? "/tmp/claude-0/s/010421114010/scratchpad";
const cfg = process.env.CFG ?? "playwright.composer-experimental.config.ts";
const base = (await import(`${root}/${cfg}`)).default;
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const extra = process.env.EXTRA ? process.env.EXTRA.split(",") : [];
const tag = cfg.replace(/\W+/g, "-") + (process.env.TAG ? "-" + process.env.TAG : "");
const list = (m: unknown) => (Array.isArray(m) ? (m as string[]) : m === undefined ? [] : [m as string]);
const projects = (base.projects ?? [])
  .map((p: Record<string, unknown>) => (only || extra.length ? { ...p, testMatch: [...list(p.testMatch).filter((m) => !only || only.includes(m)), ...extra] } : p))
  .filter((p: { testMatch?: unknown; name: string }) => (!(only || extra.length) || list(p.testMatch).length) && (!process.env.PROJECT || p.name === process.env.PROJECT));
const servers = Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : [];
const port = process.env.WPORT ? Number(process.env.WPORT) : null;
export default {
  ...base,
  testDir: root + "/e2e",
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : base.workers,
  outputDir: S + "/pw/results-" + tag,
  reporter: [["list"], ["json", { outputFile: S + "/pw/" + tag + ".json" }]],
  use: { ...base.use, ...(port ? { baseURL: `http://localhost:${port}` } : {}), ...(process.env.MOTION ? { contextOptions: { reducedMotion: process.env.MOTION } } : {}), trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects,
  webServer: port ? [] : servers.map((w: Record<string, unknown>) => ({ ...w, cwd: root, reuseExistingServer: true })),
};
