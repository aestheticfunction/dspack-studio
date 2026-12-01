/**
 * Failing-first evidence for S2a (docs/repositioning/s2a/README.md): every rule the extraction moved, and the order of
 * the checks, is shown to be detected. Each mutation moves one check in the order, weakens one rule, or makes the pure
 * functions read client data or runtime state. For every mutation: each of its edits changes the source exactly once,
 * the named test file is run, at least one test in it must fail, and the source is restored (also on failure or
 * interruption). The unmutated suites are run first and must pass.
 *
 * Usage: node packages/composer-core/scripts/s2a-mutations.mjs [out=docs/repositioning/s2a/failing-first.txt]
 *        node packages/composer-core/scripts/s2a-mutations.mjs --check   (only checks that every edit's text is found once)
 * Runs locally. Nothing is sent anywhere.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const CHECK_ONLY = process.argv.includes("--check");
const out = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(REPO, "docs/repositioning/s2a/failing-first.txt");

/** The test files a mutation names: where they run, and what. */
const TESTS = {
  acceptance: { cwd: "packages/composer-core", file: "src/compositions/acceptance.test.ts" },
  "core-tasks": { cwd: "packages/composer-core", file: "src/tasks/tasks.test.ts" },
  journeys: { cwd: "apps/composer", file: "experimental/workspace/task-journeys.test.ts" },
  tasks: { cwd: "apps/composer", file: "experimental/workspace/tasks.test.ts" },
  session: { cwd: "apps/composer", file: "experimental/workspace/session.test.ts" },
};

const A = "packages/composer-core/src/compositions/acceptance.ts";
const H = "packages/composer-core/src/compositions/host.ts";
const T = (f) => `packages/composer-core/src/tasks/${f}`;

// judgeAction's checks, exactly as written, so that a mutation can move or remove one.
const STALE = `  if (!surface || event.surfaceId !== surface.surfaceId) return refused({ code: "stale", current: surface ? surface.surfaceId : null });\n`;
const DUPLICATE = `    if (event.name === open.action && event.sourceComponentId === open.componentId) return refused({ code: "duplicate", reason: "accepted-here", surfaceId: surface.surfaceId, key: open.key, status: open.status });\n`;
const LOCKED = `    return refused({ code: "locked", surfaceId: surface.surfaceId, action: open.action, key: open.key, status: open.status });\n`;
const WITHDRAWN = `  if (state.withdrawn) return refused({ code: "withdrawn", reason: "withdrawn", composition: c.id, version: c.version, surfaceId: surface.surfaceId });\n`;
const SHOWN_BEFORE = `  if (state.shownBeforeWithdrawal) return refused({ code: "withdrawn", reason: "shown-before-withdrawal", surfaceId: surface.surfaceId });\n`;
const APPROVAL = `  if (!state.approval || !samePins(state.approval, state.governed)) return refused({ code: "needs-recheck", reason: "approval", composition: c.id });\n`;
const SURFACE_PINS = `  if (!samePins(state.approval, surface.pins)) return refused({ code: "needs-recheck", reason: "surface-pins", composition: c.id, surfaceId: surface.surfaceId });\n`;
const CONFIRMATION = `  if (!bound && declared?.consequential) return refused({ code: "needs-confirmation", states: [...declared.states] });\n`;
const UNAUTHORIZED = `  if (!bound) return refused({ code: "unauthorized" });\n`;
const EXTRA_KEYS = `  if (Object.keys(context).some((k) => !allowed.includes(k))) return refused({ code: "payload-mismatch", reason: "unexpected-keys", allowed });\n`;
const PAYLOAD_LOOP_END = `    if (context[k] !== v) return refused({ code: "payload-mismatch", reason: "payload-value", key: k, expected: v });\n  }\n`;
const INVALID = `  if (issues.length > 0) return refused({ code: "invalid-input", issues }, inputsRead);\n`;
const EARLIER = `  if (earlier) return refused({ code: "duplicate", reason: "earlier-open", action: bound.name, key: earlier.key, status: earlier.status }, inputsRead);\n`;
const SETTLE_UNKNOWN = `  if (!commitment) return { ok: false, refusal: { code: "unknown-key" } };\n`;
const SETTLE_INVALID = `  if (!REPORTABLE.includes(outcome)) return { ok: false, refusal: { code: "invalid-outcome" } };\n  const next = outcome as Outcome;\n`;
const SETTLE_CONFLICT = `  if (!OUTCOME_NEXT[commitment.status].includes(next)) return { ok: false, refusal: { code: "conflict", status: commitment.status } };\n`;

