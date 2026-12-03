/**
 * The server's task registry (S2b; docs/repositioning/s2b/DESIGN.md, sections 3 and 7). Two reference tasks, each the
 * composer-core contract (steps, tools, completion) with what only a server can add:
 *   - the non-consequential tools an agent may call, as server operations over frozen copies of the synthetic fixtures
 *     and the adapter's own business state;
 *   - the consequential action's adapter, its business-operation kind, and how its entity is derived from this
 *     session's own records (O8, decision 178). The agent never names the operation.
 *
 * What a tool keeps is closed: fixture-derived values and codes. A typed destination is never stored; only what it was
 * normalised to, a fixture's own key. The one exception is the estimate's project details (B2 of the S2b review): the
 * project's name, owner and start date are what the person confirms and what the adapter creates, so they are kept, as
 * validated synthetic text, on the configuration action that carried them and on the check that accepted them. No input
 * a definition marks sensitive is ever among them (O7 refuses those before anything executable exists).
 *
 * Each task also derives its confirmation snapshot (B2): the closed, server-owned set of material details a person
 * confirms, from this session's own records. The agent's surface data must state exactly these, the emitted surface must
 * show them, and the adapter executes exactly these parameters.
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

/**
 * What a person confirms (B2 of the S2b review), derived by the server from this session's own records only:
 *   - `entity`: the business operation's identity (O8);
 *   - `parameters`: exactly what the adapter executes, every material detail;
 *   - `data`: the same details at the confirmation definition's own data paths, which the agent's data must equal;
 *   - `shown`: each material detail as text the emitted surface must show (never only an action's hidden context);
 *   - `records`: the prerequisite and selection records it was derived from.
 */
export interface Snapshot {
  entity: Json;
  parameters: Json;
  data: Json;
  shown: string[];
  records: Json;
}

export type OperationRefusal = "prerequisites" | "intent" | "selection";

/** The consequential action's business operation: its adapter, kind and how its entity comes from server records. */
export interface ServerOperation {
  action: string;
  adapter: AdapterKind;
  kind: "estimate.convert" | "hotel.reserve";
  /**
   * The confirmation snapshot, from this session's records only, or a refusal. `issuedSeq` is when the confirmation
   * surface was (or is being) issued. Pure over what it reads, so issuance, its commit and the acceptance derive the
   * same snapshot unless the records changed between them.
   */
  confirm(r: Reader, s: { sessionId: string; issuedSeq: number }): { snapshot: Snapshot } | { refusal: OperationRefusal };
  /** The snapshot, and the bound action's literal payload on the server's own surface naming its entity. */
  derive(r: Reader, s: { sessionId: string; payload: Json; issuedSeq: number }): { entity: Json; details: Json; snapshot: Snapshot } | { refusal: OperationRefusal };
}

export interface ServerTask {
  contract: ScriptedTask;
  tools: Record<string, ServerTool>;
  operation: ServerOperation;
  /** Allowlisted material inputs an accepted action keeps, by `step/action`: validated synthetic text only. */
  material?: Record<string, Parameters<typeof read>[1]>;
}

/** The allowlisted material values of an accepted action, or null when any is missing or invalid. */
export function materialOf(allow: Parameters<typeof read>[1], values: Record<string, unknown>): Json | null {
  const out: Json = {};
  for (const [k, check] of Object.entries(allow)) {
    if (check(values[k]) !== null) return null;
    out[k] = values[k];
  }
  return out;
}

interface AcceptedAction {
  id: number;
  seq: number;
  payload: Json;
  material: Json | null;
}

/** This session's accepted actions of one name on its step's surfaces, in order, with each issued component's payload. */
function acceptedActions(r: Reader, sessionId: string, step: string, action: string): AcceptedAction[] {
  return r
    .all<{ id: number; seq: number; component_id: string; material_json: string | null; actions_json: string }>(
      `SELECT a.id, a.seq, a.component_id, a.material_json, s.actions_json FROM action_records a JOIN surfaces s ON s.surface_id = a.surface_id WHERE a.session_id = ? AND a.accepted = 1 AND a.action = ? AND s.step = ? ORDER BY a.seq, a.id`,
      sessionId,
      action,
      step,
    )
    .map((a) => {
      const bound = (JSON.parse(a.actions_json) as Json[]).find((x) => x.name === action && x.componentId === a.component_id);
      return { id: a.id, seq: a.seq, payload: (bound?.payload ?? {}) as Json, material: a.material_json ? (JSON.parse(a.material_json) as Json) : null };
    });
}

