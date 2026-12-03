/**
 * The project object's core (project.ts, the same code the Durable Object runs) over Node's in-memory SQLite, for
 * tests that must place one decision exactly between another's preparation and its commit, or control the clock.
 * The engine is the real one, wrapped so that `currentPins` can be held open; the directory is a stand-in that
 * records what it is sent and can be made to fail.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AdapterCore } from "../src/adapter";
import { createEngine, type Engine } from "../src/engine";
import { callProject, type InternalRequest, type ProjectEnv } from "../src/internal";
import { projectCore, type ObjectContext } from "../src/project";
import lock from "../prepared-gates.lock.json";
import { hex } from "./harness";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const ROOT = new URL("..", import.meta.url).pathname;

export const SOURCE = "1".repeat(64);
export const realEngine = () => createEngine(JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8")), lock, SOURCE);

/** The directory stand-in: every index write it is sent, and a switch that makes them fail. */
export function directory() {
  const writes: Array<{ query: string; args: unknown[] }> = [];
  const state = { failing: false };
  const db = {
    prepare: (query: string) => ({
      bind: (...args: unknown[]) => ({
        run: async () => {
          if (state.failing) throw new Error("directory unavailable");
          writes.push({ query, args });
          return {};
        },
      }),
    }),
  };
  return { db, writes, state };
}

/** An engine whose next `currentPins` call, once armed, waits at its start until released. */
export function gated(real: Engine) {
  const gate = { armed: false, reached: Promise.resolve(), release: () => {} };
  const arm = () => {
    let reached!: () => void;
    let release!: () => void;
    gate.reached = new Promise<void>((r) => (reached = r));
    const held = new Promise<void>((r) => (release = r));
    gate.release = release;
    gate.armed = true;
    return { reached: gate.reached, release, held, signal: reached };
  };
  let pending: ReturnType<typeof arm> | null = null;
  const engine: Engine = {
    ...real,
    currentPins: async (definition, protocol) => {
      if (gate.armed && pending) {
        gate.armed = false;
        const p = pending;
        pending = null;
        p.signal();
        await p.held;
      }
      return real.currentPins(definition, protocol);
    },
  };
  return {
    engine,
    /** Hold the next `currentPins`: resolves `reached` when it starts, and waits for `release`. */
    hold: () => {
      pending = arm();
      return { reached: pending.reached, release: pending.release };
    },
  };
}

