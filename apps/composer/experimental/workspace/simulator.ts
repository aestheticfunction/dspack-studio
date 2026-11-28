/**
 * The Playground's deterministic simulated agent (experimental, local and synthetic).
 *
 * It is not a model and it interprets no free language. It runs explicit scripted tasks: a request either names
 * one by its words, or it is refused as unsupported, with the tasks it can run. Each task step names the
 * composition it needs and what that composition must declare for the step to work (data, actions and what they
 * carry). The agent chooses an exact version only from what discovery gives an agent (agentCatalog: eligible
 * versions, never the excluded ones or their reasons), and when nothing there fits it says so; it never takes the
 * first composition available instead.
 *
 * Its tools are synthetic fixtures. They never execute anything, never reach the network, and never see a
 * private value they do not need: the search tool reads destination, dates and guests only.
 */
import type { AgentCatalog, CompositionReference, DiscoveredComposition } from "./discovery";

type Json = Record<string, any>;

// ---- Tasks ----------------------------------------------------------------------------------------------------

/** What a step needs from a composition, checked against its agent-facing description. */
export interface StepRequirement {
  composition: string;
  /** Data the agent fills (declared names). */
  data: string[];
  actions: Array<{ name: string; carries?: string[]; sends?: string[]; consequential?: boolean }>;
}

export interface ScriptedTask {
  id: string;
  title: string;
  summary: string;
  /** Words that name this task. Matching is literal: no other request is interpreted. */
  keywords: string[];
  start: string;
  steps: Record<string, StepRequirement>;
}

export const HOTEL_TASK: ScriptedTask = {
  id: "reserve-hotel",
  title: "Reserve a hotel",
  summary: "Search for a stay, compare the hotels found, choose one and confirm a simulated reservation.",
  keywords: ["hotel", "hotels", "stay", "room", "reservation", "reserve"],
  start: "search",
  steps: {
    search: { composition: "hotel-search", data: ["errors"], actions: [{ name: "search", carries: ["destination", "checkIn", "checkOut", "guests"] }] },
    results: {
      composition: "hotel-results",
      data: ["destination", "nights", "hotels", "selection"],
      actions: [{ name: "choose", sends: ["hotelId"] }, { name: "back" }, { name: "new_search" }, { name: "search_again", carries: ["destination"] }, { name: "reserve", sends: ["hotelId"], consequential: true }],
    },
  },
};

export const TASKS: ScriptedTask[] = [HOTEL_TASK];

export type GoalMatch = { ok: true; task: ScriptedTask; matched: string } | { ok: false; reason: string };

/** A request names a scripted task by one of its words, or it is unsupported. Nothing else is inferred. */
export function matchGoal(text: string, tasks: ScriptedTask[] = TASKS): GoalMatch {
  const words: string[] = text.toLowerCase().match(/[a-z]+/g) ?? [];
  for (const task of tasks) {
    const hit = task.keywords.find((k) => words.includes(k));
    if (hit) return { ok: true, task, matched: hit };
  }
  const list = tasks.map((t) => `“${t.title}”`).join(", ");
  return { ok: false, reason: text.trim() ? `I can only run scripted tasks (${list}), and nothing in this request names one. I do not interpret other requests.` : `Say which task to run: ${list}.` };
}

/** The step a composition is used in, for launching the Playground from the Library on it. */
export function stepFor(task: ScriptedTask, composition: string): string | null {
  return Object.entries(task.steps).find(([, r]) => r.composition === composition)?.[0] ?? null;
}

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
    if (!exact) return { ok: false, reason: `${title} v${pinned.version}, the version this session was started on, is not eligible for agents now, or no longer meets the task. No other version is used in its place.`, considered: same.length, unsuitable };
    return { ok: true, chosen: exact, why: [`you started the Playground on ${title} v${pinned.version}`, ...meets(req)], considered: same.length };
  }
  const chosen = fits[0];
  if (!chosen) {
    const reason = same.length === 0 ? `No eligible ${title} version is available to agents now, so this step cannot run. No other composition is used in its place.` : `No eligible ${title} version meets this step: ${unsuitable.map((u) => `v${u.reference.version}: ${u.unmet.join("; ")}`).join(". ")}.`;
    return { ok: false, reason, considered: same.length, unsuitable };
  }
  const why = [fits.length === 1 ? `the only eligible ${title} version that meets this step` : `the newest of ${fits.length} eligible ${title} versions that meet this step`, ...meets(req)];
  return { ok: true, chosen, why, considered: same.length };
}

function meets(req: StepRequirement): string[] {
  return req.actions.map((a) => `declares “${a.name}”${a.carries?.length ? `, carrying ${a.carries.join(", ")}` : ""}${a.sends?.length ? `, sending ${a.sends.join(", ")}` : ""}${a.consequential ? ", confirmed before it runs" : ""}`);
}

