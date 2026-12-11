/**
 * V5: journeys in Build, the rules a designer sees, as data (docs/repositioning/d1-publication/v5/V5.0.md). Nothing
 * here renders or stores: the workspace (workspace.tsx) reads these, and the flows themselves are saved through the
 * project's one flow funnel (`saveFlows`), so the default build's Flows page keeps working on the same data.
 *
 * - D2: what moves a step on is read from the screen's own emitted messages, one row per action name, labelled with
 *   the words of every control that sends it; controls that send nothing are named as unable to move on; a name the
 *   screen no longer sends is kept and shown until someone removes it.
 * - The V5 review, condition V3: only a control the design system draws can be pressed. One drawn as a wireframe is a
 *   disabled sketch, so it is never a row; it is named as drawn as a wireframe, and a name ticked earlier is kept.
 * - D3: there is no end marker to set. The last step in order is the end; an existing `terminal` is honoured.
 * - D5: waiting, removed and refused steps; unique new names; existing duplicates told apart, never renamed.
 */
import type { Flow, FlowStep } from "@dspack-studio/composer-core";
import { mintStepId } from "../../../app/flows";
import type { Screen, Screens } from "./screens";

/* ------------------------------------------------ steps ------------------------------------------------ */

export type StepState = "ready" | "waiting" | "removed" | "refused";

/**
 * Waiting: no screen yet (lint `pending-step`). Removed: its screen is gone (lint `dangling-surface`). Refused: the
 * screen exists and the design system refuses it now. Ready otherwise.
 */
export function stepState(step: FlowStep, screens: ReadonlySet<string>, refused: (id: string) => boolean): StepState {
  if (step.surfaceId === "") return "waiting";
  if (!screens.has(step.surfaceId)) return "removed";
  return refused(step.surfaceId) ? "refused" : "ready";
}

/** A step's title, shown only where it differs from its screen's name (the Title field's placeholder says so). */
export function titleShown(step: FlowStep, screenName: string | null): string {
  if (screenName !== null && step.title.trim().toLowerCase() === screenName.trim().toLowerCase()) return "";
  return step.title;
}

/** The project's journeys with one step changed; every other journey and step stays as it is. */
export function patchStep(flows: readonly Flow[], flowId: string, stepId: string, patch: Partial<FlowStep>): Flow[] {
  return flows.map((f) => (f.id === flowId ? { ...f, steps: f.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)) } : f));
}

/** One step moved earlier (-1) or later (1); the same flow when it is already at that end. */
export function moveStep(flow: Flow, at: number, delta: -1 | 1): Flow {
  const to = at + delta;
  if (at < 0 || at >= flow.steps.length || to < 0 || to >= flow.steps.length) return flow;
  const steps = flow.steps.slice();
  [steps[at], steps[to]] = [steps[to]!, steps[at]!];
  return { ...flow, steps };
}

/**
 * V6e (V6.0 section 10): the journey with one step taken from `from` and put at `to`, both zero-based; every step keeps
 * its own fields. The same journey for the same position, or one outside it.
 */
export function moveStepTo(flow: Flow, from: number, to: number): Flow {
  const n = flow.steps.length;
  const inside = (i: number) => Number.isInteger(i) && i >= 0 && i < n;
  if (!inside(from) || !inside(to) || from === to) return flow;
  const steps = flow.steps.slice();
  const [step] = steps.splice(from, 1);
  steps.splice(to, 0, step!);
  return { ...flow, steps };
}

/** A typed step number, read for a move: the zero-based position, or what to say instead. */
export function positionFrom(typed: string, total: number, at: number): { ok: true; to: number } | { ok: false; message: string; same: boolean } {
  const text = typed.trim();
  const n = /^[0-9]+$/.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(n) || n < 1 || n > total) return { ok: false, message: `Enter a step from 1 to ${total}.`, same: false };
  if (n - 1 === at) return { ok: false, message: `It is already step ${n}.`, same: true };
  return { ok: true, to: n - 1 };
}

/** Where a moving step would go (Overview's move, V6.0 section 10): its number now, and its place among the others. */
export function movingWords(from: number, to: number, total: number, nameAt: (i: number) => string): string {
  if (to === from) return `Step ${from + 1}, moving: back at step ${from + 1}, where it was.`;
  return `Step ${from + 1}, moving: now step ${to + 1} of ${total}, ${to < from ? "before" : "after"} ${quoted([nameAt(to)])}.`;
}

/** What a move says once it is done. */
export const movedWords = (to: number, total: number) => `Moved to step ${to + 1} of ${total}.`;