const edit = (file, find, replace) => ({ file, find, replace });
const swap = (file, first, second) => [edit(file, first + second, second + first)];
const move = (file, line, after) => [edit(file, line, ""), edit(file, after, after + line)];

const M = [
  // ---- Order: each pair of checks the table puts against each other ----
  { id: "order", test: "acceptance", why: "stale is checked after the open commitment", edits: [edit(A, STALE, `  if (!surface) return refused({ code: "stale", current: null });\n`), edit(A, LOCKED + "  }\n", LOCKED + "  }\n" + `  if (event.surfaceId !== surface.surfaceId) return refused({ code: "stale", current: surface.surfaceId });\n`)] },
  { id: "order", test: "acceptance", why: "the withdrawal is checked after the approval's standing", edits: move(A, WITHDRAWN, SURFACE_PINS) },
  { id: "order", test: "acceptance", why: "a surface shown before a withdrawal is checked before the withdrawal itself", edits: swap(A, WITHDRAWN, SHOWN_BEFORE) },
  { id: "order", test: "acceptance", why: "the surface's own pins are checked before the approval's standing", edits: [edit(A, APPROVAL, ""), edit(A, SURFACE_PINS, SURFACE_PINS.replace("if (!samePins(", "if (state.approval && !samePins(") + APPROVAL)] },
  { id: "order", test: "acceptance", why: "an unbound action is called unauthorized before a consequential one is sent to its confirmation", edits: swap(A, CONFIRMATION, UNAUTHORIZED) },
  { id: "order", test: "acceptance", why: "a mismatched payload value is checked before unexpected keys", edits: move(A, EXTRA_KEYS, PAYLOAD_LOOP_END) },
  { id: "order", test: "acceptance", why: "typed values are checked before the payload", edits: move(A, EXTRA_KEYS, INVALID) },
  { id: "order", test: "acceptance", why: "an outcome's validity is checked before its key", edits: swap(A, SETTLE_UNKNOWN, SETTLE_INVALID.split("\n")[0] + "\n") },
  { id: "order", test: "acceptance", why: "a final outcome's conflict is checked before the outcome's validity", edits: [edit(A, SETTLE_INVALID + SETTLE_CONFLICT, `  const next = outcome as Outcome;\n${SETTLE_CONFLICT}${SETTLE_INVALID.split("\n")[0]}\n`)] },

  // ---- Rules weakened ----
  { id: "stale", test: "acceptance", why: "an action for another surface is judged against the current one", edits: [edit(A, STALE, `  if (!surface) return refused({ code: "stale", current: null });\n`)] },
  { id: "duplicate", test: "acceptance", why: "a repeated consequential action on its surface is not answered as a duplicate", edits: [edit(A, DUPLICATE, "")] },
  { id: "locked", test: "acceptance", why: "a surface that accepted a consequential action accepts more", edits: [edit(A, LOCKED, "")] },
  { id: "withdrawn", test: "acceptance", why: "a withdrawn approval does not stop actions", edits: [edit(A, WITHDRAWN, "")] },
  { id: "withdrawn", test: "acceptance", why: "a restoration makes a surface shown before the withdrawal actionable again", edits: [edit(A, SHOWN_BEFORE, "")] },
  { id: "needs-recheck", test: "acceptance", why: "an approval that no longer stands authorizes actions", edits: [edit(A, APPROVAL, `  if (!state.approval) return refused({ code: "needs-recheck", reason: "approval", composition: c.id });\n`)] },
  { id: "needs-recheck", test: "acceptance", why: "a surface governed under other pins is actionable after a re-approval", edits: [edit(A, SURFACE_PINS, "")] },
  { id: "needs-confirmation", test: "acceptance", why: "a consequential action outside its confirmation step is not named as such", edits: [edit(A, CONFIRMATION, "")] },
  { id: "payload-mismatch", test: "acceptance", why: "unexpected context keys are accepted", edits: [edit(A, EXTRA_KEYS, "")] },
  { id: "payload-mismatch", test: "acceptance", why: "a payload value other than the button's is accepted", edits: [edit(A, "    if (context[k] !== v) return refused(", "    if (false) return refused(")] },
  { id: "invalid-input", test: "acceptance", why: "invalid typed values are accepted", edits: [edit(A, INVALID, "")] },
  { id: "duplicate", test: "acceptance", why: "an earlier open commitment of the same action does not stop a second", edits: [edit(A, EARLIER, "")] },
  { id: "duplicate", test: "acceptance", why: "an earlier commitment whose outcome is unknown does not stop a second", edits: [edit(A, `(h.status === "pending" || h.status === "unknown")`, `h.status === "pending"`)] },
  { id: "key", test: "acceptance", why: "the idempotency key no longer names the component", edits: [edit(A, "commitment: { key: idempotencyKey(surface.surfaceId, bound.name, bound.componentId) }", `commitment: { key: idempotencyKey(surface.surfaceId, bound.name, "") }`)] },
  { id: "input", test: "acceptance", why: "an input longer than its declared maximum is accepted", edits: [edit(A, `  if (value.length > spec.maxLength) return { input, code: "too-long", maxLength: spec.maxLength };\n`, "")] },
  { id: "input", test: "acceptance", why: "a required input may be empty", edits: [edit(A, `return spec.required ? { input, code: "required" } : null;`, "return null;")] },
  { id: "input", test: "acceptance", why: "a date that does not exist is accepted", edits: [edit(A, `    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value.trim()) return { input, code: "not-a-real-date" };\n`, "")] },
  { id: "input", test: "acceptance", why: "a whole number outside the declared range is accepted", edits: [edit(A, "    if (n < (spec.minimum ?? -Infinity) || n > (spec.maximum ?? Infinity)) return", "    if (false) return")] },
  { id: "settle", test: "acceptance", why: "a final outcome can be overwritten", edits: [edit(A, `  succeeded: Object.freeze(["succeeded"] as const),`, `  succeeded: Object.freeze(["succeeded", "failed"] as const),`)] },
  { id: "settle", test: "acceptance", why: "the same outcome again is reported as a change", edits: [edit(A, "changes: commitment.status !== next", "changes: true")] },

  // ---- What the pure functions may carry and read (structured detail, N8) ----
  { id: "detail", test: "acceptance", why: "a refusal's detail carries the value the client sent", edits: [edit(A, `reason: "payload-value", key: k, expected: v });`, `reason: "payload-value", key: k, expected: v, received: context[k] } as ActionRefusal);`)] },
  { id: "detail", test: "acceptance", why: "a refusal's detail carries the field names the client sent", edits: [edit(A, `reason: "unexpected-keys", allowed });`, `reason: "unexpected-keys", allowed, sent: Object.keys(context) } as ActionRefusal);`)] },
  { id: "N8", test: "acceptance", why: "acceptance.ts imports the host, and with it the registry of issued approvals", edits: [edit(A, `import { samePins, type Pins } from "./instantiate";`, `import { samePins, type Pins } from "./instantiate";\nimport { recheck } from "./host";\nexport const registry = recheck;`)] },
  { id: "N8", test: "acceptance", why: "a judgment reads the clock", edits: [edit(A, "  const input = spec.name;\n", "  const input = spec.name;\n  void Date.now();\n")] },

  // ---- The host's side: the state it supplies, the values it keeps, the words it uses ----
  { id: "host", test: "acceptance", why: "the host supplies an approval that always stands, not the one it holds", edits: [edit(H, "approval: approvals.get(c.id)?.pins ?? null,", "approval: pinsWith(governor, own.get(c.id)!),")] },
  { id: "host", test: "acceptance", why: "the host supplies no withdrawal", edits: [edit(H, "withdrawn: withdrawals.has(c.id),", "withdrawn: false,")] },
  { id: "host", test: "acceptance", why: "the host supplies no earlier commitments", edits: [edit(H, "commitments: history,", "commitments: [],")] },
  { id: "host", test: "acceptance", why: "the host keeps no typed value after a refusal", edits: [edit(H, "for (const name of judged.inputsRead) {", "for (const name of judged.accepted ? judged.inputsRead : []) {")] },
  { id: "host", test: "acceptance", why: "one reason string changes by one character", edits: [edit(H, "return `${issue.input} is not text`;", "return `${issue.input} is not text.`;")] },
  { id: "host", test: "acceptance", why: "the stale reason names the current surface instead of the one the event named", edits: [edit(H, "return `surface '${event.surfaceId}' is not the current instance", "return `surface '${r.current}' is not the current instance")] },

  // ---- Tasks, completeness and planning (moved to composer-core) ----
  { id: "completeness", test: "tasks", why: "a synthetic prerequisite counts as evidence", edits: [edit(T("completeness.ts"), "      if (t.synthetic) r.rejected.push(", "      if (false) r.rejected.push(")] },
  { id: "completeness", test: "journeys", why: "a tool's success about another record counts", edits: [edit(T("completeness.ts"), "      else if (q.entity && c.entity && String(t.output?.[q.entity]) !== c.entity) r.rejected.push(", "      else if (false) r.rejected.push(")] },
  { id: "completeness", test: "journeys", why: "a commitment accepted in an earlier run counts in this one", edits: [edit(T("completeness.ts"), "a.key && a.key.includes(trace.session)", "a.key")] },
  { id: "completeness", test: "journeys", why: "a failed outcome is not classified as failed", edits: [edit(T("completeness.ts"), `  else if (latestOutcome === "failed") status = "failed";\n`, "")] },
  { id: "completeness", test: "journeys", why: "a success alone completes the task", edits: [edit(T("completeness.ts"), `  if (allMet) status = "completed";`, `  if (allMet || latestOutcome === "succeeded") status = "completed";`)] },
  { id: "planning", test: "core-tasks", why: "a proposal may show or record a private input", edits: [edit(T("planning.ts"), "if (privateNames.has(k)) return", "if (false) return")] },
  { id: "planning", test: "core-tasks", why: "a proposal may lead to an undeclared step", edits: [edit(T("planning.ts"), "  if (plan.next && !task.steps[plan.next.step]) return", "  if (false) return")] },
  { id: "contract", test: "tasks", why: "a contract need not require the consequential commitment's success", edits: [edit(T("contract.ts"), `  if (!t.completion.requirements.some((r) => r.kind === "commitment" && !r.informational)) out.push(`, "  if (false) out.push(")] },
  { id: "contract", test: "session", why: "a request starts a task without a word boundary after its phrase", edits: [edit(T("contract.ts"), "body.startsWith(`${phrase} `)", "body.startsWith(phrase)")] },
  { id: "contract", test: "tasks", why: "two different compositions meeting a capability step: one is chosen", edits: [edit(T("contract.ts"), "  if (distinct.length > 1)\n", "  if (false)\n")] },
  { id: "reference task", test: "journeys", why: "the hotel's failing reservation succeeds", edits: [edit(T("hotel.ts"), `outcome === "reservation-fails" ? "failed"`, `outcome === "reservation-fails" ? "succeeded"`)] },
  { id: "reference task", test: "journeys", why: "an estimate that is not approved can be converted", edits: [edit(T("estimate.ts"), `        if (found.status !== "Approved") {`, "        if (false) {")] },
  { id: "records", test: "journeys", why: "the trace's version changes", edits: [edit(T("records.ts"), `export const TRACE_SCHEMA = "composer.playground-trace/2";`, `export const TRACE_SCHEMA = "composer.playground-trace/3";`)] },
];

