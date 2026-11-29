/**
 * The Playground's deterministic simulated agent (experimental, local and synthetic).
 *
 * It is not a model and it interprets no free language. It runs declared scripted tasks:
 * - a request starts a task only when it begins with one of the task's declared phrases, on word boundaries
 *   (decision J1). Anything after the phrase is said to be unread, never interpreted. Negated, unrelated or
 *   ambiguous requests start nothing;
 * - an explicit Start, Restart or Library launch names the task itself and never goes through matching.
 *
 * Each task declares its steps (the composition each needs and what it must declare), what it shows at its entry
 * step, how its simulated tools answer an accepted action, and how its outcome reads. The session is generic: it
 * applies the plan a task returns through discovery, the eligibility gate and the governed host. Nothing about
 * hotels lives in the session.
 *
 * The agent chooses an exact version only from what discovery gives an agent (agentCatalog: eligible versions,
 * never the excluded ones or their reasons), and when nothing there fits it says so; it never takes the first
 * composition available instead. Its tools are synthetic fixtures: they never execute anything, never reach the
 * network, and never read a private value.
 */
import type { AgentCatalog, CompositionReference, DiscoveredComposition } from "./discovery";

type Json = Record<string, any>;
export type Tone = "ok" | "warn" | "bad";

// ---- Task declarations -------------------------------------------------------------------------------------

/** What a step needs from a composition, checked against its agent-facing description. */
export interface StepRequirement {
  composition: string;
  /** The name a person knows it by, before any version is chosen. */
  title: string;
  /** Data the agent fills (declared names). */
  data: string[];
  actions: Array<{ name: string; carries?: string[]; sends?: string[]; consequential?: boolean }>;
}

/** An accepted action, as a task reads it: values it may use, never a private one. */
export interface TaskEvent {
  action: string;
  /** Carried, non-private values only. Private carried values are never given to a task. */
  values: Record<string, string>;
  payload: Record<string, string | number | boolean>;
}

/** What a task's simulated tool did, as recorded in the trace. */
export interface ToolRecord {
  name: string;
  input: Json;
  summary: string;
  ok: boolean;
}

/** The task's answer to an accepted action. The session applies it; nothing here bypasses the host. */
export interface Plan {
  tool?: ToolRecord;
  /** The next screen to show, from data the tool returned. Its state is chosen by the pipeline, never here. */
  next?: { step: string; data: Json };
  /** What the agent says once the next screen is shown, or straight away when there is none. */
  say?: { text: string; tone?: Tone };
  /** What the agent says when the next screen is refused. */
  refused?: (r: { stage: string; rule?: string }) => { text: string; tone?: Tone };
  /** A consequential action: what the simulated tool reports for its commitment. */
  commit?: { outcome: "succeeded" | "failed" | "unknown" | "pending" };
}

export interface ScriptedTask {
  id: string;
  title: string;
  summary: string;
  /**
   * The phrases that name this task. A request starts it only if it begins with one of them, on word boundaries,
   * optionally after "please". Nothing else in a request is read.
   */
  phrases: string[];
  start: string;
  steps: Record<string, StepRequirement>;
  /** Wording the generic Playground uses for this task. */
  wording: {
    /** The first thing the agent says when the task starts at its first step. */
    greeting: string;
    /** The kind of consequential action, in a person's words: "reservation". */
    commitment: string;
    /** The simulation tag shown with the composition. */
    simulated: string;
  };
  /** The data a step starts with, and what the agent says about it, when the task starts there. */
  entry(step: string, memory: Json, today: Date): { data: Json; say: string } | null;
  respond(e: TaskEvent, memory: Json, behaviour: ToolBehaviour): Plan;
  /** How a succeeded commitment reads: a title and lines, from what the task holds. */
  outcome(memory: Json): { title: string; lines: string[] };
  /** After a failed commitment: the step and data a new attempt shows (a new screen with a new key). */
  retry(memory: Json): { step: string; data: Json } | null;
  /** The data the journey's last screen of a step was shown with, to show it again after a state preview. */
  resume(step: string, state: string, memory: Json): Json;
}

// ---- Matching (decision J1) ----------------------------------------------------------------------------------

/** Lower-case words, punctuation removed: what a phrase is compared with. */
const normalise = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

export type GoalMatch = { ok: true; task: ScriptedTask; phrase: string; remainder: string } | { ok: false; reason: string };

