/**
 * Reference task 1: Reserve a hotel (experimental, synthetic). Its contract, fixtures and scripted behaviour. The
 * generic session and Playground know nothing of hotels: everything hotel-specific is here.
 */
import type { Conditions, Plan, ScriptedTask, ToolRecord } from "./planning";

type Json = Record<string, any>;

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

/** What the reservation tool reports, by the outcome condition. "pending" means no outcome yet. */
export function reserveOutcome(outcome: string): "succeeded" | "failed" | "unknown" | "pending" {
  return outcome === "reservation-fails" ? "failed" : outcome === "reservation-unknown" ? "unknown" : outcome === "reservation-pending" ? "pending" : "succeeded";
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
const searchTool = (q: Query, r: ReturnType<typeof searchHotels>, synthetic = false): ToolRecord => ({
  name: "search_hotels",
  input: { destination: q.destination, checkIn: q.checkIn, checkOut: q.checkOut, guests: q.guests },
  ...(r.ok ? { output: { destination: r.value.destination, nights: r.value.nights, hotels: r.value.hotels.map((h) => h.id) } } : {}),
  summary: `search_hotels ${r.summary}${synthetic ? " (a synthetic prerequisite for a run started on the results)" : ""}.`,
  ok: r.ok,
});

export const HOTEL_TASK: ScriptedTask = {
  id: "reserve-hotel",
  version: 1,
  title: "Reserve a hotel",
  purpose: "Search for a stay, compare the hotels found, choose one and confirm a simulated reservation.",
  phrases: ["reserve a hotel", "book a hotel"],
  start: "search",
  steps: {
    search: { select: "fixed", composition: "hotel-search", title: "Hotel search", data: ["errors"], inputs: [{ name: "destination" }, { name: "checkIn" }, { name: "checkOut" }, { name: "guests" }], actions: [{ name: "search", carries: ["destination", "checkIn", "checkOut", "guests"] }] },
    results: {
      select: "fixed",
      composition: "hotel-results",
      title: "Hotel results",
      data: ["destination", "nights", "hotels", "selection"],
      actions: [{ name: "choose", sends: ["hotelId"] }, { name: "back" }, { name: "new_search" }, { name: "search_again", carries: ["destination"] }, { name: "reserve", sends: ["hotelId"], consequential: true }],
    },
  },
  preconditions: [{ id: "dates", text: "Check-out is after check-in, for at most 30 nights." }],
  tools: [
    { name: "search_hotels", purpose: "Find synthetic hotels for a destination and dates.", reads: ["destination", "checkIn", "checkOut", "guests"], returns: ["destination", "nights", "hotels"] },
    { name: "hold_choice", purpose: "Hold the chosen hotel and price the stay.", reads: ["hotelId"], returns: ["hotelId", "total"] },
    { name: "reserve_hotel", purpose: "Reserve the held hotel (simulated).", reads: ["hotelId", "idempotencyKey"], returns: ["hotelId", "status"] },
  ],
  conditions: [
    {
      id: "answers",
      label: "Tool answers",
      options: [
        { id: "normal", label: "As expected", detail: "Each tool returns well-formed synthetic data." },
        { id: "unexpected-next", label: "The list instead of the choice", detail: "Choosing a hotel returns the results again, without the selection." },
        { id: "unacceptable-data", label: "Data the screen cannot accept", detail: "The next data breaks the composition's own data rules." },
      ],
    },
    {
      id: "outcome",
      label: "Reservation outcome",
      options: [
        { id: "normal", label: "Succeeds", detail: "The simulated reservation succeeds." },
        { id: "reservation-fails", label: "Fails", detail: "The simulated reservation fails; trying again is safe." },
        { id: "reservation-unknown", label: "Unknown", detail: "The simulated tool cannot say; the outcome waits to be reconciled." },
        { id: "reservation-pending", label: "Stays pending", detail: "No outcome yet; a second press is refused." },
      ],
    },
  ],
  consequential: { action: "reserve", tool: "reserve_hotel", noun: "reservation" },
  recovery: { cancel: [], afterFailure: "new-confirmation" },
  completion: {
    entity: "hotel",
    requirements: [
      { id: "searched", kind: "tool", tool: "search_hotels", text: "A search was made in this run", informational: true },
      { id: "chosen", kind: "tool", tool: "hold_choice", entity: "hotelId", text: "A hotel was chosen and held" },
      { id: "confirmed", kind: "action", step: "results", action: "reserve", entity: "hotelId", text: "The reservation of that hotel was confirmed" },
      { id: "reserved", kind: "commitment", action: "reserve", tool: "reserve_hotel", entity: "hotelId", text: "The reservation of that hotel succeeded" },
    ],
  },
  wording: {
    greeting: "Where and when would you like to stay? Type the details on the screen, then search.",
    simulated: "Simulated · nothing is booked",
    fixtures: `Destinations (type one): ${Object.values(FIXTURES).map((f) => `${f.name} ${f.note}`).join(" · ")}`,
  },

  entry(step, memory, today) {
    if (step === "search") return { data: {}, say: this.wording.greeting };
    if (step !== "results") return null;
    const q = defaultQuery(today);
    const r = searchHotels(q);
    if (!r.ok) return null;
    memory.query = q;
    memory.results = r.value;
    return { data: r.value, say: `I searched ${q.destination} for ${range(q)}. Choose a hotel.`, prerequisites: [searchTool(q, r, true)] };
  },

  respond(e, memory, conditions: Conditions, today) {
    const answers = conditions.answers ?? "normal";
    const results = memory.results as Json | undefined;
    switch (e.action) {
      case "search":
      case "search_again": {
        const q: Query = e.action === "search" ? { destination: e.values.destination ?? "", checkIn: e.values.checkIn ?? "", checkOut: e.values.checkOut ?? "", guests: Number(e.values.guests) } : { ...((memory.query as Query) ?? defaultQuery(today)), destination: e.values.destination ?? "" };
        const r = searchHotels(q);
        const tool = searchTool(q, r);
        if (!r.ok) return { tool, ...(e.action === "search" ? { next: { step: "search", data: { errors: r.errors } } } : {}), say: { text: `I could not search with those details: ${r.errors.join(" ")}`, tone: "warn" } };
        memory.query = q;
        memory.results = r.value;
        memory.chosen = undefined;
        const n = r.value.hotels.length;
        return {
          tool,
          next: { step: "results", data: answers === "unacceptable-data" ? unacceptable(r.value) : r.value },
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
        if (answers === "unexpected-next")
          return { tool: { name: "hold_choice", input: { hotelId }, summary: "hold_choice returned the results again, without the selection (simulated unexpected data).", ok: false }, next: { step: "results", data: results }, say: { text: "I could not confirm that choice. Please choose again.", tone: "warn" } };
        if (answers === "unacceptable-data")
          return { tool: { name: "hold_choice", input: { hotelId }, summary: "hold_choice returned a stay of zero nights (simulated unacceptable data).", ok: false }, next: { step: "results", data: unacceptable(results) }, refused: () => ({ text: "I could not confirm that choice: what I received did not fit the screen. Please choose again.", tone: "warn" }) };
        if (!chosen) return { say: { text: "That hotel is not in the results. Please choose again.", tone: "warn" } };
        memory.chosen = chosen;
        return { tool: { name: "hold_choice", input: { hotelId }, output: { hotelId, total: chosen.selection.total }, summary: `hold_choice returned the choice of ${chosen.selection.name}, with its total.`, ok: true }, next: { step: "results", data: chosen }, say: { text: `Check the details of ${chosen.selection.name}, then confirm or go back.` } };
      }
      case "back": {
        if (!results) return { say: { text: "Start a new search.", tone: "warn" } };
        return { next: { step: "results", data: results }, say: { text: `Here are the ${plural(results.hotels.length, "hotel", "hotels")} in ${results.destination} again. Choose one to see the confirmation.` } };
      }
      case "new_search":
        return { next: { step: "search", data: {} }, say: { text: "Start a new search." } };
      case "reserve": {
        const outcome = reserveOutcome(conditions.outcome ?? "normal");
        const hotelId = String(e.payload.hotelId);
        return { tool: { name: "reserve_hotel", input: { hotelId }, ...(outcome === "succeeded" ? { output: { hotelId, status: "reserved" } } : {}), summary: outcome === "pending" ? "reserve_hotel has no outcome yet (simulated)." : `reserve_hotel reported ${outcome} (simulated; nothing was booked).`, ok: outcome === "succeeded" }, commit: { outcome } };
      }
      default:
        return { say: { text: "I have no scripted answer to that.", tone: "warn" } };
    }
  },

  outcome(memory) {
    const chosen = memory.chosen as Json | undefined;
    const q = memory.query as Query | undefined;
    return { title: "Reserved (simulated)", lines: [chosen ? `${chosen.selection.name} · ${range(q)} · $${chosen.selection.total}` : "The chosen hotel", "Nothing was booked or paid."] };
  },

  retry(memory) {
    return memory.chosen ? { step: "results", data: memory.chosen as Json } : null;
  },

  resume(step, state, memory) {
    if (step === "search") return {};
    return state === "confirm" && memory.chosen ? (memory.chosen as Json) : ((memory.results as Json) ?? {});
  },
};

export type { Plan };
