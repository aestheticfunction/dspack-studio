/**
 * Failing-first evidence for S1b and S1c: each guarantee's test is shown to fail when the code that provides the
 * guarantee is removed or weakened. For every mutation: each of its edits changes the source exactly once, the named test file is run, at
 * least one test in it must fail, and the source is restored (also on failure or interruption). The unmutated
 * suite is run first and must pass.
 *
 * Usage: node scripts/mutations.mjs [out=docs/repositioning/s1c/failing-first.txt]
 *        node scripts/mutations.mjs --check   (only checks that every mutation's text is found exactly once)
 * Runs locally, in the local Worker runtime. Nothing is sent anywhere.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./bundle.mjs";

const CHECK_ONLY = process.argv.includes("--check");
const out = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(ROOT, "../../docs/repositioning/s1c/failing-first.txt");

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
  { id: "ID-5", file: "src/project.ts", find: "private checkIdentity(p: { tenantId: string; projectId: string }): void {", replace: "private checkIdentity(p: { tenantId: string; projectId: string }): void {\n      return;", test: "isolation", why: "an object answers for a principal of another project" },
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
  { id: "B1 fail closed", edits: [
    { file: "src/directory.ts", find: `if (active.length !== 1 || !Number.isSafeInteger(active[0]!.epoch) || active[0]!.epoch < 1 || !/^[0-9a-f]{64}$/.test(active[0]!.build_sha256)) throw new Refusal("authority-unavailable");`, replace: "" },
    { file: "src/directory.ts", find: "const bounds = recordedBounds(active[0]!);", replace: "const bounds = recordedBounds(active[0] ?? {});" },
    { file: "src/directory.ts", find: "return { epoch: active[0]!.epoch, build: active[0]!.build_sha256,", replace: "return { epoch: active[0]?.epoch ?? 1, build: active[0]?.build_sha256 ?? \"\"," },
  ], test: "toolchain", why: "a directory without an active toolchain epoch does not refuse" },
  // B2: cross-store revocation timing
  { id: "B2 stamp before the read", file: "src/directory.ts", find: "    readAt,\n    toolchain: toolchainOf(toolchain!.results, limits),", replace: "    readAt: Date.now(),\n    toolchain: toolchainOf(toolchain!.results, limits),", test: "races", why: "the principal's age starts after the directory read (the review's P2)" },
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
  { id: "PRIV-1 storage", file: "src/project.ts", find: `if (!row) this.refuse(p, req.op, {}, new Refusal("unknown"));`, replace: `if (!row) this.refuse(p, req.op, { def: { composition: req.params.composition, version: req.params.version, definition_sha256: null } as never }, new Refusal("unknown"));`, test: "privacy", why: "the audit stores a composition the client named that does not exist" },
  // The storage discipline
  { id: "S0 6.1 no await in a commit", file: "src/store.ts", find: `if (result && typeof (result as { then?: unknown }).then === "function") throw new Error("a commit cannot await");`, replace: "", test: "boundaries", why: "a commit callback may return a promise" },
  { id: "S0 4.6 audit insert-only", file: "src/project-schema.ts", find: `...insertOnly("audit"),`, replace: "", test: "storage", why: "audit rows can be updated or deleted" },
  // ---- S1c ----
  // AUTH-11: publication
  { id: "AUTH-11 the approval that stands", file: "src/project.ts", find: `if (standing.state !== "approved" || standing.approvalId !== b.approvalId) throw new Refusal("ineligible", [{ field: "approvalId", code: "mismatch" }]);`, replace: "", test: "publication", why: "a publication is made for an approval that does not stand, or is not the one that stands (no approval, the other A2UI version, superseded by a restoration)" },
  { id: "AUTH-11 approval generation", file: "src/project.ts", find: `if (standing.generation !== b.approvalGeneration) throw new Refusal("conflict", [{ field: "approvalGeneration", code: "mismatch" }]);`, replace: "", test: "publication", why: "a publication restating another approval generation is accepted" },
  { id: "AUTH-11 the project's audience", file: "src/project.ts", find: "if (!tx.one(`SELECT 1 AS x FROM audiences WHERE audience_id = ?`, b.audienceId)) throw new Refusal(\"unknown\", [{ field: \"audienceId\", code: \"unknown\" }]);\n          const standing", replace: "const standing", test: "publication", why: "a publication names an audience that is not this project's" },
  { id: "AUTH-11 withdrawal ends it", file: "src/project.ts", find: "const ended = this.endPublications(tx, p, `composition = ? AND version = ?`, [row.composition, row.version], \"withdrawn\");", replace: "const ended = 0;", test: "publication", why: "a withdrawal leaves its definition's publications standing (and a restoration would find them live)" },
  { id: "AUTH-11 a transition ends it", file: "src/project.ts", find: "this.endPublications(tx, null, `toolchain_epoch < ?`, [p.toolchain.epoch], \"toolchain\");", replace: "", test: "s1c-transition", why: "a publication made under an earlier toolchain epoch is not ended when the object learns the new epoch" },
  { id: "AUTH-11 publisher only", file: "src/project.ts", find: `  publish: { roles: ["publisher"] },`, replace: `  publish: { roles: ["publisher", "approver"] },`, test: "publication", why: "an approver without the publisher role can publish" },
  { id: "AUTH-11 revocation once", file: "src/project-schema.ts", find: "WHEN OLD.revoked_seq IS NOT NULL OR NEW.revoked_seq IS NULL OR NEW.revoke_reason IS NULL OR NEW.publication_id IS NOT OLD.publication_id", replace: "WHEN NEW.publication_id IS NOT OLD.publication_id", test: "immutability", why: "a revoked publication can be revived in storage" },
  // ID-4 (S1c): the role check is in the commit of every S1c write
  { id: "ID-4 (S1c)", file: "src/project.ts", find: "          this.authorize(tx, p, op);\n", replace: "", test: "s1c-transactions", why: "a publisher's role revoked between a publication's preparation and its commit does not refuse it" },
  // Credentials (O13)
  { id: "O13 revocation", file: "src/project.ts", find: "if (!c || c.revoked_seq !== null || now >= c.expires_at_ms || !match) throw", replace: "if (!c || now >= c.expires_at_ms || !match) throw", test: "credentials", why: "a revoked credential still authenticates" },
  { id: "O13 expiry", file: "src/project.ts", find: "if (!c || c.revoked_seq !== null || now >= c.expires_at_ms || !match) throw", replace: "if (!c || c.revoked_seq !== null || !match) throw", test: "credentials", why: "an expired credential still authenticates" },
  { id: "O13 expiry boundary", file: "src/project.ts", find: "if (!c || c.revoked_seq !== null || now >= c.expires_at_ms || !match) throw", replace: "if (!c || c.revoked_seq !== null || now > c.expires_at_ms || !match) throw", test: "s1c-transactions", why: "a credential authenticates at the very millisecond it expires" },
  { id: "O13 rotated-out secret", file: "src/project.ts", find: "const live = s.not_after_ms === null || now < s.not_after_ms;\n        match", replace: "const live = true;\n        match", test: "credentials", why: "a secret past its rotation deadline still authenticates" },
  { id: "O13 overlap boundary", file: "src/project.ts", find: "const live = s.not_after_ms === null || now < s.not_after_ms;\n        match", replace: "const live = s.not_after_ms === null || now <= s.not_after_ms;\n        match", test: "s1c-transactions", why: "a rotated-out secret authenticates at its exact deadline" },
  { id: "O13 every secret compared", file: "src/project.ts", find: "for (const s of this.secrets(r, a.credentialId)) {", replace: "for (const s of this.secrets(r, a.credentialId).slice(-1)) {", test: "credentials", why: "only the newest secret is compared, so a secret inside its overlap fails" },
  { id: "O13 rotation never extends expiry", file: "src/project.ts", find: "const deadline = Math.min(Date.now() + b.overlapSeconds * 1000, c.expires_at_ms);", replace: "const deadline = Date.now() + b.overlapSeconds * 1000;", test: "s1c-transactions", why: "a rotation's overlap outlives the credential's expiry" },
  { id: "O13 two live secrets at most", file: "src/project.ts", find: `if (live.length !== 1 || live[0]!.not_after_ms !== null) throw new Refusal("conflict");`, replace: "", test: "credentials", why: "a rotation during another's overlap leaves three secrets live" },
  { id: "O13 90 days", file: "src/project.ts", find: "b.expiresAt > now && b.expiresAt <= now + CREDENTIAL_LIMITS.maxLifetimeMs", replace: "b.expiresAt > now", test: "credentials", why: "a credential can be issued for longer than 90 days" },
  { id: "O13 seven days", file: "src/schema.ts", find: "(v as number) < 0 || (v as number) > CREDENTIAL_LIMITS.maxOverlapSeconds ? \"range\" : null", replace: "(v as number) < 0 ? \"range\" : null", test: "credentials", why: "a rotation overlap longer than seven days is accepted" },
  { id: "O13 closed scopes", file: "src/schema.ts", find: "v.every((x) => typeof x === \"string\" && (SCOPES as readonly string[]).includes(x)) ? null : \"range\"", replace: "v.every((x) => typeof x === \"string\") ? null : \"range\"", test: "credentials", why: "a wildcard or unknown scope is accepted" },
  { id: "O13 random secrets", file: "src/credential.ts", find: "return base64url(crypto.getRandomValues(new Uint8Array(32)));", replace: "return base64url(new Uint8Array(32));", test: "s1c-units", why: "secrets are not drawn from the cryptographic random source" },
  { id: "O13 constant-time comparison", file: "src/credential.ts", find: `if (typeof subtle.timingSafeEqual === "function") return subtle.timingSafeEqual(x, y);`, replace: "return a === b;", test: "s1c-units", why: "digests are compared with an early-exit comparison" },
  { id: "O13 strict bearer", file: "src/credential.ts", find: "const BEARER = /^Bearer afc_", replace: "const BEARER = /^[Bb]earer afc_", test: "credentials", why: "a credential in anything but the exact header format is accepted" },
  { id: "O13 one answer", file: "src/index.ts", find: `if (!routed.locator) throw new Refusal("unauthenticated");`, replace: `if (!routed.locator) throw new Refusal("unknown");`, test: "credentials", why: "an unknown credential is answered differently from a wrong secret" },
  { id: "O13 secret stored only as its hash", file: "src/index.ts", find: "issued = { credentialId: route.op === \"credential-issue\" ? newId() : internal.credential!, secretSha256: await secretDigest(secret) };", replace: "issued = { credentialId: route.op === \"credential-issue\" ? newId() : internal.credential!, secretSha256: await secretDigest(secret) };\n    await env.DIRECTORY.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) VALUES ('x', NULL, 'secret', ?1, 'ok')`).bind(secret).run();", test: "s1c-privacy", why: "a plaintext secret is written anywhere" },
  // ID-7
  { id: "ID-7 agent principals reach only agent operations", file: "src/project.ts", find: `if (!agentOp || Object.keys(p).sort().join() !== "credentialId,kind,projectId,readAt,secretSha256,tenantId,toolchain") throw bad();`, replace: `if (Object.keys(p).sort().join() !== "credentialId,kind,projectId,readAt,secretSha256,tenantId,toolchain") throw bad();`, test: "credentials", why: "an agent's credential reaches a person's operation at the object" },
  { id: "ID-7 person principals never reach agent operations", file: "src/project.ts", find: `if (agentOp || Object.keys(p).sort().join() !== "epoch,fences,kind,personId,projectId,readAt,tenantAdmin,tenantId,toolchain") throw bad();`, replace: `if (Object.keys(p).sort().join() !== "epoch,fences,kind,personId,projectId,readAt,tenantAdmin,tenantId,toolchain") throw bad();`, test: "credentials", why: "a person's principal is answered on the agent operation" },
  // Transition safeguards (the follow-up review's residual findings)
  { id: "S1c build identity covers the source", file: "src/build.ts", find: "const text = canonical({ scheme: BUILD_SCHEME, source, lock });", replace: "const text = canonical({ scheme: BUILD_SCHEME, lock });", test: "s1c-transition", why: "an authorization-semantic change keeps the same build identity (the hand-raised version's failure mode)" },
  { id: "S1c the digest covers the authority's own code", file: "scripts/bundle.mjs", find: "const files = [...new Set(inputs)].sort().map(", replace: "const files = [...new Set(inputs)].sort().filter((p) => !p.startsWith(\"src/\")).map(", test: "s1c-transition", why: "a change to the authority's own source does not move the source digest" },
  { id: "S1c no identity, no start", file: "src/build.ts", find: `if (typeof source !== "string" || !DIGEST.test(source)) throw new Error("this build has no source identity");`, replace: "", test: "s1c-transition", why: "a build without a source identity starts and serves" },
  { id: "S1c drain floor (code and schema)", edits: [
    { file: "src/toolchain.ts", find: `if (!Number.isSafeInteger(drain) || drain <= 0 || drain < floor) throw new TransitionRefused("drain-too-short");`, replace: "" },
    { file: "migrations/d1/0003_s1c.sql", find: "CREATE TRIGGER toolchain_epochs_drain_floor BEFORE INSERT ON toolchain_epochs WHEN NEW.state = 'pending' AND", replace: "CREATE TRIGGER toolchain_epochs_drain_floor BEFORE INSERT ON toolchain_epochs WHEN 0 AND" },
  ], test: "s1c-transition", why: "a zero, negative or insufficient drain is accepted" },
  { id: "S1c drain floor (schema)", file: "migrations/d1/0003_s1c.sql", find: "CREATE TRIGGER toolchain_epochs_drain_floor BEFORE INSERT ON toolchain_epochs WHEN NEW.state = 'pending' AND", replace: "CREATE TRIGGER toolchain_epochs_drain_floor BEFORE INSERT ON toolchain_epochs WHEN 0 AND", test: "s1c-transition", why: "the directory accepts a pending epoch whose drain is below its floor, written without the operator's code" },
  { id: "S1c floor across epochs", file: "src/toolchain.ts", find: "const floor = drainFloorMs(recordedBounds(active), bounds);", replace: "const floor = drainFloorMs(bounds, bounds);", test: "s1c-transition", why: "the drain is taken from the incoming build's configuration alone" },
  { id: "S1c only drained activation (schema)", file: "migrations/d1/0003_s1c.sql", find: "WHEN OLD.state = 'pending' AND NEW.state = 'active' AND (NEW.activated_at_ms IS NULL OR NEW.activated_at_ms < OLD.not_before_ms)", replace: "WHEN 0", test: "s1c-transition", why: "the directory accepts an activation before its drain ends" },
  { id: "S1c epoch bounds (object)", file: "src/project.ts", find: "if (!limits || limits.lifetimeMs > p.toolchain.lifetimeMs || limits.futureToleranceMs > p.toolchain.toleranceMs) throw", replace: "if (!limits) throw", test: "s1c-transition", why: "an object configured beyond its epoch's recorded bounds decides" },
  { id: "S1c epoch bounds (Worker and object)", edits: [
    { file: "src/directory.ts", find: "if (limits && (limits.lifetimeMs > bounds.lifetimeMs || limits.futureToleranceMs > bounds.toleranceMs)) throw new Refusal(\"authority-unavailable\");", replace: "" },
    { file: "src/project.ts", find: "if (!limits || limits.lifetimeMs > p.toolchain.lifetimeMs || limits.futureToleranceMs > p.toolchain.toleranceMs) throw", replace: "if (!limits) throw" },
  ], test: "s1c-transition", why: "a Worker configured beyond its epoch's recorded bounds serves projects" },
  { id: "S1c barrier", file: "src/internal.ts", find: `export const BARRIER_OPS: readonly Op[] = ["submit", "submit-packaged", "validate", "approve", "restore", "publish", "credential-issue", "credential-rotate"];`, replace: `export const BARRIER_OPS: readonly Op[] = ["submit", "submit-packaged", "validate", "approve", "restore"];`, test: "s1c-transition", why: "publication, credential issuance and rotation continue while a transition is pending" },
  { id: "S1c tenant-level build policy", file: "src/directory.ts", find: "EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'active' AND build_sha256 = ?1)", replace: "?1 = ?1", test: "s1c-transition", why: "a build the active epoch does not name creates projects and invitations" },
  // N4
  { id: "N4 newer only", file: "src/directory.ts", find: "DO UPDATE SET authz_seq = excluded.authz_seq, live = excluded.live WHERE excluded.authz_seq > membership_index.authz_seq", replace: "DO UPDATE SET authz_seq = excluded.authz_seq, live = excluded.live", test: "s1c-index", why: "a late, older index write overwrites a newer one" },
  { id: "N4 tombstones", file: "src/directory.ts", find: ".bind(projectId, personId, role, sequence, live ? 1 : 0)", replace: ".bind(projectId, personId, role, sequence, 1)", test: "s1c-index", why: "a revocation is indexed as live" },
  { id: "N4 live roles only", file: "src/directory.ts", find: "WHERE m.person_id = ?2 AND m.live = 1 ORDER BY", replace: "WHERE m.person_id = ?2 ORDER BY", test: "s1c-index", why: "whoami lists revoked roles" },
  { id: "N4 locator keeps its project", file: "src/directory.ts", find: " AND credential_locators.tenant_id = excluded.tenant_id AND credential_locators.project_id = excluded.project_id`)", replace: "`)", test: "s1c-index", why: "a locator write naming another project is applied" },
  { id: "N4 bounded retries", file: "src/project.ts", find: "const exhausted = attempts >= INDEX_RETRY.attempts;", replace: "const exhausted = false;", test: "s1c-transactions", why: "an index write is retried for ever and never recorded as unresolved" },
  { id: "N4 backoff", file: "src/project.ts", find: "WHERE state = 'pending' AND next_attempt_ms <= ? ORDER BY id LIMIT 20`, Date.now());", replace: "WHERE state = 'pending' AND ? > 0 ORDER BY id LIMIT 20`, Date.now());", test: "s1c-transactions", why: "a failed index write is retried at every request, with no backoff" },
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

if (CHECK_ONLY) {
  let bad = 0;
  for (const m of M) for (const e of m.edits ?? [{ file: m.file, find: m.find }]) {
    const count = readFileSync(join(ROOT, e.file), "utf8").split(e.find).length - 1;
    if (count !== 1) {
      bad++;
      console.log(`${m.id}: found ${count} times in ${e.file}`);
    }
  }
  console.log(`${M.length} mutations; ${bad} edits not found exactly once`);
  process.exit(bad === 0 ? 0 : 1);
}

const dir = mkdtempSync(join(tmpdir(), "s1c-mutations-"));
const lines = [];
const say = (s) => {
  lines.push(s);
  console.log(s);
};
let survived = 0;
try {
  say("S1b and S1c failing-first evidence (apps/authority/scripts/mutations.mjs)");
  say(`Recorded ${new Date().toISOString()}. Each mutation changes the authority's code, schema or build in one or more places; the named test file must then fail.`);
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
