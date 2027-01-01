/**
 * Priority 7: which methods of the ledger and functions of the Worker are the same text in the candidate as at 725d84a6.
 * Read from the two checkouts; nothing is run.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const SCRATCH = process.env.REVIEW_SCRATCH ?? "/tmp/claude-0/s/425751300576/scratchpad";
const read = (which, file) => readFileSync(`${SCRATCH}/${which}/apps/composer/worker/${file}`, "utf8");
/** A method or function by its first line: from there to the closing brace at the same indent. */
const body = (text, head) => {
  const at = text.indexOf(head);
  if (at < 0) return undefined;
  const indent = /^\s*/.exec(text.slice(text.lastIndexOf("\n", at) + 1))[0];
  const end = text.indexOf(`\n${indent}}`, at);
  return text.slice(at, end + indent.length + 2);
};
const sha = (t) => (t === undefined ? "absent" : createHash("sha256").update(t).digest("hex").slice(0, 12));
let differ = 0;
const compare = (file, heads) => {
  const [was, is] = [read("base", file), read("cand", file)];
  for (const head of heads) {
    const [a, b] = [body(was, head), body(is, head)];
    const same = a !== undefined && a === b;
    if (!same) differ += 1;
    console.log(`${same ? "the same " : a === undefined ? "NEW      " : "DIFFERENT"}  ${file}  ${head.trim()}  ${sha(a)} ${sha(b)}${same ? `  (${a.split("\n").length} lines)` : ""}`);
  }
};
console.log("# the ledger's methods");
compare("pilot/ledger.mjs", ["  async reserve(", "  async settle(", "  async hold(", "  async open(", "  async close(", "  async revoke(", "  async end(", "  over(now, purpose)", "  shutdown()", "  shutDown(at)", "  endOpen(now, by", "  async digest(", "  async watch()", "  async alarm()", "  atomically(decide)",
  "  tend(now, worker)", "  stopped(now)", "  standing(person, now, version)", "  async may(", "  async reconcile(", "  async status()"]);
console.log("# the Worker's functions");
compare("pilot/worker.mjs", ["function meteredAi(", "function reportOf(", "function versionOf(", "async function models(", "export async function pilotFetch(", "async function propose("]);
console.log("# whole files");
for (const file of ["pilot/cost.mjs", "pilot/access.mjs", "pilot/operator.mjs", "pilot/index.mjs", "propose.mjs", "index.mjs", "blocks-beta.mjs", "operator-log.mjs", "pilot/config.mjs", "pilot/refusals.mjs"]) {
  const [a, b] = [read("base", file), read("cand", file)];
  console.log(`${a === b ? "the same " : "DIFFERENT"}  ${file}  ${sha(a)} ${sha(b)}`);
}
// What differs in config.mjs and refusals.mjs, whole.
for (const file of ["pilot/config.mjs", "pilot/refusals.mjs"]) {
  const [a, b] = [read("base", file).split("\n"), read("cand", file).split("\n")];
  console.log(`# ${file}: lines only in the candidate`);
  for (const l of b.filter((l) => !a.includes(l))) console.log(`  + ${l}`);
  console.log(`# ${file}: lines only at 725d84a6`);
  for (const l of a.filter((l) => !b.includes(l))) console.log(`  - ${l}`);
}