const lines = [];
const say = (s) => {
  lines.push(s);
  console.log(s);
};

function vitest(name, report) {
  const t = TESTS[name];
  const r = spawnSync("npx", ["vitest", "run", t.file, "--reporter=json", `--outputFile=${report}`], { cwd: join(REPO, t.cwd), encoding: "utf8", timeout: 900_000 });
  let failed = [];
  let total = 0;
  try {
    const j = JSON.parse(readFileSync(report, "utf8"));
    total = j.numTotalTests;
    failed = j.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === "failed").map((a) => a.title));
    if (j.testResults.some((f) => f.status === "failed" && f.assertionResults.length === 0)) failed.push(`the file failed to load: ${(j.testResults[0]?.message ?? "").split("\n")[0]}`);
  } catch {
    failed = [`no report (${(r.stderr || r.stdout || "").split("\n").find((l) => /error/i.test(l)) ?? `exit ${r.status}`})`];
  }
  return { status: r.status, failed, total };
}

// Every edit's text must be found exactly once, now and before each mutation.
for (const m of M)
  for (const e of m.edits) {
    const count = readFileSync(join(REPO, e.file), "utf8").split(e.find).length - 1;
    if (count !== 1) throw new Error(`${m.id} (${m.why}): expected the text once in ${e.file}, found ${count}: ${JSON.stringify(e.find.slice(0, 80))}`);
  }
