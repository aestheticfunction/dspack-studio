// A6.3b correction F-3: where does its new sentence appear? Control in the source (git show) at the corrections head
// and at the reviewed head 6c9f2fe; then every output, every file as bytes. Expected: present only in the corrections
// head's experimental and local-only artifacts. Exits 1 otherwise.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const marker = "The restore stopped because of a problem Composer didn";
const src = (rev) => execFileSync("git", ["show", `${rev}:apps/composer/experimental/portability/words.ts`], { encoding: "utf8" });
const inHead = src("HEAD").includes(marker), inReviewed = src("6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852").includes(marker);
let failed = !inHead || inReviewed ? 1 : 0;
console.log(`control: ${JSON.stringify(marker)} in words.ts at HEAD: ${inHead}; at 6c9f2fe: ${inReviewed}`);
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
for (const arg of process.argv.slice(2)) {
  const [label, dir, expect] = arg.split("=");
  const hits = walk(dir).filter((f) => readFileSync(f).toString("utf8").includes(marker)).map((f) => f.slice(dir.length + 1));
  const ok = expect === "yes" ? hits.length > 0 : hits.length === 0;
  if (!ok) failed++;
  console.log(`${label}: ${hits.length ? hits.join(", ") : "none"} (expected ${expect === "yes" ? "present" : "absent"}) ${ok ? "ok" : "FAILED"}`);
}
console.log(failed ? `FAILED (${failed})` : "ok");
process.exit(failed ? 1 : 0);