// ---- Synthetic tools ----------------------------------------------------------------------------------------

/** How the simulated tools answer: set by the designer, deterministic. */
export type ToolBehaviour = "normal" | "unexpected-next" | "unacceptable-data" | "reservation-fails" | "reservation-unknown" | "reservation-pending";

export const BEHAVIOURS: Array<{ id: ToolBehaviour; label: string; detail: string }> = [
  { id: "normal", label: "Answers as expected", detail: "Each tool returns well-formed synthetic data, and a reservation succeeds." },
  { id: "unexpected-next", label: "Returns the list instead of the choice", detail: "Choosing a hotel returns the results again, without the selection." },
  { id: "unacceptable-data", label: "Returns data the screen cannot accept", detail: "The next data breaks the composition's own data rules." },
  { id: "reservation-fails", label: "Reservation fails", detail: "The simulated reservation reports a failure; trying again is safe." },
  { id: "reservation-unknown", label: "Reservation outcome unknown", detail: "The simulated tool cannot say whether it succeeded; reconcile it by its key." },
  { id: "reservation-pending", label: "Reservation stays pending", detail: "No outcome yet: the screen stays, and a second press is refused." },
];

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
    note: "three hotels",
    hotels: [
      { id: "h-101", name: "Casa do Rio", area: "Alfama", price: 142, rating: "8.9 / 10" },
      { id: "h-102", name: "Hotel Miradouro", area: "Graça", price: 188, rating: "9.2 / 10" },
      { id: "h-103", name: "Lumen Chiado", area: "Chiado", price: 231, rating: "9.0 / 10" },
    ],
  },
  porto: {
    name: "Porto",
    note: "two hotels",
    hotels: [
      { id: "h-201", name: "Ribeira Azul", area: "Ribeira", price: 128, rating: "8.7 / 10" },
      { id: "h-202", name: "Casa da Torre", area: "Cedofeita", price: 156, rating: "9.1 / 10" },
    ],
  },
  sintra: { name: "Sintra", note: "one hotel: a review needs two to compare, so the rule refuses it", hotels: [{ id: "h-301", name: "Quinta da Serra", area: "Centro", price: 174, rating: "8.8 / 10" }] },
  faro: { name: "Faro", note: "no hotels", hotels: [] },
};

export interface Query {
  destination: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export type ToolResult<T> = { ok: true; value: T; summary: string } | { ok: false; errors: string[]; summary: string };

const DAY = 86_400_000;

/** search_hotels: reads destination, dates and guests only. */
export function searchHotels(q: Query): ToolResult<{ destination: string; nights: number; hotels: Hotel[] }> {
  const nights = Math.round((Date.parse(`${q.checkOut}T00:00:00Z`) - Date.parse(`${q.checkIn}T00:00:00Z`)) / DAY);
  if (!(nights > 0)) return { ok: false, errors: ["Check-out must be after check-in."], summary: "rejected the dates: check-out is not after check-in" };
  if (nights > 30) return { ok: false, errors: ["A stay can be at most 30 nights."], summary: "rejected the dates: more than 30 nights" };
  const f = FIXTURES[q.destination.trim().toLowerCase()];
  if (!f) {
    const known = Object.values(FIXTURES).map((x) => x.name).join(", ");
    return { ok: false, errors: [`No synthetic hotels are listed for “${q.destination.trim()}”. Try ${known}.`], summary: `has no synthetic hotels for “${q.destination.trim()}”` };
  }
  return { ok: true, value: { destination: f.name, nights, hotels: structuredClone(f.hotels) }, summary: `returned ${f.hotels.length} synthetic ${f.hotels.length === 1 ? "hotel" : "hotels"} for ${f.name}, ${nights} ${nights === 1 ? "night" : "nights"}` };
}

/** What the reservation tool reports for a key, by behaviour. "pending" means no outcome yet. */
export function reserveOutcome(behaviour: ToolBehaviour): "succeeded" | "failed" | "unknown" | "pending" {
  return behaviour === "reservation-fails" ? "failed" : behaviour === "reservation-unknown" ? "unknown" : behaviour === "reservation-pending" ? "pending" : "succeeded";
}

/** The data a hotel-results screen gets once a hotel is chosen: the choice, with its total. */
export function withSelection(results: Json, hotelId: string): Json | null {
  const h = (results.hotels as Hotel[]).find((x) => x.id === hotelId);
  if (!h) return null;
  return { ...results, selection: { id: h.id, name: h.name, total: h.price * results.nights } };
}

/** Data that breaks the hotel-results data rules (a stay of zero nights), for the "unacceptable data" behaviour. */
export function unacceptable(results: Json): Json {
  return { ...results, nights: 0 };
}

/** The default query a session started directly on Hotel results uses. */
export const DEFAULT_QUERY: Query = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: 2 };