if (CHECK_ONLY) {
  console.log(`All ${M.length} mutations' edits are found exactly once.`);
  process.exit(0);
}

const dir = mkdtempSync(join(tmpdir(), "s2a-mutations-"));
let survived = 0;
try {
  say("S2a failing-first evidence: each mutation must make at least one test of the named file fail.");
  say(`Generated by packages/composer-core/scripts/s2a-mutations.mjs on ${new Date().toISOString().slice(0, 10)}.`);
  say("");
  const files = [...new Set(M.map((m) => m.test))];
  say("Unmutated:");
  for (const f of files) {
    const r = vitest(f, join(dir, `base-${f}.json`));
    say(`  ${TESTS[f].cwd}/${TESTS[f].file}: ${r.status === 0 && r.failed.length === 0 ? `pass (${r.total} tests)` : `FAILED: ${r.failed.join("; ")}`}`);
    if (r.status !== 0) throw new Error(`the unmutated ${f} suite must pass first`);
  }
  say("");
  for (const [i, m] of M.entries()) {
    const originals = new Map();
    try {
      for (const e of m.edits) {
        const path = join(REPO, e.file);
        if (!originals.has(path)) originals.set(path, readFileSync(path, "utf8"));
        const current = readFileSync(path, "utf8");
        const count = current.split(e.find).length - 1;
        if (count !== 1) throw new Error(`${m.id}: expected the text once in ${e.file}, found ${count}`);
        writeFileSync(path, current.replace(e.find, e.replace));
      }
      const r = vitest(m.test, join(dir, `m${i}.json`));
      const ok = r.status !== 0 && r.failed.length > 0;
      if (!ok) survived++;
      say(`${String(i + 1).padStart(2)}. ${m.id}: ${m.why}`);
      for (const e of m.edits) say(`    mutation: ${e.file.replace("packages/composer-core/src/", "")}: ${JSON.stringify(e.find.trim().slice(0, 100))} -> ${JSON.stringify(e.replace.trim().slice(0, 100))}`);
      say(`    ${TESTS[m.test].file}: ${ok ? `FAILED as required (${r.failed.length} of ${r.total})` : "PASSED: the mutation survived"}`);
      for (const f of r.failed.slice(0, 3)) say(`      - ${f.slice(0, 160)}`);
      if (r.failed.length > 3) say(`      - and ${r.failed.length - 3} more`);
    } finally {
      for (const [path, text] of originals) writeFileSync(path, text);
    }
  }
  say("");
  say(survived === 0 ? `All ${M.length} mutations were caught; every source file was restored.` : `${survived} of ${M.length} mutations SURVIVED.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
  writeFileSync(out, `${lines.join("\n")}\n`);
}
process.exit(survived === 0 ? 0 : 1);