/**
 * A request names a scripted task only if it begins with one of the task's declared phrases (after an optional
 * "please"), followed by the end of the request or a word boundary. The rest is returned unread. A request
 * that two tasks would both claim is refused as ambiguous.
 */
export function matchGoal(text: string, tasks: ScriptedTask[] = TASKS): GoalMatch {
  const list = tasks.map((t) => `“${t.title}”`).join(", ");
  const said = normalise(text);
  if (!said) return { ok: false, reason: `Say which task to run: ${list}. Or choose one to start.` };
  const body = said.startsWith("please ") ? said.slice(7) : said;
  const hits: Array<{ task: ScriptedTask; phrase: string }> = [];
  for (const task of tasks)
    for (const p of task.phrases) {
      const phrase = normalise(p);
      if (body === phrase || body.startsWith(`${phrase} `)) {
        hits.push({ task, phrase });
        break;
      }
    }
  if (hits.length > 1) return { ok: false, reason: `That request names more than one scripted task (${hits.map((h) => `“${h.task.title}”`).join(", ")}), so nothing was started. Choose one to start.` };
  const hit = hits[0];
  if (!hit) return { ok: false, reason: `I can only run scripted tasks (${list}). This request does not begin with one, so nothing was started. I do not interpret other requests.` };
  // The unread remainder, from the original text: the words after the phrase.
  const words = text.trim().split(/\s+/);
  const skip = (said.startsWith("please ") ? 1 : 0) + hit.phrase.split(" ").length;
  return { ok: true, task: hit.task, phrase: hit.phrase, remainder: words.slice(skip).join(" ").trim() };
}

/** The step a composition is used in, for launching the Playground from the Library on it. */
export function stepFor(task: ScriptedTask, composition: string): string | null {
  return Object.entries(task.steps).find(([, r]) => r.composition === composition)?.[0] ?? null;
}

/** The task that uses a composition, if any. */
export const taskFor = (composition: string, tasks: ScriptedTask[] = TASKS) => tasks.find((t) => stepFor(t, composition) !== null) ?? null;

// ---- Selection ------------------------------------------------------------------------------------------------

/** Why a description does not meet a step, in words; empty when it does. */
export function unmet(d: DiscoveredComposition, req: StepRequirement): string[] {
  const out: string[] = [];
  const data = new Set(d.data.map((x) => x.name));
  for (const n of req.data) if (!data.has(n)) out.push(`it declares no “${n}” data`);
  for (const a of req.actions) {
    const found = d.actions.find((x) => x.name === a.name);
    if (!found) {
      out.push(`it declares no “${a.name}” action`);
      continue;
    }
    for (const c of a.carries ?? []) if (!found.carriesInputs.includes(c)) out.push(`“${a.name}” does not carry “${c}”`);
    for (const k of a.sends ?? []) if (!found.sends.includes(k)) out.push(`“${a.name}” does not send “${k}”`);
    if (a.consequential && !found.consequential) out.push(`“${a.name}” is not declared consequential, so it would not be confirmed before it runs`);
  }
  return out;
}

export type Selection =
  | { ok: true; chosen: DiscoveredComposition; why: string[]; considered: number }
  | { ok: false; reason: string; considered: number; unsuitable: Array<{ reference: CompositionReference; unmet: string[] }> };

/**
 * Choose the exact version a step uses, from the agent catalog only. With a pinned reference (launched from the
 * Library on that version) only exactly that version may be used; otherwise the newest eligible version that
 * meets the step. When none does, the step cannot run, and nothing else is used in its place.
 */
export function selectFor(catalog: AgentCatalog, req: StepRequirement, title: string, pinned?: CompositionReference): Selection {
  const same = catalog.compositions.filter((d) => d.reference.composition === req.composition);
  const unsuitable = same.map((d) => ({ reference: d.reference, unmet: unmet(d, req) })).filter((u) => u.unmet.length > 0);
  const fits = same.filter((d) => unmet(d, req).length === 0).sort((a, b) => b.reference.version - a.reference.version);
  if (pinned) {
    const exact = fits.find((d) => d.reference.version === pinned.version && d.reference.definitionSha256 === pinned.definitionSha256);
    if (!exact) return { ok: false, reason: `${title} v${pinned.version}, the version this run was started on, cannot be used by agents now, or no longer meets the task. No other version is used in its place.`, considered: same.length, unsuitable };
    return { ok: true, chosen: exact, why: [`you started the Playground on ${title} v${pinned.version}`, ...meets(req)], considered: same.length };
  }
  const chosen = fits[0];
  if (!chosen) {
    const reason = same.length === 0 ? `${title} has no version agents can use now, so this step cannot run. No other composition is used in its place.` : `No version of ${title} that agents can use meets this step: ${unsuitable.map((u) => `v${u.reference.version}: ${u.unmet.join("; ")}`).join(". ")}.`;
    return { ok: false, reason, considered: same.length, unsuitable };
  }
  const why = [fits.length === 1 ? `the only version of ${title} agents can use that meets this step` : `the newest of ${fits.length} versions of ${title} agents can use that meet this step`, ...meets(req)];
  return { ok: true, chosen, why, considered: same.length };
}

