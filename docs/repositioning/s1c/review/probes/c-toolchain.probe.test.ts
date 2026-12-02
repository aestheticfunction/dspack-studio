/**
 * S1c independent review probes (untracked): the derived build identity, the drain floor, epoch bounds, the barrier,
 * builds the active epoch does not name, and what a transition does to publications and credentials.
 */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error plain ES module
import { bundle, compilerVersions, loadGenerator, ROOT } from "../scripts/bundle.mjs";
import { activateTransition, abandonTransition, beginTransition, bootstrapToolchain, drainFloorMs, toolchainState, TransitionRefused } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { AUD, boundsOf, buildOf, ISSUER } from "../test/harness";
import { agent, approved, audience, credential, issue, publications, publish, publisherProject, DAY } from "../test/s1c";
import { World } from "../test/world";

type Json = Record<string, any>;
const ENV = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
const BOUNDS = boundsOf(ENV);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
const codeOf = (r: { status: number; json: any }) => (r.status === 200 ? "ok" : `${r.status}:${r.json?.refusal?.code}`);
const reason = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof TransitionRefused ? e.reason : `error:${String(e.message).replace(/^D1_ERROR: /, "").slice(0, 44)}`));

let tmp: string;
let buildA: string;
let fileB: string;
let buildB: string;
beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), "probe-s1c-tc-"));
  mkdirSync(join(tmp, "alt"), { recursive: true });
  const profile = { ...structuredClone(profileDoc as Json), catalogDescription: "Probe build B (S1c)." };
  const { generate } = await loadGenerator();
  const { artifact, lock: lockB } = await generate(compilerVersions(), profile);
  const alt = (f: string) => join(tmp, "alt", f);
  writeFileSync(alt("astryx.profile.json"), JSON.stringify(profile));
  writeFileSync(alt("prepared-gates.json"), JSON.stringify(artifact));
  writeFileSync(alt("prepared-gates.lock.json"), JSON.stringify(lockB));
  const b = await bundle("src/index.ts", alt("authority.mjs"), { replace: { "astryx.profile.json": alt("astryx.profile.json"), "prepared-gates.json": alt("prepared-gates.json"), "prepared-gates.lock.json": alt("prepared-gates.lock.json") } });
  fileB = b.outfile;
  buildB = await buildOf(lockB, b.sourceSha256);
  buildA = await buildOf(lock, (await bundle("src/index.ts", join(tmp, "a.mjs"))).sourceSha256);
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe("build identity", () => {
  /** Bundle with one tracked file temporarily changed, then put it back exactly. */
  async function withChange(path: string, change: (text: string) => string, name: string) {
    const original = readFileSync(path);
    writeFileSync(path, change(original.toString("utf8")));
    try {
      const b = await bundle("src/index.ts", join(tmp, `${name}.mjs`));
      return { source: b.sourceSha256, bytes: sha(readFileSync(b.outfile)), text: readFileSync(b.outfile, "utf8") };
    } finally {
      writeFileSync(path, original);
    }
  }

  it("is deterministic, carried by the bundle, and moves with decision code, shared rules, migrations and build defines", async () => {
    const one = await bundle("src/index.ts", join(tmp, "one.mjs"));
    const two = await bundle("src/index.ts", join(tmp, "two.mjs"));
    const base = { source: one.sourceSha256 as string, bytes: sha(readFileSync(one.outfile)) };
    expect([two.sourceSha256, sha(readFileSync(two.outfile))]).toEqual([base.source, base.bytes]);
    expect(readFileSync(one.outfile, "utf8").split(base.source).length - 1).toBeGreaterThanOrEqual(1);
    const inputs = one.inputs as string[];
    const kinds = { authority: inputs.filter((f) => f.startsWith("src/")).length, composerCore: inputs.filter((f) => f.includes("packages/composer-core/src/")).length, contracts: inputs.filter((f) => f.includes("packages/contracts/")).length, dependencies: inputs.filter((f) => f.includes("node_modules/")).length, artifact: inputs.includes("generated/prepared-gates.json"), lock: inputs.includes("prepared-gates.lock.json") };
    console.info("digest inputs:", inputs.length, JSON.stringify(kinds));
    expect(kinds.authority).toBeGreaterThan(10);
    expect(kinds.composerCore).toBeGreaterThan(5);
    expect(kinds.dependencies).toBeGreaterThan(20);
    expect([kinds.artifact, kinds.lock]).toEqual([true, true]);
    const moved: Record<string, boolean> = {};
    // A one-line authorization change: a tenant admin may publish.
    moved.authorization = (await withChange(join(ROOT, "src/project.ts"), (t) => t.replace(`publish: { roles: ["publisher"] },`, `publish: { roles: ["publisher"], admin: true },`), "m1")).source !== base.source;
    moved.comment = (await withChange(join(ROOT, "src/credential.ts"), (t) => `${t}\n// probe\n`, "m2")).source !== base.source;
    moved.sharedRules = (await withChange(join(ROOT, "../../packages/composer-core/src/authority/safety.ts"), (t) => `${t}\n// probe\n`, "m3")).source !== base.source;
    moved.migration = (await withChange(join(ROOT, "migrations/d1/0003_s1c.sql"), (t) => `${t}\n-- probe\n`, "m4")).source !== base.source;
    moved.define = ((await bundle("src/index.ts", join(tmp, "m5.mjs"), { define: { __PROBE__: true } })).sourceSha256 as string) !== base.source;
    expect(moved).toEqual({ authorization: true, comment: true, sharedRules: true, migration: true, define: true });
    // After every change was put back, the tree gives the original identity again.
    expect((await bundle("src/index.ts", join(tmp, "back.mjs"))).sourceSha256).toBe(base.source);

    // Recorded: build inputs that esbuild reads but that are not among the files it bundles.
    const tsconfig = await withChange(join(ROOT, "tsconfig.json"), () => JSON.stringify({ extends: "../../tsconfig.base.json", compilerOptions: { useDefineForClassFields: false, types: ["@cloudflare/workers-types", "node"], noEmit: true }, include: ["src", "test", "scripts"] }), "g1");
    const pkg = await withChange(join(ROOT, "../../packages/composer-core/package.json"), (t) => JSON.stringify({ ...JSON.parse(t), sideEffects: false }), "g2");
    console.info("not in the digest:", JSON.stringify({ tsconfig: { bundleBytesChanged: tsconfig.bytes !== base.bytes, identityChanged: tsconfig.source !== base.source }, workspacePackageJson: { bundleBytesChanged: pkg.bytes !== base.bytes, identityChanged: pkg.source !== base.source } }));
    expect(typeof tsconfig.bytes).toBe("string");
  }, 180_000);

  it("the Worker serves under the identity its own bundle gives, and that identity is what the epoch must name", async () => {
    const w = await World.create({ env: ENV });
    try {
      const { t, p, owner } = await publisherProject(w, "ident");
      const authority = (await w.call(owner, "GET", t.path(p, "authority"))).json.result;
      expect(authority.toolchain).toEqual({ epoch: 1, build: buildA });
    } finally {
      await w.dispose({ remove: true });
    }
  });
});

