/**
 * B1 (decision 138): toolchain transitions are durable, explicit and ordered, and an approval suspended by a transition
 * is never revived by returning to earlier pins. Two builds: A (this one) and B (a changed profile, with its own
 * verified gate preparation and lock, so its pins differ). Transitions are run as the account owner runs them
 * (src/toolchain.ts against the directory), with a short principal lifetime so that each drain takes about two seconds.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error: a plain ES module shared with the scripts
import { bundle, compilerVersions, loadGenerator } from "../scripts/bundle.mjs";
import { projectPrincipal, toolchainOf } from "../src/directory";
import { callProject, principalLimits, type InternalRequest } from "../src/internal";
import { abandonTransition, activateTransition, beginTransition, drainFloorMs, toolchainState, TransitionRefused } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { AUD, boundsOf, buildOf, ISSUER } from "./harness";
import { approvePackaged, standing, World, type Person, type Tenant } from "./world";

type Json = Record<string, any>;
const ENV = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
const LIMITS = principalLimits(ENV)!;
const LIMITS_OF_TEST = LIMITS;
/** The bounds every epoch in these tests records: exactly the configured limits, so each drain is about two seconds. */
const BOUNDS = boundsOf(ENV);
const DRAIN = drainFloorMs(BOUNDS, BOUNDS);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });

let buildA: string;
let buildB: string;
let fileB: string;
let scratch: World;

/** Build B: a changed profile, and the gate preparation and lock built for it. */
async function makeBuildB(dir: string) {
  const alt = join(dir, "alt");
  mkdirSync(alt, { recursive: true });
  const profile = { ...structuredClone(profileDoc as Json), catalogDescription: "Build B: a changed profile, so changed pins." };
  const { generate } = await loadGenerator();
  const { artifact, lock: lockB } = await generate(compilerVersions(), profile);
  writeFileSync(join(alt, "astryx.profile.json"), JSON.stringify(profile));
  writeFileSync(join(alt, "prepared-gates.json"), JSON.stringify(artifact));
  writeFileSync(join(alt, "prepared-gates.lock.json"), JSON.stringify(lockB));
  const b = await bundle("src/index.ts", join(alt, "authority.mjs"), { replace: { "astryx.profile.json": join(alt, "astryx.profile.json"), "prepared-gates.json": join(alt, "prepared-gates.json"), "prepared-gates.lock.json": join(alt, "prepared-gates.lock.json") } });
  return { file: b.outfile, build: await buildOf(lockB, b.sourceSha256) };
}

beforeAll(async () => {
  scratch = await World.create({ env: ENV });
  buildA = scratch.build;
  ({ file: fileB, build: buildB } = await makeBuildB(scratch.dir));
  expect(buildB).not.toBe(buildA);
});
afterAll(() => scratch.dispose({ remove: true }));

/** The account owner's transition: begin, wait out the drain, activate, and serve the new build. */
async function transition(w: World, build: string, file: string) {
  const db = await w.a.d1();
  const { epoch, notBeforeMs } = await beginTransition(db, build, BOUNDS);
  await sleep(Math.max(0, notBeforeMs - Date.now()) + 50);
  await activateTransition(db, epoch);
  await w.restart(file);
  return epoch;
}

async function owned(w: World, name: string) {
  const t = await w.tenant(name);
  const p = await t.project(name);
  const owner = await t.person("owner");
  for (const role of ["viewer", "author", "approver"]) await t.grant(p, owner, role);
  return { t, p, owner };
}

const approveWith = (w: World, t: Tenant, p: string, who: Person, composition: string, version: number, sha: string, validationId: string, protocol = "0.9.1") =>
  standing(w, t, p, who, composition, version).then((st) => w.call(who, "POST", t.path(p, `definitions/${composition}/${version}/approvals`), { definitionSha256: sha, protocolVersion: protocol, validationId, expectedGeneration: st.generation }));

