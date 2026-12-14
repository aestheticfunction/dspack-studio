/**
 * A5 corrections (B1, B2, S1, S2, O1; A5.md section 13): the simulation's asynchronous lifecycle, outside React.
 *
 * "Try it as an agent would" asks three things of this device, each of them asynchronous: what an agent finds
 * (`discover`), whether the chosen exact reference is usable now (`authorizeReference`), and the governed host's answer
 * for it (`resolve`). Their answers can arrive late and out of order: a slow device, a long composition, a choice made
 * by keyboard while an earlier answer is on its way, a withdrawal made in another tab. This module decides, for every
 * answer, whether it may still be applied. It decides nothing else: eligibility is discovery's, authorization is
 * `authorizeReference`'s and `resolve`'s, and a refusal is the governed host's.
 *
 * Each request carries a token: its own number, the selection it was made for, and the authority epoch it was made
 * under. An answer is applied only if, when it arrives, its request is still the latest of its kind, the same selection
 * is chosen, no revision of the workspace has arrived since (a withdrawal, a restoration, a lost approval, a re-check),
 * and the simulation is still open. Otherwise it is set aside unseen: it changes no surface, refusal, note, technical
 * detail, announcement or busy state.
 *
 * - Choosing another composition starts a new selection: everything pending for the earlier one is set aside at once,
 *   and the newly chosen one is evaluated and, once usable, shown once with its own first example (D4).
 * - A revision of the workspace starts a new epoch: a showing still pending is set aside (and the page says so, so it
 *   can be shown again under the current approvals), and the chosen reference is evaluated again.
 * - A refusal, from an evaluation or from a showing's own authorization, clears what was drawn and sets aside anything
 *   pending of either kind (N1: a showing's refusal or failure also sets aside an evaluation begun before it). No other
 *   version is ever used in its place.
 * - An operational failure (the authority could not be read) ends the request, clears what was drawn and says its
 *   standing is unknown: it is not a withdrawal or a refusal. Checking again retries.
 *
 * What is drawn keeps its own reference, definition and input; it is shown only while its reference is the one chosen
 * and the latest evaluation allows it (`visibleShown`). A press is explained against the drawn surface's own
 * definition, and only while that surface may be shown.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { authorizeReference, discover, resolve, type CompositionReference, type DiscoveryContext, type DiscoveryResult, type ReferenceAuthorization, type Resolution } from "./discovery";
import { CONSEQUENTIAL, examplesOffered, NOT_A_WITHDRAWAL, NOTHING_SENT, PRESSED_ON_EARLIER, SENDS_NOTHING, UNREADABLE_CHECKING, UNREADABLE_SHOWING, wouldSend, type RefusalInput } from "./project-agents";
import { shownSentence } from "./shown-note";

type Json = Record<string, any>;

/** The three operations an agent's request makes on this device, called as they are. */
export interface SimulationOps {
  discover: (ctx: DiscoveryContext) => Promise<DiscoveryResult>;
  authorizeReference: (ctx: DiscoveryContext, ref: CompositionReference) => Promise<ReferenceAuthorization>;
  resolve: (ctx: DiscoveryContext, ref: CompositionReference, input: { data: Json; state?: string }) => Promise<Resolution>;
}
export const REAL_OPS: SimulationOps = { discover: (ctx) => discover(ctx), authorizeReference, resolve };

/**
 * The chosen reference as the latest evaluation left it: being asked; usable; refused (discovery's or the host's own
 * reasons); or unknown, because this device's approvals could not be read while checking or while showing.
 */
export type Standing = { kind: "asking" } | { kind: "ok" } | { kind: "refused"; refusal: RefusalInput } | { kind: "unreadable"; during: "checking" | "showing" };

/** What the governed host answered for one showing, with everything it was asked for. */
export interface Shown {
  reference: CompositionReference;
  definition: CompositionDefinition;
  input: { data: Json; state?: string };
  /** The reference, data and state it was shown with (keyFor), to tell a later change of data. */
  key: string;
  resolution: Resolution;
  selection: number;
}

/** What a press on the drawn surface said; `earlier` when the surface shows data from before a change. */
export type Note =
  | { kind: "action"; words: string; consequential: boolean; context: Json; earlier: boolean }
  | { kind: "none"; label: string | null; earlier: boolean }
  | { kind: "shown"; press: ShownPress; earlier: boolean };

export interface SimulationState {
  chosen: CompositionReference;
  /** Raised by every choosing: the identity of the current selection. */
  selection: number;
  /** Raised by every revision of the workspace: the identity of the authority state requests were made under. */
  epoch: number;
  found: DiscoveryResult | null;
  standing: Standing;
  /** The example loaded into the form; null until the chosen reference is first usable ("" when it has none). */
  example: string | null;
  data: Json;
  state: string | undefined;
  shown: Shown | null;
  /** A showing is pending (the latest one). */
  showing: boolean;
  /** A showing was set aside because the workspace was revised while it ran. */
  setAside: boolean;
  note: Note | null;
  /** The live region's words for the latest applied answer. */
  said: string;
}