/** A new step, at the end, waiting for its screen; the selection goes to it (V5-2). */
export function addStep(flow: Flow): { flow: Flow; at: number } {
  const id = mintStepId("", new Set(flow.steps.map((s) => s.id)));
  return { flow: { ...flow, steps: [...flow.steps, { id, title: "Untitled step", surfaceId: "" }] }, at: flow.steps.length };
}

/** The journey without one step; the selection goes to the step that takes its place, or the new last one. */
export function removeStep(flow: Flow, at: number): { flow: Flow; at: number } {
  if (at < 0 || at >= flow.steps.length) return { flow, at };
  const steps = flow.steps.filter((_, i) => i !== at);
  return { flow: { ...flow, steps }, at: Math.min(at, Math.max(steps.length - 1, 0)) };
}

/** The words a card, a row and the stage use for a step that cannot be drawn (V5.0 section 6). */
export const STATE_WORDS: Record<StepState, string> = {
  ready: "",
  waiting: "Waiting for its screen",
  removed: "Screen removed",
  refused: "Doesn’t pass the rules now",
};

/** One step as the strip, Overview, Outline and the stage show it. */
export interface StepView {
  step: FlowStep;
  index: number;
  screen: Screen | null;
  state: StepState;
  /** The step's own title where it differs from its screen's name, else "". */
  own: string;
  /** What the step is called: its own title, or its screen's name. */
  name: string;
  sentence: string;
  /** What moves it on, as its card says (V5.0 section 7): "Moves on: “Send invitations”", or "Next moves on"; "" while
   * its screen cannot be drawn. */
  moves: string;
}

export function stepViews(flow: Flow, screens: Screens): StepView[] {
  const known = new Set(screens.byId.keys());
  const refused = (id: string) => !(screens.byId.get(id)?.drawn.ok ?? false);
  return flow.steps.map((step, index) => {
    const screen = step.surfaceId ? screens.byId.get(step.surfaceId) ?? null : null;
    const own = titleShown(step, screen?.name ?? null);
    return { step, index, screen, state: stepState(step, known, refused), own, name: own || screen?.name || step.title, sentence: step.description?.trim() || "", moves: movesOnWords(step, screen) };
  });
}

/** How a card or an Outline row names a step for assistive technology: its number, its name, and its state or what
 * moves it on. */
export function stepLabel(view: StepView, total: number): string {
  const words = STATE_WORDS[view.state] || view.moves;
  return `Step ${view.index + 1} of ${total}: ${view.name}${words ? `. ${words}` : ""}`;
}

/* -------------------------------------------- moves on (D2) -------------------------------------------- */

export interface MovesOnRow {
  /** The action name `advanceOn` holds. Shown only under Technical details. */
  name: string;
  /** The words of every control that sends it, in the order they appear. */
  words: string[];
  checked: boolean;
}

export interface MovesOn {
  rows: MovesOnRow[];
  /** The words of controls that send nothing: a dialog's trigger, close or cancel. */
  unable: string[];
  /** Names `advanceOn` holds that this screen no longer sends (lint `unknown-action`). */
  stale: string[];
  /** Nothing on the screen sends anything: only Next moves on. */
  none: boolean;
  /** Actions sent only by controls drawn as a wireframe here (the V5 review, V3): they can't be pressed, so they are
   * not rows. A name ticked earlier stays ticked, shown with Remove, and is a row again where it is drawn. */
  wireframed: MovesOnRow[];
}

type Component = Record<string, unknown> & { id?: string; component?: unknown };

/** The flat components of an A2UI 0.9 or 1.0 message stream, by id. */
function componentsOf(messages: unknown[]): Component[] {
  const out: Component[] = [];
  for (const m of messages) {
    if (!m || typeof m !== "object") continue;
    const update = (m as Record<string, unknown>).updateComponents ?? (m as Record<string, unknown>).surfaceUpdate;
    const list = update && typeof update === "object" ? (update as { components?: unknown }).components : undefined;
    if (Array.isArray(list)) for (const c of list) if (c && typeof c === "object") out.push(c as Component);
  }
  return out;
}

function literal(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.literalString === "string") return v.literalString.trim();
  }
  return "";
}

/** "book_a_call" → "Book a call": the last resort, when a control carries no words of its own, and how a stale name
 * is shown. */
export function nameInWords(name: string): string {
  const s = name.replace(/[_\-.]+/g, " ").trim();
  return s ? s[0]!.toUpperCase() + s.slice(1) : name;
}

