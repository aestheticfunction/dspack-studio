import { defineConfig } from "@playwright/test";

/**
 * The review's configuration for running the candidate's spec, and the repository's default-artifact suites, against an
 * artifact the review serves itself on loopback (RV_BASE). It starts no server and names this session's Chromium, since
 * the repository's pinned build is not installed here. Copied to the worktree's root for a run; no tracked file changes.
 */
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.RV_BASE ?? "")) throw new Error("RV_BASE must be http://127.0.0.1:<port>");
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: process.env.RV_BASE,
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { executablePath: process.env.RV_CHROMIUM ?? "/opt/pw-browsers/chromium_headless_shell" },
  },
  projects: [
    { name: "composer-smoke", testMatch: "composer-prod-smoke.spec.ts" },
    {
      name: "composer-product",
      testMatch: ["composer-surfaces.spec.ts", "composer-flows.spec.ts", "composer-governance.spec.ts", "composer-p2b-default.spec.ts", "composer-layer-order.spec.ts", "composer-canvas-containment.spec.ts", "composer-dialog-rendering.spec.ts", "composer-a1-provenance.spec.ts", "composer-badge-rendering.spec.ts", "composer-f2-buttons.spec.ts", "composer-a6a-default.spec.ts", "composer-project-deletion.spec.ts", "zz-ff-*.spec.ts"],
    },
  ],
});