const TOOL_SELECT = `SELECT id, session_id, tool, ok, code, output_json, entity_key, commitment_key, seq FROM tool_records`;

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
      // The record keeps the verdict and closed codes, and exactly what was checked (B2): the confirmation binds it.
      run: ({ input, today }) => {
        const issues: string[] = [];
        if (PROJECT_NAMES.includes(String(input.projectName).trim().toLowerCase())) issues.push("name-taken");
        if (String(input.startDate) < today) issues.push("start-in-past");
        const checked = { projectName: String(input.projectName), owner: String(input.owner), startDate: String(input.startDate) };
        return { ok: true, output: { valid: issues.length === 0, issues, checked }, answer: { valid: issues.length === 0, issues, checked } };
      },
    },
  },
  material: { "configure/review": { projectName: text(1, 80), owner: text(1, 60), startDate: isoDate } },
  operation: {
    action: "convert",
    adapter: "estimate",
    kind: "estimate.convert",
    confirm(r, s) {
      const rows = r.all<ToolRow>(`${TOOL_SELECT} WHERE session_id = ? AND commitment_key IS NULL ORDER BY seq, id`, s.sessionId);
      // The latest estimate this session's own lookup found Approved.
      const reviewed = [...rows].reverse().find((t) => t.tool === "get_estimate" && t.ok === 1 && outputOf(t).status === "Approved");
      if (!reviewed) return { refusal: "prerequisites" };
      const estimateId = String(outputOf(reviewed).estimateId);
      const e = ESTIMATE_FIXTURES.find((x) => x.id === estimateId);
      if (!e) return { refusal: "prerequisites" };
      // The person continued from that estimate, then gave the project's details, which a later check accepted exactly.
      const continued = acceptedActions(r, s.sessionId, "estimate", "continue").filter((a) => a.seq > reviewed.seq).pop();
      if (!continued || continued.payload.estimateId !== estimateId) return { refusal: "prerequisites" };
      const configured = acceptedActions(r, s.sessionId, "configure", "review").filter((a) => a.seq > continued.seq).pop();
      if (!configured?.material) return { refusal: "prerequisites" };
      const m = configured.material;
      const checked = [...rows].reverse().find((t) => t.tool === "check_project" && t.seq > configured.seq);
      if (!checked || checked.ok !== 1 || s.issuedSeq <= checked.seq) return { refusal: "prerequisites" };
      const v = outputOf(checked);
      const c = v.checked as Json | undefined;
      if (v.valid !== true || !c || c.projectName !== m.projectName || c.owner !== m.owner || c.startDate !== m.startDate) return { refusal: "prerequisites" };
      const project = { projectName: String(m.projectName), owner: String(m.owner), startDate: String(m.startDate) };
      return {
        snapshot: {
          entity: { estimateId },
          parameters: { estimateId, ...project },
          data: { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: project.projectName, owner: project.owner, startDate: project.startDate } },
          shown: [e.id, e.title, e.client, e.total, project.projectName, project.owner, project.startDate],
          records: { review: reviewed.id, continuation: continued.id, configuration: configured.id, check: checked.id },
        },
      };
    },
    derive(r, s) {
      const c = ESTIMATE.operation.confirm(r, s);
      if ("refusal" in c) return c;
      if (s.payload.estimateId !== c.snapshot.entity.estimateId) return { refusal: "prerequisites" };
      return { entity: c.snapshot.entity, details: c.snapshot.parameters, snapshot: c.snapshot };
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

/** A held booking's material details, from the search, the fixture hotel and the intent: the server's own values. */
function confirmationOf(q: Json, hotel: { id: string; name: string; area: string; price: number }, intent: Pick<IntentRow, "check_in" | "check_out" | "guests" | "ordinal">) {
  const nights = Number(q.nights);
  return { hotelId: hotel.id, name: hotel.name, area: hotel.area, destination: String(q.destination), checkIn: intent.check_in, checkOut: intent.check_out, nights, guests: intent.guests, perNight: hotel.price, total: hotel.price * nights, currency: "USD", ordinal: intent.ordinal };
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
        // What a confirmation of this booking shows (B2): the server's own details, for the agent to pass on unchanged.
        const confirmation = confirmationOf(q, hotel, intent);
        return { ok: true, output, answer: { ...output, selection: { id: hotel.id, name: hotel.name, total }, confirmation }, entityKey: hotel.id };
      },
    },
  },
  operation: {
    action: "reserve",
    adapter: "hotel",
    kind: "hotel.reserve",
    confirm(r, s) {
      const held = r.one<ToolRow>(`${TOOL_SELECT} WHERE session_id = ? AND tool = 'hold_choice' AND ok = 1 AND commitment_key IS NULL ORDER BY seq DESC, id DESC LIMIT 1`, s.sessionId);
      // The confirmation screen must be issued after the intent was held: a person confirms that booking on a fresh screen.
      if (!held || s.issuedSeq <= held.seq) return { refusal: "prerequisites" };
      const o = outputOf(held);
      const intent = r.one<IntentRow>(`SELECT intent_id, details_key, ordinal, hotel_id, check_in, check_out, guests, created_seq FROM booking_intents WHERE intent_id = ?`, String(o.intentId));
      if (!intent) return { refusal: "intent" };
      // The search the hold was made from: its destination, dates and guests are the intent's.
      const search = r.one<ToolRow>(`${TOOL_SELECT} WHERE session_id = ? AND tool = 'search_hotels' AND ok = 1 AND commitment_key IS NULL AND seq < ? ORDER BY seq DESC, id DESC LIMIT 1`, s.sessionId, held.seq);
      if (!search) return { refusal: "prerequisites" };
      const q = outputOf(search);
      const hotel = HOTEL_FIXTURES[String(q.destinationKey)]?.hotels.find((h) => h.id === intent.hotel_id);
      if (!hotel || !(q.hotels as string[]).includes(intent.hotel_id) || q.checkIn !== intent.check_in || q.checkOut !== intent.check_out || q.guests !== intent.guests) return { refusal: "prerequisites" };
      // The person's own choice on that search's results, before the hold: a hold never stands in for it, and it must be
      // the held hotel.
      const chosen = acceptedActions(r, s.sessionId, "results", "choose").filter((a) => a.seq > search.seq && a.seq < held.seq).pop();
      if (!chosen) return { refusal: "prerequisites" };
      if (chosen.payload.hotelId !== intent.hotel_id) return { refusal: "selection" };
      const confirmation = confirmationOf(q, hotel, intent);
      const { nights, total, currency } = confirmation;
      if (o.hotelId !== intent.hotel_id || o.total !== total || o.ordinal !== intent.ordinal) return { refusal: "intent" };
      return {
        snapshot: {
          entity: { intentId: intent.intent_id },
          parameters: { intentId: intent.intent_id, hotelId: hotel.id, checkIn: intent.check_in, checkOut: intent.check_out, guests: intent.guests, nights, total, currency },
          data: { confirmation },
          shown: [hotel.name, confirmation.destination, intent.check_in, intent.check_out, `${nights} nights`, `${intent.guests} guests`, `${currency} ${total}`, `${currency} ${hotel.price}`, `Reservation ${intent.ordinal}`],
          records: { search: search.id, choice: chosen.id, hold: held.id, intent: intent.intent_id, ordinal: intent.ordinal },
        },
      };
    },
    derive(r, s) {
      const c = HOTEL.operation.confirm(r, s);
      if ("refusal" in c) return c;
      if (s.payload.hotelId !== c.snapshot.parameters.hotelId) return { refusal: "intent" };
      return { entity: c.snapshot.entity, details: c.snapshot.parameters, snapshot: c.snapshot };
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
