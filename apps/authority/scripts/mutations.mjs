/**
 * Failing-first evidence for S1b: each guarantee's test is shown to fail when the code that provides the guarantee
 * is removed or weakened. For every mutation: each of its edits changes the source exactly once, the named test file is run, at
 * least one test in it must fail, and the source is restored (also on failure or interruption). The unmutated
 * suite is run first and must pass.
 *
 * Usage: node scripts/mutations.mjs [out=docs/repositioning/s1b/failing-first.txt]
 * Runs locally, in the local Worker runtime. Nothing is sent anywhere.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./bundle.mjs";

const out = process.argv[2] ?? join(ROOT, "../../docs/repositioning/s1b/failing-first.txt");

const M = [
  // AUTH: the lifecycle
  { id: "AUTH-1", file: "src/schema.ts", find: "if (fields.length > 0 || unknown > 0)", replace: "if (fields.length > 0)", test: "lifecycle", why: "a request may carry fields the API does not define (a local approval, check or withdrawal)" },
  { id: "AUTH-2", file: "src/project.ts", find: `if (existing && existing.definition_sha256 !== parsed.sha256) throw new Refusal("version-conflict");`, replace: "", test: "lifecycle", why: "a different definition under an existing (composition, version) is not refused" },
  { id: "AUTH-2", file: "src/project-schema.ts", find: `...insertOnly("definitions"),`, replace: "", test: "storage", why: "stored definitions can be updated or deleted" },
  { id: "AUTH-3", file: "src/project.ts", find: "if (stored.sha256 !== row.definition_sha256) {", replace: "if (false) {", test: "storage", why: "the stored text's hash is not recomputed before a validation or an approval" },
  { id: "AUTH-3", file: "src/project.ts", find: "if (restated !== row.definition_sha256) this.refuse(", replace: "if (false) this.refuse(", test: "lifecycle", why: "a request's restated hash is not compared with the server's" },
  { id: "AUTH-4", file: "src/project.ts", find: "const v = tx.one<ValidationRow>(", replace: "return; const v = tx.one<ValidationRow>(", test: "lifecycle", why: "an approval or restoration no longer needs a usable validation" },
  { id: "AUTH-5", file: "src/project.ts", find: "AND definition_sha256 = ? AND message_version = ? ORDER BY generation DESC, seq DESC`, row.composition, row.version, row.definition_sha256, protocol);", replace: "AND definition_sha256 = ? ORDER BY generation DESC, seq DESC`, row.composition, row.version, row.definition_sha256);", test: "lifecycle", why: "an approval is read without its A2UI version" },
  { id: "AUTH-6", file: "src/project.ts", find: "const current = live.find((a) => a.pins_json === pins && a.toolchain_epoch === epoch);", replace: "const current = live[0];", test: "toolchain", why: "an approval stands whatever the server's current pins and epoch" },
  { id: "AUTH-6", file: "src/project.ts", find: `if (v.pins_json !== pins || v.toolchain_epoch !== this.seenEpoch(tx)) throw new Refusal("stale-validation");`, replace: "", test: "toolchain", why: "a validation under other pins, or another epoch, supports an approval" },
  { id: "AUTH-7", file: "src/project.ts", find: `if (withdrawalFor(record, ref, row.definition_sha256)) return { state: "withdrawn" };`, replace: "", test: "lifecycle", why: "a withdrawal does not end the approvals of every A2UI version" },
  { id: "AUTH-8", file: "src/project.ts", find: "Math.max(...current.map((w) => w.generation))", replace: "0", test: "lifecycle", why: "a validation begun before the withdrawal can restore it" },
  { id: "AUTH-8", file: "src/project.ts", find: "if (seen.size !== b.withdrawalIds.length || seen.size !== current.length || !current.every((w) => seen.has(w.withdrawal_id))) throw", replace: "if (false) throw", test: "lifecycle", why: "a restoration does not compare-and-set the withdrawals the person saw" },
  { id: "AUTH-9", file: "src/project.ts", find: "if (b.expectedGeneration !== record.generation) throw", replace: "if (false) throw", test: "lifecycle", why: "an approval decided on an older generation is not refused" },
  { id: "AUTH-10", file: "src/project.ts", find: `return { state: rows.length > 0 ? "voided" : "none" };`, replace: `return row.origin === "packaged" ? { state: "approved", approvalId: "packaged", generation: 0 } : { state: rows.length > 0 ? "voided" : "none" };`, test: "lifecycle", why: "a packaged sample counts as approved" },
  // ID: identity and authorization
  { id: "ID-1", file: "src/auth.ts", find: "audience: config.audience, ", replace: "", test: "identity", why: "a token for another audience is accepted" },
  { id: "ID-1", file: "src/auth.ts", find: `if (payload.type !== "app" || "common_name" in payload) return null;`, replace: "", test: "identity", why: "a service token, or a token that is not an application token, is accepted as a person" },
  { id: "ID-2", file: "src/directory.ts", find: "WHERE p.tenant_id = ?1 AND p.access_iss = ?2", replace: "WHERE ?1 = ?1 AND p.access_iss = ?2", test: "isolation", why: "the tenant in the path selects without the person belonging to it" },
  { id: "ID-3", file: "src/project.ts", find: `if (held.n === 0) throw new Refusal("forbidden");`, replace: "", test: "lifecycle", why: "an operation does not need its role in the object" },
  { id: "ID-4", file: "src/project.ts", find: "          this.authorize(tx, p, op);\n", replace: "", test: "transactions", why: "the role is checked only when the operation is prepared, not in the commit that applies it" },
  { id: "ID-5", file: "src/project.ts", find: "private checkIdentity(p: Principal): void {", replace: "private checkIdentity(p: Principal): void {\n      return;", test: "isolation", why: "an object answers for a principal of another project" },
  { id: "ID-6", file: "src/auth.ts", find: ` || typeof audience !== "string" || !AUDIENCE.test(audience)`, replace: "", test: "identity", why: "a Worker without (or with a malformed) audience serves requests" },
  { id: "ID-6", file: "src/project.ts", find: "version > SCHEMA_VERSION", replace: "version > 999", test: "storage", why: "an object with a schema version it does not know serves requests" },
  // O2: the cross-store ordering
  { id: "O2 principal fence", file: "src/project.ts", find: `if (fence && p.epoch < fence.epoch) throw new Refusal("forbidden");`, replace: "", test: "races", why: "a request that read the directory before a reduction is decided after the fence" },
  { id: "O2 grantee fence", file: "src/project.ts", find: `if (fence && target.epoch < fence.epoch) throw new Refusal("conflict");`, replace: "", test: "races", why: "a grant decided against a person as they were before a reduction is applied after it" },
  { id: "O2 carried fences", file: "src/directory.ts", find: "fences: (fences!.results as Array<{ person_id: string; epoch: number }>).map((f) => ({ personId: f.person_id, epoch: f.epoch })),", replace: "fences: [] as Fence[],", test: "races", why: "an undelivered fence is not carried by the next request to its project" },
  { id: "O2 fan-out", file: "src/index.ts", find: "        if (r.fenced) {", replace: "        if (false) {", test: "races", why: "a reduction's fences are not delivered (or not counted) when it is made" },
  // B1 (decision 138): durable toolchain transitions
  { id: "B1 rollback revival", file: "src/project.ts", find: "const current = live.find((a) => a.pins_json === pins && a.toolchain_epoch === epoch);", replace: "const current = live.find((a) => a.pins_json === pins);", test: "toolchain", why: "standing by pin equality alone: returning to earlier pins revives a suspended approval (the review's B1)" },
  { id: "B1 epoch observation", edits: [
    { file: "src/project.ts", find: "if (p.toolchain.build !== this.engine.build || !Number.isSafeInteger(seen) || p.toolchain.epoch < seen || p.toolchain.epoch < 1) throw", replace: "if (false) throw" },
    { file: "src/project.ts", find: "if (p.toolchain.build !== this.engine.build || p.toolchain.epoch !== this.seenEpoch(r)) throw", replace: "if (false) throw" },
  ], test: "toolchain", why: "an object accepts another build's or a stale epoch's observation" },
  { id: "B1 barrier", edits: [
    { file: "src/index.ts", find: "if (principal.toolchain.build !== engine.build || (principal.toolchain.transition && BARRIER_OPS.includes(route.op!))) throw", replace: "if (principal.toolchain.build !== engine.build) throw" },
    { file: "src/project.ts", find: "if (p.toolchain.transition && BARRIER_OPS.includes(op)) throw", replace: "if (false) throw" },
  ], test: "toolchain", why: "nothing stops authority being created while a transition is pending" },
  { id: "B1 build at the Worker and object", edits: [
    { file: "src/index.ts", find: "if (principal.toolchain.build !== engine.build || (principal.toolchain.transition", replace: "if (false || (principal.toolchain.transition" },
    { file: "src/project.ts", find: "if (p.toolchain.build !== this.engine.build || !Number.isSafeInteger(seen) || p.toolchain.epoch < seen || p.toolchain.epoch < 1) throw", replace: "if (!Number.isSafeInteger(seen) || p.toolchain.epoch < seen || p.toolchain.epoch < 1) throw" },
    { file: "src/project.ts", find: "if (p.toolchain.build !== this.engine.build || p.toolchain.epoch !== this.seenEpoch(r)) throw", replace: "if (p.toolchain.epoch !== this.seenEpoch(r)) throw" },
  ], test: "toolchain", why: "a build the active epoch does not name (older, or not yet activated) serves projects" },
  { id: "B1 drain", edits: [
    { file: "src/toolchain.ts", find: `if (nowMs < pending.not_before_ms) throw new TransitionRefused("not-drained");`, replace: "" },
    { file: "src/toolchain.ts", find: "AND not_before_ms <= ?2) AND EXISTS", replace: "AND ?2 = ?2) AND EXISTS" },
  ], test: "toolchain", why: "a transition activates before a principal read before it began has expired" },
  { id: "B1 fail closed", file: "src/directory.ts", find: `if (active.length !== 1 || !Number.isSafeInteger(active[0]!.epoch) || active[0]!.epoch < 1 || !/^[0-9a-f]{64}$/.test(active[0]!.build_sha256)) throw new Refusal("authority-unavailable");\n  return { epoch: active[0]!.epoch, build: active[0]!.build_sha256,`, replace: `return { epoch: active[0]?.epoch ?? 1, build: active[0]?.build_sha256 ?? "",`, test: "toolchain", why: "a directory without an active toolchain epoch does not refuse" },
  // B2: cross-store revocation timing
  { id: "B2 stamp before the read", file: "src/directory.ts", find: "    readAt,\n    toolchain: toolchainOf(toolchain!.results),", replace: "    readAt: Date.now(),\n    toolchain: toolchainOf(toolchain!.results),", test: "races", why: "the principal's age starts after the directory read (the review's P2)" },
  { id: "B2 future tolerance", file: "src/project.ts", find: "p.readAt - now > limits.futureToleranceMs", replace: "p.readAt - now > limits.lifetimeMs", test: "races", why: "a stamp up to a whole lifetime in the future is accepted (the review's P3)" },
  { id: "B2 lifetime at the commit", file: "src/project.ts", find: "if (now - p.readAt > limits.lifetimeMs || p.readAt - now > limits.futureToleranceMs) throw", replace: "if (false) throw", test: "races", why: "an expired principal is decided where its fence has not arrived" },
  { id: "B2 lifetime configuration", file: "src/internal.ts", find: "return n >= spec.min && n <= spec.max ? n : null;", replace: "return n;", test: "identity", why: "a principal lifetime outside its limits is accepted" },
  // B3 and B4: the directory's own transactions
  { id: "B3/B4 standing in the transaction", file: "src/directory.ts", find: "await db.batch([guardStanding(db, actor), ...statements, clearGuards(db)]);", replace: "await db.batch([...statements, clearGuards(db)]);", test: "directory", why: "an admin's standing is checked only before the write, not in it (the review's B3 and B4)" },
  { id: "B3 target unchanged", file: "src/directory.ts", find: "const statements = [targetAsRead(db, actor.tenantId, personId, t)];", replace: "const statements = [] as D1PreparedStatement[];", test: "directory", why: "a reduction does not check that its target is as it read it" },
  { id: "B3 last admin", file: "src/directory.ts", find: `if (op === "admin.revoke") statements.push(guard(db, "last-admin", \`(\${LIVE_ADMINS}) > 1\`, actor.tenantId));`, replace: "", test: "directory", why: "the last tenant admin can be removed" },
  { id: "B3 refusal audit", file: "src/directory.ts", find: "await audit(db, actor.personId, op, null, refusal.code).run();", replace: "", test: "directory", why: "a refused directory write leaves no audit row" },
  { id: "B3 no-op distinct", file: "src/directory.ts", find: `const applies = op === "person.disable" ? t.status !== "disabled" : t.admin === 1;`, replace: "const applies = true;", test: "directory", why: "a reduction that has already happened is applied again, and answered as a change" },
  // N1 and N2
  { id: "N1 trust root", edits: [
    { file: "src/auth.ts", find: "const keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`), KEY_CACHE);", replace: "const jwks = (env as { ACCESS_JWKS?: string }).ACCESS_JWKS;\n  const keys = jwks ? createLocalJWKSet(JSON.parse(jwks)) : createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`), KEY_CACHE);" },
    { file: "src/auth.ts", find: `import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";`, replace: `import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";` },
  ], test: "identity", why: "a key set supplied by configuration becomes the trust root (the review's N1)" },
  { id: "N2 replacement", file: "src/project-schema.ts", find: `    noReplace("definitions", "composition = NEW.composition AND version = NEW.version"),\n`, replace: "", test: "immutability", why: "INSERT OR REPLACE silently replaces a stored definition (the review's N2)" },
  { id: "N2 audit replacement", file: "src/project-schema.ts", find: `    noReplace("audit", "NEW.seq IS NOT NULL AND seq = NEW.seq"),\n`, replace: "", test: "immutability", why: "INSERT OR REPLACE silently replaces an audit row" },
  // PRIV-1
  { id: "PRIV-1 refusal", file: "src/schema.ts", find: "const unknown = Object.keys(b).filter((k) => !known.has(k)).length;", replace: `for (const k of Object.keys(b)) if (!known.has(k)) fields.push({ field: k, code: "unexpected" });\n  const unknown = 0;`, test: "privacy", why: "a refusal names the client's unknown fields" },
  { id: "PRIV-1 log", file: "src/index.ts", find: "log(\"request\", { requestId, route, status, ...(code ? { code } : {}) });", replace: "log(\"request\", { requestId, route: route + (request.headers.get(\"user-agent\") ?? \"\"), status, ...(code ? { code } : {}) });", test: "privacy", why: "a request header is logged" },
  { id: "PRIV-1 storage", file: "src/project.ts", find: `if (!row) this.refuse(req.principal, req.op, {}, new Refusal("unknown"));`, replace: `if (!row) this.refuse(req.principal, req.op, { def: { composition: req.params.composition, version: req.params.version, definition_sha256: null } as never }, new Refusal("unknown"));`, test: "privacy", why: "the audit stores a composition the client named that does not exist" },
  // The storage discipline
  { id: "S0 6.1 no await in a commit", file: "src/store.ts", find: `if (result && typeof (result as { then?: unknown }).then === "function") throw new Error("a commit cannot await");`, replace: "", test: "boundaries", why: "a commit callback may return a promise" },
  { id: "S0 4.6 audit insert-only", file: "src/project-schema.ts", find: `...insertOnly("audit"),`, replace: "", test: "storage", why: "audit rows can be updated or deleted" },
];

function vitest(file, report) {
  const r = spawnSync("npx", ["vitest", "run", `test/${file}.test.ts`, "--reporter=json", `--outputFile=${report}`], { cwd: ROOT, encoding: "utf8", timeout: 600_000 });
  let failed = [];
  let total = 0;
  try {
    const j = JSON.parse(readFileSync(report, "utf8"));
    total = j.numTotalTests;
    failed = j.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === "failed").map((a) => a.fullName ?? a.title));
  } catch {
    failed = [`(no report: exit ${r.status}; ${String(r.stderr).slice(0, 300)})`];
  }
  return { status: r.status, failed, total };
}

const dir = mkdtempSync(join(tmpdir(), "s1b-mutations-"));
const lines = [];
const say = (s) => {
  lines.push(s);
  console.log(s);
};
let survived = 0;
try {
  say("S1b failing-first evidence (apps/authority/scripts/mutations.mjs)");
  say(`Recorded ${new Date().toISOString()}. Each mutation changes one place in apps/authority/src; the named test file must then fail.`);
  say("");
  const files = [...new Set(M.map((m) => m.test))];
  say("Unmutated:");
  for (const f of files) {
    const r = vitest(f, join(dir, `base-${f}.json`));
    say(`  test/${f}.test.ts: ${r.status === 0 && r.failed.length === 0 ? `pass (${r.total} tests)` : `FAILED: ${r.failed.join("; ")}`}`);
    if (r.status !== 0) throw new Error(`the unmutated ${f} suite must pass first`);
  }
  say("");
  for (const [i, m] of M.entries()) {
    const edits = m.edits ?? [{ file: m.file, find: m.find, replace: m.replace }];
    const originals = new Map();
    try {
      for (const e of edits) {
        const path = join(ROOT, e.file);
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
      for (const e of edits) say(`    mutation: ${e.file}: ${JSON.stringify(e.find.trim().slice(0, 110))} -> ${JSON.stringify(e.replace.trim().slice(0, 110))}`);
      say(`    test/${m.test}.test.ts: ${ok ? `FAILED as required (${r.failed.length} of ${r.total})` : "PASSED: the mutation survived"}`);
      for (const f of r.failed.slice(0, 4)) say(`      - ${f}`);
      if (r.failed.length > 4) say(`      - and ${r.failed.length - 4} more`);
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
