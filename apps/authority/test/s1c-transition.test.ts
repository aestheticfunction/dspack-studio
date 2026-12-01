/**
 * The toolchain transition safeguards (S1c, the follow-up review's residual findings):
 *   - a build's identity is derived from what it bundles, deterministically, and changes with any decision logic;
 *   - the drain has a floor in code and in the directory's own schema, computed across the outgoing and incoming
 *     builds' recorded bounds, never from the incoming configuration alone;
 *   - a Worker or object configured beyond its epoch's bounds does not serve;
 *   - the barrier covers publication and credential issuance and rotation, and stopping is never barred;
 *   - tenant-level writes that raise standing need the active build;
 *   - a transition, and a rollback, end publications for good.
 * Run in the local Worker runtime, with transitions run as the account owner runs them (src/toolchain.ts).
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error: a plain ES module shared with the scripts
import { bundle, compilerVersions, loadGenerator, ROOT, sourceDigest } from "../scripts/bundle.mjs";
import { projectPrincipal } from "../src/directory";
import { createEngine } from "../src/engine";
import { callProject, PRINCIPAL_LIMITS, principalLimits } from "../src/internal";
import { activateTransition, beginTransition, bootstrapToolchain, DRAIN_MARGIN_MS, drainFloorMs, TransitionRefused } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { AUD, boundsOf, buildOf, ISSUER } from "./harness";
import { agent, approved, audience, credential, publish, publisherProject, stateOf } from "./s1c";
import { World } from "./world";

type Json = Record<string, any>;
const ENV = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
const BOUNDS = boundsOf(ENV);
const DRAIN = drainFloorMs(BOUNDS, BOUNDS);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let scratch: string;
let buildA: string;
let fileB: string;
let buildB: string;

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), "authority-s1c-"));
  // Build B: a changed profile, and the gate preparation and lock built for it (as toolchain.test.ts does).
  const alt = join(scratch, "alt");
  mkdirSync(alt, { recursive: true });
  const profile = { ...structuredClone(profileDoc as Json), catalogDescription: "Build B, for the S1c transition tests." };
  const { generate } = await loadGenerator();
  const { artifact, lock: lockB } = await generate(compilerVersions(), profile);
  writeFileSync(join(alt, "astryx.profile.json"), JSON.stringify(profile));
  writeFileSync(join(alt, "prepared-gates.json"), JSON.stringify(artifact));
  writeFileSync(join(alt, "prepared-gates.lock.json"), JSON.stringify(lockB));
  const b = await bundle("src/index.ts", join(alt, "authority.mjs"), { replace: { "astryx.profile.json": join(alt, "astryx.profile.json"), "prepared-gates.json": join(alt, "prepared-gates.json"), "prepared-gates.lock.json": join(alt, "prepared-gates.lock.json") } });
  fileB = b.outfile;
  buildB = await buildOf(lockB, b.sourceSha256);
  const a = await bundle("src/index.ts", join(scratch, "a.mjs"));
  buildA = await buildOf(lock, a.sourceSha256);
});
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("build identity: derived, deterministic, and moved by any change to the decision logic", () => {
  it("the same tree bundles to the same bytes and the same identity, which the bundle carries", async () => {
    const one = await bundle("src/index.ts", join(scratch, "one.mjs"));
    const two = await bundle("src/index.ts", join(scratch, "two.mjs"));
    expect(readFileSync(one.outfile).equals(readFileSync(two.outfile))).toBe(true);
    expect(one.sourceSha256).toBe(two.sourceSha256);
    expect(await buildOf(lock, one.sourceSha256)).toBe(buildA);
    expect(readFileSync(one.outfile, "utf8")).toContain(JSON.stringify(one.sourceSha256));
    // Every input esbuild bundled is in the digest: the authority's own code, composer-core's rules, the contract,
    // the gate preparation and its lock.
    for (const f of ["src/project.ts", "src/directory.ts", "src/credential.ts", "prepared-gates.lock.json", "generated/prepared-gates.json"]) expect(one.inputs).toContain(f);
    const rule = one.inputs.find((f: string) => f.includes("packages/composer-core/src/authority"));
    expect(rule).toBeDefined();
    // ...and each of them counts: the digest without any one of them is another digest.
    expect(sourceDigest(one.inputs)).toBe(one.sourceSha256);
    for (const f of ["src/project.ts", "src/credential.ts", "src/build.ts", rule, "prepared-gates.lock.json"]) expect([f, sourceDigest(one.inputs.filter((x: string) => x !== f)) !== one.sourceSha256]).toEqual([f, true]);
  });

  it("an authorization-semantic change, or any other byte, cannot keep the identity", async () => {
    const source = readFileSync(join(ROOT, "src/project.ts"), "utf8");
    const weakened = source.replace(`if (held.n === 0) throw new Refusal("forbidden");`, "");
    expect(weakened).not.toBe(source);
    // The changed copy lives outside src/ (where package imports still resolve, and no source scan looks), its own
    // imports pointed back at src/, and is bundled in place of project.ts (imported as "./project").
    const dir = join(ROOT, "node_modules", ".s1c-probe", "changed");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const copy = join(dir, "project.ts");
    const resolved = (text: string) => text.replaceAll('from "./', `from "${join(ROOT, "src")}/`);
    writeFileSync(copy, resolved(weakened));
    const changed = await bundle("src/index.ts", join(dir, "changed.mjs"), { replace: { project: copy } });
    expect(changed.inputs.some((f: string) => f.endsWith("changed/project.ts"))).toBe(true);
    expect(await buildOf(lock, changed.sourceSha256)).not.toBe(buildA);
    writeFileSync(copy, resolved(`${source}\n// one more byte\n`));
    const comment = await bundle("src/index.ts", join(dir, "comment.mjs"), { replace: { project: copy } });
    expect(await buildOf(lock, comment.sourceSha256)).not.toBe(buildA);
    expect(comment.sourceSha256).not.toBe(changed.sourceSha256);
    rmSync(dir, { recursive: true, force: true });
  });

  it("an engine with no source identity does not start; the Worker serves under the identity it computes", async () => {
    const artifact = JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8"));
    await expect(createEngine(artifact, lock, null)).rejects.toThrow(/no source identity/);
    await expect(createEngine(artifact, lock, "not-a-digest")).rejects.toThrow(/no source identity/);
    const w = await World.create({ env: ENV });
    try {
      const { t, p, owner } = await publisherProject(w, "ident");
      expect((await w.call(owner, "GET", t.path(p, "authority"))).json.result.toolchain).toEqual({ epoch: 1, build: buildA });
      expect(w.build).toBe(buildA);
    } finally {
      await w.dispose({ remove: true });
    }
  });
});

describe("the drain floor: in code, in the directory's schema, across the outgoing and incoming builds", () => {
  let w: World;
  beforeAll(async () => {
    w = await World.create({ env: ENV, toolchain: false });
  });
  afterAll(() => w.dispose({ remove: true }));

  it("refuses a zero, negative or insufficient drain, and takes the floor from both epochs' bounds", async () => {
    const db = await w.a.d1();
    const wide = { lifetimeMs: PRINCIPAL_LIMITS.lifetimeMs.max, toleranceMs: PRINCIPAL_LIMITS.futureToleranceMs.max };
    await bootstrapToolchain(db, buildA, wide);
    const floor = drainFloorMs(wide, BOUNDS);
    expect(floor).toBe(10_000 + 2 * 2_000 + DRAIN_MARGIN_MS);
    for (const drainMs of [0, -1, floor - 1, Number.NaN, 1.5]) await expect(beginTransition(db, buildB, BOUNDS, { drainMs })).rejects.toThrow(/drain-too-short/);
    // The incoming build serves with short bounds, but the outgoing one does not: the floor is the outgoing one's.
    const begun = await beginTransition(db, buildB, BOUNDS);
    expect(begun.drainMs).toBe(floor);
    await expect(activateTransition(db, begun.epoch, Date.now() + floor - 1_000)).rejects.toThrow(TransitionRefused);
    // Out-of-range bounds are refused before anything is written.
    await expect(beginTransition(db, buildB, { lifetimeMs: 20_000, toleranceMs: 0 })).rejects.toThrow(/bounds/);
  });

  it("the schema refuses what the code would: a short drain, a second epoch inserted active, an undrained activation, changed or missing bounds", async () => {
    const db = await w.a.d1();
    const pending = (await db.prepare(`SELECT epoch, not_before_ms FROM toolchain_epochs WHERE state = 'pending'`).first<{ epoch: number; not_before_ms: number }>())!;
    await expect(db.prepare(`UPDATE toolchain_epochs SET state = 'active', activated_at_ms = ?2 WHERE epoch = ?1`).bind(pending.epoch, pending.not_before_ms - 1).run()).rejects.toThrow(/only once drained/);
    await expect(db.prepare(`UPDATE toolchain_epochs SET lifetime_ms = 1000 WHERE epoch = 1`).run()).rejects.toThrow(/never change|only move forward/);
    await db.prepare(`UPDATE toolchain_epochs SET state = 'abandoned', closed_at_ms = 0 WHERE state = 'pending'`).run();
    const now = Date.now();
    await expect(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, lifetime_ms, tolerance_ms) VALUES (9, ?1, 'pending', ?2, ?3, 1000, 0)`).bind(buildB, now, now + 2_000).run()).rejects.toThrow(/below its floor/);
    await expect(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, lifetime_ms, tolerance_ms) VALUES (9, ?1, 'active', 0, 0, 0, 1000, 0)`).bind(buildB).run()).rejects.toThrow();
    await expect(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (9, ?1, 'pending', ?2, ?3)`).bind(buildB, now, now + 60_000).run()).rejects.toThrow(/bounds/);
    await expect(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, lifetime_ms, tolerance_ms) VALUES (9, ?1, 'pending', ?2, ?3, 999999, 0)`).bind(buildB, now, now + 60_000_000).run()).rejects.toThrow(/bounds/);
  });

  it("the schema's constants are the code's", () => {
    const sql = readFileSync(join(ROOT, "migrations/d1/0003_s1c.sql"), "utf8");
    const L = PRINCIPAL_LIMITS;
    expect(sql).toContain(`NEW.lifetime_ms NOT BETWEEN ${L.lifetimeMs.min} AND ${L.lifetimeMs.max}`);
    expect(sql).toContain(`NEW.tolerance_ms NOT BETWEEN ${L.futureToleranceMs.min} AND ${L.futureToleranceMs.max}`);
    expect(sql).toContain(`MAX(NEW.lifetime_ms, COALESCE(a.lifetime_ms, ${L.lifetimeMs.max})) + 2 * MAX(NEW.tolerance_ms, COALESCE(a.tolerance_ms, ${L.futureToleranceMs.max})) + ${DRAIN_MARGIN_MS}`);
  });
});

describe("an epoch's bounds bind every Worker and object of its build", () => {
  it("a Worker configured beyond its epoch's recorded bounds serves no project; an object configured beyond them refuses", async () => {
    // Workers configured for a 10 s lifetime; the epoch was recorded for 1 s.
    const w = await World.create({ toolchain: false });
    try {
      const db = await w.a.d1();
      await bootstrapToolchain(db, w.build, BOUNDS);
      const t = await w.tenant("bounds");
      const p = await t.project("bounds");
      expect((await w.call(t.admin, "PUT", t.path(p, `members/${t.admin.personId}`), { role: "viewer" })).json.refusal).toEqual({ code: "authority-unavailable" });
      // The object, given a principal that claims the narrow bounds, refuses too: its own limits exceed them.
      const principal = await projectPrincipal(db, t.tenantId, p, { issuer: ISSUER, subject: t.admin.sub, email: t.admin.email }, principalLimits(ENV)!);
      const stub = await w.a.stub(t.tenantId, p);
      expect((await callProject(stub as never, { principal, op: "definitions", params: {}, body: undefined })).refusal).toEqual({ code: "authority-unavailable" });
    } finally {
      await w.dispose({ remove: true });
    }
  });
});

describe("the barrier, the build policy, and publications across transitions", () => {
  let w: World;
  let fileA: string;
  let s: Awaited<ReturnType<typeof publisherProject>>;
  let aud: string;
  let pubA: string;
  let cred: Awaited<ReturnType<typeof credential>>;
  beforeAll(async () => {
    w = await World.create({ env: ENV });
    fileA = w.file;
    s = await publisherProject(w, "barrier");
    aud = await audience(w, s.t, s.p, s.owner, "partners");
    const ok = await approved(w, s.t, s.p, s.owner);
    pubA = (await publish(w, s.t, s.p, s.owner, ok, aud)).json.result.publicationId;
    cred = await credential(w, s.t, s.p, s.owner, aud);
  });
  afterAll(() => w.dispose({ remove: true }));

  it("during a pending transition: no publication, issuance or rotation; revocations, audiences and the agent's whoami continue", async () => {
    const db = await w.a.d1();
    const begun = await beginTransition(db, buildB, BOUNDS);
    const ok = await approved(w, s.t, s.p, s.owner).catch(() => null);
    expect(ok).toBeNull(); // approvals are barred too (S1b)
    const { t, p, owner } = s;
    expect((await w.call(owner, "POST", t.path(p, "credentials"), { label: "late", audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + 86_400_000 })).json.refusal).toEqual({ code: "authority-unavailable" });
    expect((await w.call(owner, "POST", t.path(p, `credentials/${cred.credentialId}/rotation`), { overlapSeconds: 0 })).json.refusal).toEqual({ code: "authority-unavailable" });
    const second = await w.call(owner, "POST", t.path(p, "audiences"), { slug: "during" });
    expect(second.status).toBe(200);
    expect((await agent(w, cred.text)).status).toBe(200);
    const doomed = await credential(w, t, p, owner, aud).catch(() => null);
    expect(doomed).toBeNull();
    expect((await w.call(owner, "DELETE", t.path(p, `publications/${pubA}`))).json.result.changed).toBe(true);
    // The tenant may still be administered with the active build: a transition binds no tenant-level fact.
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: "during-barrier" })).status).toBe(200);
    await sleep(Math.max(0, begun.notBeforeMs - Date.now()) + 50);
    await activateTransition(db, begun.epoch);
  }, 30_000);

  it("a build the active epoch does not name refuses tenant-level writes that raise standing; reductions continue", async () => {
    // Epoch 2 names build B; this runtime still runs A.
    const { t } = s;
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: "stale-build" })).json.refusal).toEqual({ code: "authority-unavailable" });
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: "stale.build@example.test" })).json.refusal).toEqual({ code: "authority-unavailable" });
    const victim = await w.restart(fileB).then(() => t.person("victim"));
    await w.restart(fileA);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${victim.personId}/disable`)).json.result.changed).toBe(true);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${victim.personId}/enable`)).json.refusal).toEqual({ code: "authority-unavailable" });
    await w.restart(fileB);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${victim.personId}/enable`)).json.result.changed).toBe(true);
  }, 30_000);

  it("a transition ends every publication made under the old epoch, and a rollback to the old build revives none", async () => {
    // Under B (epoch 2): a new approval and publication; the credential still authenticates (credentials bind no build).
    const { t, p, owner } = s;
    expect((await agent(w, cred.text)).status).toBe(200);
    const ok = await approved(w, t, p, owner, "hotel-results", 1, "1.0");
    const pubB = (await publish(w, t, p, owner, ok, aud)).json.result.publicationId as string;
    expect((await stateOf(w, t, p, owner, pubB))?.state).toBe("live");
    // Back to A: a new epoch (3).
    const db = await w.a.d1();
    const back = await beginTransition(db, buildA, BOUNDS);
    await sleep(Math.max(0, back.notBeforeMs - Date.now()) + 50);
    await activateTransition(db, back.epoch);
    await w.restart(fileA);
    expect(await stateOf(w, t, p, owner, pubB)).toMatchObject({ state: "revoked", revokeReason: "toolchain" });
    // The publication made under epoch 1 on this same build stays ended too, and its approval no longer stands.
    expect((await stateOf(w, t, p, owner, pubA))?.state).toBe("revoked");
    expect((await publish(w, t, p, owner, ok, aud)).json.refusal).toEqual({ code: "needs-recheck" });
    expect((await w.call(owner, "GET", t.path(p, "audit"))).json.result.audit.some((a: Json) => a.op === "publication.revoke" && a.outcome_code === "toolchain")).toBe(true);
  }, 60_000);
});
