// The repository's experimental configuration, read from its file, with only the browser path, trace and output
// directory changed for this container. Projects, testMatch lists, timeout, workers and retries are the file's own.
import { readFileSync } from "node:fs";
const text = readFileSync("/home/user/dspack-studio/playwright.composer-experimental.config.ts", "utf8");
const lists = [...text.matchAll(/testMatch: \[([^\]]*)\]/g)].map((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
const num = (re: RegExp) => Number(text.match(re)![1].replace(/_/g, ""));
const PORT = num(/const PORT = (\d+)/);
const only = process.env.PROJECT;
export default ({
  testDir: "/home/user/dspack-studio/e2e",
  timeout: num(/timeout: ([\d_]+),/),
  retries: num(/retries: (\d+),/),
  workers: Number(process.env.WORKERS ?? num(/workers: (\d+),/)),
  outputDir: "/tmp/claude-0/s/011906504873/scratchpad/pw/results-exp",
  use: { baseURL: `http://localhost:${PORT}`, contextOptions: { reducedMotion: "reduce" }, launchOptions: { executablePath: "/opt/pw-browsers/chromium" }, trace: "off" },
  projects: [
    { name: "composer-experimental", testMatch: lists[0] },
    { name: "composer-experimental-a2ui-1.0", metadata: { a2uiVersion: "1.0" }, testMatch: lists[1] },
  ].filter((p) => !only || p.name === only),
  webServer: [{ command: "node e2e/serve-composer.mjs", cwd: "/home/user/dspack-studio", port: PORT, reuseExistingServer: true, env: { PORT: String(PORT), COMPOSER_OUT_DIR: "out-experimental" } }],
});
