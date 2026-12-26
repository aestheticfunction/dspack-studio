// Local-only wrapper (not part of any suite; a copy is kept in the evidence tools): a repository config named by CFG,
// unchanged except for the browser this container has, trace off, and an output directory outside the repository. ONLY
// (comma-separated spec names) narrows every project's testMatch; EXTRA adds spec names; PROJECT keeps one project.
// Adapted from interaction-readiness-evidence/tools/wrapper.config.ts, with three additions: PROBES (a directory whose
// specs are run instead of e2e/), ART (an artifact directory's name under SERVE, served by a copy of
// e2e/serve-composer.mjs; SERVED_BY, another checkout whose own runner serves its own local-only artifact), so that several artifacts are run side by side without touching apps/composer) and WPORT.
const root = "/home/user/dspack-studio";
const S = process.env.SCRATCH!;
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
  testDir: process.env.PROBES ?? root + "/e2e",
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : base.workers,
  outputDir: S + "/pw/results-" + tag,
  reporter: [["list"], ["json", { outputFile: S + "/pw/" + tag + ".json" }]],
  use: { ...base.use, ...(port ? { baseURL: `http://localhost:${port}` } : {}), trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  projects,
  webServer: process.env.ART
    ? [{ command: `node ${S}/serve/e2e/serve-composer.mjs`, port, reuseExistingServer: false, cwd: root, env: { PORT: String(port), COMPOSER_OUT_DIR: process.env.ART } }]
    : servers.map((w: Record<string, unknown>) => ({ ...w, cwd: process.env.SERVED_BY ?? root, reuseExistingServer: false })),
};
