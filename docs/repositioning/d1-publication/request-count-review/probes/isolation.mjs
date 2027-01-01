/**
 * Priority 7: what the candidate can reach. The public Worker's entry and the pilot's, bundled from both checkouts as a
 * deployment bundles them, and hashed; and which modules each bundle contains. Nothing is deployed.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
const SCRATCH = process.env.REVIEW_SCRATCH ?? "/tmp/claude-0/s/425751300576/scratchpad";
const sha = (t) => createHash("sha256").update(t).digest("hex");
const bundle = async (root, entry) => {
  // Bundled from inside its own checkout, so that the paths esbuild writes into comments are the same for both.
  const out = await build({ absWorkingDir: `${SCRATCH}/${root}/apps/composer`, entryPoints: [entry], bundle: true, format: "esm", target: "es2022", platform: "neutral", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], external: ["node:*", "cloudflare:*"], logLevel: "silent", write: false, metafile: true });
  return { text: out.outputFiles[0].text, inputs: Object.keys(out.metafile.inputs).filter((f) => !f.includes("node_modules")).map((f) => f.replace(/^.*apps\/composer\//, "")).sort() };
};
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}  [${detail}]`); };
for (const [name, entry] of [["the public Worker", "worker/index.mjs"], ["the pilot Worker", "worker/pilot/index.mjs"]]) {
  const [was, is] = [await bundle("base", entry), await bundle("cand", entry)];
  console.log(`# ${name} (${entry})`);
  console.log(`   modules: ${is.inputs.join(", ")}`);
  if (name === "the public Worker") {
    check("its bundle is byte for byte the one at 725d84a6", sha(was.text) === sha(is.text), `${sha(was.text).slice(0, 16)} ${sha(is.text).slice(0, 16)}`);
    check("it contains nothing of the pilot", !is.inputs.some((f) => f.includes("pilot/")) && !/PilotLedger|unanswered|stop-rule|STOP_RULE/.test(is.text), is.inputs.length + " modules");
  } else {
    check("its bundle differs, as it must", sha(was.text) !== sha(is.text), `${sha(was.text).slice(0, 16)} ${sha(is.text).slice(0, 16)}`);
    check("the same modules as before, no new one", JSON.stringify(was.inputs) === JSON.stringify(is.inputs), is.inputs.length + " modules");
  }
}
const git = (...args) => execFileSync("git", args, { cwd: `${SCRATCH}/cand`, encoding: "utf8" });
const BASE = "725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4", HEAD = "03b52857d68af23664ee65a0c9466c6ed6322aa0";
console.log("# the diff's reach");
check("the checkout is the candidate", git("rev-parse", "HEAD").trim() === HEAD, git("rev-parse", "HEAD").trim());
const changed = git("diff", "--name-only", BASE, HEAD).trim().split("\n");
const ALLOWED = ["apps/composer/lib/pilot-deploy.test.mjs", "apps/composer/scripts/pilot-operator.mjs", "apps/composer/worker/pilot/config.mjs", "apps/composer/worker/pilot/ledger.mjs", "apps/composer/worker/pilot/refusals.mjs", "apps/composer/worker/pilot/test/controls.mjs", "apps/composer/worker/pilot/test/pilot.test.mjs", "apps/composer/worker/pilot/worker.mjs", "docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md", "docs/repositioning/d1-publication/functional/REQUEST-COUNT.md"];
const outside = changed.filter((f) => !ALLOWED.includes(f) && !f.startsWith("docs/repositioning/d1-publication/functional/request-count-evidence/"));
check("every changed file is one the assignment names", outside.length === 0, `${changed.length} files changed; outside: ${outside.join(", ") || "none"}`);
for (const path of [".github", "wrangler.jsonc", "wrangler.composer-pilot.jsonc", "wrangler.composer-experimental.jsonc", "wrangler.exhibit.jsonc", "apps/composer/app", "apps/composer/experimental", "apps/composer/worker/propose.mjs", "apps/composer/worker/index.mjs", "apps/composer/scripts/check-pilot-deploy.mjs", "apps/composer/scripts/verify-hosted-ai-off.mjs", "packages", "e2e", "package.json", "pnpm-lock.yaml", "apps/composer/package.json", "docs/repositioning/d1-publication/functional/A6-DECISIONS.md", "docs/repositioning/d1-publication/functional/ROADMAP.md"]) {
  check(`unchanged: ${path}`, git("diff", "--name-only", BASE, HEAD, "--", path).trim() === "", "no difference");
}
const cfg = readFileSync(`${SCRATCH}/cand/wrangler.composer-pilot.jsonc`, "utf8");
const migrations = /"migrations"\s*:\s*\[([^\]]*)\]/s.exec(cfg)?.[1].replace(/\s+/g, " ").trim();
console.log(`   the pilot's migrations, as configured: ${migrations}`);
check("one migration, the ledger's class, as before: no new class, so Cloudflare asks for none", (migrations.match(/"tag"/g) ?? []).length === 1 && /PilotLedger/.test(migrations), "v1 only");
// The operations guide: which numbered sections changed.
const guide = (rev) => git("show", `${rev}:docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md`);
const sections = (text) => Object.fromEntries(text.split(/\n(?=## )/).map((part) => [part.split("\n")[0], sha(part)]));
const [a, b] = [sections(guide(BASE)), sections(guide(HEAD))];
const differ = Object.keys(b).filter((k) => a[k] !== b[k]);
check("the operations guide changes in sections 3 to 5 only", JSON.stringify(differ) === JSON.stringify(["## 3. The operator's commands", "## 4. One session", "## 5. When generation pauses"]), differ.join(" | "));
console.log(`\n${bad} failed`);
process.exitCode = bad ? 1 : 0;
