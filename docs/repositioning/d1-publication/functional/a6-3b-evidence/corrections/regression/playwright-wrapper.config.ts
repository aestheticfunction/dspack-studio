// Local-only wrapper (not committed): a repository config named by CFG, unchanged except for the browser this container
// has (@playwright/test 1.61.1 expects chromium_headless_shell-1228; this container provides /opt/pw-browsers/chromium),
// trace off, and an output directory outside the repository. Webservers run from the repository.
const root = "/home/user/dspack-studio";
const cfg = process.env.CFG!;
const base = (await import(`${root}/${cfg}`)).default;
export default {
  ...base,
  testDir: root + "/e2e",
  outputDir: "/tmp/claude-0/s/011906504873/scratchpad/pw/results-" + cfg.replace(/\W+/g, "-"),
  use: { ...base.use, trace: "off", launchOptions: { ...(base.use?.launchOptions ?? {}), executablePath: "/opt/pw-browsers/chromium" } },
  webServer: (Array.isArray(base.webServer) ? base.webServer : base.webServer ? [base.webServer] : []).map((w: Record<string, unknown>) => ({ ...w, cwd: root })),
};
