/**
 * A5 (docs/repositioning/d1-publication/functional/A5.md): an own project's Agents and "Try it as an agent would", in
 * plain functions. Nothing here decides anything: eligibility is `agentEligibility`'s answer, the description is
 * `describeComposition`'s, the data checks are the pipeline's (`validateInstanceInput`), a refusal is the governed host's,
 * and a pressed action is redacted by composer-core's `redactEvent` before anything is said about it. These functions only
 * give a designer the words for what those already said, and say where a reason is addressed when a project can address
 * it. They invent no eligibility, action, task or confirmation semantics.
 */
import { describeGuard, redactEvent, validateInstanceInput, type CompositionDefinition, type Guard } from "@dspack-studio/composer-core/compositions";
import { plainDataIssue, plainDataReason } from "./authoring";
import { missingValueSaid } from "./data-fields";
import type { DiscoveredComposition } from "./discovery";
import type { EligibilityReason } from "./eligibility";

type Json = Record<string, any>;

/** What the simulation says it is, at its head (PROJECT-AGENTS 3.3). */
export const SIMULATION_BANNER = "Agent simulation · on this device · nothing is sent.";
/** Step 2: who chooses (decision PG-3). */
export const YOU_CHOOSE = "In this simulation you choose. An agent would choose from these descriptions.";
/** No model chooses or fills anything here (P4 is not part of A5). */
export const NO_MODEL = "No model is involved: nothing chooses a composition or supplies its data for you.";
/** A consequential action pressed in the simulation (PROJECT-AGENTS 3.3). */
export const CONSEQUENTIAL = "An agent can’t commit this from a composition alone. A task decides it, after a confirmation step.";
/** What follows CONSEQUENTIAL in a project: there is no task, so nothing here could commit it (P3 is not part of A5). */
export const NO_TASK = "This project has no task, so nothing here can commit it.";
/** After every press. */
export const NOTHING_SENT = "Nothing was sent, and nothing ran.";
/** A button that sends no action. */
export const SENDS_NOTHING = "sends no action.";
/** A3's provenance is the designer's own note (decision R8). */
export const MADE_FROM_NOTE = "For you: agents are not told where it came from, and it authorizes nothing.";

