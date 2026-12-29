// The A7 review's own Playwright configuration for the concurrent-restore probes. Scratch only; not part of the candidate.
// Two builds served side by side from two scratch worktrees of fd2e5dc7:
//   "cand" : the candidate as committed                         (port 4311)
//   "neg"  : the candidate with 915ebc79's three source files as before it  (port 4312; negative-control.applied.diff)
// Timeout, retries and reduced motion as in playwright.composer-experimental.config.ts. The spec files are read from the
// candidate worktree's e2e/ (the committed specs, and this review's rv-*.spec.ts copied there, untracked).
import { defineConfig } from "@playwright/test";
const use = (port: number) => ({ baseURL: `http://localhost:${port}`, contextOptions: { reducedMotion: "reduce" as const } });
const E2E = process.env.RV_E2E ?? "/tmp/claude-0/s/895082739755/scratchpad/wt-restore/e2e";
export default defineConfig({
  testDir: E2E,
  timeout: 60_000,
  retries: 0,
  workers: Number(process.env.RV_WORKERS ?? 1),
  outputDir: process.env.RV_OUT ?? "/tmp/claude-0/s/895082739755/scratchpad/work/rv-restore-results",
  reporter: [["list"]],
  projects: [
    { name: "cand", use: use(4311) },
    { name: "neg", use: use(4312) },
  ],
});
