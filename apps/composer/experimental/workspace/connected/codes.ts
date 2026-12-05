/**
 * The authority's codes in a designer's words (D1.1b; PUBLICATION.md §3, "Codes and their sentences").
 *
 * Matched exactly, never by pattern. A code with several possible causes is worded so as not to assert one
 * (`forbidden` has at least eight; `authority-unavailable` at least three). An unknown code gets the generic sentence;
 * the raw code is shown only under "Technical details", and nothing the page sent is ever repeated back.
 *
 * Pure: no imports, so the runner's tests can hold it against the authority's own closed sets (AC16).
 */

export interface CodeContext {
  /** The composition's name, as the Library shows it ("Hotel results"). */
  name?: string;
  /** The version the action was about. */
  version?: number;
  /** The number a conflicting version would be sent as instead. */
  next?: number;
  /** The A2UI version the action was for. */
  protocol?: string;
  /** The signed-in person's roles in this project, as the runner last reported them. */
  roles?: readonly string[];
}

/** The runner's own refusals (apps/composer-runner/src/server.ts, RUNNER_CODES). */
export const RUNNER_CODES = ["runner-forbidden", "runner-not-found", "runner-invalid", "runner-session-changed", "runner-unavailable", "runner-refused"] as const;

/** For a code Composer has no sentence for. Never names a cause; never repeats what was sent. */
export const GENERIC = "The authority refused, with a reason Composer doesn’t recognize.";

const ROLE_WORDS: Record<string, string> = { viewer: "viewer", author: "author", approver: "approver", publisher: "publisher" };
/** "author", "author and approver", "viewer, author and publisher", in that order whatever order they came in; "none reported" for none. */
export function rolesText(roles: readonly string[] | undefined): string {
  const order = Object.keys(ROLE_WORDS);
  const rank = (r: string) => (order.includes(r) ? order.indexOf(r) : order.length);
  const named = [...(roles ?? [])].sort((a, b) => rank(a) - rank(b)).map((r) => ROLE_WORDS[r] ?? r);
  if (named.length === 0) return "none reported";
  return named.length === 1 ? named[0]! : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
}

const v = (c: CodeContext, fallback = "this version") => (c.version !== undefined ? `v${c.version}` : fallback);
const checksAgain = (c: CodeContext) => `The authority’s checks for ${c.protocol ? `A2UI ${c.protocol}` : "this A2UI version"} haven’t run in this session, or are out of date. Run them again.`;
const cantAccept = () => "The authority can’t accept this definition.";
const refusedVersion = () => "The authority refused this version.";
const unreadable = () => "The authority couldn’t read this request. Nothing was changed by it.";
/** Codes only an agent's session, tool or settlement route returns: the page never sends those requests. */
const notFromHere = () => "The authority refused, with a reason that belongs to an agent’s session, not to this page.";

/**
 * The refusal codes the admin routes can return to the page, and the runner's own. Every code in the authority's closed
 * set (apps/authority/src/refusals.ts) has an entry; a test holds the two together.
 */
export const REFUSAL_SENTENCES: Readonly<Record<string, (c: CodeContext) => string>> = Object.freeze({
  // Request
  "invalid-request": unreadable,
  "too-large": unreadable,
  "unsupported-media-type": unreadable,
  "unsupported-version": unreadable,
  // Principal: several causes each, so none is asserted.
  unauthenticated: () => "The authority didn’t accept the signed-in test person. Reload the page; if it persists, reset the demonstration.",
  forbidden: (c) => `The authority refused this. Your roles here, as last reported: ${rolesText(c.roles)}. That report can lag.`,
  "authority-unavailable": () => "The authority is not accepting this right now.",
  // Definition
  unknown: (c) => `The authority has no ${v(c)} of ${c.name ?? "this composition"} in this project.`,
  altered: refusedVersion,
  "version-conflict": (c) => `A different ${v(c)} is already stored in this project.${c.next !== undefined ? ` Send yours as v${c.next}.` : ""}`,
  "not-final": () => "Only a final version can be sent.",
  "unsupported-contract": cantAccept,
  "invalid-definition": cantAccept,
  // Lifecycle
  conflict: () => "Something else in the project changed. Composer read it again; try once more.",
  "not-validated": checksAgain,
  "stale-validation": checksAgain,
  withdrawn: () => "Its approval is withdrawn.",
  "not-withdrawn": () => "Its approval isn’t withdrawn now, so there is nothing to restore. Composer read it again.",
  "needs-recheck": () => "Rules changed since approval. Check and approve again.",
  unsafe: refusedVersion,
  ineligible: () => "Not available to this group now.",
  // An agent's session, surface, tool and settlement codes (S2b): never the answer to anything this page sends.
  "not-published": notFromHere,
  expired: notFromHere,
  "mixed-version": notFromHere,
  "outcome-pending": notFromHere,
  "private-input-unsupported": () => "It asks for a private value. Agents can’t be offered screens that do.",
  "no-adapter": notFromHere,
  capacity: notFromHere,
  data: notFromHere,
  state: notFromHere,
  expand: notFromHere,
  lint: notFromHere,
  emit: notFromHere,
  attach: notFromHere,
  layout: notFromHere,
  gates: notFromHere,
  stale: notFromHere,
  duplicate: notFromHere,
  locked: notFromHere,
  "needs-confirmation": notFromHere,
  unauthorized: notFromHere,
  "payload-mismatch": notFromHere,
  "invalid-input": notFromHere,
  unrecorded: notFromHere,
  "wrong-version": notFromHere,
  malformed: notFromHere,
  "unknown-key": notFromHere,
  "invalid-outcome": notFromHere,
  // The local runner's own (it refused before anything reached the authority, or refused to pass an answer on).
  "runner-forbidden": () => "The local runner refused this page’s request. Open the product from the demonstration harness.",
  "runner-not-found": () => "The local runner doesn’t pass this request on. Nothing reached the authority.",
  "runner-invalid": () => "The local runner couldn’t read this request. Nothing reached the authority.",
  "runner-session-changed": () => "The demonstration was reset, or the test person changed, since this page loaded. Nothing was sent. Reload to continue.",
  "runner-unavailable": () => "The local test authority is being seeded. Try again in a moment.",
  "runner-refused": () => "The local runner refused to pass on the authority’s answer.",
});