export const sameRef = (a: CompositionReference, b: CompositionReference) => a.composition === b.composition && a.version === b.version && a.definitionSha256 === b.definitionSha256;
export const keyFor = (ref: CompositionReference, data: Json, state: string | undefined) => JSON.stringify({ c: ref.composition, v: ref.version, d: ref.definitionSha256, data, state: state ?? null });

/** What may be drawn now: the showing of the chosen reference, while the latest evaluation allows it. */
export const visibleShown = (s: SimulationState): Shown | null => (s.shown && sameRef(s.shown.reference, s.chosen) && s.standing.kind === "ok" ? s.shown : null);
/** The drawn surface shows data from before the designer's latest change (D4): the same composition, earlier data. */
export const showsEarlierData = (s: SimulationState): boolean => {
  const v = visibleShown(s);
  return !!v && v.key !== keyFor(s.chosen, s.data, s.state);
};

const refusalOf = (r: { code: RefusalInput["code"]; reason: string; reasons?: RefusalInput["reasons"] }): RefusalInput => ({ code: r.code, reason: r.reason, ...(r.reasons ? { reasons: r.reasons } : {}) });

interface Token {
  request: number;
  selection: number;
  epoch: number;
}

export class SimulationLifecycle {
  private s: SimulationState;
  private evaluations = 0;
  private showings = 0;
  /** The selection the one automatic showing (D4) was made for. */
  private autoShown = -1;
  private attached = false;
  private listeners = new Set<() => void>();

  constructor(
    private readonly context: () => DiscoveryContext | null,
    start: CompositionReference,
    private readonly ops: SimulationOps = REAL_OPS,
  ) {
    this.s = { chosen: start, selection: 1, epoch: 0, found: null, standing: { kind: "asking" }, example: null, data: {}, state: undefined, shown: null, showing: false, setAside: false, note: null, said: "" };
  }

  get state(): SimulationState {
    return this.s;
  }
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  private set(patch: Partial<SimulationState>) {
    this.s = { ...this.s, ...patch };
    this.listeners.forEach((l) => l());
  }

  /** The simulation is on screen: answers may be applied. */
  attach() {
    this.attached = true;
  }
  /** The simulation has closed (or is remounted): whatever is pending is set aside, unseen. */
  detach() {
    this.attached = false;
    this.evaluations++;
    this.showings++;
  }

  private current(t: Token, latest: number) {
    return this.attached && t.request === latest && t.selection === this.s.selection && t.epoch === this.s.epoch;
  }
  private definitionOf(ref: CompositionReference) {
    return this.context()?.loaded.library.get(ref.composition, ref.version) ?? null;
  }

  /** The designer chooses an exact version: a new selection, and the earlier one's pending work is set aside now. */
  select(ref: CompositionReference) {
    if (sameRef(ref, this.s.chosen)) return;
    this.showings++;
    this.set({ chosen: ref, selection: this.s.selection + 1, standing: { kind: "asking" }, example: null, data: {}, state: undefined, shown: null, showing: false, setAside: false, note: null, said: "" });
    void this.evaluate();
  }

  /** The workspace was revised (approvals here or in another tab, a re-check): a new epoch, and the chosen reference asked again. */
  revised() {
    const pending = this.s.showing;
    this.showings++;
    this.set({ epoch: this.s.epoch + 1, showing: false, setAside: this.s.setAside || pending });
    void this.evaluate();
  }

  /** What an agent finds now, and whether the chosen reference is usable now. Also "Check again". */
  async evaluate(): Promise<void> {
    const ctx = this.context();
    if (!ctx || !this.attached) return;
    const t: Token = { request: ++this.evaluations, selection: this.s.selection, epoch: this.s.epoch };
    const ref = this.s.chosen;
    let found: DiscoveryResult;
    let auth: ReferenceAuthorization;
    try {
      [found, auth] = await Promise.all([this.ops.discover(ctx), this.ops.authorizeReference(ctx, ref)]);
    } catch {
      if (!this.current(t, this.evaluations)) return;
      this.showings++;
      this.set({ standing: { kind: "unreadable", during: "checking" }, shown: null, showing: false, setAside: false, note: null, said: `${UNREADABLE_CHECKING} ${NOT_A_WITHDRAWAL}` });
      return;
    }
    if (!this.current(t, this.evaluations)) return;
    if (!auth.ok) {
      // Never another version in its place: what was drawn from it is cleared, pending work is set aside, and why is said.
      this.showings++;
      this.set({ found, standing: { kind: "refused", refusal: refusalOf(auth) }, shown: null, showing: false, setAside: false, note: null, said: `${auth.reason}. No other version is used in its place.` });
      return;
    }
    const patch: Partial<SimulationState> = { found, standing: { kind: "ok" } };
    if (this.s.example === null) {
      // The first example of the version chosen, once it is known to be usable (PG-4).
      const offered = examplesOffered(auth.definition);
      const e = offered.find((x) => x.expect === "ok") ?? offered[0];
      Object.assign(patch, { example: e?.id ?? "", data: e ? e.data : {}, state: e?.state });
    }
    this.set(patch);
    // Shown once when a selection first becomes usable with its example (D4); afterwards only Show it draws again.
    if (this.autoShown !== t.selection) {
      this.autoShown = t.selection;
      void this.show();
    }
  }