/** "placesLeft" -> "places left"; "retry_rows" -> "retry rows". */
export function words(name: string): string {
  return name
    .replace(/[_.-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .trim();
}
const sentence = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const label = (name: string) => sentence(words(name));
/** "a", "a and b", "a, b and c". */
function listed(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

// ---- Where a reason is addressed ------------------------------------------------------------------------------------

export type ReasonPlace = "checks" | "design" | "examples";
export interface ReasonPath {
  /** The inspector tab where it is addressed, or null where nothing in the project changes it. */
  place: ReasonPlace | null;
  words: string;
}

const PRIVATE_VALUE = /asks for a private value/;

/**
 * Where a project addresses one eligibility reason, in the words a designer reads under it. A reason nothing in the
 * project can change (the browser cannot keep approvals; a screen that asks for a private value, R22) gets no path, and
 * says so: no fix is invented for something agents are not offered.
 */
export function reasonPath(reason: EligibilityReason, status: "draft" | "approved"): ReasonPath {
  switch (reason.kind) {
    case "status":
      return { place: "checks", words: "In Checks: run its checks, then approve it." };
    case "checks":
      return { place: "checks", words: status === "draft" ? "In Checks: run its checks again." : "In Checks: run its checks again under the current rules." };
    case "stale":
      return { place: "checks", words: "In Checks: run its checks in this tab." };
    case "withdrawn":
      return { place: "checks", words: "In Checks: restore its approval, if it should be used again." };
    case "protocol":
      return { place: "checks", words: "In Checks: approve it for this A2UI version." };
    case "intent":
      return { place: "examples", words: status === "draft" ? "In Examples: add an example that reaches that state." : "In a new draft: add an example that reaches that state. A finalized version is not changed." };
    case "promotion":
      // A6.3a corrections (F-6): while this project's block information can't be read (or this page's differs from what is
      // saved), nothing in the composition is the cause, and nothing it is said to have come from is known: no block hint.
      if (/block information/.test(reason.text)) return { place: null, words: "Nothing in this composition changes this. Reload the page to read this project’s block information again." };
      return { place: "design", words: status === "draft" ? "In Design: resolve what the block it came from left open." : "In a new draft: resolve what the block left open. A finalized version is not changed." };
    case "safety":
      // S4: the device-local simulation and an authority's agents said apart (R22). No masking advice: an authority does
      // not offer a screen that asks for a private value, masked or not, and no change in a project makes it do so.
      if (PRIVATE_VALUE.test(reason.text)) return { place: null, words: "Nothing in this project makes this version available to an authority’s agents. The authority does not offer compositions that request private values." };
      return { place: "design", words: status === "draft" ? "In Design: change the part it names." : "In a new draft: change the part it names. A finalized version is not changed." };
    case "authority":
      return { place: null, words: "Nothing in this project changes this: this browser cannot keep approvals safely." };
    default:
      // A kind this list does not name gets no invented path: the reason's own words stand alone.
      return { place: null, words: "" };
  }
}

/**
 * A card's purpose line, unless it only repeats the composition's name (a converted screen's name is often its prompt):
 * the same words, ignoring case, punctuation and a leading article. Null when there is nothing more to say.
 */
export function purposeBeyond(title: string, purpose: string | undefined | null): string | null {
  if (!purpose || !purpose.trim()) return null;
  const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/^\s*(a|an|the)\s+/, "").replace(/\s+/g, " ").trim();
  return plain(purpose) === plain(title) ? null : purpose;
}

const PLACE_LABEL: Record<ReasonPlace, string> = { checks: "Open its Checks", design: "Open its design", examples: "Open its Examples" };

/** A "Not yet" card's one way forward: the place of its first reason that has one; null when none has. */
export function cardPath(reasons: readonly EligibilityReason[], status: "draft" | "approved"): { place: ReasonPlace; label: string } | null {
  for (const r of reasons) {
    const p = reasonPath(r, status);
    if (p.place) return { place: p.place, label: PLACE_LABEL[p.place] };
  }
  return null;
}

// ---- What an agent finds -------------------------------------------------------------------------------------------

// A5 corrections (A5.md section 13).
/**
 * S3: a consequential action, as step 1 describes it. What an agent receives is only that the action is consequential;
 * nothing says a confirmation is asked or that the composition commits anything (PROJECT-AGENTS 3.3).
 */
export const CONSEQUENTIAL_DESCRIBED = "Consequential: an agent cannot commit this from a composition alone.";
/**
 * S6: a parameter is set by the composition. Discovery's description lists it with the data (declarationsOf), and a
 * resolution refuses it as data and uses its declared default (D8): said here, the description itself is left as it is.
 */
export const PARAMETERS_SET = "set by the composition, not supplied by an agent: its declared default is used";
export const PARAMETERS_IN_DATA = "The machine-readable description below lists these with the data. Supplying one as data is refused, and its declared default is used.";
/** S6: step 3's form is drawn from the whole definition; an agent receives only step 1's description. */
export const FORM_KNOWS_MORE = "This form uses your full composition definition, including item fields and value limits. An agent currently receives a more limited description, shown in step 1.";
export const EXAMPLES_ARE_YOURS = "It starts from your composition’s own examples: they are yours, for trying it here, and not part of what an agent receives.";
/** S2: an operational failure, said apart from an authoritative refusal or withdrawal. */
export const NOT_A_WITHDRAWAL = "This is not a withdrawal or a refusal: whether agents can use it is unknown until it is checked again.";
export const UNREADABLE_CHECKING = "Couldn’t check it just now: this device’s approvals could not be read, so nothing is drawn from it.";
export const UNREADABLE_SHOWING = "Couldn’t show it just now: something on this device could not be read while it was being shown, so nothing is drawn from it.";
/** B2: a showing set aside because the workspace was revised while it ran. */
export const SET_ASIDE = "This device’s approvals or compositions changed while it was being shown, so that result was set aside. Show it again to draw it as things are now.";
/** D4: a press on a surface that shows data from before the designer's change. */
export const PRESSED_ON_EARLIER = "This was pressed on the surface drawn with the earlier data, not the data in the form now.";

export interface AgentFacing {
  title: string;
  purpose: string;
  version: number;
  data: Array<{ name: string; label: string; kind: string; required: boolean; description?: string }>;
  inputs: Array<{ name: string; label: string; kind: string; required: boolean; private: boolean }>;
  actions: Array<{ name: string; label: string; sends: string[]; carries: string[]; from: string[]; consequential: boolean }>;
  states: Array<{ id: string; label: string; purpose: string; when: string }>;
  /** A5 corrections (S6): the composition's parameters, said apart from the data an agent supplies. */
  parameters?: Array<{ name: string; label: string; kind: string }>;
}

/** The value language's types, as A4 names them (data-fields.ts KIND_LABEL); a list's item fields are not described. */
const TYPE_WORDS: Record<string, string> = { string: "Text", integer: "Number", boolean: "True or false", array: "List of items", enum: "One of a set of choices", object: "Group of values" };
const INPUT_WORDS: Record<string, string> = { text: "Text", date: "Date", integer: "Number" };

/** describeGuard's form ("'plan' is present") in words: "When “plan” is given". */
function whenWords(shownWhen: string): string {
  if (shownWhen === "always") return "Always";
  return `When ${shownWhen
    .replace(/'([^']+)' is present/g, (_, p) => `“${p}” is given`)
    .replace(/'([^']+)' is empty/g, (_, p) => `“${p}” is empty`)
    .replace(/'([^']+)' has at least (\d+) items/g, (_, p, n) => `“${p}” has at least ${n} ${n === "1" ? "item" : "items"}`)}`;
}

/**
 * The agent-facing description of an exact version, in a designer's words: exactly what `describeComposition` gives an
 * agent, and nothing more. Its synthetic examples, when the description carries them, are not part of what is said.
 */
export function describedInWords(d: DiscoveredComposition, parameters: readonly string[] = []): AgentFacing {
  // S6: the definition's parameters (named by the caller, from the definition) are said apart; discovery lists them with
  // the data, and the machine-readable description is shown as it is.
  const isParameter = (name: string) => parameters.includes(name);
  return {
    title: d.title,
    purpose: d.purpose,
    version: d.reference.version,
    data: d.data.filter((f) => !isParameter(f.name)).map((f) => ({ name: f.name, label: label(f.name), kind: TYPE_WORDS[f.type] ?? "Value", required: f.required, ...(f.description ? { description: f.description } : {}) })),
    parameters: d.data.filter((f) => isParameter(f.name)).map((f) => ({ name: f.name, label: label(f.name), kind: TYPE_WORDS[f.type] ?? "Value" })),
    inputs: d.inputs.map((i) => ({ name: i.name, label: label(i.name), kind: INPUT_WORDS[i.kind] ?? sentence(i.kind), required: i.required, private: i.private })),
    actions: d.actions.map((a) => ({ name: a.name, label: label(a.name), sends: [...a.sends], carries: [...a.carriesInputs], from: [...a.sentFrom], consequential: a.consequential })),
    states: d.states.map((s) => ({ id: s.id, label: s.title ?? label(s.id), purpose: s.purpose, when: whenWords(s.shownWhen) })),
  };
}

/** The guard of a state, in the same words (for a definition rather than a description). */
export const guardWords = (g: Guard) => whenWords(describeGuard(g));

// ---- Filling it ------------------------------------------------------------------------------------------------------

/**
 * Step 3's choices: every example of the composition (decision PG-4), as copies, so filling never changes the definition.
 * One expected to be refused is offered too, named as such: shown, it is refused by the governed host for real.
 */
export function examplesOffered(c: CompositionDefinition): Array<{ id: string; label: string; data: Json; state?: string; expect: "ok" | "refused" }> {
  return c.scenarios.map((s) => ({
    id: s.id,
    label: `${s.title ?? label(s.id)}${s.expect === "refused" ? " (expected to be refused)" : ""}`,
    data: structuredClone(s.data) as Json,
    ...(s.state ? { state: s.state } : {}),
    expect: s.expect,
  }));
}

/** What the composition's own data checks say about data, in the words the example editor uses. */
export function fillIssues(c: CompositionDefinition, data: Json): string[] {
  return validateInstanceInput(c, {}, data).map(plainDataIssue);
}

// ---- Showing it ------------------------------------------------------------------------------------------------------

export interface RefusalInput {
  code: "unknown" | "altered" | "ineligible" | "refused";
  reason: string;
  stage?: string;
  rule?: string;
  reasons?: EligibilityReason[];
}

const NO_SUBSTITUTE = "No other version is used in its place.";

/**
 * A resolution that did not draw, in the Library's own words (library.tsx Canvas): data that does not fit, a text that
 * needs a value the data does not give (A4 S2), a state the data does not fit, an undeclared action, a design rule. A
 * reference that is no longer usable says why, from eligibility's own reasons, and that nothing replaces it.
 */
export function refusalSaid(c: CompositionDefinition, input: { data: Json; state?: string }, r: RefusalInput, ruleLead: (rule: string | undefined) => string | null): { title: string; lines: string[] } {
  if (r.code === "ineligible") return { title: `Refused: ${c.name} v${c.version} is no longer usable by agents on this device`, lines: [...(r.reasons ?? []).map((x) => x.text), NO_SUBSTITUTE] };
  if (r.code === "unknown" || r.code === "altered") return { title: `Refused: ${sentence(r.reason.replace(/; no other version is used in its place$/, ""))}`, lines: [NO_SUBSTITUTE] };
  if (r.stage === "data") return { title: "Not shown: this data does not fit the composition", lines: plainDataReason(r.reason) };
  if (r.stage === "expand") {
    const missing = missingValueSaid(c, input, r.reason);
    if (missing) return { title: "Not shown: this text needs a value the example does not give", lines: [`${missing.why}. This data gives none.`] };
  }
  if (r.stage === "state") return { title: "Not shown: this data does not fit that state", lines: [r.reason] };
  if (r.stage === "attach") return { title: "Not shown: a button sends an action that is not declared", lines: [r.reason] };
  return { title: "Not shown: it breaks a design rule", lines: [ruleLead(r.rule) ?? r.reason] };
}

/**
 * What a pressed action would send, said after composer-core's redaction: a private value is replaced before anything is
 * said, and is named as private. Nothing is dispatched: this only describes the event the renderer raised.
 */
export function wouldSend(c: CompositionDefinition, event: { name: string; surfaceId: string; sourceComponentId: string; context: Json }, pressed: string | null): { name: string; words: string; context: Json; consequential: boolean } {
  const redacted = redactEvent(event, c);
  const declared = c.actions.find((a) => a.name === event.name);
  const sensitive = new Set(c.inputs.filter((i) => i.sensitive).map((i) => i.name));
  const parts = Object.keys(redacted.context ?? {}).map((k) => (sensitive.has(k) ? `${words(k)} (private, not shown)` : words(k)));
  const who = pressed ? `Pressing “${pressed}”` : "Pressing it";
  const what = parts.length ? ` with ${listed(parts)}.` : ", with nothing else.";
  return { name: event.name, words: `${who} would send “${event.name}”${what}`, context: redacted.context ?? {}, consequential: !!declared?.consequential };
}

/** Where the composition came from (A3), as the designer's note. */
export function madeFromWords(screen: string, day: string): string {
  return `Made from your screen “${screen}” on ${day}, on this device.`;
}