describe("the required regression: A at epoch 1, B at epoch 2, A again at epoch 3", () => {
  let w: World;
  let originalFile: string;
  afterAll(() => w?.dispose({ remove: true }));

  it("an approval suspended by a transition is never revived by returning to the same build; a person approves again", async () => {
    w = await World.create({ env: ENV });
    originalFile = w.file;
    const { t, p, owner } = await owned(w, "regress");
    const auditOf = async () => ((await w.call(owner, "GET", t.path(p, "audit"))).json.result.audit as Json[]).filter((a) => a.op === "definition.approve" || a.op === "definition.restore").map((a) => `${a.op}:${a.outcome_code}:e${a.toolchain_epoch}`);

    // 1. Approve under build A, epoch 1.
    const first = await approvePackaged(w, t, p, owner, "hotel-results", 1, "0.9.1");
    expect(first.approval.json.result).toMatchObject({ changed: true });
    expect((await standing(w, t, p, owner, "hotel-results", 1)).protocols["0.9.1"]).toMatchObject({ state: "approved", approvalId: first.approval.json.result.approvalId });

    // 2. Transition to build B, epoch 2.
    expect(await transition(w, buildB, fileB)).toBe(2);
    // 3. The earlier approval is ineligible, and its validation supports nothing.
    expect((await standing(w, t, p, owner, "hotel-results", 1)).protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
    expect((await approveWith(w, t, p, owner, "hotel-results", 1, first.sha, first.validation.json.result.validationId)).json.refusal).toEqual({ code: "stale-validation" });

    // 4. Return to build A, under epoch 3.
    expect(await transition(w, buildA, originalFile)).toBe(3);
    // 5. The earlier approval is still ineligible: the same pins, but not the same epoch. Nobody approved it again.
    const back = await standing(w, t, p, owner, "hotel-results", 1);
    expect(back.protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
    expect((await approveWith(w, t, p, owner, "hotel-results", 1, first.sha, first.validation.json.result.validationId)).json.refusal).toEqual({ code: "stale-validation" });
    expect(await auditOf()).toEqual(["definition.approve:ok:e1", "definition.approve:stale-validation:e2", "definition.approve:stale-validation:e3"]);

    // 6. A fresh, explicit human approval: a new validation and a new approval, under epoch 3.
    const again = await approvePackaged(w, t, p, owner, "hotel-results", 1, "0.9.1");
    expect(again.approval.json.result).toMatchObject({ changed: true });
    expect(again.approval.json.result.approvalId).not.toBe(first.approval.json.result.approvalId);
    expect((await standing(w, t, p, owner, "hotel-results", 1)).protocols["0.9.1"]).toMatchObject({ state: "approved", approvalId: again.approval.json.result.approvalId });
    expect((await auditOf()).at(-1)).toBe("definition.approve:ok:e3");
    // The historical record is whole: both approvals and every validation are kept, and the transitions are audited.
    const db = await w.a.d1();
    const transitions = (await db.prepare(`SELECT op, target, outcome FROM directory_audit WHERE op LIKE 'toolchain.%' ORDER BY id`).all()).results.map((r: Json) => `${r.op}:${r.target}`);
    expect(transitions).toEqual(["toolchain.bootstrap:1", "toolchain.begin:2", "toolchain.activate:2", "toolchain.begin:3", "toolchain.activate:3"]);
    const history = (await toolchainState(db)).history.map((r: Json) => `${r.epoch}:${r.state}:${r.build_sha256 === buildA ? "A" : "B"}`);
    expect(history).toEqual(["1:retired:A", "2:retired:B", "3:active:A"]);
  }, 120_000);
});

describe("around the regression", () => {
  let w: World;
  let originalFile: string;
  let main: Awaited<ReturnType<typeof owned>>;
  let sleepy: Awaited<ReturnType<typeof owned>>;
  let underB: Awaited<ReturnType<typeof approvePackaged>>;
  afterAll(() => w?.dispose({ remove: true }));

  it("reapproval under B stands under B, and stops counting when the build returns to A; an inactive project learns the epoch on its next request", async () => {
    w = await World.create({ env: ENV });
    originalFile = w.file;
    main = await owned(w, "around");
    sleepy = await owned(w, "sleepy");
    await approvePackaged(w, main.t, main.p, main.owner, "hotel-results", 2, "1.0");
    const sleepyApproval = await approvePackaged(w, sleepy.t, sleepy.p, sleepy.owner, "hotel-results", 1, "0.9.1");
    expect(sleepyApproval.approval.json.result.changed).toBe(true);

    await transition(w, buildB, fileB);
    // Reapproval under B: a person validates and approves again, and it stands under B.
    underB = await approvePackaged(w, main.t, main.p, main.owner, "hotel-results", 2, "1.0");
    expect(underB.approval.json.result.changed).toBe(true);
    expect((await standing(w, main.t, main.p, main.owner, "hotel-results", 2)).protocols["1.0"]).toMatchObject({ state: "approved", approvalId: underB.approval.json.result.approvalId });
    // The sleepy project's object is not addressed at all under epoch 2.

    await transition(w, buildA, originalFile);
    expect((await standing(w, main.t, main.p, main.owner, "hotel-results", 2)).protocols["1.0"]).toEqual({ state: "needs-recheck" });
    // The sleepy project slept through two transitions; its first request carries epoch 3.
    expect((await standing(w, sleepy.t, sleepy.p, sleepy.owner, "hotel-results", 1)).protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
    const observed = ((await w.call(sleepy.owner, "GET", sleepy.t.path(sleepy.p, "audit"))).json.result.audit as Json[]).filter((a) => a.op === "toolchain.observe").map((a) => a.toolchain_epoch);
    expect(observed).toEqual([1, 3]);
  }, 120_000);

  it("after a restart, an object refuses an observation older than the epoch it has seen (a stale request, or an older directory read)", async () => {
    await w.restart(originalFile);
    const db = await w.a.d1();
    const fresh = await projectPrincipal(db, main.t.tenantId, main.p, identity(main.owner), LIMITS_OF_TEST);
    expect(fresh.toolchain.epoch).toBe(3);
    const stub = await w.a.stub(main.t.tenantId, main.p);
    const ask = (principal: InternalRequest["principal"]) => callProject(stub as never, { principal: { ...principal, readAt: Date.now() }, op: "definitions", params: {}, body: undefined });
    expect((await ask(fresh)).ok).toBe(true);
    expect((await ask({ ...fresh, toolchain: { ...fresh.toolchain, epoch: 2 } })).refusal).toEqual({ code: "authority-unavailable" });
    expect((await ask({ ...fresh, toolchain: { ...fresh.toolchain, build: buildB } })).refusal).toEqual({ code: "authority-unavailable" });
  });
});

describe("the activation barrier, concurrent requests, and older or newer builds", () => {
  let w: World;
  let originalFile: string;
  let s: Awaited<ReturnType<typeof owned>>;
  afterAll(() => w?.dispose({ remove: true }));

  it("an approval decided while a transition is pending, by a request that read the directory before it began, never counts after activation", async () => {
    w = await World.create({ env: ENV });
    originalFile = w.file;
    s = await owned(w, "barrier");
    const db = await w.a.d1();
    const pkg = await w.call(s.owner, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 1 });
    const sha = pkg.json.result.definitionSha256 as string;
    const v = await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const g = (await standing(w, s.t, s.p, s.owner, "hotel-results", 1)).generation;
    // Read before the transition begins, decided after.
    const before = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner), LIMITS_OF_TEST);
    const { epoch } = await beginTransition(db, buildB, BOUNDS);
    const stub = await w.a.stub(s.t.tenantId, s.p);
    const decided = await callProject(stub as never, { principal: before, op: "approve", params: { composition: "hotel-results", version: 1 }, body: { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: g } });
    expect(decided.ok).toBe(true);
    // Read after it began: the barrier is up, at the Worker and at the object.
    const during = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner), LIMITS_OF_TEST);
    expect(during.toolchain.transition).toBe(true);
    expect((await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: "0.9.1" })).json.refusal).toEqual({ code: "authority-unavailable" });
    expect((await callProject(stub as never, { principal: during, op: "approve", params: { composition: "hotel-results", version: 1 }, body: { definitionSha256: sha, protocolVersion: "1.0", validationId: v.json.result.validationId, expectedGeneration: g } })).refusal).toEqual({ code: "authority-unavailable" });
    // Reads and withdrawals continue during the barrier.
    expect((await w.call(s.owner, "GET", s.t.path(s.p, "definitions"))).status).toBe(200);
    // Activation is refused until drained.
    await expect(activateTransition(db, epoch)).rejects.toThrow(TransitionRefused);
    // A new build serving before activation refuses every project operation; the old one still serves.
    await w.restart(fileB);
    expect((await w.call(s.owner, "GET", s.t.path(s.p, "definitions"))).json.refusal).toEqual({ code: "authority-unavailable" });
    expect((await w.call(s.owner, "GET", "/admin/v1/whoami")).status).toBe(200);
    await sleep(DRAIN + 50);
    await activateTransition(await w.a.d1(), epoch);
    // Now B serves, and the approval decided under epoch 1 does not count.
    expect((await standing(w, s.t, s.p, s.owner, "hotel-results", 1)).protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
  }, 120_000);

  it("an older build still running after activation refuses every project operation", async () => {
    await w.restart(originalFile);
    expect((await w.call(s.owner, "GET", s.t.path(s.p, "definitions"))).json.refusal).toEqual({ code: "authority-unavailable" });
    expect((await w.call(s.owner, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 2 })).json.refusal).toEqual({ code: "authority-unavailable" });
    await w.restart(fileB);
    expect((await w.call(s.owner, "GET", s.t.path(s.p, "definitions"))).status).toBe(200);
  });

  it("a request that read the directory before a transition to the same build is refused after it, by its age", async () => {
    const db = await w.a.d1();
    const before = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner), LIMITS_OF_TEST);
    await transition(w, buildB, fileB); // epoch 3, the same build
    const stub = await w.a.stub(s.t.tenantId, s.p);
    expect((await callProject(stub as never, { principal: before, op: "definitions", params: {}, body: undefined })).refusal).toEqual({ code: "authority-unavailable" });
    // Even with a fresh stamp, its epoch is no longer the one this object holds.
    const fresh = await projectPrincipal(await w.a.d1(), s.t.tenantId, s.p, identity(s.owner), LIMITS_OF_TEST);
    expect((await callProject(stub as never, { principal: fresh, op: "definitions", params: {}, body: undefined })).ok).toBe(true);
    expect((await callProject(stub as never, { principal: { ...before, readAt: Date.now() }, op: "definitions", params: {}, body: undefined })).refusal).toEqual({ code: "authority-unavailable" });
  }, 60_000);

  it("an abandoned transition lifts the barrier and changes nothing that counts", async () => {
    const db = await w.a.d1();
    await approvePackaged(w, s.t, s.p, s.owner, "hotel-results", 1, "1.0");
    const before = await standing(w, s.t, s.p, s.owner, "hotel-results", 1);
    expect(before.protocols["1.0"]!.state).toBe("approved");
    const { epoch } = await beginTransition(db, buildA, BOUNDS);
    expect((await w.call(s.owner, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 2 })).json.refusal).toEqual({ code: "authority-unavailable" });
    await abandonTransition(db, epoch);
    expect((await w.call(s.owner, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 2 })).status).toBe(200);
    expect((await standing(w, s.t, s.p, s.owner, "hotel-results", 1)).protocols["1.0"]).toEqual(before.protocols["1.0"]);
    // A transition must begin anew; the abandoned epoch is never reused.
    await expect(activateTransition(db, epoch)).rejects.toThrow(TransitionRefused);
    expect((await toolchainState(db)).history.map((r: Json) => `${r.epoch}:${r.state}`)).toEqual(["1:retired", "2:retired", "3:active", "4:abandoned"]);
  }, 60_000);
});