describe("the drain floor and the epoch's bounds, in code and in the directory's schema", () => {
  it("floor = max(lifetime) + 2 x max(tolerance) + 1 s across both epochs; anything less is refused twice over", async () => {
    const w = await World.create({ env: ENV, toolchain: false });
    try {
      const db = await w.a.d1();
      const narrow = { lifetimeMs: 2_000, toleranceMs: 500 };
      const wide = { lifetimeMs: 10_000, toleranceMs: 2_000 };
      expect(drainFloorMs(narrow, wide)).toBe(10_000 + 4_000 + 1_000);
      expect(drainFloorMs(wide, narrow)).toBe(15_000);
      expect(drainFloorMs(narrow, narrow)).toBe(2_000 + 1_000 + 1_000);
      expect(await reason(bootstrapToolchain(db, buildA, { lifetimeMs: 10_001, toleranceMs: 0 }))).toBe("bounds");
      expect(await reason(bootstrapToolchain(db, buildA, { lifetimeMs: 2_000, toleranceMs: 2_001 }))).toBe("bounds");
      await bootstrapToolchain(db, buildA, narrow);
      const begin = (bounds: Json, drainMs?: number) => reason(beginTransition(db, buildB, bounds as never, drainMs === undefined ? {} : { drainMs }));
      const code = {
        incomingWiderShort: await begin(wide, 14_999),
        zero: await begin(wide, 0),
        negative: await begin(wide, -1),
        fractional: await begin(wide, 15_000.5),
        incomingOnlyFloor: await begin(narrow, 3_999),
        badBounds: await begin({ lifetimeMs: 999, toleranceMs: 0 }),
      };
      expect(code).toEqual({ incomingWiderShort: "drain-too-short", zero: "drain-too-short", negative: "drain-too-short", fractional: "drain-too-short", incomingOnlyFloor: "drain-too-short", badBounds: "bounds" });
      // The schema alone, with statements an operator could write by hand.
      const now = Date.now();
      const ins = (epoch: number, state: string, recorded: number, notBefore: number, l: number | null, tol: number | null) => reason(db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, lifetime_ms, tolerance_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`).bind(epoch, buildB, state, recorded, notBefore, l, tol).run());
      const schema = {
        pendingBelowFloor: await ins(2, "pending", now, now + 14_999, 10_000, 2_000),
        pendingIncomingOnly: await ins(2, "pending", now, now + 3_999, 2_000, 500),
        secondActive: await ins(2, "active", now, now, 2_000, 500),
        retiredDirectly: await ins(2, "retired", now, now, 2_000, 500),
        noBounds: await ins(2, "pending", now, now + 60_000, null, null),
        boundsOutOfRange: await ins(2, "pending", now, now + 60_000, 10_001, 0),
      };
      expect(Object.values(schema).every((v) => v !== "ok")).toBe(true);
      // The outgoing epoch is the wide one this time: a narrow incoming build cannot shorten the drain.
      const begun = await beginTransition(db, buildB, wide);
      expect(begun.drainMs).toBe(15_000);
      const early = {
        code: await reason(activateTransition(db, begun.epoch)),
        schema: await reason(db.prepare(`UPDATE toolchain_epochs SET state = 'active', activated_at_ms = ?2 WHERE epoch = ?1`).bind(begun.epoch, begun.notBeforeMs - 1).run()),
        boundsRewrite: await reason(db.prepare(`UPDATE toolchain_epochs SET lifetime_ms = 1000 WHERE epoch = ?1`).bind(begun.epoch).run()),
        notBeforeRewrite: await reason(db.prepare(`UPDATE toolchain_epochs SET not_before_ms = 0 WHERE epoch = ?1`).bind(begun.epoch).run()),
      };
      expect(early.code).toBe("not-drained");
      expect([early.schema, early.boundsRewrite, early.notBeforeRewrite].every((v) => v !== "ok")).toBe(true);
      // Recorded: the activation time is the operator's own statement of the time; the directory cannot check a clock.
      const claimed = await reason(activateTransition(db, begun.epoch, begun.notBeforeMs));
      console.info("drain floor:", JSON.stringify({ code, schema, early, activationWithAClaimedLaterTime: claimed, realWaitMs: Date.now() - now }));
      const wideToNarrow = await reason(beginTransition(db, buildA, narrow, { drainMs: 14_999 }));
      expect(wideToNarrow).toBe(claimed === "ok" ? "drain-too-short" : "pending-exists");
    } finally {
      await w.dispose({ remove: true });
    }
  }, 60_000);

  it("a Worker configured beyond its epoch's recorded bounds serves no project and no agent; within them it serves", async () => {
    const w = await World.create({ env: ENV }); // epoch 1 bounds: 1 s, 0 ms
    try {
      const { t, p, owner } = await publisherProject(w, "bnd");
      const aud = await audience(w, t, p, owner, "partners");
      const c = await credential(w, t, p, owner, aud);
      const probe = async () => ({ read: (await w.call(owner, "GET", t.path(p, "definitions"))).status, agent: (await agent(w, c.text)).status, whoami: (await w.call(owner, "GET", "/admin/v1/whoami")).status });
      const within = await probe();
      await w.restart(undefined, { ...ENV, PRINCIPAL_TTL_MS: "1001" });
      const longer = await probe();
      await w.restart(undefined, { ...ENV, PRINCIPAL_FUTURE_TOLERANCE_MS: "1" });
      const wider = await probe();
      await w.restart(undefined, ENV);
      const back = await probe();
      console.info("bounds:", JSON.stringify({ within, longer, wider, back }));
      expect(within).toEqual({ read: 200, agent: 200, whoami: 200 });
      expect(longer).toEqual({ read: 503, agent: 503, whoami: 200 });
      expect(wider).toEqual({ read: 503, agent: 503, whoami: 200 });
      expect(back).toEqual(within);
    } finally {
      await w.dispose({ remove: true });
    }
  }, 60_000);
});

describe("barrier, non-active builds, and what a transition and a rollback do to publications and credentials", () => {
  it("holds across pending, active, abandoned and rolled-back transitions", async () => {
    const w = await World.create({ env: ENV });
    try {
      const fileA = w.file;
      const { t, p, owner } = await publisherProject(w, "tr");
      const second = await t.person("second");
      await (await w.a.d1()).prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(t.tenantId, second.personId, new Date().toISOString()).run();
      const z = await t.person("z");
      const aud = await audience(w, t, p, owner, "partners");
      const what = await approved(w, t, p, owner);
      const pub1 = (await publish(w, t, p, owner, what, aud)).json.result.publicationId as string;
      const cred = await credential(w, t, p, owner, aud);
      const spare = await credential(w, t, p, owner, aud, { label: "spare" });
      const stopMe = await credential(w, t, p, owner, aud, { label: "stop-me" });
      const aud2 = await audience(w, t, p, owner, "second");
      const pubStop = (await publish(w, t, p, owner, what, aud2)).json.result.publicationId as string;
      const what10 = await approved(w, t, p, owner, "hotel-results", 2, "1.0");
      const pubWithdraw = (await publish(w, t, p, owner, what10, aud)).json.result.publicationId as string;
      const P = (rest: string) => t.path(p, rest);
      let n = 0;
      const ops = async () => {
        n++;
        const c = await credential(w, t, p, owner, aud, { label: `tmp-${n}` }).catch(() => null);
        return {
          publish: codeOf(await publish(w, t, p, owner, what, aud)),
          issue: codeOf(await issue(w, t, p, owner, { label: `iss-${n}`, audienceId: aud, scopes: ["discover"], expiresAt: Date.now() + DAY })),
          rotate: codeOf(await w.call(owner, "POST", P(`credentials/${spare.credentialId}/rotation`), { overlapSeconds: 0 })),
          audience: codeOf(await w.call(owner, "POST", P("audiences"), { slug: `aud-${n}` })),
          grant: codeOf(await w.call(t.admin, "PUT", P(`members/${z.personId}`), { role: "viewer" })),
          revokeRole: codeOf(await w.call(t.admin, "DELETE", P(`members/${z.personId}/viewer`))),
          revokeCredential: c ? codeOf(await w.call(owner, "DELETE", P(`credentials/${c.credentialId}`))) : "no-credential-to-revoke",
          readPublications: codeOf(await w.call(owner, "GET", P("publications"))),
          agent: (await agent(w, cred.text)).status,
        };
      };
      const tenantOps = async () => {
        n++;
        const d = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
        return {
          disable: codeOf(d),
          enable: codeOf(await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`)),
          invite: codeOf(await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people`, { email: `inv.${n}@example.test` })),
          project: codeOf(await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/projects`, { slug: `proj-${n}` })),
        };
      };
      const steady = { ops: await ops(), tenant: await tenantOps() };
      // Pending: the barrier, at the active build.
      const begun = await beginTransition(await w.a.d1(), buildB, BOUNDS);
      const barrier = { ops: await ops(), tenant: await tenantOps() };
      const stopping = {
        revokeCredential: codeOf(await w.call(owner, "DELETE", P(`credentials/${stopMe.credentialId}`))),
        revokedStops: (await agent(w, stopMe.text)).status,
        unpublish: codeOf(await w.call(owner, "DELETE", P(`publications/${pubStop}`))),
        adminUnpublishRepeat: codeOf(await w.call(t.admin, "DELETE", P(`publications/${pubStop}`))),
        withdraw: codeOf(await w.call(owner, "POST", P("definitions/hotel-results/2/withdrawals"), { definitionSha256: what10.definitionSha256, reasonCode: "safety" })),
        withdrawnPublication: (await publications(w, t, p, owner)).publications.find((x) => x.publicationId === pubWithdraw)!.revokeReason,
      };
      // Abandoned: everything is as before; nothing was ended.
      await abandonTransition(await w.a.d1(), begun.epoch);
      const abandoned = await ops();
      expect((await publications(w, t, p, owner)).publications.find((x) => x.publicationId === pub1)!.state).toBe("live");
      // Pending again, then active: B is the build. The old build A is still what runs here.
      const again = await beginTransition(await w.a.d1(), buildB, BOUNDS);
      expect(again.epoch).toBe(3);
      const toStop = await credential(w, t, p, owner, aud, { label: "to-stop" }).catch(() => null); // barred while pending
      await sleep(Math.max(0, again.notBeforeMs - Date.now()) + 50);
      await activateTransition(await w.a.d1(), again.epoch);
      const oldBuild = {
        unpublish: codeOf(await w.call(owner, "DELETE", P(`publications/${pub1}`))),
        revokeCredential: codeOf(await w.call(owner, "DELETE", P(`credentials/${cred.credentialId}`))),
        withdraw: codeOf(await w.call(owner, "POST", P("definitions/hotel-results/1/withdrawals"), { definitionSha256: what.definitionSha256, reasonCode: "safety" })),
        revokeRole: codeOf(await w.call(t.admin, "DELETE", P(`members/${owner.personId}/publisher`))),
        agent: (await agent(w, cred.text)).status,
        tenant: await tenantOps(),
        removeAdmin: codeOf(await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${second.personId}`)),
      };
      const refusedAudit = (await (await w.a.d1()).prepare(`SELECT op, outcome FROM directory_audit WHERE outcome = 'authority-unavailable' ORDER BY id`).all<Json>()).results.map((r) => `${r.op}:${r.outcome}`);
      // The active build B: the credential survived; the publication did not, and stays ended.
      await w.restart(fileB);
      const underB = { agent: (await agent(w, cred.text)).status, publication: (await publications(w, t, p, owner)).publications.find((x) => x.publicationId === pub1), publishOldApproval: codeOf(await publish(w, t, p, owner, what, aud)), revokeCredential: codeOf(await w.call(owner, "DELETE", P(`credentials/${spare.credentialId}`))) };
      // Rollback to A under a new epoch: still ended; the credential still authenticates; a fresh approval and publication.
      const back = await beginTransition(await w.a.d1(), buildA, BOUNDS);
      await sleep(Math.max(0, back.notBeforeMs - Date.now()) + 50);
      await activateTransition(await w.a.d1(), back.epoch);
      await w.restart(fileA);
      const rolledBack = { agent: (await agent(w, cred.text)).status, publication: (await publications(w, t, p, owner)).publications.find((x) => x.publicationId === pub1), publishOldApproval: codeOf(await publish(w, t, p, owner, what, aud)) };
      const fresh = await approved(w, t, p, owner);
      const pub2 = await publish(w, t, p, owner, fresh, aud);
      const history = (await toolchainState(await w.a.d1())).history.map((r: Json) => `${r.epoch}:${r.state}`);
      console.info("transition:", JSON.stringify({ steady, barrier, abandoned, oldBuild, refusedAudit, underB: { ...underB, publication: `${underB.publication!.state}:${underB.publication!.revokeReason}` }, rolledBack: { ...rolledBack, publication: `${rolledBack.publication!.state}:${rolledBack.publication!.revokeReason}` }, history, toStop: toStop === null ? "barred" : "issued" }));
      const all = { publish: "ok", issue: "ok", rotate: "ok", audience: "ok", grant: "ok", revokeRole: "ok", revokeCredential: "ok", readPublications: "ok", agent: 200 };
      console.info("stopping during the barrier:", JSON.stringify(stopping));
      expect(steady.ops).toEqual(all);
      expect(steady.tenant).toEqual({ disable: "ok", enable: "ok", invite: "ok", project: "ok" });
      expect(barrier.ops).toEqual({ ...all, publish: "503:authority-unavailable", issue: "503:authority-unavailable", rotate: "503:authority-unavailable", revokeCredential: "no-credential-to-revoke" });
      expect(barrier.tenant).toEqual({ disable: "ok", enable: "ok", invite: "ok", project: "ok" });
      expect(stopping).toEqual({ revokeCredential: "ok", revokedStops: 401, unpublish: "ok", adminUnpublishRepeat: "ok", withdraw: "ok", withdrawnPublication: "withdrawn" });
      expect(abandoned).toEqual(all);
      expect(toStop).toBe(null);
      expect(oldBuild).toEqual({ unpublish: "503:authority-unavailable", revokeCredential: "503:authority-unavailable", withdraw: "503:authority-unavailable", revokeRole: "503:authority-unavailable", agent: 503, tenant: { disable: "ok", enable: "503:authority-unavailable", invite: "503:authority-unavailable", project: "503:authority-unavailable" }, removeAdmin: "ok" });
      expect(refusedAudit).toEqual(["person.enable:authority-unavailable", "person.invite:authority-unavailable", "project.create:authority-unavailable"]);
      expect([underB.agent, `${underB.publication!.state}:${underB.publication!.revokeReason}`, underB.publishOldApproval, underB.revokeCredential]).toEqual([200, "revoked:toolchain", "422:needs-recheck", "ok"]);
      expect([rolledBack.agent, `${rolledBack.publication!.state}:${rolledBack.publication!.revokeReason}`, rolledBack.publishOldApproval]).toEqual([200, "revoked:toolchain", "422:needs-recheck"]);
      expect(pub2.json.result.changed).toBe(true);
      expect(pub2.json.result.publicationId).not.toBe(pub1);
      expect(history).toEqual(["1:retired", "2:abandoned", "3:retired", "4:active"]);
    } finally {
      await w.dispose({ remove: true });
    }
  }, 180_000);
});