  /** One of the composition's own examples into the form. */
  loadExample(id: string | null) {
    const def = this.definitionOf(this.s.chosen);
    if (!def || this.s.standing.kind !== "ok") return;
    const offered = examplesOffered(def);
    const e = offered.find((x) => x.id === id) ?? offered.find((x) => x.expect === "ok") ?? offered[0];
    this.set({ example: e?.id ?? "", data: e ? e.data : {}, state: e?.state });
  }
  setData(data: Json) {
    this.set({ data });
  }

  /** Step 4: resolve the exact reference now, with this data, through the governed host. */
  async show(): Promise<void> {
    const ctx = this.context();
    const s = this.s;
    const definition = this.definitionOf(s.chosen);
    if (!ctx || !definition || !this.attached || s.standing.kind !== "ok") return;
    const t: Token = { request: ++this.showings, selection: s.selection, epoch: s.epoch };
    const reference = s.chosen;
    const input = { data: structuredClone(s.data), ...(s.state ? { state: s.state } : {}) };
    const key = keyFor(reference, s.data, s.state);
    this.set({ showing: true, setAside: false });
    let resolution: Resolution;
    try {
      resolution = await this.ops.resolve(ctx, reference, input);
    } catch {
      if (!this.current(t, this.showings)) return;
      // N1: this current showing's failure is the newest word on the standing. An evaluation already pending (begun
      // before it) is set aside, as an evaluation's own failure sets pending showings aside; a fresh one still decides.
      this.evaluations++;
      // Its standing is unknown now: nothing earlier is left drawn as if it were known.
      this.set({ standing: { kind: "unreadable", during: "showing" }, shown: null, showing: false, note: null, said: `${UNREADABLE_SHOWING} ${NOT_A_WITHDRAWAL}` });
      return;
    }
    if (!this.current(t, this.showings)) return;
    if (!resolution.ok && resolution.code !== "refused") {
      // Its own authorization refused it (it stopped being usable before this tab heard): said as such, nothing drawn.
      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.
      this.evaluations++;
      this.set({ standing: { kind: "refused", refusal: refusalOf(resolution as RefusalInput) }, shown: null, showing: false, note: null, said: `${resolution.reason}. No other version is used in its place.` });
      return;
    }
    this.set({
      shown: { reference, definition, input, key, resolution, selection: t.selection },
      showing: false,
      note: null,
      said: resolution.ok ? `Shown: ${definition.name} v${definition.version}, drawn by the governed host.` : `Not shown: ${resolution.reason}`,
    });
  }

  /** A press on the drawn surface: what would be sent, after redaction, against that surface's own definition. */
  explain(event: { name: string; surfaceId: string; sourceComponentId: string; context?: Json }, pressed: string | null) {
    const v = visibleShown(this.s);
    if (!this.attached || !v || !v.resolution.ok || (event.surfaceId && event.surfaceId !== v.resolution.surfaceId)) return;
    const w = wouldSend(v.definition, { name: event.name, surfaceId: event.surfaceId, sourceComponentId: event.sourceComponentId, context: event.context ?? {} }, pressed);
    const earlier = showsEarlierData(this.s);
    this.set({ note: { kind: "action", words: w.words, consequential: w.consequential, context: w.context, earlier }, said: [w.words, w.consequential ? CONSEQUENTIAL : "", earlier ? PRESSED_ON_EARLIER : "", NOTHING_SENT].filter(Boolean).join(" ") });
  }
  /** A button on the drawn surface that sends no action. */
  noteNone(label: string | null) {
    if (!this.attached || !visibleShown(this.s)) return;
    const earlier = showsEarlierData(this.s);
    this.set({ note: { kind: "none", label, earlier }, said: [`${label ?? "That button"} ${SENDS_NOTHING}`, earlier ? PRESSED_ON_EARLIER : ""].filter(Boolean).join(" ") });
  }
  /** A press the renderer itself shows (a dialog, a toggle). */
  noteShown(press: ShownPress) {
    if (!this.attached || !visibleShown(this.s)) return;
    const earlier = showsEarlierData(this.s);
    this.set({ note: { kind: "shown", press, earlier }, said: [shownSentence(press), earlier ? PRESSED_ON_EARLIER : ""].filter(Boolean).join(" ") });
  }
}
