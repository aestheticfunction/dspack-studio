/** The pilot Worker exactly as it was at 725d84a6, before the count, as edits for its own test harness: whole files, from git. Needs that commit in the clone. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
export const BASE = "725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4";
const DIR = "apps/composer/worker/pilot/";
const ROOT = new URL("../../../../../", import.meta.url);
export const before = ["config.mjs", "ledger.mjs", "refusals.mjs", "worker.mjs"].map((file) => [
  file,
  readFileSync(new URL(DIR + file, ROOT), "utf8"),
  execFileSync("git", ["show", `${BASE}:${DIR}${file}`], { cwd: ROOT, encoding: "utf8" }),
]);
export const harness = await import(new URL(`${DIR}test/harness.mjs`, ROOT).href);