describe("the record itself, and failing closed", () => {
  it("the directory's toolchain observation refuses an unknown or unreadable state", () => {
    const active = (epoch: unknown, build: unknown) => ({ epoch, build_sha256: build, state: "active" });
    const refused = (rows: unknown[]) => { try { toolchainOf(rows); return "accepted"; } catch (e) { return (e as { code?: string }).code; } };
    expect(refused([])).toBe("authority-unavailable");
    expect(refused([{ ...active(1, buildA), state: "pending" }])).toBe("authority-unavailable");
    expect(refused([active(1, buildA), active(2, buildB)])).toBe("authority-unavailable");
    expect(refused([active(0, buildA)])).toBe("authority-unavailable");
    expect(refused([active(1, "not-a-build")])).toBe("authority-unavailable");
    expect(toolchainOf([active(3, buildA), { epoch: 4, build_sha256: buildB, state: "pending" }])).toEqual({ epoch: 3, build: buildA, transition: true, lifetimeMs: 10_000, toleranceMs: 2_000 });
  });

  it("transitions are insert-only and only move forward; a second pending transition is refused", async () => {
    const db = await scratch.a.d1();
    await expect(db.prepare(`DELETE FROM toolchain_epochs`).run()).rejects.toThrow(/never deleted/);
    await expect(db.prepare(`UPDATE toolchain_epochs SET state = 'pending' WHERE epoch = 1`).run()).rejects.toThrow(/only move forward/);
    await expect(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (1, ?1, 'retired', 0, 0)`).bind(buildB).run()).rejects.toThrow();
    const { epoch } = await beginTransition(db, buildB, BOUNDS);
    await expect(beginTransition(db, buildA, BOUNDS)).rejects.toThrow(TransitionRefused);
    await abandonTransition(db, epoch);
  });

  it("no toolchain epoch, or one naming another build, refuses every project operation and every tenant-level write that raises standing (S1c)", async () => {
    const bare = await World.create({ env: ENV, toolchain: false });
    try {
      const t = await bare.tenant("bare");
      const db = await bare.a.d1();
      const create = () => bare.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: `bare-${Math.random().toString(36).slice(2, 8)}` });
      expect((await create()).json.refusal).toEqual({ code: "authority-unavailable" });
      expect((await bare.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: "late.bare@example.test" })).json.refusal).toEqual({ code: "authority-unavailable" });
      expect((await bare.call(t.admin, "GET", "/admin/v1/whoami")).status).toBe(200);
      // A project the account owner creates directly: its operations are refused too.
      const p = "b".repeat(32);
      await db.prepare(`INSERT INTO projects (project_id, tenant_id, slug, status, created_at) VALUES (?1, ?2, 'bare', 'active', 'x')`).bind(p, t.tenantId).run();
      expect((await bare.call(t.admin, "PUT", t.path(p, `members/${t.admin.personId}`), { role: "viewer" })).json.refusal).toEqual({ code: "authority-unavailable" });
      await db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, lifetime_ms, tolerance_ms) VALUES (1, ?1, 'active', 0, 0, 0, 1000, 0)`).bind(buildB).run();
      expect((await bare.call(t.admin, "PUT", t.path(p, `members/${t.admin.personId}`), { role: "viewer" })).json.refusal).toEqual({ code: "authority-unavailable" });
      expect((await create()).json.refusal).toEqual({ code: "authority-unavailable" });
      // The refusal is audited as one, and nothing was created.
      const audit = (await db.prepare(`SELECT op, outcome FROM directory_audit WHERE op IN ('project.create', 'person.invite') ORDER BY id`).all()).results;
      expect(audit).toEqual([{ op: "project.create", outcome: "authority-unavailable" }, { op: "person.invite", outcome: "authority-unavailable" }, { op: "project.create", outcome: "authority-unavailable" }]);
      expect((await db.prepare(`SELECT COUNT(*) AS n FROM projects WHERE tenant_id = ?1`).bind(t.tenantId).first<{ n: number }>())!.n).toBe(1);
    } finally {
      await bare.dispose({ remove: true });
    }
  });
});
