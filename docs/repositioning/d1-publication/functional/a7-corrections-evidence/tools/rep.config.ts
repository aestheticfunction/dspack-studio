// Scratch, outside the repository. The committed, unchanged spec against two builds at once: the corrected one ("after")
// and the one before the correction ("before", 920f611d's), so that both meet the same machine at the same time.
// Timeouts, retries and reduced motion as in playwright.composer-experimental.config.ts.
import { defineConfig } from "@playwright/test";
const use = (port: number) => ({ baseURL: `http://localhost:${port}`, contextOptions: { reducedMotion: "reduce" as const } });
export default defineConfig({
  testDir: "/home/user/dspack-studio/e2e", timeout: 60_000, retries: 0, workers: Number(process.env.REP_WORKERS ?? 1), fullyParallel: true,
  outputDir: process.env.REP_OUT,
  projects: ["after", "before"].map((name, i) => ({ name, testMatch: ["composer-a6-3b-tabs.spec.ts"], use: use(4101 + i) })),
});