/** A Durable Object's SQLite storage, over Node's in-memory SQLite. */
function memoryStorage() {
  const sqlite = new DatabaseSync(":memory:");
  const sql = {
    exec(query: string, ...params: Array<string | number | null>) {
      const statement = sqlite.prepare(query);
      const rows = /^\s*SELECT\b/i.test(query) ? statement.all(...params) : (statement.run(...params), []);
      return { toArray: () => rows };
    },
  };
  const storage = {
    sql,
    transactionSync<T>(fn: () => T): T {
      sqlite.exec("BEGIN");
      try {
        const r = fn();
        sqlite.exec("COMMIT");
        return r;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    setAlarm: async () => {},
  };
  return { sqlite, storage };
}

/** S2b: the synthetic adapters' namespace, each instance its own AdapterCore over its own in-memory SQLite. */
export function adapterNamespace() {
  const instances = new Map<string, { core: AdapterCore; sqlite: InstanceType<typeof DatabaseSync> }>();
  const ns = {
    idFromName: (n: string) => ({ name: n, equals: (other: unknown) => (other as { name?: string })?.name === n }),
    get(id: { name: string }) {
      let i = instances.get(id.name);
      if (!i) {
        const { sqlite, storage } = memoryStorage();
        const core = new AdapterCore({ id: ns.idFromName(id.name), storage, blockConcurrencyWhile: <T>(fn: () => Promise<T>) => fn() } as never, { ADAPTERS: ns as never, SYNTHETIC_ADAPTER_CONTROL: "test" });
        i = { core, sqlite };
        instances.set(id.name, i);
      }
      const core = i.core;
      return { fetch: (_u: string, init?: RequestInit) => core.fetch(new Request("https://adapter.internal/", init)) };
    },
    instances,
  };
  return ns;
}

/** One project's object core, with a principal maker and a caller. */
export function coreProject(engine: Engine, env: { failing?: boolean; execution?: Record<string, string> } = {}) {
  const tenantId = hex();
  const projectId = hex();
  const name = `${tenantId}:${projectId}`;
  const sqlite = new DatabaseSync(":memory:");
  const sql = {
    exec(query: string, ...params: Array<string | number | null>) {
      const statement = sqlite.prepare(query);
      const rows = /^\s*SELECT\b/i.test(query) ? statement.all(...params) : (statement.run(...params), []);
      return { toArray: () => rows };
    },
  };
  const storage = {
    sql,
    transactionSync<T>(fn: () => T): T {
      sqlite.exec("BEGIN");
      try {
        const r = fn();
        sqlite.exec("COMMIT");
        // B3: which commit the current synchronous turn made, until the turn ends (a microtask queued now runs before
        // anything that awaits). An alarm set before then is set in the same turn as this commit.
        const n = ++commits.count;
        commits.open = n;
        queueMicrotask(() => {
          if (commits.open === n) commits.open = 0;
        });
        for (const hook of commits.hooks) hook(n);
        return r;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    /**
     * Every alarm the object sets, in order (B3 of the S2b review): the time it asked for, when it asked, and the commit
     * made in the same synchronous turn (0 when there was none: the alarm was set after an await).
     */
    setAlarm: async (at: number) => void alarms.push({ at, set: Date.now(), commit: commits.open }),
  };
  const alarms: Array<{ at: number; set: number; commit: number }> = [];
  const commits = { count: 0, open: 0, hooks: [] as Array<(n: number) => void> };
  const id = { name, equals: (other: unknown) => (other as { name?: string })?.name === name };
  const ctx = { id, storage, blockConcurrencyWhile: <T>(fn: () => Promise<T>) => fn() } as unknown as ObjectContext;
  const dir = directory();
  dir.state.failing = env.failing ?? false;
  const adapters = adapterNamespace();
  const projectEnv = { PROJECTS: { idFromName: (n: string) => ({ name: n }) }, DIRECTORY: dir.db, ADAPTERS: adapters, PRINCIPAL_TTL_MS: "10000", PRINCIPAL_FUTURE_TOLERANCE_MS: "1000", ...(env.execution ?? {}) } as unknown as ProjectEnv;
  const Core = projectCore(() => engine);
  let current = new Core(ctx, projectEnv);
  const core = current;
  const stub = { fetch: (_u: string, init?: RequestInit) => current.fetch(new Request("https://project.internal/", init)) };
  /**
   * A restart: a new object over the same storage, as after an eviction or a crash. Whatever the old object still had
   * in flight is abandoned by the test (its promises are never resolved). Requests go to the new object from now on.
   */
  const restart = (execution?: Record<string, string>) => (current = new Core(ctx, execution ? ({ ...projectEnv, ...execution } as ProjectEnv) : projectEnv));
  let epoch = 1;
  let transition = false;
  const toolchain = () => ({ epoch, build: engine.build, transition, lifetimeMs: 10_000, toleranceMs: 1_000 });
  const person = (personId: string, tenantAdmin = false): Extract<InternalRequest["principal"], { kind: "person" }> => ({ kind: "person", tenantId, projectId, personId, epoch: 1, tenantAdmin, fences: [], readAt: Date.now(), toolchain: toolchain() });
  const call = (who: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) =>
    callProject(stub, { principal: { ...who, readAt: Date.now(), toolchain: toolchain() } as InternalRequest["principal"], op, params: {}, body, ...extra });
  /** S2b: an agent's principal, for a credential and the SHA-256 of its secret. */
  const agent = (credentialId: string, secretSha256: string): InternalRequest["principal"] => ({ kind: "agent", tenantId, projectId, credentialId, secretSha256, readAt: Date.now(), toolchain: toolchain() }) as InternalRequest["principal"];
  return { core, stub, sqlite, dir, tenantId, projectId, person, agent, call, adapters, alarms, commits, restart, setEpoch: (e: number) => (epoch = e), setTransition: (t: boolean) => (transition = t) };
}