function childIds(c: Component): string[] {
  if (typeof c.child === "string") return [c.child];
  const kids = c.children;
  if (Array.isArray(kids)) return kids.filter((k): k is string => typeof k === "string");
  if (kids && typeof kids === "object" && Array.isArray((kids as { explicitList?: unknown }).explicitList)) {
    return ((kids as { explicitList: unknown[] }).explicitList).filter((k): k is string => typeof k === "string");
  }
  return [];
}

/** What a component says: its own text or label, else its children's words. */
function wordsOf(c: Component | undefined, byId: Map<string, Component>, depth = 0): string {
  if (!c || depth > 6) return "";
  const own = literal(c.text) || literal(c.label);
  if (own) return own;
  return childIds(c)
    .map((id) => wordsOf(byId.get(id), byId, depth + 1))
    .filter(Boolean)
    .join(" ")
    .trim();
}

function actionName(c: Component): string | null {
  const action = c.action;
  if (!action || typeof action !== "object") return null;
  const event = (action as Record<string, unknown>).event;
  if (!event || typeof event !== "object") return null;
  const name = (event as Record<string, unknown>).name;
  return typeof name === "string" && name ? name : null;
}

const NO_NAMES: ReadonlySet<string> = new Set();

/**
 * The rows the Inspector shows for one screen. An AlertDialog sends one action, its confirmation; its trigger and
 * cancel send nothing. A Dialog's trigger and close send nothing. `wireframed` holds the component names drawn as a
 * wireframe here (screens.ts): their controls are disabled sketches, so what only they send is not a row.
 */
export function movesOnRows(messages: unknown[], advanceOn: readonly string[] | undefined, wireframed: ReadonlySet<string> = NO_NAMES): MovesOn {
  const { rows, unable, sketched } = sentBy(messages, wireframed);
  const ticked = new Set(advanceOn ?? []);
  return {
    rows: [...rows].map(([name, words]) => ({ name, words, checked: ticked.has(name) })),
    unable,
    stale: (advanceOn ?? []).filter((n) => !rows.has(n) && !sketched.has(n)),
    none: rows.size === 0 && sketched.size === 0,
    wireframed: [...sketched].map(([name, words]) => ({ name, words, checked: ticked.has(name) })),
  };
}

type Sent = { rows: Map<string, string[]>; unable: string[]; sketched: Map<string, string[]> };

/** What a screen's controls send, read once per screen and set of wireframed names: its messages are cached with its
 * drawing, and the set with the screen's catalog and registry. */
const sentByMessages = new WeakMap<object, WeakMap<ReadonlySet<string>, Sent>>();
function sentBy(messages: unknown[], wireframed: ReadonlySet<string>): Sent {
  let bySet = sentByMessages.get(messages);
  if (!bySet) sentByMessages.set(messages, (bySet = new WeakMap()));
  const known = bySet.get(wireframed);
  if (known) return known;
  const comps = componentsOf(messages);
  const byId = new Map(comps.filter((c) => typeof c.id === "string").map((c) => [c.id as string, c]));
  const rows = new Map<string, string[]>();
  const sketched = new Map<string, string[]>();
  // Refinement R4: what opens or closes a drawn dialog, and what confirms one, so that a control whose words another
  // control shares is told apart by its role and its container instead of dropped.
  const opens: string[] = [];
  const closes: string[] = [];
  const confirms = new Set<string>();
  const inDialog = new Set<string>();
  const say = (list: string[], words: string) => {
    if (words && !list.includes(words)) list.push(words);
  };
  const within = (id: string, depth = 0) => {
    const c = byId.get(id);
    if (!c || depth > 12 || inDialog.has(id)) return;
    inDialog.add(id);
    for (const k of childIds(c)) within(k, depth + 1);
    if (typeof c.content === "string") within(c.content, depth + 1);
  };
  for (const c of comps) {
    const kind = typeof c.component === "string" ? c.component : "";
    if ((kind === "Dialog" || kind === "AlertDialog") && !wireframed.has(kind)) {
      for (const k of childIds(c)) within(k);
      if (typeof c.content === "string") within(c.content);
    }
  }
  for (const c of comps) {
    const kind = typeof c.component === "string" ? c.component : "";
    const drawn = !wireframed.has(kind);
    // A dialog drawn as a wireframe has no opener or close to press: its sketch says nothing about them.
    if (drawn && (kind === "AlertDialog" || kind === "Dialog")) {
      say(opens, literal(c.triggerLabel));
      say(closes, literal(c.cancelLabel));
      say(closes, literal(c.closeLabel));
    }
    const name = actionName(c);
    if (!name) continue;
    const words = kind === "AlertDialog" ? literal(c.confirmLabel) || literal(c.actionLabel) : wordsOf(c, byId);
    if (drawn && kind === "AlertDialog" && words) confirms.add(words);
    const into = drawn ? rows : sketched;
    const list = into.get(name) ?? [];
    say(list, (words || nameInWords(name)) + (drawn && words && typeof c.id === "string" && inDialog.has(c.id) ? "\u0000dialog" : ""));
    into.set(name, list);
  }
  // A name some drawn control sends is a row: its wireframed senders add nothing a press could reach.
  for (const name of rows.keys()) sketched.delete(name);
  const plain = (w: string) => w.replace("\u0000dialog", "");
  const rowWords = new Set([...rows.values()].flat().map(plain));
  const shared = (w: string) => rowWords.has(w);
  // A row's words, qualified only where an opener or a close has the same words.
  const opener = new Set([...opens, ...closes]);
  for (const [name, list] of rows) {
    rows.set(
      name,
      list.map((w) => {
        const bare = plain(w);
        if (!opener.has(bare)) return bare;
        if (confirms.has(bare)) return `${bare} · in the dialog · confirms`;
        return w !== bare ? `${bare} · in the dialog` : bare;
      }),
    );
  }
  for (const [name, list] of sketched) sketched.set(name, list.map(plain));
  const unable: string[] = [];
  for (const w of opens) say(unable, shared(w) ? `${w} · opens the dialog` : w);
  for (const w of closes) say(unable, shared(w) ? `${w} · closes the dialog` : w);
  const read = { rows, sketched, unable: unable.sort((a, b) => a.localeCompare(b)) };
  bySet.set(wireframed, read);
  return read;
}

