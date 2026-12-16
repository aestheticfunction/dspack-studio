// A6.1 independent review: scratch mutations. Each replaces one piece of the candidate with a deliberately incorrect
// version in a throwaway worktree, runs the six A6.1 unit files, records which fail, and restores the worktree.
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
const WT = process.argv[2];
const C = `${WT}/apps/composer`;
const W = `${C}/experimental/workspace`;
const FILES = "experimental/workspace/a6-1-drafts.test.ts experimental/workspace/a6-1-origin.test.ts experimental/workspace/a6-1-standing.test.ts experimental/workspace/a6-1-unread.test.ts experimental/workspace/a6-1-records.test.ts app/project-registry.test.ts";
const M = [
  ["M1 originOf: no own-project rule (the old ternary)", `${W}/runtime.ts`, `  if (ownProject(loaded)) return "device";\n`, ``],
  ["M2 ownProject: always false", `${W}/runtime.ts`, `=> !!loaded.binding && loaded.binding.id !== SAMPLE_BINDING.id;`, `=> false && !!loaded.binding;`],
  ["M3 discovery: the old origin ternary at the one discovery site", `${W}/discovery.ts`, `origin: originOf(ctx.loaded, k)`, `origin: ctx.loaded.origin.get(k) === "device" ? "device" : "packaged"`],
  ["M4 draftsToStore: drops the kept drafts", `${W}/runtime.ts`, `=> [...unopenedOf(loaded).drafts, ...drafts];`, `=> [...drafts];`],
  ["M5 approvedToStore: drops the kept finalized versions", `${W}/runtime.ts`, `=> [...unopenedOf(loaded).approved, ...approved];`, `=> [...approved];`],
  ["M6 createDraft: a hidden draft no longer refuses a new one", `${W}/authoring.ts`, `  if (hidden) return { ok: false`, `  if (false && hidden) return { ok: false`],
  ["M7 createDraft: numbering ignores hidden finalized versions", `${W}/authoring.ts`, `const above = Math.max(0, ...unopened.approved.filter((c) => c.id === id).map((c) => c.version));`, `const above = 0;`],
  ["M8 takenIds: only the ids the library shows", `${W}/runtime.ts`, `return new Set([...loaded.library.entries.map((e) => e.id), ...drafts.map((c) => c.id), ...approved.map((c) => c.id)]);`, `void drafts; void approved; return new Set([...loaded.library.entries.map((e) => e.id)]);`],
  ["M9 discard: provenance removed although a hidden version remains", `${W}/authoring.ts`, `const gone = !r.library.entry(id) && !takenIds({ library: r.library, stored: loaded.stored }).has(id);`, `const gone = !r.library.entry(id);`],
  ["M10 loadLibrary: does not record what it left out", `${W}/runtime.ts`, `        left.push(c);\n`, `        void left;\n`],
  ["M11 standing: finalized-with-no-approval falls through to the old words", `${W}/version-status.ts`, `    if (v.own && !other) {`, `    if (false && v.own && !other) {`],
  ["M12 standing: an unread authority falls through", `${W}/version-status.ts`, `  if (v.own && !v.own.approvalsRead) {`, `  if (false && v.own && !v.own.approvalsRead) {`],
  ["M13 standing: withdrawn outranks unread", `${W}/version-status.ts`, null, null],
  ["M14 eligibility words: an unread authority is said as not approved", `${W}/eligibility.ts`, `const unread = !!input.own && !input.authority.available;`, `const unread = false && !!input.own;`],
  ["M15 gallery: an unread authority draws as before", `${W}/gallery.ts`, `  if (version.status === "approved" && facts.unreadable) return`, `  if (false && version.status === "approved" && facts.unreadable) return`],
  ["M16 registry: ok without reading back", `${C}/app/project-registry.ts`, `  if (back !== next) return`, `  if (false && back !== next) return`],
  ["M17 registry: a duplicate id is accepted", `${C}/app/project-registry.ts`, `  if (existing.some((e) => !!e && typeof e === "object" && (e as { id?: unknown }).id === project.id)) {`, `  if (false && existing.length) {`],
  ["M18 registry: an unreadable list is treated as empty and overwritten", `${C}/app/project-registry.ts`, `      return { ok: false, code: "unreadable", reason: "the project list is not readable, so it was left as it is" };`, `      parsed = [];`],
  ["M19 registry: existing entries filtered to those this build understands", `${C}/app/project-registry.ts`, `    existing = parsed;`, `    existing = parsed.filter(holdable);`],
  ["M20 registry: a quota failure reported as written", `${C}/app/project-registry.ts`, `    return { ok: false, code: "not-written", reason: \`the project list could not be written (\${errorText(e)})\` };`, `    void e;`],
  ["M21 registry: reads another key than projects.ts", `${C}/app/project-registry.ts`, `const KEY = "composer.projects.v1";`, `const KEY = "composer.projects.v2";`],
  ["M22 approveVersion: the drafts cleanup drops the kept drafts", `${W}/authoring.ts`, `const cleaned = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);`, `const cleaned = writeRecord("drafts", { drafts: drafts.map((d) => structuredClone(d)) }, store);`],
  ["M23 storeConversion: the drafts write drops the kept drafts", `${W}/conversion.ts`, `const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);`, `const written = writeRecord("drafts", { drafts: drafts.map((d) => structuredClone(d)) }, store);`],
  ["M24 createComposition: the drafts write drops the kept drafts", `${W}/new-composition.ts`, `const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);`, `const written = writeRecord("drafts", { drafts: drafts.map((d) => structuredClone(d)) }, store);`],
  ["M25 library.tsx: every originIn(...) call site back to the old ternary (the UI sites)", `${W}/library.tsx`, null, null],
];
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");
for (const [label, file, from, to] of M) {
  let src = readFileSync(file, "utf8");
  if (label.startsWith("M13")) {
    const a = `  if (v.own && !v.own.approvalsRead) {\n    if (v.asksPrivate) return { kind: "private", short: "Asks for a private value", first: FINALIZED_UNREADABLE };\n    return { kind: "unknown", short: "Approvals can’t be read", first: FINALIZED_UNREADABLE };\n  }\n`;
    const b = `  if (v.withdrawn) return { kind: "withdrawn", short: "Approval withdrawn", first: "Approval withdrawn on this device" };\n`;
    if (!src.includes(a + b)) { console.log(`${label}: PATTERN NOT FOUND`); continue; }
    src = src.replace(a + b, b + a);
  } else if (label.startsWith("M25")) {
    const n = (src.match(/originIn\((ready|current)\.loaded, (k|key|versionKey\(v\.id, v\.version\))\)/g) ?? []).length;
    src = src.replace(/originIn\((ready|current)\.loaded, (k|key|versionKey\(v\.id, v\.version\))\)/g, (_m, a, b) => `(${a}.loaded.origin.get(${b}) === "device" ? "device" : "packaged")`);
    console.log(`  (M25 replaced ${n} call sites)`);
  } else {
    if (!src.includes(from)) { console.log(`${label}: PATTERN NOT FOUND`); continue; }
    if (src.split(from).length !== 2) { console.log(`${label}: PATTERN NOT UNIQUE (${src.split(from).length - 1})`); continue; }
    src = src.replace(from, to);
  }
  writeFileSync(file, src);
  let out = "";
  try { out = execSync(`./node_modules/.bin/vitest run ${FILES}`, { cwd: C, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { out = (e.stdout ?? "") + (e.stderr ?? ""); }
  out = strip(out);
  const tests = (out.match(/^\s+Tests\s+(.*)$/m) ?? [])[1] ?? "?";
  const files = [...out.matchAll(/^ ❯ (\S+\.test\.ts) \((\d+) tests \| (\d+) failed\)/gm)].map((m) => `${m[1].split("/").pop()}: ${m[3]} of ${m[2]}`);
  console.log(`${label}\n    -> ${/failed/.test(tests) ? "DETECTED" : "NOT DETECTED"} · ${tests}${files.length ? " · " + files.join("; ") : ""}`);
  execSync(`git checkout -q -- .`, { cwd: WT });
}
console.log("worktree after: " + (execSync("git status --short", { cwd: WT, encoding: "utf8" }).trim() || "clean"));
