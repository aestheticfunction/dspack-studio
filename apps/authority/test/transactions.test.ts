/**
 * ID-4 and the transaction model (S0 6.1), deterministically. In the Worker runtime an object's preparation awaits
 * only work that completes without yielding to other requests (hashing, the engine), so a concurrent change cannot
 * land between the preparation and the commit there today (races.test.ts shows the cross-store races instead). Real
 * I/O in a preparation (S2's adapters) would open that gap, and the commit-time checks exist for it.
 *
 * So the object's core (project.ts, the same code the Durable Object runs) is run here over Node's SQLite, with the
 * real engine wrapped so that a validation can be held open between its preparation and its commit. Another change
 * is then decided in that gap, and the commit must see it.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createEngine, type Engine } from "../src/engine";
import { callProject, type InternalRequest, type ProjectEnv } from "../src/internal";
import { projectCore, type ObjectContext } from "../src/project";
import lock from "../prepared-gates.lock.json";
import { hex } from "./harness";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const ROOT = new URL("..", import.meta.url).pathname;

/** The object's runtime context, over an in-memory SQLite: the same calls the Durable Object makes. */
function context(name: string): { ctx: ObjectContext; env: ProjectEnv } {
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
  return { ctx, env };
}

/** The engine, with every validation held at its start until the test lets it go. */
function gated(real: Engine) {
  let reached!: () => void;
  let release!: () => void;
  const state = { reached: new Promise<void>((r) => (reached = r)), release: () => release() };
  const engine: Engine = {
    ...real,
    validate: async (definition, protocol) => {
      const held = new Promise<void>((r) => (release = r));
      reached();
      await held;
      return real.validate(definition, protocol);
    },
  };
  return { engine, state };
}

let real: Engine;
beforeAll(async () => {
  // The object's closed log lines are checked elsewhere (privacy.test.ts); here they would only be noise.
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await createEngine(JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8")), lock, "0".repeat(64));
});

async function world() {
  const tenantId = hex();
  const projectId = hex();
  const { ctx, env } = context(`${tenantId}:${projectId}`);
  const g = gated(real);
  const Core = projectCore(() => g.engine);
  const core = new Core(ctx, env);
  const stub = { fetch: (_u: string, init?: RequestInit) => core.fetch(new Request("https://project.internal/", init)) };
  const principal = (personId: string, tenantAdmin = false): InternalRequest["principal"] => ({ kind: "person", tenantId, projectId, personId, epoch: 1, tenantAdmin, fences: [], readAt: Date.now(), toolchain: { epoch: 1, build: real.build, transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 } });
  const admin = hex();
  const author = hex();
  const call = (who: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) => callProject(stub, { principal: { ...who, readAt: Date.now() }, op, params: {}, body, ...extra });
  for (const role of ["author", "viewer"]) {
    const r = await call(principal(admin, true), "grant-role", { role }, { params: { person: author }, target: { personId: author, epoch: 1, status: "active" } });
    expect(r.ok).toBe(true);
  }
  const sha = ((await call(principal(author), "submit-packaged", { composition: "hotel-results", version: 1 })).result as { definitionSha256: string }).definitionSha256;
  const validate = () => call(principal(author), "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, { params: { composition: "hotel-results", version: 1 } });
  const revoke = () => call(principal(admin, true), "revoke-role", undefined, { params: { person: author, role: "author" } });
  const audit = async () => ((await call(principal(author), "audit", undefined)).result as { audit: Array<{ op: string; outcome_code: string }> }).audit.map((a) => `${a.op}:${a.outcome_code}`);
  return { g, validate, revoke, audit };
}

describe("ID-4: the check and the change are one synchronous commit", () => {
  it("a role revoked between a validation's preparation and its commit refuses the validation", async () => {
    const { g, validate, revoke, audit } = await world();
    const pending = validate();
    await g.state.reached;
    // The preparation passed its own role check; the revocation is decided now, in the gap.
    expect((await revoke()).ok).toBe(true);
    g.state.release();
    const r = await pending;
    expect(r.refusal).toEqual({ code: "forbidden" });
    expect((await audit()).slice(-2)).toEqual(["role.revoke:ok", "definition.validate:forbidden"]);
  });

  it("the other order: committed before the revocation, the validation stands, and the audit shows that order", async () => {
    const { g, validate, revoke, audit } = await world();
    const pending = validate();
    await g.state.reached;
    g.state.release();
    expect((await pending).ok).toBe(true);
    expect((await revoke()).ok).toBe(true);
    expect((await audit()).slice(-2)).toEqual(["definition.validate:ok", "role.revoke:ok"]);
  });
});
