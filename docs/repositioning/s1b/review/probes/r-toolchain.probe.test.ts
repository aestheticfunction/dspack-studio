/**
 * Follow-up review probes (untracked): B1, durable toolchain transitions (decision 138).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error plain ES module
import { bundle, compilerVersions, loadGenerator } from "../scripts/bundle.mjs";
import { projectPrincipal } from "../src/directory";
import { callProject, principalLimits, PRINCIPAL_LIMITS, type InternalRequest } from "../src/internal";
import { abandonTransition, activateTransition, beginTransition, bootstrapToolchain, drainMs, toolchainState, TransitionRefused } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { AUD, buildOf, ISSUER } from "../test/harness";
import { approvePackaged, standing, World, type Person, type Tenant } from "../test/world";

type Json = Record<string, any>;
const ENV = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
const LIMITS = principalLimits(ENV)!;
const DRAIN = drainMs(LIMITS.lifetimeMs, LIMITS.futureToleranceMs);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });

let buildA: string;
let buildB: string;
let fileB: string;
let tmp: string;
beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), "probe-tc-"));
  buildA = await buildOf(lock);
  const profile = { ...structuredClone(profileDoc as Json), catalogDescription: "Probe build B." };
  const { generate } = await loadGenerator();
  const { artifact, lock: lockB } = await generate(compilerVersions(), profile);
  mkdirSync(tmp, { recursive: true });
  writeFileSync(join(tmp, "astryx.profile.json"), JSON.stringify(profile));
  writeFileSync(join(tmp, "prepared-gates.json"), JSON.stringify(artifact));
  writeFileSync(join(tmp, "prepared-gates.lock.json"), JSON.stringify(lockB));
  fileB = (await bundle("src/index.ts", join(tmp, "authority-b.mjs"), { replace: { "astryx.profile.json": join(tmp, "astryx.profile.json"), "prepared-gates.json": join(tmp, "prepared-gates.json"), "prepared-gates.lock.json": join(tmp, "prepared-gates.lock.json") } })).outfile;
  buildB = await buildOf(lockB);
  expect(buildB).not.toBe(buildA);
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function owned(w: World, name: string) {
  const t = await w.tenant(name);
  const p = await t.project(name);
  const owner = await t.person("owner");
  for (const role of ["viewer", "author", "approver"]) await t.grant(p, owner, role);
  return { t, p, owner };
}
async function transition(w: World, build: string, file: string) {
  const db = await w.a.d1();
  const { epoch, notBeforeMs } = await beginTransition(db, build, DRAIN);
  await sleep(Math.max(0, notBeforeMs - Date.now()) + 50);
  await activateTransition(db, epoch);
  await w.restart(file);
  return epoch;
}
const state = async (w: World, s: { t: Tenant; p: string; owner: Person }, c = "hotel-results", v = 1) => (await standing(w, s.t, s.p, s.owner, c, v)).protocols["0.9.1"];
const approveOld = async (w: World, s: { t: Tenant; p: string; owner: Person }, sha: string, validationId: string) => {
  const st = await standing(w, s.t, s.p, s.owner, "hotel-results", 1);
  return (await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/approvals"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId, expectedGeneration: st.generation })).json;
};
const authority = async (w: World, s: { t: Tenant; p: string; owner: Person }) => (await w.call(s.owner, "GET", s.t.path(s.p, "authority"))).json.result;
const audit = async (w: World, s: { t: Tenant; p: string; owner: Person }) => ((await w.call(s.owner, "GET", s.t.path(s.p, "audit"))).json.result.audit as Json[]).map((a) => `${a.op}:${a.outcome_code}:e${a.toolchain_epoch}`);
const direct = async (w: World, s: { t: Tenant; p: string }, principal: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) =>
  callProject((await w.a.stub(s.t.tenantId, s.p)) as never, { principal, op, params: {}, body, ...extra });
const code = (r: { ok: boolean; refusal?: { code: string } }) => (r.ok ? "ok" : r.refusal!.code);

describe("T1: A at epoch 1, B at epoch 2, A again at epoch 3, with restarts and an inactive project", () => {
  let w: World;
  afterAll(() => w?.dispose({ remove: true }));
  it("no approval or validation from another epoch ever counts again; only a fresh explicit approval does", async () => {
    w = await World.create({ env: ENV });
    const fileA = w.file;
    const main = await owned(w, "main");
    const sleepy = await owned(w, "sleepy");
    const a1 = await approvePackaged(w, main.t, main.p, main.owner, "hotel-results", 1, "0.9.1");
    const s1 = await approvePackaged(w, sleepy.t, sleepy.p, sleepy.owner, "hotel-results", 1, "0.9.1");
    expect(a1.approval.json.result.changed && s1.approval.json.result.changed).toBe(true);
    await w.restart(fileA); // persistence, same build and epoch
    expect(await state(w, main)).toMatchObject({ state: "approved", approvalId: a1.approval.json.result.approvalId });

    expect(await transition(w, buildB, fileB)).toBe(2);
    expect(await state(w, main)).toEqual({ state: "needs-recheck" });
    expect((await approveOld(w, main, a1.sha, a1.validation.json.result.validationId)).refusal).toEqual({ code: "stale-validation" });
    const b2 = await approvePackaged(w, main.t, main.p, main.owner, "hotel-results", 1, "0.9.1"); // reapproval under B
    expect(b2.approval.json.result.changed).toBe(true);
    await w.restart(fileB);
    expect(await state(w, main)).toMatchObject({ state: "approved", approvalId: b2.approval.json.result.approvalId });
    expect((await authority(w, main)).toolchain).toEqual({ epoch: 2, build: buildB });

    expect(await transition(w, buildA, fileA)).toBe(3);
    expect(await state(w, main)).toEqual({ state: "needs-recheck" }); // neither the epoch-1 nor the epoch-2 approval
    expect((await approveOld(w, main, a1.sha, a1.validation.json.result.validationId)).refusal).toEqual({ code: "stale-validation" });
    expect((await approveOld(w, main, a1.sha, b2.validation.json.result.validationId)).refusal).toEqual({ code: "stale-validation" });
    // The project that slept through both transitions: its epoch-1 approval, same build and pins, does not count.
    expect(await state(w, sleepy)).toEqual({ state: "needs-recheck" });
    expect((await authority(w, sleepy)).toolchain).toEqual({ epoch: 3, build: buildA });
    expect((await audit(w, sleepy)).filter((x) => x.startsWith("toolchain.observe"))).toEqual(["toolchain.observe:ok:e1", "toolchain.observe:ok:e3"]);

    const a3 = await approvePackaged(w, main.t, main.p, main.owner, "hotel-results", 1, "0.9.1");
    expect(a3.approval.json.result.changed).toBe(true);
    expect(new Set([a1, b2, a3].map((x) => x.approval.json.result.approvalId)).size).toBe(3);
    await w.restart(fileA);
    expect(await state(w, main)).toMatchObject({ state: "approved", approvalId: a3.approval.json.result.approvalId });
    const approvals = (await audit(w, main)).filter((x) => x.startsWith("definition.approve"));
    console.info("T1 approve audit:", approvals.join(" | "));
    expect(approvals).toEqual(["definition.approve:ok:e1", "definition.approve:stale-validation:e2", "definition.approve:ok:e2", "definition.approve:stale-validation:e3", "definition.approve:stale-validation:e3", "definition.approve:ok:e3"]);
    const history = (await toolchainState(await w.a.d1())).history.map((r: Json) => `${r.epoch}:${r.state}:${r.build_sha256 === buildA ? "A" : "B"}`);
    expect(history).toEqual(["1:retired:A", "2:retired:B", "3:active:A"]);
  }, 180_000);
});

describe("T2: only the build the active epoch names serves projects; barrier; forged or stale observations at the object", () => {
  let w: World;
  afterAll(() => w?.dispose({ remove: true }));
  it("holds across a transition, at the Worker and at the object", async () => {
    w = await World.create({ env: ENV });
    const fileA = w.file;
    const s = await owned(w, "t2");
    const first = await approvePackaged(w, s.t, s.p, s.owner, "hotel-results", 1, "0.9.1");
    const sha = first.sha;
    const P = (rest: string) => s.t.path(s.p, rest);
    const probe = async () => ({
      read: (await w.call(s.owner, "GET", P("definitions"))).status,
      validate: (await w.call(s.owner, "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: "1.0" })).status,
      submit: (await w.call(s.owner, "POST", P("candidates/packaged"), { composition: "hotel-results", version: 2 })).status,
      grant: (await w.call(s.t.admin, "PUT", P(`members/${s.owner.personId}`), { role: "publisher" })).status,
      whoami: (await w.call(s.owner, "GET", "/admin/v1/whoami")).status,
    });
    // A newer build deployed with no transition at all: refuses every project operation.
    await w.restart(fileB);
    const bEarly = await probe();
    const inviteUnderInactiveBuild = (await w.call(s.t.admin, "POST", `/admin/v1/t/${s.t.tenantId}/people`, { email: "under.inactive.build@example.test" })).status;
    // The barrier, at the old build.
    await w.restart(fileA);
    const begun = await beginTransition(await w.a.d1(), buildB, DRAIN);
    const aBarrier = await probe();
    const withdrawDuringBarrier = (await w.call(s.owner, "POST", P("definitions/hotel-results/1/withdrawals"), { definitionSha256: sha, reasonCode: "other" })).status;
    await w.restart(fileB);
    const bBarrier = await probe();
    await sleep(Math.max(0, begun.notBeforeMs - Date.now()) + 50);
    await activateTransition(await w.a.d1(), begun.epoch);
    const bActive = await probe();
    await w.restart(fileA);
    const aAfter = await probe();
    console.info("T2:", JSON.stringify({ bEarly, inviteUnderInactiveBuild, aBarrier, withdrawDuringBarrier, bBarrier, bActive, aAfter }));
    expect(bEarly).toEqual({ read: 503, validate: 503, submit: 503, grant: 503, whoami: 200 });
    expect(aBarrier).toEqual({ read: 200, validate: 503, submit: 503, grant: 200, whoami: 200 });
    expect(withdrawDuringBarrier).toBe(200);
    expect(bBarrier).toEqual({ read: 503, validate: 503, submit: 503, grant: 503, whoami: 200 });
    expect(bActive).toEqual({ read: 200, validate: 200, submit: 200, grant: 200, whoami: 200 });
    expect(aAfter).toEqual({ read: 503, validate: 503, submit: 503, grant: 503, whoami: 200 });
    // Recorded, not asserted as a defect: tenant-level directory operations are not gated by the build identity.
    expect(inviteUnderInactiveBuild).toBe(200);

    // At the object directly (as a Worker of another build, or one replaying an old observation, would reach it).
    await w.restart(fileB);
    expect((await w.call(s.owner, "GET", P("definitions"))).status).toBe(200); // the object has now seen epoch 2
    const real = await projectPrincipal(await w.a.d1(), s.t.tenantId, s.p, identity(s.owner));
    expect(real.toolchain).toEqual({ epoch: 2, build: buildB, transition: false });
    const as = (toolchain: Json) => ({ ...real, readAt: Date.now(), toolchain }) as InternalRequest["principal"];
    const tries = {
      control: code(await direct(w, s, as(real.toolchain), "definitions", undefined)),
      otherBuildSameEpoch: code(await direct(w, s, as({ epoch: 2, build: buildA, transition: false }), "definitions", undefined)),
      otherBuildOldEpoch: code(await direct(w, s, as({ epoch: 1, build: buildA, transition: false }), "definitions", undefined)),
      ownBuildOlderEpoch: code(await direct(w, s, as({ epoch: 1, build: buildB, transition: false }), "definitions", undefined)),
      epochZero: code(await direct(w, s, as({ epoch: 0, build: buildB, transition: false }), "definitions", undefined)),
      emptyBuild: code(await direct(w, s, as({ epoch: 2, build: "", transition: false }), "definitions", undefined)),
      barrierFlagValidate: code(await direct(w, s, as({ ...real.toolchain, transition: true }), "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, { params: { composition: "hotel-results", version: 1 } })),
      barrierFlagRead: code(await direct(w, s, as({ ...real.toolchain, transition: true }), "definitions", undefined)),
    };
    console.info("T2 at the object:", JSON.stringify(tries));
    expect(tries).toEqual({ control: "ok", otherBuildSameEpoch: "authority-unavailable", otherBuildOldEpoch: "authority-unavailable", ownBuildOlderEpoch: "authority-unavailable", epochZero: "authority-unavailable", emptyBuild: "authority-unavailable", barrierFlagValidate: "authority-unavailable", barrierFlagRead: "ok" });
    // The fence delivery, which carries no usable toolchain, records nothing about the epoch.
    expect((await authority(w, s)).toolchain.epoch).toBe(2);
  }, 180_000);
});

describe("T3: requests observed before begin, the drain, and what contains a drain that is too short", () => {
  let w: World;
  afterAll(() => w?.dispose({ remove: true }));
  it("before-begin observations are decided only within their lifetime; nothing made under the old epoch stands after activation", async () => {
    w = await World.create({ env: ENV });
    const fileA = w.file;
    const s = await owned(w, "t3");
    const db = await w.a.d1();
    const sub = await w.call(s.owner, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 1 });
    const sha = sub.json.result.definitionSha256 as string;
    const val = await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const params = { composition: "hotel-results", version: 1 };
    const approveBody = { definitionSha256: sha, protocolVersion: "0.9.1", validationId: val.json.result.validationId, expectedGeneration: 0 };
    const before = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner));
    const begun = await beginTransition(db, buildB, DRAIN);
    // During the barrier, within its lifetime: decided under the old epoch (the documented drain case).
    const during = await direct(w, s, before, "approve", approveBody, { params });
    // A request that reads after begin carries the flag and is refused, at the Worker and at the object.
    const afterBegin = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner));
    const flagged = await direct(w, s, afterBegin, "validate", { definitionSha256: sha, protocolVersion: "1.0" }, { params });
    // Activation before the drain is refused, whatever the caller wants.
    const early = await activateTransition(db, begun.epoch).then(() => "activated", (e) => (e instanceof TransitionRefused ? e.reason : "error"));
    await sleep(Math.max(0, begun.notBeforeMs - Date.now()) + 50);
    await activateTransition(db, begun.epoch);
    // After activation, with the old build's object still running: the before-begin observation is too old.
    const stale = await direct(w, s, before, "validate", { definitionSha256: sha, protocolVersion: "1.0" }, { params });
    // Outside the clock assumption (its stamp made fresh, as a badly wrong clock would): the old object decides it,
    // under the old epoch.
    const forced = await direct(w, s, { ...before, readAt: Date.now() }, "validate", { definitionSha256: sha, protocolVersion: "1.0" }, { params });
    await w.restart(fileB);
    const underB = await state(w, s);
    const forcedValidation = (forced.result as Json | undefined)?.validationId as string | undefined;
    const useForced = forcedValidation ? (await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/approvals"), { definitionSha256: sha, protocolVersion: "1.0", validationId: forcedValidation, expectedGeneration: 0 })).json.refusal?.code : "n/a";
    console.info("T3:", JSON.stringify({ during: code(during), flagged: code(flagged), early, stale: code(stale), forced: code(forced), underB, useForced }));
    expect(code(during)).toBe("ok");
    expect(code(flagged)).toBe("authority-unavailable");
    expect(early).toBe("not-drained");
    expect(code(stale)).toBe("authority-unavailable");
    expect(underB).toEqual({ state: "needs-recheck" }); // the approval decided during the barrier does not count under B
    expect(useForced).toBe("stale-validation"); // nor does evidence the old object wrote after activation
    void fileA;
  }, 120_000);

  it("the drain is whatever the operator passes: begin accepts zero and negative drains (recorded)", async () => {
    const x = await World.create({ env: ENV });
    try {
      const db = await x.a.d1();
      const zero = await beginTransition(db, buildB, 0);
      const act = await activateTransition(db, zero.epoch).then(() => "activated", (e) => (e instanceof TransitionRefused ? e.reason : "error"));
      const neg = await beginTransition(db, buildA, -60_000);
      console.info("T3 drain floor:", { zeroDrainActivatedImmediately: act, negativeNotBeforeInPast: neg.notBeforeMs < Date.now(), codeMaximumDrain: drainMs(PRINCIPAL_LIMITS.lifetimeMs.max, PRINCIPAL_LIMITS.futureToleranceMs.max) });
      expect(act).toBe("activated");
    } finally {
      await x.dispose({ remove: true });
    }
  }, 60_000);
});

describe("T4: abandoned and concurrent transitions; the record's own guards; inconsistent directory state", () => {
  let w: World;
  afterAll(() => w?.dispose({ remove: true }));
  it("epochs only rise, one pending at a time, abandon restores service without reviving or reusing anything", async () => {
    w = await World.create({ env: ENV });
    const s = await owned(w, "t4");
    const first = await approvePackaged(w, s.t, s.p, s.owner, "hotel-results", 1, "0.9.1");
    const db = await w.a.d1();
    const reason = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof TransitionRefused ? e.reason : `error:${String(e.message).slice(0, 60)}`));
    const two = await Promise.all([reason(beginTransition(db, buildB, DRAIN)), reason(beginTransition(db, buildB, DRAIN))]);
    expect(two.sort()).toEqual(["ok", "pending-exists"]);
    const pending = (await toolchainState(db)).history.find((r: Json) => r.state === "pending") as Json;
    expect(pending.epoch).toBe(2);
    // A principal observed during the barrier keeps its flag.
    const flagged = await projectPrincipal(db, s.t.tenantId, s.p, identity(s.owner));
    expect(flagged.toolchain).toEqual({ epoch: 1, build: buildA, transition: true });
    await abandonTransition(db, 2);
    const params = { composition: "hotel-results", version: 1 };
    const afterAbandonFlagged = code(await direct(w, s, { ...flagged, readAt: Date.now() }, "validate", { definitionSha256: first.sha, protocolVersion: "1.0" }, { params }));
    const afterAbandonFresh = (await w.call(s.owner, "POST", s.t.path(s.p, "definitions/hotel-results/1/validations"), { definitionSha256: first.sha, protocolVersion: "1.0" })).status;
    expect(afterAbandonFlagged).toBe("authority-unavailable");
    expect(afterAbandonFresh).toBe(200);
    expect(await state(w, s)).toMatchObject({ state: "approved", approvalId: first.approval.json.result.approvalId }); // nothing changed standing
    expect(await reason(activateTransition(db, 2))).toBe("no-such-pending");
    expect(await reason(abandonTransition(db, 2))).toBe("no-such-pending");
    expect(await reason(bootstrapToolchain(db, buildA))).toBe("already-bootstrapped");
    const next = await beginTransition(db, buildB, DRAIN);
    expect(next.epoch).toBe(3); // the abandoned epoch 2 is never reused
    const acts = await (async () => {
      await sleep(Math.max(0, next.notBeforeMs - Date.now()) + 50);
      return Promise.all([reason(activateTransition(db, 3)), reason(activateTransition(db, 3))]);
    })();
    expect(acts.sort()).toEqual(["no-such-pending", "ok"]);
    const sql = async (q: string) => db.prepare(q).run().then(() => "accepted", (e) => String(e.message).replace(/^D1_ERROR: /, "").slice(0, 60));
    const guards = {
      replaceEpoch: await sql(`INSERT OR REPLACE INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (1, '${buildB}', 'active', 0, 0)`),
      lowerEpoch: await sql(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (0, '${buildB}', 'abandoned', 0, 0)`),
      secondActive: await sql(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (9, '${buildA}', 'active', 0, 0)`),
      reactivateRetired: await sql(`UPDATE toolchain_epochs SET state = 'active' WHERE epoch = 1`),
      renameBuild: await sql(`UPDATE toolchain_epochs SET build_sha256 = '${buildA}' WHERE epoch = 3`),
      upsertBuild: await sql(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (3, '${buildA}', 'active', 0, 0) ON CONFLICT (epoch) DO UPDATE SET build_sha256 = excluded.build_sha256`),
      deleteEpoch: await sql(`DELETE FROM toolchain_epochs WHERE epoch = 2`),
      replaceAudit: await sql(`INSERT OR REPLACE INTO directory_audit (id, at, op, outcome) VALUES (1, 't', 'x', 'ok')`),
      deleteAudit: await sql(`DELETE FROM directory_audit WHERE id = 1`),
    };
    console.info("T4 record guards:", JSON.stringify(guards));
    expect(Object.values(guards).includes("accepted")).toBe(false);
    const history = (await toolchainState(db)).history.map((r: Json) => `${r.epoch}:${r.state}`);
    expect(history).toEqual(["1:retired", "2:abandoned", "3:active"]);
  }, 120_000);

  it("no epoch, or an unreadable one, refuses every project operation; the tenant can still be administered", async () => {
    const x = await World.create({ env: ENV, toolchain: false });
    try {
      const t = await x.tenant("noepoch");
      const p = await t.project("noepoch");
      const none = (await x.call(t.admin, "GET", t.path(p, "definitions"))).status;
      const db = await x.a.d1();
      await db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) VALUES (1, 'not-a-digest', 'active', 0, 0)`).run();
      const malformed = (await x.call(t.admin, "GET", t.path(p, "definitions"))).status;
      const grant = (await x.call(t.admin, "PUT", t.path(p, `members/${t.admin.personId}`), { role: "viewer" })).status;
      expect({ none, malformed, grant }).toEqual({ none: 503, malformed: 503, grant: 503 });
    } finally {
      await x.dispose({ remove: true });
    }
  }, 60_000);
});