/** A refusal's sentence: the closed set's, or the generic one. */
export function refusalSentence(code: string, c: CodeContext = {}): string {
  const f = Object.hasOwn(REFUSAL_SENTENCES, code) ? REFUSAL_SENTENCES[code] : undefined;
  return f ? f(c) : GENERIC;
}

/** Whether Composer has a sentence of its own for a refusal code (an unknown code shows the raw code in Technical details). */
export const knownRefusal = (code: string) => Object.hasOwn(REFUSAL_SENTENCES, code);

/** What a test key may do, as its scopes say (the runner reports the scopes; these are their words). */
export const KEY_WORDS: Readonly<Record<"full" | "find-only", string>> = Object.freeze({ full: "may find, start and act", "find-only": "may only find" });

// ---- What an agent's key was told (agent discovery and check_task, asked by the runner) -----------------------

export interface StepContext {
  /** The step's own title ("Choose a hotel"). */
  title: string;
  /** The composition the step names, when it names one, by its Library name. */
  composition?: string;
  protocol: string;
}

/** A task step's code (composer-core discovery: `none`, `ambiguous`, `private-input-unsupported`). */
export const STEP_SENTENCES: Readonly<Record<string, (s: StepContext) => string>> = Object.freeze({
  none: (s) => (s.composition ? `Missing a screen: no version of ${s.composition} is offered to this group in A2UI ${s.protocol}.` : `Missing a screen: nothing offered to this group in A2UI ${s.protocol} can fill “${s.title}”.`),
  ambiguous: (s) => `Two compositions could fill the “${s.title}” step for this group; a task needs exactly one.`,
  "private-input-unsupported": (s) => `${s.composition ?? `The screen for “${s.title}”`} asks for a private value in every version offered here. Agents can’t be offered screens that do.`,
});

export function stepSentence(code: string, s: StepContext): string {
  const f = Object.hasOwn(STEP_SENTENCES, code) ? STEP_SENTENCES[code] : undefined;
  return f ? f(s) : GENERIC;
}

export interface TaskContext {
  /** The composition and version whose confirmation step the answer is about, when the answer names one. */
  name?: string;
  version?: number;
}

/**
 * Why a task whose screens are in place is not eligible to run, for the key that asked (discovery.ts `readiness`, in
 * its order: confirmation contract, then the key's scopes, then a rules change under way).
 */
export const TASK_SENTENCES: Readonly<Record<string, (t: TaskContext) => string>> = Object.freeze({
  "no-confirmation-contract": (t) => `The confirmation step of ${t.name ?? "the screen that commits"}${t.version !== undefined ? ` v${t.version}` : ""} is not on engineering’s reviewed list.`,
  forbidden: () => "This key may not start or act on this task.",
  "authority-unavailable": () => "The authority is not accepting this right now.",
});

export function taskSentence(code: string, t: TaskContext = {}): string {
  const f = Object.hasOwn(TASK_SENTENCES, code) ? TASK_SENTENCES[code] : undefined;
  return f ? f(t) : GENERIC;
}

/** The confirmation-step answer, as the authority gave it to the key that asked (never Composer's own judgement). */
export const CONFIRMATION_SENTENCES: Readonly<Record<string, (t: TaskContext) => string>> = Object.freeze({
  reviewed: (t) => `Confirmation step reviewed by engineering for ${t.version !== undefined ? `v${t.version}` : "the version selected"}`,
  missing: (t) => `Confirmation step not reviewed for ${t.version !== undefined ? `v${t.version}` : "the version selected"}`,
  unresolved: () => "Missing a screen: no version is selected for the step that commits.",
});

export function confirmationSentence(state: string, t: TaskContext = {}): string {
  const f = Object.hasOwn(CONFIRMATION_SENTENCES, state) ? CONFIRMATION_SENTENCES[state] : undefined;
  return f ? f(t) : GENERIC;
}