/** A card's words for what moves its step on: the ticked rows' words, or Next; "" while the screen cannot be drawn. */
export function movesOnWords(step: FlowStep, screen: Screen | null): string {
  if (!screen || !screen.drawn.ok) return "";
  const ticked = movesOnRows(screen.drawn.emitted.messages, step.advanceOn, screen.wireframed).rows.filter((r) => r.checked);
  return ticked.length > 0 ? `Moves on: ${quoted(ticked.flatMap((r) => r.words))}` : "Next moves on";
}

/** Tick or untick one row: the name is added once, or removed whole. */
export function toggleMovesOn(advanceOn: readonly string[] | undefined, name: string, on: boolean): string[] {
  const rest = (advanceOn ?? []).filter((n) => n !== name);
  return on ? [...rest, name] : rest;
}

/** Remove a stale name, the only way one leaves `advanceOn`. */
export function removeStaleName(advanceOn: readonly string[] | undefined, name: string): string[] {
  return (advanceOn ?? []).filter((n) => n !== name);
}

/** “Choose Basic” or “Choose Team”: one row's label. */
export function quoted(words: readonly string[]): string {
  return words.map((w) => `“${w}”`).join(" or ");
}

/** The controls drawn as a wireframe here, in one sentence: they can't be pressed, so they can't move on. */
export function wireframedSentence(words: readonly string[], onlyNext: boolean): string {
  const q = words.map((w) => `“${w}”`);
  const list = q.length <= 1 ? (q[0] ?? "") : `${q.slice(0, -1).join(", ")} and ${q.at(-1)}`;
  const is = q.length === 1 ? `${list} is drawn as a wireframe here, so it can’t be pressed` : `${list} are drawn as a wireframe here, so they can’t be pressed`;
  return onlyNext ? `${is}: only Next moves on.` : `${is}.`;
}

/** The controls that send nothing, in one sentence. */
export function unableSentence(unable: readonly string[]): string {
  const q = unable.map((w) => `“${w}”`);
  const list = q.length <= 1 ? (q[0] ?? "") : `${q.slice(0, -1).join(", ")} and ${q.at(-1)}`;
  return q.length === 1 ? `${list} opens or closes a dialog on this screen, so it can’t move on.` : `${list} open and close a dialog on this screen, so they can’t move on.`;
}

/* ---------------------------------------------- names (D5) ---------------------------------------------- */

const norm = (s: string) => s.trim().toLowerCase();

/** A new journey's name, unique among the project's: "Name", then "Name 2", "Name 3"… */
export function uniqueJourneyName(name: string, existing: readonly string[]): string {
  const base = name.trim() || "Untitled journey";
  const taken = new Set(existing.map(norm));
  if (!taken.has(norm(base))) return base;
  for (let n = 2; ; n++) if (!taken.has(norm(`${base} ${n}`))) return `${base} ${n}`;
}

/** A rename to a name another journey has is refused in place. */
export function journeyNameTaken(name: string, flows: readonly Flow[], selfId: string): boolean {
  return flows.some((f) => f.id !== selfId && norm(f.name) === norm(name));
}

