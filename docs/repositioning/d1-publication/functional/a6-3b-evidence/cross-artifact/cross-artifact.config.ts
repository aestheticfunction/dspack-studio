/**
 * A6.3b cross-artifact evidence (A6.3b.md, sections 12 and 14): R20, R23 and N25, run locally against built artifacts,
 * never in CI. Three static servers, one origin each:
 *
 *   3341  this branch's experimental artifact   apps/composer/out-experimental
 *   3342  this branch's default artifact        apps/composer/out
 *   3343  main's experimental artifact (e2ecfde), built in a worktree whose path is BASE
 *
 *   BASE=/path/to/worktree npx playwright test --config <this file>
 *
 * Chromium's path and the output directory can be set with CHROMIUM and OUT.
 */
const BASE = process.env.BASE ?? "";
const server = (cwd: string, port: number, out: string) => ({ command: "node e2e/serve-composer.mjs", cwd, port, reuseExistingServer: false, env: { PORT: String(port), COMPOSER_OUT_DIR: out } });
const repo = new URL("../../../../../../", import.meta.url).pathname;
export default {
  testDir: ".",
  testMatch: ["cross-artifact.spec.ts"],
  timeout: 240_000,
  retries: 0,
  workers: 1,
  outputDir: process.env.OUT ?? "/tmp/a6-3b-cross-artifact",
  // The shared helpers navigate to "/": this branch's experimental build.
  use: { baseURL: "http://localhost:3341", contextOptions: { reducedMotion: "reduce" }, trace: "off", ...(process.env.CHROMIUM ? { launchOptions: { executablePath: process.env.CHROMIUM } } : {}) },
  webServer: [server(repo, 3341, "out-experimental"), server(repo, 3342, "out"), ...(BASE ? [server(BASE, 3343, "out-experimental")] : [])],
};