function meets(req: StepRequirement): string[] {
  return req.actions.map((a) => `declares “${a.name}”${a.carries?.length ? `, carrying ${a.carries.join(", ")}` : ""}${a.sends?.length ? `, sending ${a.sends.join(", ")}` : ""}${a.consequential ? ", confirmed before it runs" : ""}`);
}

// ---- Simulated tool conditions ---------------------------------------------------------------------------------

/** How the simulated tools answer: set by the designer under Test conditions, deterministic. */
export type ToolBehaviour = "normal" | "unexpected-next" | "unacceptable-data" | "reservation-fails" | "reservation-unknown" | "reservation-pending";

/** Tool answers, then the consequential outcome: two groups under Test conditions. */
export const TOOL_ANSWERS: Array<{ id: ToolBehaviour; label: string; detail: string }> = [
  { id: "normal", label: "As expected", detail: "Each tool returns well-formed synthetic data." },
  { id: "unexpected-next", label: "The list instead of the choice", detail: "Choosing a hotel returns the results again, without the selection." },
  { id: "unacceptable-data", label: "Data the screen cannot accept", detail: "The next data breaks the composition's own data rules." },
];
export const OUTCOMES: Array<{ id: ToolBehaviour; label: string; detail: string }> = [
  { id: "normal", label: "Succeeds", detail: "The simulated outcome succeeds." },
  { id: "reservation-fails", label: "Fails", detail: "The simulated outcome fails; trying again is safe." },
  { id: "reservation-unknown", label: "Unknown", detail: "The simulated tool cannot say; the outcome waits to be reconciled." },
  { id: "reservation-pending", label: "Stays pending", detail: "No outcome yet; a second press is refused." },
];
/** Every behaviour, for code that needs the full list. */
export const BEHAVIOURS = [...TOOL_ANSWERS, ...OUTCOMES.filter((o) => o.id !== "normal")];

// ---- The hotel task: fixtures -----------------------------------------------------------------------------

export interface Hotel {
  id: string;
  name: string;
  area: string;
  price: number;
  rating: string;
}

/** Synthetic hotels by destination. Nothing here is real. */
export const FIXTURES: Record<string, { name: string; hotels: Hotel[]; note: string }> = {
  lisbon: {
    name: "Lisbon",
    note: "3 hotels",
    hotels: [
      { id: "h-101", name: "Casa do Rio", area: "Alfama", price: 142, rating: "8.9 / 10" },
      { id: "h-102", name: "Hotel Miradouro", area: "Graça", price: 188, rating: "9.2 / 10" },
      { id: "h-103", name: "Lumen Chiado", area: "Chiado", price: 231, rating: "9.0 / 10" },
    ],
  },
  porto: {
    name: "Porto",
    note: "2",
    hotels: [
      { id: "h-201", name: "Ribeira Azul", area: "Ribeira", price: 128, rating: "8.7 / 10" },
      { id: "h-202", name: "Casa da Torre", area: "Cedofeita", price: 156, rating: "9.1 / 10" },
    ],
  },
  sintra: { name: "Sintra", note: "1, refused by a rule", hotels: [{ id: "h-301", name: "Quinta da Serra", area: "Centro", price: 174, rating: "8.8 / 10" }] },
  faro: { name: "Faro", note: "none", hotels: [] },
};