const steps = (n: number) => `${n} step${n === 1 ? "" : "s"}`;

/**
 * The line under each journey in the list: its step count, and, for a journey that shares its name and its count with
 * another, where it starts. Duplicates are told apart, never renamed.
 */
export function journeyMeta(flows: readonly Flow[], screenName: (id: string) => string | null): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of flows) {
    const twin = flows.some((g) => g !== f && norm(g.name) === norm(f.name) && g.steps.length === f.steps.length);
    const first = f.steps[0];
    const start = first ? (first.surfaceId ? screenName(first.surfaceId) : null) ?? first.title : null;
    out.set(f.id, twin && start ? `${steps(f.steps.length)} · starts at ${start}` : steps(f.steps.length));
  }
  return out;
}

/* ----------------------------------------- screens and their uses ----------------------------------------- */

export interface Use {
  flowId: string;
  flowName: string;
  stepId: string;
  /** The step's number, from 1. */
  number: number;
}

/** Every journey step that shows this screen. */
export function usedIn(flows: readonly Flow[], screenId: string): Use[] {
  const out: Use[] = [];
  for (const f of flows) f.steps.forEach((s, i) => s.surfaceId === screenId && out.push({ flowId: f.id, flowName: f.name, stepId: s.id, number: i + 1 }));
  return out;
}

/**
 * V6b (V6.0 section 5): how a Used in link names its step. Two journeys with the same name are told apart as the list
 * tells them apart, by the screen they start at: "Step 2 of “Bring a teammate on board” (starts at Invite a teammate)".
 */
export function useLabel(use: Use, flows: readonly Flow[], screenName: (id: string) => string | null): string {
  const base = `Step ${use.number} of “${use.flowName}”`;
  const twin = flows.some((f) => f.id !== use.flowId && norm(f.name) === norm(use.flowName));
  if (!twin) return base;
  const first = flows.find((f) => f.id === use.flowId)?.steps[0];
  const start = first ? (first.surfaceId ? screenName(first.surfaceId) : null) ?? first.title : null;
  return start ? `${base} (starts at ${start})` : base;
}

/** The question removing a screen asks, once, in place. */
export function removalSentence(screenName: string, uses: readonly Use[]): string {
  if (uses.length === 0) return `Remove “${screenName}”? No journey uses it.`;
  const where = uses.map((u) => `step ${u.number} of “${u.flowName}”`);
  const list = where.length === 1 ? where[0] : `${where.slice(0, -1).join(", ")} and ${where.at(-1)}`;
  return uses.length === 1
    ? `Remove “${screenName}”? It is ${list}. That step keeps its title and sentence and will need another screen.`
    : `Remove “${screenName}”? It is ${list}. Those steps keep their titles and sentences and will need another screen.`;
}

/* ------------------------------------------- walk through ------------------------------------------- */

export type WalkMove = { kind: "step"; at: number } | { kind: "end" } | { kind: "preview" };

/**
 * What a press does on step `at`. `pressed` is the action name sent, or null for Next. A ticked name moves on; any
 * other control says what it would do and stays. The last step, or one an existing `terminal` marks, ends the walk.
 */
export function walkNext(flow: Flow, at: number, pressed: string | null): WalkMove {
  const step = flow.steps[at];
  if (!step) return { kind: "end" };
  if (pressed !== null) {
    if (!(step.advanceOn ?? []).includes(pressed)) return { kind: "preview" };
    if (step.terminal) return { kind: "end" };
  }
  return at + 1 < flow.steps.length ? { kind: "step", at: at + 1 } : { kind: "end" };
}

/** What a step change announces. */
export function walkPosition(at: number, total: number, title: string): string {
  return `Step ${at + 1} of ${total}, ${title}`;
}

export function walkEndSentence(total: number): string {
  return `End of the journey. ${walkEndDetail(total)}`;
}

/** What the end state says under its heading, "End of the journey". */
export function walkEndDetail(total: number): string {
  return `${total === 1 ? "You walked its one step." : `You walked all ${total} steps.`} Nothing was sent, and nothing was kept between steps.`;
}

/** The full sentence, said once, the first time Walk through is entered (V5.0 section 10). */
export const WALK_INTRO = "Walk through it as someone would. Pressing what moves a step on shows the next step; anything else says it wasn’t run. Nothing is sent, and nothing is kept between steps.";

/* ----------------------------------------------- unkept ----------------------------------------------- */

/** What leaving the project with results not kept asks. */
export function leaveSentence(n: number): string {
  return n === 1 ? "1 draft isn’t kept. Keep it, or leave without it." : `${n} drafts aren’t kept. Keep them, or leave without them.`;
}
