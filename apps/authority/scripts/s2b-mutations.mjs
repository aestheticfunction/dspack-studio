/**
 * Failing-first evidence for S2b (docs/repositioning/s2b/README.md): every safeguard S2b adds is shown to be detected
 * by its tests. Each mutation removes or weakens one check, one guarantee or one privacy rule, in the authority, its
 * schema, its adapters, its task registry, or the composer-core rules it shares. For every mutation: each of its edits
 * changes the source exactly once, the named test file is run (the Worker-runtime files bundle the mutated source),
 * at least one test in it must fail, and the source is restored (also on failure or interruption). The unmutated
 * files are run first and must pass.
 *
 * Usage: node apps/authority/scripts/s2b-mutations.mjs [out=docs/repositioning/s2b/failing-first.txt]
 *        node apps/authority/scripts/s2b-mutations.mjs --check   (only checks that every edit's text is found once)
 * Runs locally. Nothing is sent anywhere.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const CHECK_ONLY = process.argv.includes("--check");
const out = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(REPO, "docs/repositioning/s2b/failing-first.txt");

const TESTS = {
  transactions: { cwd: "apps/authority", file: "test/s2b-transactions.test.ts" },
  storage: { cwd: "apps/authority", file: "test/s2b-storage.test.ts" },
  identity: { cwd: "apps/authority", file: "test/s2b-identity.test.ts" },
  adapters: { cwd: "apps/authority", file: "test/s2b-adapters.test.ts" },
  lifecycle: { cwd: "apps/authority", file: "test/s2b-lifecycle.test.ts" },
  evidence: { cwd: "apps/authority", file: "test/s2b-evidence.test.ts" },
  journeys: { cwd: "apps/authority", file: "test/s2b-journeys.test.ts" },
  messages: { cwd: "packages/composer-core", file: "src/compositions/messages.test.ts" },
  owns: { cwd: "apps/composer", file: "experimental/workspace/completeness-owns.test.ts" },
};

const X = "apps/authority/src/execution.ts";
const K = "apps/authority/src/tasks.ts";
const D = "apps/authority/src/adapter.ts";
const S = "apps/authority/src/project-schema.ts";
const P = "apps/authority/src/project.ts";
const MSG = "packages/composer-core/src/compositions/messages.ts";
const HOST = "packages/composer-core/src/compositions/host.ts";
const C = "packages/composer-core/src/tasks/completeness.ts";

const edit = (file, find, replace) => ({ file, find, replace });

const M = [
  // ---- The commit re-checks live authority (O6, decisions 176 and 180) ----
  { id: "authority", test: "transactions", why: "the acceptance's commit does not see a withdrawal", edits: [edit(X, "const withdrawn = withdrawalFor(record, ref, surface.definition_sha256) !== undefined;", "const withdrawn = false;")] },
  { id: "authority", test: "transactions", why: "the acceptance's commit does not see a publication's revocation", edits: [edit(X, `    if (!pub || this.core.publicationState(tx, pub, pinsText(prepared!.governed)) !== "live") return refuse(new Refusal("not-published"));\n`, "")] },
  { id: "authority", test: "transactions", why: "a revoked credential still authenticates", edits: [edit(P, "if (!c || c.revoked_seq !== null || now >= c.expires_at_ms || !match)", "if (!c || now >= c.expires_at_ms || !match)")] },
  { id: "authority", test: "lifecycle", why: "a surface shown before a withdrawal is actionable after a restoration", edits: [edit(X, "const shownBeforeWithdrawal = surface.issued_generation < lastWithdrawalGeneration(record, ref, surface.definition_sha256);", "const shownBeforeWithdrawal = false;")] },
  // ---- The barrier (decision 180) ----
  { id: "barrier", test: "transactions", why: "a consequential action is accepted during a transition", edits: [edit(X, `    if (bound?.consequential && transition) return refuse(new Refusal("authority-unavailable"));\n`, "")] },
  { id: "barrier", test: "transactions", why: "a session is opened during a transition", edits: [edit(X, `    // The barrier, before anything is prepared; the commit checks it again.\n    if (a.toolchain.transition) throw new Refusal("authority-unavailable");\n`, ""), edit(X, `        if (a.toolchain.transition) throw new Refusal("authority-unavailable");\n        const open = tx.one`, "        const open = tx.one")] },
  // ---- Scope, ownership, lifecycle (decisions 180 and 183) ----
  { id: "scope", test: "lifecycle", why: "a credential's scope is not checked", edits: [edit(X, "if (scope !== null && !(JSON.parse(c.scopes_json) as string[]).includes(scope)) {", "if (false) {")] },
  { id: "ownership", test: "lifecycle", why: "another credential reaches a session", edits: [edit(X, "if (!s || s.credential_id !== c.credential_id || s.audience_id !== c.audience_id) throw", "if (!s) throw")] },
  { id: "lifecycle", test: "lifecycle", why: "an ended session still acts", edits: [edit(X, `    if (s.ended_seq !== null) throw new Refusal("expired", [], 0, { reason: "ended" });\n`, "")] },
  { id: "lifecycle", test: "lifecycle", why: "an expired surface still accepts", edits: [edit(X, `    if (current && e.surfaceId === current.surface_id && Date.now() >= current.expires_at_ms) return refuse(new Refusal("expired", [], 0, { reason: "surface" }));\n`, "")] },
  { id: "lifecycle", test: "adapters", why: "a surface is replaced while its outcome is unknown", edits: [edit(X, `if (shown && tx.one(\`SELECT 1 AS x FROM commitments WHERE surface_id = ? AND status IN ('pending', 'unknown')\`, shown.surface_id)) throw new Refusal("outcome-pending");`, "")] },
  // ---- Business-operation identity (O8, decisions 178 and 179) ----
  { id: "identity", test: "identity", why: "the operation lock is not checked (the index then throws: no duplicate answer)", edits: [edit(X, `    if (lock) return refuse(new Refusal("duplicate", [], 0, { reason: "operation", ...(lock.session_id === s.session_id ? { key: lock.key, status: lock.status } : {}) }));\n`, "")] },
  { id: "identity", test: "storage", why: "storage does not hold the operation lock", edits: [edit(S, "    `CREATE UNIQUE INDEX commitments_operation_lock ON commitments (operation_id) WHERE status IN ('pending', 'unknown', 'succeeded')`,\n", ""), edit(S, " OR (NEW.status IN ('pending', 'unknown', 'succeeded') AND operation_id = NEW.operation_id AND status IN ('pending', 'unknown', 'succeeded'))", "")] },
  { id: "identity", test: "identity", why: "the operation identity depends on the session", edits: [edit(X, "namespace: { tenantId: bound_.tenantId, projectId: bound_.projectId }, kind:", "namespace: { tenantId: bound_.tenantId, projectId: bound_.projectId, session: pre.s.session_id }, kind:")] },
  { id: "identity", test: "evidence", why: "a conversion need not name the estimate the session reviewed", edits: [edit(K, `      if (s.payload.estimateId !== estimateId) return { refusal: "prerequisites" };\n`, "")] },
  { id: "identity", test: "identity", why: "an agent opens a second intent while the booking is still open", edits: [edit(K, `if (!done) return { ok: false, code: "intent-open" };`, "")] },
  { id: "identity", test: "identity", why: "every hold creates a new booking intent", edits: [edit(K, "        let intent = latest;\n", "        let intent: IntentRow | undefined = undefined;\n")] },
  { id: "identity", test: "identity", why: "a confirmation screen issued before the intent confirms it", edits: [edit(K, "if (!held || s.issuedSeq <= held.seq) return", "if (!held) return")] },
  // ---- Dispatch, reconciliation, recovery (decisions 179 and 184) ----
  { id: "dispatch", test: "adapters", why: "a retry is invoked without asking by key first", edits: [edit(X, "        if (claimed.attempts > 1) {", "        if (false) {")] },
  { id: "dispatch", test: "adapters", why: "an answer about another entity counts as success", edits: [edit(X, `if (answer && answer.state === "succeeded" && this.sameEntity(answer, entity, details)) {`, `if (answer && answer.state === "succeeded") {`)] },
  { id: "dispatch", test: "adapters", why: "a timeout counts as failure", edits: [edit(X, `if (answer && (answer.state === "failed-no-effect" || answer.state === "fenced")) {`, `if (!answer || answer.state === "failed-no-effect" || answer.state === "fenced") {`)] },
  { id: "dispatch", test: "adapters", why: "attempts are not bounded", edits: [edit(X, "      if (attempts >= BOUNDS.attempts) {", "      if (attempts >= 1000) {")] },
  { id: "recovery", test: "adapters", why: "a row leased by a crashed dispatch is never taken up again", edits: [edit(X, " OR (state = 'invoking' AND lease_until_ms <= ?) ORDER BY accepted_seq LIMIT ?`, now, now, BOUNDS.duePerAlarm);", " ORDER BY accepted_seq LIMIT ?`, now, BOUNDS.duePerAlarm);")] },
  { id: "outboxes", test: "transactions", why: "an alarm that serves the index first does not serve execution", edits: [edit(P, "        await this.drainOutbox();\n        await this.exec.drainExecution();\n      } else {", "        await this.drainOutbox();\n      } else {")] },
  { id: "outboxes", test: "transactions", why: "an alarm takes more than five due commitments", edits: [edit(X, "duePerAlarm: 5,", "duePerAlarm: 50,")] },
  { id: "settlement", test: "adapters", why: "a person settles without the adapter's evidence", edits: [edit(X, `    if (!evidence) throw new Refusal("conflict", [], 0, { reason: "no-evidence" });\n`, "")] },
  // ---- The adapters' own guarantees (decision 185) ----
  { id: "adapter", test: "adapters", why: "the same key is applied again", edits: [edit(D, "      if (seen) return this.answerOf(seen);\n", "")] },
  { id: "adapter", test: "adapters", why: "the adapter's own business uniqueness is gone", edits: [edit(D, `    if (tx.one(\`SELECT 1 AS x FROM bookings WHERE intent_id = ?\`, String(d.intentId))) return { state: "failed-no-effect", code: "already-reserved" };\n`, "")] },
  { id: "adapter", test: "adapters", why: "a fence records nothing", edits: [edit(D, "      tx.run(`INSERT INTO effects (key, operation_id, kind, entity_json, state, seq) VALUES (?, ?, ?, ?, 'fenced', ?)`, key, op.operationId, kind, JSON.stringify(op.entity), this.next(tx));\n      return { state: \"fenced\" } as AdapterAnswer;", "      return { state: \"never-seen\" } as AdapterAnswer;")] },
  { id: "adapter", test: "identity", why: "every reservation gets the same synthetic number", edits: [edit(D, "const reservationId = `R-${7000 + this.next(tx)}`;", "const reservationId = `R-7000`;")] },
  // ---- Private inputs and privacy (decisions 177 and 182) ----
  { id: "O7", test: "lifecycle", why: "a session may use a composition with a private input", edits: [edit(X, `      if (definition.inputs.some((i) => i.sensitive)) throw new Refusal("private-input-unsupported", [{ field: "references", code: "private-unmasked" }]);\n`, "")] },
  { id: "O7", test: "lifecycle", why: "the expanded instance's private input is not seen", edits: [edit(X, "  if (instance.inputs.some((i) => i.sensitive)) return true;\n", "")] },
  { id: "privacy", test: "evidence", why: "a payload refusal discloses the issued literal", edits: [edit(X, `      return new Refusal("payload-mismatch", [], 0, { reason: r.reason });`, `      return new Refusal("payload-mismatch", [], 0, { reason: r.reason, ...(r.reason === "payload-value" ? { key: String(r.expected) } : {}) });`)] },
  { id: "privacy", test: "evidence", why: "a tool keeps its free text", edits: [edit(K, "output: { valid: issues.length === 0, issues },", "output: { valid: issues.length === 0, issues, name: String(input.projectName) },")] },
  { id: "privacy", test: "evidence", why: "an action record keeps the typed values", edits: [edit(X, "const present = Object.entries(judged.values).filter(([, v]) => v !== \"\").map(([k]) => k);", "const present = Object.entries(judged.values).filter(([, v]) => v !== \"\").map(([k, v]) => `${k}=${v}`);")] },
  // ---- Completeness and the shared rules (decisions 181, 182 and 186) ----
  { id: "completeness", test: "journeys", why: "the server correlates its commitments by key spelling", edits: [edit(X, "{ owns: (key) => owned.has(key) }", "{}")] },
  { id: "completeness", test: "owns", why: "without the option, every commitment is the run's own", edits: [edit(C, "const owns = options.owns ?? ((key: string) => key.includes(trace.session));", "const owns = options.owns ?? (() => true);")] },
  { id: "messages", test: "messages", why: "a catalog other than the surface's is accepted", edits: [edit(MSG, `    if (issued && a.surfaceId === issued.surfaceId && a.catalogId !== issued.catalogId) return refuse({ code: "malformed", reason: "catalog-mismatch" }, claimed);\n`, "")] },
  { id: "messages", test: "messages", why: "the host's wording changes by one character", edits: [edit(HOST, `      return "action.context is not an object";`, `      return "action.context is not an object.";`)] },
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
    if (j.testResults.some((f) => f.status === "failed" && f.assertionResults.every((a) => a.status !== "failed"))) failed.push("the file failed outside a test (a hook)");
  } catch {
    failed = [`no report (${(r.stderr || r.stdout || "").split("\n").find((l) => /error/i.test(l)) ?? `exit ${r.status}`})`];
  }
  return { status: r.status, failed, total };
}

for (const m of M)
  for (const e of m.edits) {
    const count = readFileSync(join(REPO, e.file), "utf8").split(e.find).length - 1;
    if (count !== 1) throw new Error(`${m.id} (${m.why}): expected the text once in ${e.file}, found ${count}: ${JSON.stringify(e.find.slice(0, 80))}`);
  }
if (CHECK_ONLY) {
  console.log(`All ${M.length} mutations' edits are found exactly once.`);
  process.exit(0);
}

const dir = mkdtempSync(join(tmpdir(), "s2b-mutations-"));
let survived = 0;
try {
  say("S2b failing-first evidence: each mutation must make at least one test of the named file fail.");
  say(`Generated by apps/authority/scripts/s2b-mutations.mjs on ${new Date().toISOString().slice(0, 10)}.`);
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
      for (const e of m.edits) say(`    mutation: ${e.file.replace(/^(apps|packages)\/[a-z-]+\/src\//, "")}: ${JSON.stringify(e.find.trim().slice(0, 100))} -> ${JSON.stringify(e.replace.trim().slice(0, 100))}`);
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
