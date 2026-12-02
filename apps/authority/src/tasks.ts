/**
 * The server's task registry (S2b; docs/repositioning/s2b/DESIGN.md, sections 3 and 7). Two reference tasks, each the
 * composer-core contract (steps, tools, completion) with what only a server can add:
 *   - the non-consequential tools an agent may call, as server operations over frozen copies of the synthetic fixtures
 *     and the adapter's own business state;
 *   - the consequential action's adapter, its business-operation kind, and how its entity is derived from this
 *     session's own records (O8, decision 178). The agent never names the operation.
 *
 * What a tool keeps is closed: fixture-derived values and codes. A tool's free-text input (a project's name, a typed
 * destination) is never stored; only what it was normalised to, when that is a fixture's own key or a checked date or
 * number.
 *
 * Everything here is synthetic. No real tool is called.
 */
import { deepFreeze, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { ESTIMATE_TASK, ESTIMATES, EXISTING_PROJECTS, FIXTURES, HOTEL_TASK, searchHotels, unmet, type DiscoveredComposition, type ScriptedTask, type StepRequirement } from "@dspack-studio/composer-core/tasks";
import { Refusal } from "./refusals";
import { read } from "./schema";
import type { Tx } from "./store";

type Json = Record<string, any>;
type Reader = Pick<Tx, "one" | "all">;

export type AdapterKind = "estimate" | "hotel";
export const ADAPTERS: readonly AdapterKind[] = ["estimate", "hotel"];

/** Frozen copies of the fixtures: nothing a request does can change them (decision 186). */
const ESTIMATE_FIXTURES = deepFreeze(structuredClone(ESTIMATES));
const HOTEL_FIXTURES = deepFreeze(structuredClone(FIXTURES));
const PROJECT_NAMES = deepFreeze(EXISTING_PROJECTS.map((p) => p.toLowerCase()));

/** A tool record as stored. */
export interface ToolRow {
  id: number;
  session_id: string;
  tool: string;
  ok: number;
  code: string | null;
  output_json: string;
  entity_key: string | null;
  commitment_key: string | null;
  seq: number;
}

/** The adapter's business state a tool reads in its prepare phase. */
export interface AdapterSnapshot {
  /** Estimates the adapter has converted. */
  converted: string[];
}

export type ToolResult = { ok: true; output: Json; answer: Json; entityKey?: string } | { ok: false; code: ToolCode; answer?: Json };
export const TOOL_CODES = ["unknown-entity", "dates", "unknown-destination", "no-search", "not-in-results", "intent-open"] as const;
export type ToolCode = (typeof TOOL_CODES)[number];

export interface ToolContext {
  input: Json;
  /** This session's tool records, in order. */
  records: ToolRow[];
  adapter: AdapterSnapshot | null;
  tx: Tx;
  sessionId: string;
  seq: number;
  newId(): string;
  today: string;
}

export interface ServerTool {
  name: string;
  /** The request body, field by field (schema.ts read). */
  input: { required: Parameters<typeof read>[1]; optional?: Parameters<typeof read>[2] };
  /** The adapter whose business state the tool reads in its prepare phase. */
  reads?: AdapterKind;
  /** Runs inside the commit: synchronous, reads and writes through the transaction only. */
  run(c: ToolContext): ToolResult;
}

/** The consequential action's business operation: its adapter, kind and how its entity comes from server records. */
export interface ServerOperation {
  action: string;
  adapter: AdapterKind;
  kind: "estimate.convert" | "hotel.reserve";
  /**
   * The entity, from this session's records only, or a refusal. `payload` is the bound action's literal payload on the
   * server's own surface; `issuedSeq` is when that surface was issued. Pure over what it reads, so prepare and commit
   * derive the same entity unless the records changed between them.
   */
  derive(r: Reader, s: { sessionId: string; payload: Json; issuedSeq: number }): { entity: Json; details: Json } | { refusal: "prerequisites" | "intent" };
}

export interface ServerTask {
  contract: ScriptedTask;
  tools: Record<string, ServerTool>;
  operation: ServerOperation;
}

const text = (min: number, max: number) => (v: unknown) => (typeof v !== "string" ? "type" : v.trim().length < min || v.length > max ? "range" : null);
const isoDate = (v: unknown) => (typeof v !== "string" ? "type" : /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v ? null : "format");
const pattern = (re: RegExp) => (v: unknown) => (typeof v !== "string" ? "type" : re.test(v) ? null : "format");
const whole = (min: number, max: number) => (v: unknown) => (!Number.isSafeInteger(v) ? "type" : (v as number) < min || (v as number) > max ? "range" : null);
const bool = (v: unknown) => (typeof v === "boolean" ? null : "type");

const outputOf = (row: ToolRow): Json => {
  const v = JSON.parse(row.output_json) as unknown;
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error("a stored tool output is not an object");
  return v as Json;
};

// ---- Convert an estimate to a project ---------------------------------------------------------------------------

const statusOf = (id: string, a: AdapterSnapshot | null) => {
  const e = ESTIMATE_FIXTURES.find((x) => x.id === id);
  if (!e) return null;
  return a?.converted.includes(id) ? "Converted" : e.status;
};

const ESTIMATE: ServerTask = {
  contract: ESTIMATE_TASK,
  tools: {
    list_estimates: {
      name: "list_estimates",
      input: { required: {} },
      reads: "estimate",
      run: ({ adapter }) => {
        const estimates = ESTIMATE_FIXTURES.map((e) => ({ id: e.id, title: e.title, client: e.client, total: e.total, status: statusOf(e.id, adapter)! }));
        return { ok: true, output: { estimates: estimates.map((e) => ({ estimateId: e.id, status: e.status })) }, answer: { estimates } };
      },
    },
    get_estimate: {
      name: "get_estimate",
      input: { required: { estimateId: pattern(/^E-\d{4}$/) } },
      reads: "estimate",
      run: ({ input, adapter }) => {
        const e = ESTIMATE_FIXTURES.find((x) => x.id === input.estimateId);
        if (!e) return { ok: false, code: "unknown-entity" };
        const status = statusOf(e.id, adapter)!;
        return { ok: true, output: { estimateId: e.id, status }, answer: { ...e, status }, entityKey: e.id };
      },
    },
    check_project: {
      name: "check_project",
      input: { required: { projectName: text(1, 80), owner: text(1, 60), startDate: isoDate } },
      // The typed name and owner are checked here and never stored: the record keeps the verdict and closed codes.
      run: ({ input, today }) => {
        const issues: string[] = [];
        if (PROJECT_NAMES.includes(String(input.projectName).trim().toLowerCase())) issues.push("name-taken");
        if (String(input.startDate) < today) issues.push("start-in-past");
        return { ok: true, output: { valid: issues.length === 0, issues }, answer: { valid: issues.length === 0, issues } };
      },
    },
  },
  operation: {
    action: "convert",
    adapter: "estimate",
    kind: "estimate.convert",
    derive(r, s) {
      const rows = r.all<ToolRow>(`SELECT id, session_id, tool, ok, code, output_json, entity_key, commitment_key, seq FROM tool_records WHERE session_id = ? AND commitment_key IS NULL ORDER BY seq, id`, s.sessionId);
      // The latest estimate this session's own lookup found Approved; then a project check, after it, that passed.
      const reviewed = [...rows].reverse().find((t) => t.tool === "get_estimate" && t.ok === 1 && outputOf(t).status === "Approved");
      if (!reviewed) return { refusal: "prerequisites" };
      const checked = rows.find((t) => t.tool === "check_project" && t.ok === 1 && t.seq > reviewed.seq && outputOf(t).valid === true);
      if (!checked || s.issuedSeq <= checked.seq) return { refusal: "prerequisites" };
      const estimateId = String(outputOf(reviewed).estimateId);
      if (s.payload.estimateId !== estimateId) return { refusal: "prerequisites" };
      return { entity: { estimateId }, details: { estimateId } };
    },
  },
};

// ---- Reserve a hotel (the non-private variant) ------------------------------------------------------------------

/** The normalised details of a booking: a fixture hotel, ISO dates and a whole number of guests. */
const detailsKey = (d: { hotelId: string; checkIn: string; checkOut: string; guests: number }) => JSON.stringify({ hotelId: d.hotelId, checkIn: d.checkIn, checkOut: d.checkOut, guests: d.guests });

interface IntentRow {
  intent_id: string;
  details_key: string;
  ordinal: number;
  hotel_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  created_seq: number;
}

export const operationEntityJson = (entity: Json) => JSON.stringify(Object.fromEntries(Object.keys(entity).sort().map((k) => [k, entity[k]])));

const HOTEL: ServerTask = {
  contract: HOTEL_TASK,
  tools: {
    search_hotels: {
      name: "search_hotels",
      input: { required: { destination: text(1, 80), checkIn: isoDate, checkOut: isoDate, guests: whole(1, 8) } },
      run: ({ input }) => {
        const key = String(input.destination).trim().toLowerCase();
        const r = searchHotels({ destination: key, checkIn: input.checkIn, checkOut: input.checkOut, guests: input.guests });
        if (!r.ok) return { ok: false, code: HOTEL_FIXTURES[key] ? "dates" : "unknown-destination" };
        // Kept: the fixture's own key and name, the checked dates and guests, and the hotels' fixture ids.
        const output = { destinationKey: key, destination: r.value.destination, checkIn: input.checkIn, checkOut: input.checkOut, guests: input.guests, nights: r.value.nights, hotels: r.value.hotels.map((h) => h.id) };
        return { ok: true, output, answer: { destination: r.value.destination, nights: r.value.nights, hotels: r.value.hotels } };
      },
    },
    hold_choice: {
      name: "hold_choice",
      input: { required: { hotelId: pattern(/^h-\d{3}$/) }, optional: { newReservation: bool } },
      run: ({ input, records, tx, sessionId, seq, newId }) => {
        // Task memory, rebuilt from this session's own records: its latest successful search.
        const search = [...records].reverse().find((t) => t.tool === "search_hotels" && t.ok === 1);
        if (!search) return { ok: false, code: "no-search" };
        const q = outputOf(search);
        if (!(q.hotels as string[]).includes(input.hotelId)) return { ok: false, code: "not-in-results" };
        const hotel = HOTEL_FIXTURES[q.destinationKey as string]!.hotels.find((h) => h.id === input.hotelId)!;
        const details = { hotelId: hotel.id, checkIn: q.checkIn as string, checkOut: q.checkOut as string, guests: q.guests as number };
        const key = detailsKey(details);
        const latest = tx.one<IntentRow>(`SELECT intent_id, details_key, ordinal, hotel_id, check_in, check_out, guests, created_seq FROM booking_intents WHERE details_key = ? ORDER BY ordinal DESC LIMIT 1`, key);
        let intent = latest;
        if (latest && input.newReservation === true) {
          // A new reservation for the same details only after the last one for them succeeded: anything else is the
          // same booking, still open, failed or unknown, and must be retried or settled, never circumvented.
          const done = tx.one(`SELECT 1 AS x FROM commitments c JOIN operations o ON o.operation_id = c.operation_id WHERE o.kind = 'hotel.reserve' AND o.entity_json = ? AND c.status = 'succeeded'`, operationEntityJson({ intentId: latest.intent_id }));
          if (!done) return { ok: false, code: "intent-open" };
          intent = undefined;
        }
        if (!intent) {
          const ordinal = (latest?.ordinal ?? 0) + 1;
          const intentId = newId();
          tx.run(`INSERT INTO booking_intents (intent_id, details_key, ordinal, hotel_id, check_in, check_out, guests, created_session, created_seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, intentId, key, ordinal, details.hotelId, details.checkIn, details.checkOut, details.guests, sessionId, seq);
          intent = { intent_id: intentId, details_key: key, ordinal, hotel_id: details.hotelId, check_in: details.checkIn, check_out: details.checkOut, guests: details.guests, created_seq: seq };
        }
        const total = hotel.price * (q.nights as number);
        const output = { hotelId: hotel.id, total, intentId: intent.intent_id, ordinal: intent.ordinal, newReservation: input.newReservation === true };
        return { ok: true, output, answer: { ...output, selection: { id: hotel.id, name: hotel.name, total } }, entityKey: hotel.id };
      },
    },
  },
  operation: {
    action: "reserve",
    adapter: "hotel",
    kind: "hotel.reserve",
    derive(r, s) {
      const held = r.one<ToolRow>(`SELECT id, session_id, tool, ok, code, output_json, entity_key, commitment_key, seq FROM tool_records WHERE session_id = ? AND tool = 'hold_choice' AND ok = 1 AND commitment_key IS NULL ORDER BY seq DESC, id DESC LIMIT 1`, s.sessionId);
      // The confirmation screen must be issued after the intent was held: a person confirms that booking on a fresh screen.
      if (!held || s.issuedSeq <= held.seq) return { refusal: "prerequisites" };
      const o = outputOf(held);
      const intent = r.one<IntentRow>(`SELECT intent_id, details_key, ordinal, hotel_id, check_in, check_out, guests, created_seq FROM booking_intents WHERE intent_id = ?`, String(o.intentId));
      if (!intent || s.payload.hotelId !== intent.hotel_id) return { refusal: "intent" };
      return { entity: { intentId: intent.intent_id }, details: { intentId: intent.intent_id, hotelId: intent.hotel_id, checkIn: intent.check_in, checkOut: intent.check_out, guests: intent.guests } };
    },
  },
};

export const SERVER_TASKS: Record<string, ServerTask> = { [`${ESTIMATE_TASK.id}@${ESTIMATE_TASK.version}`]: ESTIMATE, [`${HOTEL_TASK.id}@${HOTEL_TASK.version}`]: HOTEL };

export const taskFor = (id: string | null, version: number | null): ServerTask | null => (id && version ? (SERVER_TASKS[`${id}@${version}`] ?? null) : null);

/** The tool names any server task declares: the closed set a tool route can name. */
export const TOOL_NAMES: readonly string[] = [...new Set(Object.values(SERVER_TASKS).flatMap((t) => Object.keys(t.tools)))];

/** What a definition declares, in the form a task's step requirement is checked against (composer-core unmet). */
export function declared(c: CompositionDefinition): Pick<DiscoveredComposition, "data" | "inputs" | "actions"> {
  return {
    data: [...c.parameters, ...c.data].map((p) => ({ name: String((p as Json).name), type: String((p as Json).type), required: !!(p as Json).required })),
    inputs: c.inputs.map((i) => ({ name: i.name, kind: i.kind, required: !!i.required, private: !!i.sensitive })),
    actions: c.actions.map((a) => ({ name: a.name, sentFrom: [...a.states], sends: Object.keys(a.payload ?? {}), carriesInputs: [...(a.carries ?? [])], consequential: !!a.consequential, intendedNext: [...(a.leadsTo ?? [])] })),
  };
}

/**
 * The step each reference serves: every step of the task met by exactly one of the session's references, by its
 * declarations (a fixed step also names its composition). Refused when a step is met by none or by more than one.
 */
export function stepsFor(task: ServerTask, references: Array<{ definition: CompositionDefinition }>): string[] {
  const steps: string[] = references.map(() => "");
  for (const [step, req] of Object.entries(task.contract.steps) as Array<[string, StepRequirement & { select?: string; composition?: string }]>) {
    const meets = references.map((r, i) => ({ i, ok: (req.select !== "fixed" || req.composition === r.definition.id) && unmet(declared(r.definition) as DiscoveredComposition, req).length === 0 })).filter((x) => x.ok);
    if (meets.length !== 1 || steps[meets[0]!.i] !== "") throw new Refusal("ineligible", [{ field: "references", code: meets.length === 0 ? "required" : "unexpected" }]);
    steps[meets[0]!.i] = step;
  }
  return steps;
}
