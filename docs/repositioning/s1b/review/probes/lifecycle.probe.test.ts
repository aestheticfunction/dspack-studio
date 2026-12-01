/**
 * Independent review probes for the approval lifecycle (untracked; not part of the PR).
 *  L1  workerd: an approval invalidated by a toolchain transition revives after a rollback with no human action.
 *  L2  Node core (same object core over node:sqlite): real interleaving between an approval's or restoration's
 *      preparation and its commit.
 *  L3  SQLite: what the insert-only guards do and do not stop.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
// @ts-expect-error plain ES module
import { bundle, compilerVersions, loadGenerator } from "../scripts/bundle.mjs";
import { createEngine, type Engine } from "../src/engine";
import { callProject, type InternalRequest, type ProjectEnv } from "../src/internal";
import { projectCore, type ObjectContext } from "../src/project";
import { MIGRATIONS } from "../src/project-schema";
import lock from "../prepared-gates.lock.json";
import { hex } from "../test/harness";
import { approvePackaged, standing, World } from "../test/world";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const ROOT = new URL("..", import.meta.url).pathname;

describe("L1: AUTH-6 across a toolchain transition and a rollback", () => {
  let w: World;
  afterAll(() => w?.dispose({ remove: true }));

  it("A -> B (nobody re-approves) -> A: the approval made under A is `approved` again without any person acting", async () => {
    w = await World.create();
    const original = w.file;
    const t = await w.tenant("l1");
    const projectId = await t.project("l1");
    const owner = await t.person("owner");
    for (const role of ["viewer", "author", "approver"]) await t.grant(projectId, owner, role);
    const first = await approvePackaged(w, t, projectId, owner, "hotel-results", 1, "0.9.1");
    expect(first.approval.status).toBe(200);
    const auditCount = async () => ((await w.call(owner, "GET", t.path(projectId, "audit"))).json.result.audit as any[]).filter((a) => a.op === "definition.approve" || a.op === "definition.restore").length;
    const approvesBefore = await auditCount();

    const alt = join(w.dir, "alt");
    mkdirSync(alt, { recursive: true });
    const profile = { ...structuredClone(profileDoc as Record<string, unknown>), catalogDescription: "Build B." };
    const { generate } = await loadGenerator();
    const { artifact, lock: altLock } = await generate(compilerVersions(), profile);
    writeFileSync(join(alt, "astryx.profile.json"), JSON.stringify(profile));
    writeFileSync(join(alt, "prepared-gates.json"), JSON.stringify(artifact));
    writeFileSync(join(alt, "prepared-gates.lock.json"), JSON.stringify(altLock));
    const other = (await bundle("src/index.ts", join(alt, "authority.mjs"), { replace: { "astryx.profile.json": join(alt, "astryx.profile.json"), "prepared-gates.json": join(alt, "prepared-gates.json"), "prepared-gates.lock.json": join(alt, "prepared-gates.lock.json") } })).outfile;

    await w.restart(other);
    const underB = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(underB.protocols["0.9.1"]).toEqual({ state: "needs-recheck" });
    // Nobody approves under B. The object was awake and served requests under B.
    await w.restart(original);
    const back = await standing(w, t, projectId, owner, "hotel-results", 1);
    console.info("L1 after rollback:", back.protocols["0.9.1"], "approve/restore audit rows since first approval:", (await auditCount()) - approvesBefore, "generation", back.generation);
    expect(back.protocols["0.9.1"]).toMatchObject({ state: "approved", approvalId: first.approval.json.result.approvalId });
    expect((await auditCount()) - approvesBefore).toBe(0);
  }, 120_000);
});

// ---- L2: the object's core over node:sqlite, with the engine held open in an approval's preparation ---------------

function context(name: string) {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(query: string, ...params: Array<string | number | null>) {
      const statement = db.prepare(query);
      const rows = /^\s*SELECT\b/i.test(query) ? statement.all(...params) : (statement.run(...params), []);
      return { toArray: () => rows };
    },
  };
  const storage = {
    sql,
    transactionSync<T>(fn: () => T): T {
      db.exec("BEGIN");
      try {
        const r = fn();
        db.exec("COMMIT");
        return r;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    setAlarm: async () => {},
  };
  const id = { name, equals: (other: unknown) => (other as { name?: string })?.name === name };
  const ctx = { id, storage, blockConcurrencyWhile: <T>(fn: () => Promise<T>) => fn() } as unknown as ObjectContext;
  const env = { PROJECTS: { idFromName: (n: string) => ({ name: n }) }, DIRECTORY: { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) } } as unknown as ProjectEnv;
  return { ctx, env, db };
}

let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await createEngine(JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8")), lock);
});

async function world() {
  const tenantId = hex();
  const projectId = hex();
  const { ctx, env, db } = context(`${tenantId}:${projectId}`);
  // currentPins (awaited in an approval's and a restoration's preparation) is held when `hold` is armed.
  let armed = false;
  let reached!: () => void;
  let release!: () => void;
  let reachedP = new Promise<void>((r) => (reached = r));
  const engine: Engine = {
    ...real,
    currentPins: async (d, p) => {
      if (armed) {
        armed = false;
        const held = new Promise<void>((r) => (release = r));
        reached();
        await held;
      }
      return real.currentPins(d, p);
    },
  };
  const gate = { arm: () => ((armed = true), (reachedP = new Promise<void>((r) => (reached = r)))), reached: () => reachedP, release: () => release() };
  const Core = projectCore(() => engine);
  const core = new Core(ctx, env);
  const stub = { fetch: (_u: string, init?: RequestInit) => core.fetch(new Request("https://project.internal/", init)) };
  const P = (personId: string, tenantAdmin = false): InternalRequest["principal"] => ({ kind: "person", tenantId, projectId, personId, epoch: 1, tenantAdmin, fences: [], readAt: Date.now() });
  const admin = hex();
  const a = hex();
  const b = hex();
  const call = (who: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) => callProject(stub, { principal: { ...who, readAt: Date.now() }, op, params: {}, body, ...extra });
  for (const person of [a, b]) for (const role of ["author", "viewer", "approver"]) expect((await call(P(admin, true), "grant-role", { role }, { params: { person }, target: { personId: person, epoch: 1, status: "active" } })).ok).toBe(true);
  const params = { composition: "hotel-results", version: 1 };
  const sha = ((await call(P(a), "submit-packaged", { composition: "hotel-results", version: 1 })).result as any).definitionSha256 as string;
  const validate = async (protocol = "0.9.1") => ((await call(P(a), "validate", { definitionSha256: sha, protocolVersion: protocol }, { params })).result as any).validationId as string;
  const gen = async () => ((await call(P(a), "authority", undefined)).authority as any).generation as number;
  const state = async () => ((await call(P(a), "authority", undefined)).result as any).definitions[0].protocols;
  const approve = (who: string, validationId: string, expectedGeneration: number, protocol = "0.9.1") => call(P(who), "approve", { definitionSha256: sha, protocolVersion: protocol, validationId, expectedGeneration }, { params });
  const withdraw = (who: string) => call(P(who), "withdraw", { definitionSha256: sha, reasonCode: "other" }, { params });
  const restore = (who: string, validationId: string, withdrawalIds: string[], protocol = "0.9.1") => call(P(who), "restore", { definitionSha256: sha, protocolVersion: protocol, validationId, withdrawalIds }, { params });
  const revoke = (person: string, role: string) => call(P(admin, true), "revoke-role", undefined, { params: { person, role } });
  return { gate, a, b, sha, validate, gen, state, approve, withdraw, restore, revoke, db };
}

describe("L2: interleaving between preparation and commit, in the object's core", () => {
  it("a withdrawal decided inside an approval's preparation refuses the approval at its commit", async () => {
    const s = await world();
    const v = await s.validate();
    const g = await s.gen();
    s.gate.arm();
    const pending = s.approve(s.a, v, g);
    await s.gate.reached();
    expect((await s.withdraw(s.b)).ok).toBe(true);
    s.gate.release();
    const r = await pending;
    expect(r.refusal?.code).toBe("withdrawn");
    expect((await s.state())["0.9.1"].state).toBe("withdrawn");
    expect(s.db.prepare(`SELECT COUNT(*) AS n FROM approvals`).get()).toEqual({ n: 0 });
  });

  it("a withdrawal and its restoration inside an approval's preparation: the approval (older validation, older generation) is refused", async () => {
    const s = await world();
    const v = await s.validate();
    const g = await s.gen();
    s.gate.arm();
    const pending = s.approve(s.a, v, g);
    await s.gate.reached();
    const wd = await s.withdraw(s.b);
    const v2 = await s.validate("1.0");
    expect((await s.restore(s.b, v2, [(wd.result as any).withdrawalId], "1.0")).ok).toBe(true);
    s.gate.release();
    const r = await pending;
    expect(["stale-validation", "conflict"]).toContain(r.refusal?.code);
    const st = await s.state();
    expect(st["1.0"].state).toBe("approved");
    expect(st["0.9.1"].state).toBe("none");
  });

  it("the approver's role revoked inside the preparation refuses the approval", async () => {
    const s = await world();
    const v = await s.validate();
    const g = await s.gen();
    s.gate.arm();
    const pending = s.approve(s.a, v, g);
    await s.gate.reached();
    expect((await s.revoke(s.a, "approver")).ok).toBe(true);
    s.gate.release();
    expect((await pending).refusal?.code).toBe("forbidden");
  });

  it("two restorations of the same withdrawal: the one committing second is refused; one approval row results", async () => {
    const s = await world();
    const wd = (await s.withdraw(s.b)).result as any;
    const v = await s.validate();
    s.gate.arm();
    const pending = s.restore(s.a, v, [wd.withdrawalId]);
    await s.gate.reached();
    expect((await s.restore(s.b, v, [wd.withdrawalId])).ok).toBe(true);
    s.gate.release();
    expect((await pending).refusal?.code).toBe("not-withdrawn");
    expect(s.db.prepare(`SELECT COUNT(*) AS n FROM approvals`).get()).toEqual({ n: 1 });
  });

  it("a restoration prepared against withdrawal W1 cannot restore a later withdrawal W2 (compare-and-set)", async () => {
    const s = await world();
    const w1 = (await s.withdraw(s.b)).result as any;
    const v = await s.validate();
    s.gate.arm();
    const pending = s.restore(s.a, v, [w1.withdrawalId]);
    await s.gate.reached();
    expect((await s.restore(s.b, v, [w1.withdrawalId])).ok).toBe(true);
    expect((await s.withdraw(s.b)).ok).toBe(true); // W2
    s.gate.release();
    expect((await pending).refusal?.code).toBe("conflict");
    expect((await s.state())["0.9.1"].state).toBe("withdrawn");
  });

  it("an approval from before a withdrawal never stands again after a restoration in another protocol", async () => {
    const s = await world();
    const v = await s.validate();
    expect((await s.approve(s.a, v, await s.gen())).ok).toBe(true);
    const wd = (await s.withdraw(s.b)).result as any;
    const v10 = await s.validate("1.0");
    expect((await s.restore(s.b, v10, [wd.withdrawalId], "1.0")).ok).toBe(true);
    const st = await s.state();
    expect(st["0.9.1"].state).toBe("voided");
    // The pre-withdrawal validation cannot support a fresh 0.9.1 approval either.
    expect((await s.approve(s.a, v, await s.gen())).refusal?.code).toBe("stale-validation");
  });
});

describe("L3: the insert-only guards, on SQLite with the object's own schema", () => {
  it("UPDATE and DELETE abort; INSERT OR REPLACE silently replaces a definition and an audit row (delete triggers do not fire)", () => {
    const db = new DatabaseSync(":memory:");
    for (const s of MIGRATIONS[0]!) db.exec(s);
    db.prepare(`INSERT INTO definitions VALUES ('c', 1, 'h1', 'alg', '{"v":1}', 'i', 'b', 'upload', 'p', 1)`).run();
    db.prepare(`INSERT INTO audit (at, actor_kind, op, outcome_code, generation) VALUES ('t', 'person', 'definition.approve', 'forbidden', 0)`).run();
    expect(() => db.prepare(`UPDATE definitions SET definition_json = 'x'`).run()).toThrow(/insert-only/);
    expect(() => db.prepare(`DELETE FROM definitions`).run()).toThrow(/insert-only/);
    let replaced = true;
    try {
      db.prepare(`INSERT OR REPLACE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 2)`).run();
      db.prepare(`INSERT OR REPLACE INTO audit (seq, at, actor_kind, op, outcome_code, generation) VALUES (1, 't', 'person', 'definition.approve', 'ok', 0)`).run();
    } catch {
      replaced = false;
    }
    const def = db.prepare(`SELECT definition_sha256, definition_json FROM definitions`).all();
    const audit = db.prepare(`SELECT seq, outcome_code FROM audit`).all();
    const recursive = db.prepare(`PRAGMA recursive_triggers`).get();
    console.info("L3:", { replaced, def, audit, recursive });
    expect(replaced).toBe(true);
    expect(def).toEqual([{ definition_sha256: "h2", definition_json: '{"v":2}' }]);
  });
});
