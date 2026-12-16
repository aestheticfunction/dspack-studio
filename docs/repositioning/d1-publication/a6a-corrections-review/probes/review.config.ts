/**
 * A6a, S1 targeted review: the scratch Playwright config for the reviewer's probes. Copied to the scratch worktree's
 * root as zz-a6a-s1-review.config.ts. It serves two pairs of built artifacts from that worktree's apps/composer on the
 * reviewer's own ports and touches nothing in the repository's own configs:
 *   revised   out, out-experimental            (built from 88f686e)                    ports 4333, 4335
 *   previous  out-prev, out-experimental-prev  (the clean builds of 3195e62, copied in) ports 4343, 4345
 * A6A_BUILD picks the pair. The specs named zz-a6a-review-* are the original review's, unchanged.
 *
 * The two -prev folders must be removed before the candidate's own unit tests run: one of them walks apps/composer for
 * the experimental workspace's namespace and skips only out, out-experimental and out-local (REVIEW.md section 12).
 */
import { defineConfig } from "@playwright/test";

const previous = process.env.A6A_BUILD === "previous";
const D = previous ? 4343 : 4333;
const E = previous ? 4345 : 4335;
process.env.A6A_DEFAULT_PORT = String(D);
process.env.A6A_EXPERIMENTAL_PORT = String(E);

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: { contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "rv-s1", testMatch: "zz-a6a-review-s1.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "s1-default", testMatch: "zz-a6a-s1-default.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "s1-keyboard", testMatch: "zz-a6a-s1-keyboard.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "s1-keyboard-diagnose", testMatch: "zz-a6a-s1-kd.spec.ts", use: { baseURL: `http://localhost:${D}` } },
    { name: "s1-experimental", testMatch: "zz-a6a-s1-experimental.spec.ts", use: { baseURL: `http://localhost:${E}` } },
  ],
  webServer: [
    { command: "node e2e/serve-composer.mjs", port: D, reuseExistingServer: true, env: { PORT: String(D), COMPOSER_OUT_DIR: previous ? "out-prev" : "out" } },
    { command: "node e2e/serve-composer.mjs", port: E, reuseExistingServer: true, env: { PORT: String(E), COMPOSER_OUT_DIR: previous ? "out-experimental-prev" : "out-experimental" } },
  ],
});