export interface Query {
  destination: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export type ToolResult<T> = { ok: true; value: T; summary: string } | { ok: false; errors: string[]; summary: string };

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** search_hotels: reads destination, dates and guests only. */
export function searchHotels(q: Query): ToolResult<{ destination: string; nights: number; hotels: Hotel[] }> {
  const nights = Math.round((Date.parse(`${q.checkOut}T00:00:00Z`) - Date.parse(`${q.checkIn}T00:00:00Z`)) / DAY);
  if (!(nights > 0)) return { ok: false, errors: ["Check-out must be after check-in."], summary: "rejected the dates: check-out is not after check-in" };
  if (nights > 30) return { ok: false, errors: ["A stay can be at most 30 nights."], summary: "rejected the dates: more than 30 nights" };
  const f = FIXTURES[q.destination.trim().toLowerCase()];
  if (!f) {
    const known = Object.values(FIXTURES).map((x) => x.name).join(", ");
    return { ok: false, errors: [`There are no synthetic hotels for “${q.destination.trim()}”. Try ${known}.`], summary: `has no synthetic hotels for “${q.destination.trim()}”` };
  }
  return { ok: true, value: { destination: f.name, nights, hotels: structuredClone(f.hotels) }, summary: `returned ${f.hotels.length} synthetic ${f.hotels.length === 1 ? "hotel" : "hotels"} for ${f.name}, ${nights} ${nights === 1 ? "night" : "nights"}` };
}

/** What the reservation tool reports, by behaviour. "pending" means no outcome yet. */
export function reserveOutcome(behaviour: ToolBehaviour): "succeeded" | "failed" | "unknown" | "pending" {
  return behaviour === "reservation-fails" ? "failed" : behaviour === "reservation-unknown" ? "unknown" : behaviour === "reservation-pending" ? "pending" : "succeeded";
}

/** The data a hotel-results screen gets once a hotel is chosen: the choice, with its total. */
export function withSelection(results: Json, hotelId: string): Json | null {
  const h = (results.hotels as Hotel[]).find((x) => x.id === hotelId);
  if (!h) return null;
  return { ...results, selection: { id: h.id, name: h.name, total: h.price * results.nights } };
}

/** Data that breaks the hotel-results data rules (a stay of zero nights), for "Data the screen cannot accept". */
export function unacceptable(results: Json): Json {
  return { ...results, nights: 0 };
}

/**
 * The synthetic search a run started on Hotel results uses: three nights from the 10th of the month after next,
 * two guests, in Lisbon. Derived from the date given, so it never falls in the past, and is testable with a fixed one.
 */
export function defaultQuery(today: Date): Query {
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 2, 10));
  return { destination: "Lisbon", checkIn: iso(start), checkOut: iso(new Date(start.getTime() + 3 * DAY)), guests: 2 };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const range = (q: Query | undefined) => (q ? `${q.checkIn} to ${q.checkOut}` : "");

// ---- The hotel task: declaration ---------------------------------------------------------------------------

