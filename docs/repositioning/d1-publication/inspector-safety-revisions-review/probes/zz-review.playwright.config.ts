// Interaction-readiness review only (not part of any suite; copy to the repository root to use). The repository's own
// experimental Playwright configuration, unchanged but for: this container's Chromium (the pinned @playwright/test
// expects a browser build the container does not have), trace off, results outside the repository, and optionally
// another port, artifact directory, worker count, a narrowed list of specs and extra review specs
// (REVIEW_PORT, REVIEW_OUT_DIR, REVIEW_WORKERS, REVIEW_ONLY, REVIEW_EXTRA, REVIEW_RESULTS, REVIEW_JSON, REVIEW_PROJECT).
// The Recovery UX review's wrapper, with REVIEW_PROJECT added (one of the configuration's two projects by name).
import { defineConfig } from "@playwright/test";
import base from "./playwright.composer-experimental.config";

const PORT = Number(process.env.REVIEW_PORT ?? 3315);
const OUT = process.env.REVIEW_OUT_DIR ?? "out-experimental";
const extra = process.env.REVIEW_EXTRA ? process.env.REVIEW_EXTRA.split(",") : [];
const only = process.env.REVIEW_ONLY ? process.env.REVIEW_ONLY.split(",") : null;
const SCRATCH = process.env.REVIEW_SCRATCH ?? "/tmp/claude-0/s/035372631021/scratchpad/pw";

export default defineConfig({
  ...base,
  workers: process.env.REVIEW_WORKERS ? Number(process.env.REVIEW_WORKERS) : base.workers,
  outputDir: process.env.REVIEW_RESULTS ?? `${SCRATCH}/results`,
  reporter: [["list"], ["json", { outputFile: process.env.REVIEW_JSON ?? `${SCRATCH}/last.json` }]],
  projects: (base.projects ?? [])
    .filter((p) => !process.env.REVIEW_PROJECT || p.name === process.env.REVIEW_PROJECT)
    .map((p) => ({ ...p, testMatch: [...(p.testMatch as string[]).filter((m) => !only || only.includes(m)), ...extra] })),
  use: { ...base.use, baseURL: `http://localhost:${PORT}`, trace: "off", launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  webServer: [{ command: "node e2e/serve-composer.mjs", port: PORT, reuseExistingServer: false, env: { PORT: String(PORT), COMPOSER_OUT_DIR: OUT } }],
});
