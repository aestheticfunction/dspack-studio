/**
 * The synthetic adapters (S2b; docs/repositioning/s2b/DESIGN.md, section 4; decision 185): a Durable Object class of
 * its own, one instance per project and adapter, with its own SQLite. It stands in for an external system that takes
 * an idempotency key, so that dispatch, reconciliation and recovery can be tested against real, durable state.
 *
 * Its own records, apart from the authority's tables:
 *   - `effects`: one row per idempotency key, its state and result. The same key never produces a second effect.
 *   - its business state: estimates (seeded from a frozen copy of the fixtures, each converted at most once) and
 *     bookings (one per booking intent). A second conversion of a converted estimate, or a second booking of an
 *     intent, under another key, is refused before any effect: the adapter's own business uniqueness, a second line
 *     behind the authority's operation lock.
 *
 * Calls: `invoke(key, operation)`, `status(key)`, `fence(key)` (a key never seen becomes fenced and will never take
 * effect), and `state` (what the estimate tools read). Results carry distinct synthetic identities from the adapter's
 * own counter (P- and R- numbers).
 *
 * Faults, for tests only: reachable only when `SYNTHETIC_ADAPTER_CONTROL` is `test`, through the binding (no route
 * reaches this object). A key can be made to fail before any effect, stay in progress, take effect late, take effect
 * and lose its answer, answer late, answer about another entity, or be unreachable (nothing recorded). Nothing here is real: no external system is called.
 */
import { ESTIMATES } from "@dspack-studio/composer-core/tasks";
import { errorClass, log } from "./log";
import { Store, type Tx } from "./store";

type Json = Record<string, any>;