export const HOTEL_TASK: ScriptedTask = {
  id: "reserve-hotel",
  title: "Reserve a hotel",
  summary: "Search for a stay, compare the hotels found, choose one and confirm a simulated reservation.",
  phrases: ["reserve a hotel", "book a hotel"],
  start: "search",
  steps: {
    search: { composition: "hotel-search", title: "Hotel search", data: ["errors"], actions: [{ name: "search", carries: ["destination", "checkIn", "checkOut", "guests"] }] },
    results: {
      composition: "hotel-results",
      title: "Hotel results",
      data: ["destination", "nights", "hotels", "selection"],
      actions: [{ name: "choose", sends: ["hotelId"] }, { name: "back" }, { name: "new_search" }, { name: "search_again", carries: ["destination"] }, { name: "reserve", sends: ["hotelId"], consequential: true }],
    },
  },
  wording: { greeting: "Where and when would you like to stay? Type the details on the screen, then search.", commitment: "reservation", simulated: "Simulated · nothing is booked" },

  entry(step, memory, today) {
    if (step === "search") return { data: {}, say: this.wording.greeting };
    if (step !== "results") return null;
    const q = defaultQuery(today);
    const r = searchHotels(q);
    if (!r.ok) return null;
    memory.query = q;
    memory.results = r.value;
    return { data: r.value, say: `I searched ${q.destination} for ${range(q)}. Choose a hotel.` };
  },

  respond(e, memory, behaviour) {
    const results = memory.results as Json | undefined;
    switch (e.action) {
      case "search":
      case "search_again": {
        const q: Query = e.action === "search" ? { destination: e.values.destination ?? "", checkIn: e.values.checkIn ?? "", checkOut: e.values.checkOut ?? "", guests: Number(e.values.guests) } : { ...((memory.query as Query) ?? defaultQuery(new Date())), destination: e.values.destination ?? "" };
        const r = searchHotels(q);
        const tool: ToolRecord = { name: "search_hotels", input: { destination: q.destination, checkIn: q.checkIn, checkOut: q.checkOut, guests: q.guests }, summary: `search_hotels ${r.summary}.`, ok: r.ok };
        if (!r.ok) return { tool, ...(e.action === "search" ? { next: { step: "search", data: { errors: r.errors } } } : {}), say: { text: `I could not search with those details: ${r.errors.join(" ")}`, tone: "warn" } };
        memory.query = q;
        memory.results = r.value;
        memory.chosen = undefined;
        const n = r.value.hotels.length;
        return {
          tool,
          next: { step: "results", data: behaviour === "unacceptable-data" ? unacceptable(r.value) : r.value },
          say: { text: n === 0 ? `I found no hotels in ${r.value.destination}. Try another destination.` : `I found ${plural(n, "hotel", "hotels")} in ${r.value.destination} for ${plural(r.value.nights, "night", "nights")}. Choose one to see the confirmation.` },
          refused: ({ rule }) =>
            rule === "rule.review-offers-alternatives" && n === 1
              ? { text: `I found only one hotel in ${r.value.destination}, so there is nothing to compare. Try another destination.`, tone: "warn" }
              : { text: "I could not show the results: what I received did not fit the screen. Try another search.", tone: "warn" },
        };
      }
      case "choose": {
        const hotelId = String(e.payload.hotelId);
        if (!results) return { say: { text: "I have no results to choose from. Start a new search.", tone: "warn" } };
        const chosen = withSelection(results, hotelId);
        if (behaviour === "unexpected-next")
          return { tool: { name: "hold_choice", input: { hotelId }, summary: "hold_choice returned the results again, without the selection (simulated unexpected data).", ok: false }, next: { step: "results", data: results }, say: { text: "I could not confirm that choice. Please choose again.", tone: "warn" } };
        if (behaviour === "unacceptable-data")
          return { tool: { name: "hold_choice", input: { hotelId }, summary: "hold_choice returned a stay of zero nights (simulated unacceptable data).", ok: false }, next: { step: "results", data: unacceptable(results) }, refused: () => ({ text: "I could not confirm that choice: what I received did not fit the screen. Please choose again.", tone: "warn" }) };
        if (!chosen) return { say: { text: "That hotel is not in the results. Please choose again.", tone: "warn" } };
        memory.chosen = chosen;
        return { tool: { name: "hold_choice", input: { hotelId }, summary: `hold_choice returned the choice of ${chosen.selection.name}, with its total.`, ok: true }, next: { step: "results", data: chosen }, say: { text: `Check the details of ${chosen.selection.name}, then confirm or go back.` } };
      }
      case "back": {
        if (!results) return { say: { text: "Start a new search.", tone: "warn" } };
        return { next: { step: "results", data: results }, say: { text: `Here are the ${plural(results.hotels.length, "hotel", "hotels")} in ${results.destination} again. Choose one to see the confirmation.` } };
      }
      case "new_search":
        return { next: { step: "search", data: {} }, say: { text: "Start a new search." } };
      case "reserve": {
        const outcome = reserveOutcome(behaviour);
        return { tool: { name: "reserve_hotel", input: { hotelId: String(e.payload.hotelId) }, summary: outcome === "pending" ? "reserve_hotel has no outcome yet (simulated)." : `reserve_hotel reported ${outcome} (simulated; nothing was booked).`, ok: outcome === "succeeded" }, commit: { outcome } };
      }
      default:
        return { say: { text: "I have no scripted answer to that.", tone: "warn" } };
    }
  },

  outcome(memory) {
    const chosen = memory.chosen as Json | undefined;
    const q = memory.query as Query | undefined;
    return {
      title: "Reserved (simulated)",
      lines: [chosen ? `${chosen.selection.name} · ${range(q)} · $${chosen.selection.total}` : "The chosen hotel", "Nothing was booked or paid."],
    };
  },

  retry(memory) {
    return memory.chosen ? { step: "results", data: memory.chosen as Json } : null;
  },

  resume(step, state, memory) {
    if (step === "search") return {};
    return state === "confirm" && memory.chosen ? (memory.chosen as Json) : ((memory.results as Json) ?? {});
  },
};

export const TASKS: ScriptedTask[] = [HOTEL_TASK];