export const ADAPTER_MIGRATIONS: string[][] = [
  [
    `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `INSERT INTO meta (key, value) VALUES ('counter', '0')`,
    `CREATE TABLE effects (key TEXT PRIMARY KEY, operation_id TEXT NOT NULL, kind TEXT NOT NULL, entity_json TEXT NOT NULL, state TEXT NOT NULL CHECK (state IN ('in-progress', 'succeeded', 'failed-no-effect', 'fenced')), result_json TEXT, code TEXT, seq INTEGER NOT NULL)`,
    // An effect is final once it is not in progress: in progress may finish once; nothing else changes; nothing is deleted.
    `CREATE TRIGGER effects_final BEFORE UPDATE ON effects WHEN OLD.state <> 'in-progress' OR NEW.state NOT IN ('succeeded', 'failed-no-effect') OR NEW.key IS NOT OLD.key OR NEW.operation_id IS NOT OLD.operation_id OR NEW.kind IS NOT OLD.kind OR NEW.entity_json IS NOT OLD.entity_json OR NEW.seq IS NOT OLD.seq BEGIN SELECT RAISE(ABORT, 'an effect is final'); END`,
    `CREATE TRIGGER effects_no_delete BEFORE DELETE ON effects BEGIN SELECT RAISE(ABORT, 'effects are never deleted'); END`,
    `CREATE TABLE estimates (estimate_id TEXT PRIMARY KEY, status TEXT NOT NULL, converted_key TEXT, project_id TEXT, project_name TEXT, project_owner TEXT, project_start TEXT)`,
    `CREATE TRIGGER estimates_convert_once BEFORE UPDATE ON estimates WHEN OLD.status <> 'Approved' OR NEW.status <> 'Converted' OR NEW.converted_key IS NULL OR NEW.project_id IS NULL OR NEW.project_name IS NULL OR NEW.project_owner IS NULL OR NEW.project_start IS NULL OR NEW.estimate_id IS NOT OLD.estimate_id BEGIN SELECT RAISE(ABORT, 'an estimate is converted once'); END`,
    `CREATE TRIGGER estimates_no_delete BEFORE DELETE ON estimates BEGIN SELECT RAISE(ABORT, 'estimates are never deleted'); END`,
    ...ESTIMATES.map((e) => `INSERT INTO estimates (estimate_id, status) VALUES ('${e.id.replace(/[^A-Z0-9-]/g, "")}', '${e.status.replace(/[^A-Za-z ]/g, "")}')`),
    `CREATE TABLE bookings (intent_id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE, reservation_id TEXT NOT NULL UNIQUE, hotel_id TEXT NOT NULL, check_in TEXT NOT NULL, check_out TEXT NOT NULL, guests INTEGER NOT NULL, nights INTEGER NOT NULL, total INTEGER NOT NULL, currency TEXT NOT NULL)`,
    `CREATE TRIGGER bookings_no_update BEFORE UPDATE ON bookings BEGIN SELECT RAISE(ABORT, 'bookings are insert-only'); END`,
    `CREATE TRIGGER bookings_no_delete BEFORE DELETE ON bookings BEGIN SELECT RAISE(ABORT, 'bookings are insert-only'); END`,
    `CREATE TABLE faults (key TEXT PRIMARY KEY, mode TEXT NOT NULL, delay_ms INTEGER NOT NULL)`,
  ],
];

export const FAULTS = ["fail-before-effect", "in-progress", "delay-before-effect", "lose-response", "delay-after-effect", "wrong-entity", "unavailable"] as const;
export type Fault = (typeof FAULTS)[number];
export type EffectState = "in-progress" | "succeeded" | "failed-no-effect" | "fenced";

/** What the authority sends: the commitment's key and its operation, as server records hold them. */
export interface AdapterOperation {
  kind: "estimate.convert" | "hotel.reserve";
  operationId: string;
  entity: Json;
  details: Json;
}

export type AdapterAnswer =
  | { state: "never-seen" }
  | { state: "in-progress" }
  | { state: "succeeded"; result: Json }
  | { state: "failed-no-effect"; code: string }
  | { state: "fenced" };

export interface AdapterEnv {
  ADAPTERS: DurableObjectNamespace;
  SYNTHETIC_ADAPTER_CONTROL?: string;
}

interface EffectRow {
  key: string;
  operation_id: string;
  kind: string;
  entity_json: string;
  state: EffectState;
  result_json: string | null;
  code: string | null;
}

export interface AdapterContext {
  id: { equals(other: unknown): boolean };
  storage: Pick<DurableObjectStorage, "sql" | "transactionSync">;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
}

const KEY = /^surface-[0-9a-f]{32}\/[a-z][a-z0-9_]{0,63}\/[A-Za-z0-9_-]{1,128}$/;
const OPERATION_ID = /^[0-9a-f]{64}$/;
const NAME = /^[0-9a-f]{32}:[0-9a-f]{32}:(estimate|hotel)$/;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const adapterName = (tenantId: string, projectId: string, adapter: string) => `${tenantId}:${projectId}:${adapter}`;

export class AdapterCore {
  private readonly store: Store;
  private unavailable = false;

  constructor(
    private readonly ctx: AdapterContext,
    private readonly env: AdapterEnv,
  ) {
    this.store = new Store(ctx.storage.sql, ctx.storage as DurableObjectStorage);
    ctx.blockConcurrencyWhile(async () => this.migrate());
  }

  private migrate(): void {
    try {
      const hasMeta = this.store.one<{ n: number }>(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'meta'`)!.n === 1;
      const stored = hasMeta ? this.store.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'schema_version'`)?.value ?? "1" : "0";
      const version = /^\d{1,6}$/.test(stored) ? Number(stored) : NaN;
      if (!Number.isInteger(version) || version > ADAPTER_MIGRATIONS.length) {
        this.unavailable = true;
        return;
      }
      for (let v = version; v < ADAPTER_MIGRATIONS.length; v++) this.store.migrate([...ADAPTER_MIGRATIONS[v]!, `INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '${v + 1}')`]);
    } catch (error) {
      this.unavailable = true;
      log("error", { errorClass: errorClass(error) });
    }
  }

  async fetch(request: Request): Promise<Response> {
    try {
      if (this.unavailable) return Response.json({ ok: false }, { status: 503 });
      const body = (await request.json()) as Json;
      if (typeof body?.name !== "string" || !NAME.test(body.name) || !this.ctx.id.equals(this.env.ADAPTERS.idFromName(body.name))) return Response.json({ ok: false }, { status: 403 });
      this.bind(body.name);
      const kind = body.name.endsWith(":estimate") ? "estimate.convert" : "hotel.reserve";
      switch (body.op) {
        case "invoke":
          return Response.json(await this.invoke(String(body.key), body.operation as AdapterOperation, kind));
        case "status":
          return Response.json(this.status(this.key(body.key)));
        case "fence":
          return Response.json(this.fence(this.key(body.key), body.operation as AdapterOperation, kind));
        case "state":
          return Response.json({ converted: this.store.all<{ estimate_id: string }>(`SELECT estimate_id FROM estimates WHERE status = 'Converted' ORDER BY estimate_id`).map((r) => r.estimate_id) });
        case "control":
          if (this.env.SYNTHETIC_ADAPTER_CONTROL !== "test") return Response.json({ ok: false }, { status: 403 });
          return Response.json(await this.control(body.control as Json, kind));
      }
      return Response.json({ ok: false }, { status: 400 });
    } catch (error) {
      log("error", { errorClass: errorClass(error) });
      return Response.json({ ok: false }, { status: 500 });
    }
  }

  private bind(name: string): void {
    const bound = this.store.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'name'`)?.value;
    if (bound === undefined) this.store.commit((tx) => tx.run(`INSERT OR IGNORE INTO meta (key, value) VALUES ('name', ?)`, name));
    else if (bound !== name) throw new Error("adapter name");
  }

  private key(k: unknown): string {
    if (typeof k !== "string" || !KEY.test(k)) throw new Error("key");
    return k;
  }

  private operation(o: AdapterOperation, kind: string): AdapterOperation {
    if (!o || o.kind !== kind || typeof o.operationId !== "string" || !OPERATION_ID.test(o.operationId) || typeof o.entity !== "object" || typeof o.details !== "object" || o.details === null) throw new Error("operation");
    // Every confirmed parameter, of its type: an operation missing one is refused, never completed from defaults.
    const d = o.details as Record<string, unknown>;
    const text = (k: string) => typeof d[k] === "string" && (d[k] as string).length > 0;
    const whole = (k: string) => Number.isSafeInteger(d[k]) && (d[k] as number) > 0;
    const complete = kind === "estimate.convert" ? ["estimateId", "projectName", "owner", "startDate"].every(text) : ["intentId", "hotelId", "checkIn", "checkOut", "currency"].every(text) && ["guests", "nights", "total"].every(whole);
    if (!complete) throw new Error("operation");
    return o;
  }

  private effect(r: Pick<Tx, "one">, key: string): EffectRow | undefined {
    return r.one<EffectRow>(`SELECT key, operation_id, kind, entity_json, state, result_json, code FROM effects WHERE key = ?`, key);
  }

  private answerOf(e: EffectRow | undefined): AdapterAnswer {
    if (!e) return { state: "never-seen" };
    if (e.state === "succeeded") return { state: "succeeded", result: JSON.parse(e.result_json!) };
    if (e.state === "failed-no-effect") return { state: "failed-no-effect", code: e.code! };
    return { state: e.state };
  }

  private next(tx: Tx): number {
    const n = Number(tx.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'counter'`)!.value) + 1;
    tx.run(`UPDATE meta SET value = ? WHERE key = 'counter'`, String(n));
    return n;
  }

  status(key: string): AdapterAnswer {
    return this.answerOf(this.effect(this.store, key));
  }

  /** The key will never take effect, unless it already has: its final state. A key in progress stays in progress. */
  fence(key: string, o: AdapterOperation | undefined, kind: string): AdapterAnswer {
    return this.store.commit((tx) => {
      const e = this.effect(tx, key);
      if (e) return this.answerOf(e);
      const op = o ? this.operation(o, kind) : { operationId: "0".repeat(64), entity: {} };
      tx.run(`INSERT INTO effects (key, operation_id, kind, entity_json, state, seq) VALUES (?, ?, ?, ?, 'fenced', ?)`, key, op.operationId, kind, JSON.stringify(op.entity), this.next(tx));
      return { state: "fenced" } as AdapterAnswer;
    });
  }

  /** The business effect, in the commit that records it: succeeded, or refused before any effect. */
  private apply(tx: Tx, key: string, o: AdapterOperation): AdapterAnswer {
    if (o.kind === "estimate.convert") {
      const estimateId = String(o.entity.estimateId);
      const e = tx.one<{ status: string }>(`SELECT status FROM estimates WHERE estimate_id = ?`, estimateId);
      const refused = !e ? "unknown-estimate" : e.status === "Converted" ? "already-converted" : e.status !== "Approved" ? "not-approved" : null;
      if (refused) return { state: "failed-no-effect", code: refused };
      // The project exactly as the person confirmed it (B2 of the S2b review): its checked name, owner and start date.
      const d = o.details;
      const projectId = `P-${2200 + this.next(tx)}`;
      tx.run(`UPDATE estimates SET status = 'Converted', converted_key = ?, project_id = ?, project_name = ?, project_owner = ?, project_start = ? WHERE estimate_id = ?`, key, projectId, String(d.projectName), String(d.owner), String(d.startDate), estimateId);
      return { state: "succeeded", result: { estimateId, projectId, projectName: String(d.projectName), owner: String(d.owner), startDate: String(d.startDate) } };
    }
    // The booking exactly as the person confirmed it: the intent's hotel, dates and guests, at the confirmed price.
    const d = o.details;
    if (tx.one(`SELECT 1 AS x FROM bookings WHERE intent_id = ?`, String(d.intentId))) return { state: "failed-no-effect", code: "already-reserved" };
    const reservationId = `R-${7000 + this.next(tx)}`;
    tx.run(`INSERT INTO bookings (intent_id, key, reservation_id, hotel_id, check_in, check_out, guests, nights, total, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, String(d.intentId), key, reservationId, String(d.hotelId), String(d.checkIn), String(d.checkOut), Number(d.guests), Number(d.nights), Number(d.total), String(d.currency));
    return { state: "succeeded", result: { intentId: String(d.intentId), hotelId: String(d.hotelId), checkIn: String(d.checkIn), checkOut: String(d.checkOut), guests: Number(d.guests), nights: Number(d.nights), total: Number(d.total), currency: String(d.currency), reservationId, status: "reserved" } };
  }

  private record(tx: Tx, key: string, o: AdapterOperation, answer: AdapterAnswer, existing: boolean): void {
    const result = answer.state === "succeeded" ? JSON.stringify(answer.result) : null;
    const code = answer.state === "failed-no-effect" ? answer.code : null;
    if (existing) tx.run(`UPDATE effects SET state = ?, result_json = ?, code = ? WHERE key = ? AND state = 'in-progress'`, answer.state, result, code, key);
    else tx.run(`INSERT INTO effects (key, operation_id, kind, entity_json, state, result_json, code, seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, key, o.operationId, o.kind, JSON.stringify(o.entity), answer.state, result, code, this.next(tx));
  }

  async invoke(rawKey: string, rawOperation: AdapterOperation, kind: string): Promise<AdapterAnswer> {
    const key = this.key(rawKey);
    const o = this.operation(rawOperation, kind);
    const fault = this.store.one<{ mode: Fault; delay_ms: number }>(`SELECT mode, delay_ms FROM faults WHERE key = ?`, key);
    // Unreachable: nothing is recorded, nothing takes effect, and the caller learns nothing.
    if (fault?.mode === "unavailable") throw new Error("unavailable");
    // One commit: a key already seen answers what it is (never a second effect); a new one is refused, held in progress,
    // or takes effect.
    const first = this.store.commit((tx): AdapterAnswer | "delay" => {
      const seen = this.effect(tx, key);
      if (seen) return this.answerOf(seen);
      if (fault?.mode === "fail-before-effect") {
        const a: AdapterAnswer = { state: "failed-no-effect", code: "synthetic-failure" };
        this.record(tx, key, o, a, false);
        return a;
      }
      if (fault?.mode === "in-progress" || fault?.mode === "delay-before-effect") {
        tx.run(`INSERT INTO effects (key, operation_id, kind, entity_json, state, seq) VALUES (?, ?, ?, ?, 'in-progress', ?)`, key, o.operationId, o.kind, JSON.stringify(o.entity), this.next(tx));
        return fault.mode === "in-progress" ? { state: "in-progress" } : "delay";
      }
      const a = this.apply(tx, key, o);
      this.record(tx, key, o, a, false);
      return a;
    });
    if (first === "delay") {
      // Takes effect late, after the caller has stopped waiting: its answer is lost, and its effect is recorded.
      await sleep(fault!.delay_ms);
      return this.store.commit((tx) => {
        const a = this.apply(tx, key, o);
        this.record(tx, key, o, a, true);
        return a;
      });
    }
    if (fault?.mode === "lose-response") throw new Error("response lost");
    if (fault?.mode === "delay-after-effect") await sleep(fault.delay_ms);
    if (fault?.mode === "wrong-entity" && first.state === "succeeded") {
      const wrong = o.kind === "estimate.convert" ? { ...first.result, estimateId: "E-0000" } : { ...first.result, hotelId: "h-000", intentId: "0".repeat(32) };
      return { state: "succeeded", result: wrong };
    }
    return first;
  }

  /** Tests only: set a key's fault, finish a key held in progress, or read the adapter's own records. */
  private async control(c: Json, kind: string): Promise<Json> {
    if (c?.op === "fault") {
      const key = this.key(c.key);
      if (!(FAULTS as readonly string[]).includes(c.mode) || !Number.isSafeInteger(c.delayMs ?? 0)) throw new Error("fault");
      this.store.commit((tx) => tx.run(`INSERT OR REPLACE INTO faults (key, mode, delay_ms) VALUES (?, ?, ?)`, key, c.mode, c.delayMs ?? 0));
      return { ok: true };
    }
    if (c?.op === "finish") {
      const key = this.key(c.key);
      return this.store.commit((tx) => {
        const e = this.effect(tx, key);
        if (!e || e.state !== "in-progress") return { ok: false };
        // The test supplies the confirmed parameters; an incomplete set is refused, as for an invocation.
        const o = this.operation({ kind: kind as AdapterOperation["kind"], operationId: e.operation_id, entity: JSON.parse(e.entity_json), details: c.details }, kind);
        const a = c.outcome === "failed-no-effect" ? ({ state: "failed-no-effect", code: "synthetic-failure" } as AdapterAnswer) : this.apply(tx, key, o);
        this.record(tx, key, o, a, true);
        return { ok: true, answer: a };
      });
    }
    if (c?.op === "inspect") {
      return {
        effects: this.store.all(`SELECT key, operation_id, kind, state, result_json, code, seq FROM effects ORDER BY seq`),
        estimates: this.store.all(`SELECT estimate_id, status, converted_key, project_id, project_name, project_owner, project_start FROM estimates ORDER BY estimate_id`),
        bookings: this.store.all(`SELECT intent_id, key, reservation_id, hotel_id, check_in, check_out, guests, nights, total, currency FROM bookings ORDER BY reservation_id`),
      };
    }
    throw new Error("control");
  }
}

/** The authority's call to one of its project's adapters. Throws on anything but a well-formed answer. */
export async function callAdapter(env: AdapterEnv, tenantId: string, projectId: string, adapter: string, body: Json): Promise<AdapterAnswer & Json> {
  const name = adapterName(tenantId, projectId, adapter);
  const stub = env.ADAPTERS.get(env.ADAPTERS.idFromName(name));
  const response = await stub.fetch("https://adapter.internal/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, ...body }) });
  if (!response.ok) throw new Error(`adapter ${response.status}`);
  return (await response.json()) as AdapterAnswer & Json;
}
