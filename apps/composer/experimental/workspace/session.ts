/**
 * A Playground session (experimental, local and synthetic): a declared scripted task, run by the deterministic
 * simulated agent, through exact-version discovery, the one eligibility gate and one governed host.
 *
 * - One host governs the whole session (createHost, include): the screen a person sees is its current surface,
 *   so pressing anything on an earlier screen is refused as stale, and every replacement deletes the screen
 *   before it.
 * - Discovery and resolve() stay read-only. A session resolves each step's exact version through the same
 *   authorization (authorizeReference) and keeps the host, so a person can type into the screen and press it.
 * - The session is generic. What happens after an accepted action is the task's plan (simulator.ts): a synthetic
 *   tool, the next screen's data, what the agent says. The next screen is chosen only by that data, through the
 *   pipeline's own state selection. An action's declared intent (leadsTo) is compared with what happened, and
 *   never followed.
 *
 * The acceptance boundary on this device. Authorization is never carried over from an earlier step:
 * - before an action is given to the host, the authority is read and the exact version evaluated, and the host
 *   accepts or refuses it in the same synchronous step, with nothing awaited in between;
 * - before a new screen is shown, and again once it has been prepared (rendering is asynchronous), the
 *   authority is read again; a screen prepared across a withdrawal is never exposed;
 * - a tool's answer is presented only through the same check, so a withdrawal while the tool ran applies;
 * - a withdrawal makes the session's host refuse that composition from then on (host.withdraw). Nothing
 *   restores it within the session and nothing else is used in its place: a new run is needed;
 * - an accepted commitment can still be reconciled by its key after a withdrawal (host.settle), which is the
 *   one path that stays open.
 * Another tab's withdrawal applies once it has landed in the authority before one of these reads. Two tabs are
 * not atomic: an action read as authorized here can be accepted at the instant another tab withdraws.
 *
 * Private values (decision J6). A private value reaches the host once, with the action that carries it, and is
 * never given to a task, recorded or kept. Once such an action is accepted, the screen it was typed on is never
 * left holding it: if the next screen is refused, the same step is shown again through the host, whose carry
 * rule keeps the other values and drops the private one. A screen that stops being usable (withdrawn, waiting,
 * completed) is remounted from its governed creation batch, so nothing typed into it remains. A validation
 * refusal before acceptance leaves what was typed, so it can be corrected.
 *
 * What is recorded (the timeline, the trace and its export) is built from redacted events only (host.redact).
 */
import { createHost, describeGuard, REDACTED, type ActionEvent, type ActResult, type CompositionDefinition, type FocusHint, type Host, type Instance, type Outcome, type ShowResult } from "@dspack-studio/composer-core/compositions";
import { commitmentJournal, keptCommitments, pendingFor, type ListableStore } from "./commitments";
import { actionDiagnostic } from "./action-diagnostic";
import { agentCatalog, authorizeReference, discover, type CompositionReference, type DiscoveryContext, type DiscoveryResult } from "./discovery";
import type { EligibilityReason } from "./eligibility";
import { evaluateCompletion, type Completeness } from "./completeness";
import { defaultConditions, scriptedPlanner, validatePlan, validateSelection, type Conditions, type Plan, type Planner, type ScriptedTask, type ToolRecord } from "./planner";
import { stepFor, type Candidate, type Tone } from "./task-contract";

type Json = Record<string, any>;

export interface PlaygroundContext extends DiscoveryContext {
  /** Where commitments are kept on this device (metadata only, commitments.ts), or null where nothing can be. */
  store: ListableStore | null;
}

export type Verdict = "matches" | "does-not-match" | "none-declared" | "refused" | "not-evaluated";

export interface TransitionEvaluation {
  verdict: Verdict;
  /** The action whose intent is compared, and where it was pressed. */
  action: string;
  from: { composition: string; state: string };
  intended: string[];
  observed: { composition: string; state: string } | null;
  text: string;
}

/**
 * The records of a run, in order. The shapes are those of composer.playground-trace/1; fields added since are
 * optional (additive), so an earlier reader still reads them.
 */
export type SessionRecord = { n: number } & (
  | { kind: "request"; text: string; remainder?: string }
  | { kind: "agent"; text: string; tone?: Tone }
  | {
      kind: "discovered";
      step: string;
      title: string;
      chosen: CompositionReference | null;
      why: string[];
      refused?: string;
      considered: number;
      generation: number;
      /** Designer diagnostics only: versions discovery excluded, and why. Never given to the agent. */
      excluded: Array<{ reference: CompositionReference; reasons: EligibilityReason[] }>;
      /** (v2) How the step selects: a named composition, or by declared capability; each eligible candidate, and why it met the step or not. */
      mode?: "fixed" | "capability";
      candidates?: Candidate[];
    }
  | { kind: "surface"; reference: CompositionReference; title: string; state: string; stateTitle: string; surfaceId: string; cause: "start" | "transition" | "preview" | "retry"; transition?: TransitionEvaluation; components: number; shownWhen: string; messages: Json[]; step?: string; cleared?: boolean }
  | { kind: "refused-surface"; reference: CompositionReference; title: string; stage: string; reason: string; plain: string; transition?: TransitionEvaluation; rule?: string }
  | { kind: "action"; reference: CompositionReference; label: string | null; event: ActionEvent; accepted: boolean; code?: string; reason?: string; fields?: Record<string, string>; consequential: boolean; key?: string; summary?: string; diagnostic?: boolean }
  | { kind: "tool"; tool: string; input: Json; summary: string; ok: boolean; output?: Json; synthetic?: boolean }
  | { kind: "commitment"; key: string; action: string; reference: CompositionReference; status: Outcome; note: string; refused?: { code: string; reason: string }; diagnostic?: boolean }
  | { kind: "authorization"; reference: CompositionReference; title: string; text: string; reasons?: EligibilityReason[] }
  /** (v2) Task-level events: a precondition that did not hold, a cancellation, a planner proposal the session refused. */
  | { kind: "task"; event: "precondition" | "cancelled" | "proposal-refused"; text: string; id?: string }
);

/** The trace's version. v2 is v1 plus the "task" record kind and optional fields; no v1 field changed meaning. */
export const TRACE_SCHEMA = "composer.playground-trace/2";

/** What a screen on the canvas is now: usable, or a record of how it was. */
export type DisplayKind = "live" | "waiting" | "completed" | "withdrawn" | "preview" | "cancelled" | "stopped";

/** What the canvas shows: the current surface, and whether it still accepts anything. */
export interface Display {
  instance: Instance;
  reference: CompositionReference;
  title: string;
  step: string;
  /** The data it was shown with (no private value: private values are inputs, never data). */
  data: Json;
  kind: DisplayKind;
  /** Why it no longer accepts anything, when it does not. */
  inactive: string | null;
  focus: FocusHint;
  /** The isolated preview of one state, never a runtime transition. */
  preview: boolean;
  /** Changes whenever the screen stops being usable, so the canvas is remounted without anything typed into it. */
  epoch: number;
  /** For a completed run: what was done, in the task's own words. */
  outcome?: { title: string; lines: string[] };
}

type Step = { id: string; reference: CompositionReference; title: string; definition: CompositionDefinition };

export interface SessionSnapshot {
  task: ScriptedTask | null;
  records: SessionRecord[];
  display: Display | null;
  busy: boolean;
  /** The open (pending or unknown) commitment the person can reconcile, if any. */
  open: { key: string; status: Outcome; action: string; reference: CompositionReference; reattached: boolean } | null;
  /** The last settled commitment on this session. */
  settled: { key: string; status: Outcome; action: string } | null;
  ended: string | null;
  /** Whether the session's host still authorizes what the canvas shows (null: nothing is shown). */
  authorized: boolean | null;
  /** The exact version each step of this run uses, once chosen. */
  steps: Array<{ step: string; reference: CompositionReference; title: string }>;
  /** Which negative tests can be sent now (each is refused by the host by construction). */
  tests: { confirming: boolean; replaced: boolean };
}

const titleOf = (c: CompositionDefinition) => c.name;
type After = { action: string; from: { composition: string; state: string }; leadsTo: string[]; focused?: string };

/** One Playground session. Every method that changes it records what happened and notifies. */
export class PlaygroundSession {
  readonly host: Host;
  private records: SessionRecord[] = [];
  private display: Display | null = null;
  private busy = false;
  private ended: string | null = null;
  private n = 0;
  private epochs = 0;
  private listeners = new Set<() => void>();
  /** The session's steps, by id: the exact version each step uses once it is resolved. */
  private steps = new Map<string, Step>();
  /** What the task holds between actions (never a private value: tasks are never given one). */
  private memory: Json = {};
  private settledLast: SessionSnapshot["settled"] = null;
  task: ScriptedTask | null = null;
  /** The last accepted consequential action, as recorded (literal payload only), for "Send the confirming action again". */
  private confirming: { event: ActionEvent; reference: CompositionReference; label: string | null; key: string } | null = null;
  /** The screen the current one replaced, for "Press an action on a replaced screen". */
  private replaced: { instance: Instance; reference: CompositionReference } | null = null;

  private constructor(
    private readonly ctx: () => PlaygroundContext,
    host: Host,
    /** The test conditions in force for the run's task (a designer's choice; never authority). */
    private readonly conditions: () => Conditions,
    /** Awaited by each simulated tool call (tests interleave a withdrawal here). */
    private readonly toolDelay: () => Promise<void>,
    private readonly today: () => Date,
    readonly planner: Planner,
  ) {
    this.host = host;
  }

  static async create(ctx: () => PlaygroundContext, options: { conditions?: () => Conditions; toolDelay?: () => Promise<void>; today?: () => Date; planner?: Planner } = {}): Promise<PlaygroundSession> {
    const c = ctx();
    // The journal records, with each commitment, the authorization generation of the version it was accepted on.
    let session: PlaygroundSession | null = null;
    const generation = () => {
      const d = session?.display;
      return d ? (ctx().approvalGen.get(`${d.reference.composition}@${d.reference.version}`) ?? 0) : 0;
    };
    const host = await createHost({ governor: c.governor, compositions: [], ...(c.store ? { journal: commitmentJournal(c.store, generation) } : {}) });
    const conditions = options.conditions ?? (() => (session?.task ? defaultConditions(session.task) : {}));
    session = new PlaygroundSession(ctx, host, conditions, options.toolDelay ?? (() => Promise.resolve()), options.today ?? (() => new Date()), options.planner ?? scriptedPlanner);
    // A commitment kept by an earlier session (a reload) is re-attached settle-only, for exactly its definition.
    const kept = keptCommitments(c.store);
    for (const k of kept.filter((x) => x.status === "pending" || x.status === "unknown")) {
      const d = c.loaded.library.get(k.composition, k.version);
      if (d) await host.include(d, pendingFor(kept, k.composition, k.version));
    }
    return session;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): SessionSnapshot {
    const open = this.host.commitments().find((c) => c.status === "pending" || c.status === "unknown") ?? null;
    return {
      task: this.task,
      records: [...this.records],
      display: this.display,
      busy: this.busy,
      open: open ? { key: open.key, status: open.status, action: open.action, reference: { composition: open.composition, version: open.version, definitionSha256: open.compositionSha256 }, reattached: !!open.reattached } : null,
      settled: this.settledLast,
      ended: this.ended,
      authorized: this.display ? !this.host.isWithdrawn(this.display.reference.composition) : null,
      steps: [...this.steps.values()].map((s) => ({ step: s.id, reference: s.reference, title: s.title })),
      tests: { confirming: !!this.confirming && this.confirmingRefused(), replaced: !!this.replaced && this.host.current()?.surfaceId !== this.replaced.instance.surfaceId },
    };
  }

  /** The machine-readable trace: what is recorded, and nothing else. */
  trace(): Json {
    return { schema: TRACE_SCHEMA, scope: "local-synthetic", task: this.task?.id ?? null, taskVersion: this.task?.version ?? null, planner: this.planner.kind, session: this.host.session, records: structuredClone(this.records) };
  }

  /** Whether the run accomplished its task, from its own trace only (read-only; completeness.ts). */
  completeness(): Completeness | null {
    return this.task ? evaluateCompletion(this.task, { session: this.host.session, records: this.records }, { ended: this.ended }) : null;
  }

  private add(r: Omit<SessionRecord, "n"> & Record<string, unknown>) {
    this.records.push({ ...(r as object), n: ++this.n } as SessionRecord);
    this.notify();
  }
  private notify() {
    for (const l of this.listeners) l();
  }
  private say(text: string, tone?: Tone) {
    this.add({ kind: "agent", text, ...(tone ? { tone } : {}) });
  }
  /** The screen stops being usable: a new epoch remounts it from its creation batch, so nothing typed remains. */
  private deactivate(kind: Exclude<DisplayKind, "live" | "preview">, inactive: string, extra: Partial<Display> = {}) {
    if (!this.display) return;
    this.display = { ...this.display, kind, inactive, epoch: ++this.epochs, ...extra };
  }

  // ---- Running a task -----------------------------------------------------------------------------------------

  /** A request no scripted task matches: said plainly, and nothing runs. */
  unsupported(request: string, reason: string): void {
    this.add({ kind: "request", text: request });
    this.say(reason, "warn");
  }

  /**
   * Start a declared task. `request` is what the person typed, or the name of the control they used; `remainder`
   * is what was not read. `pinned`: the exact version the Playground was launched on from the Library.
   */
  async start(task: ScriptedTask, request: string, options: { remainder?: string; pinned?: CompositionReference } = {}): Promise<void> {
    this.task = task;
    this.add({ kind: "request", text: request, ...(options.remainder ? { remainder: options.remainder } : {}) });
    if (options.remainder) this.say(`I run the scripted task “${task.title}”. I did not read the rest of your request (“${options.remainder}”); type the details on the screen.`);
    const pinned = options.pinned;
    const step = pinned ? (stepFor(task, pinned.composition) ?? task.start) : task.start;
    const entry = this.planner.entry(task, step, this.memory, this.today());
    if (!entry) {
      this.say(`I cannot start “${task.title}” there.`, "bad");
      this.end("The task has no start at that step.");
      return;
    }
    // What a run started midway takes as given is recorded as a synthetic prerequisite, never as evidence.
    for (const t of entry.prerequisites ?? []) this.recordTool(t, true);
    if (await this.present(step, entry.data, { cause: "start", ...(pinned ? { pinned } : {}) })) this.say(entry.say);
  }

  /**
   * Discover, choose and authorize the exact version a step uses, then show its next screen from `data`. The
   * step's version is chosen once per session; later screens of the same step use exactly that version.
   */
  private async present(stepId: string, data: Json, how: { cause: "start" | "transition" | "retry"; pinned?: CompositionReference; after?: After }): Promise<boolean> {
    const task = this.task!;
    const req = task.steps[stepId]!;
    let step = this.steps.get(stepId);
    if (!step) {
      const ctx = this.ctx();
      const result: DiscoveryResult = await discover(ctx, { examples: true });
      const catalog = agentCatalog(result);
      const title = req.title;
      const pick = this.planner.select(task, stepId, catalog, how.pinned);
      // The planner proposes a version; the session checks it independently against the catalog and the step.
      const invalid = validateSelection(task, stepId, catalog, pick, how.pinned);
      if (invalid) return this.refuseProposal(`I could not use the version proposed for ${title}: ${invalid}.`);
      const named = req.composition ?? req.suggest;
      const excluded = result.excluded.filter((x) => (named ? x.reference.composition === named : false)).map((x) => ({ reference: x.reference, reasons: x.reasons }));
      if (!pick.ok) {
        this.add({ kind: "discovered", step: stepId, title, chosen: null, why: [], refused: pick.reason, considered: pick.considered, generation: catalog.authorizationGeneration, excluded, mode: pick.mode, candidates: pick.candidates });
        this.say(pick.mode === "capability" ? `I cannot continue: no composition agents can use meets ${title} right now.` : `I cannot continue: ${title} has no version agents can use right now.`, "bad");
        this.end(`${title} has no version agents can use, so the task stopped here.`);
        return false;
      }
      this.add({ kind: "discovered", step: stepId, title, chosen: pick.chosen.reference, why: pick.why, considered: pick.considered, generation: catalog.authorizationGeneration, excluded, mode: pick.mode, candidates: pick.candidates });
      const definition = ctx.loaded.library.get(pick.chosen.reference.composition, pick.chosen.reference.version)!;
      step = { id: stepId, reference: pick.chosen.reference, title: `${titleOf(definition)} v${definition.version}`, definition };
      // Join the session's host, with the version's own current check, after authorizing the exact reference.
      const auth = await authorizeReference(ctx, step.reference);
      if (!auth.ok) return this.refuseAuthorization(step, auth.reason, auth.reasons);
      const included = await this.host.include(definition, pendingFor(keptCommitments(ctx.store), definition.id, definition.version));
      if (!included.included) {
        this.say(`I cannot use ${step.title} in this run.`, "bad");
        this.end(included.reason);
        return false;
      }
      const approval = ctx.checks.get(`${definition.id}@${definition.version}`)?.approval;
      if (!approval || !this.host.approve(definition.id, approval).approved) return this.refuseAuthorization(step, "its current check could not authorize it in this session");
      this.steps.set(stepId, step);
    }
    return this.showStep(step, data, how);
  }

  private async showStep(step: Step, data: Json, how: { cause: "start" | "transition" | "retry" | "preview"; after?: After; state?: string; cleared?: boolean; focused?: string }): Promise<boolean> {
    const before = await authorizeReference(this.ctx(), step.reference);
    if (!before.ok) return this.refuseAuthorization(step, before.reason, before.reasons);
    const shown = await this.host.show(step.reference.composition, { data, ...(how.state ? { state: how.state } : {}), ...((how.after?.focused ?? how.focused) ? { focused: how.after?.focused ?? how.focused } : {}) });
    // Rendering is asynchronous: authorize again before anything prepared across a change is exposed.
    const after = await authorizeReference(this.ctx(), step.reference);
    if (!after.ok) {
      this.host.withdraw(step.reference.composition);
      this.deactivate("withdrawn", "Its approval was withdrawn while the next screen was prepared: nothing on it runs.");
      this.add({ kind: "authorization", reference: step.reference, title: step.title, text: "The approval was withdrawn while the next screen was being prepared, so that screen was never shown.", ...(after.reasons ? { reasons: after.reasons } : {}) });
      this.say("This screen is no longer available.", "bad");
      this.end("Approval was withdrawn during the run.");
      return false;
    }
    const transition = how.after ? evaluate(how.after, shown) : undefined;
    if (!shown.ok) {
      const refusal = shown.refusal as Json;
      const rule = refusal.failures?.[0]?.rule as string | undefined;
      this.add({ kind: "refused-surface", reference: step.reference, title: step.title, stage: String(refusal.stage), reason: String(refusal.reason), plain: plainRefusal(refusal), ...(transition ? { transition } : {}), ...(rule ? { rule } : {}) });
      return false;
    }
    const st = step.definition.states.find((s) => s.id === shown.instance.state)!;
    const components = shown.instance.messages.reduce((k, m) => k + ((((m as Json).updateComponents?.components ?? []) as unknown[]).length), 0);
    if (this.display && !this.display.preview && how.cause !== "preview") this.replaced = { instance: this.display.instance, reference: this.display.reference };
    this.display = { instance: shown.instance, reference: step.reference, title: step.title, step: step.id, data: structuredClone(data), kind: how.cause === "preview" ? "preview" : "live", inactive: how.cause === "preview" ? "A preview of one state: not part of the run, and nothing on it runs." : null, focus: shown.focus, preview: how.cause === "preview", epoch: ++this.epochs };
    this.add({
      kind: "surface",
      reference: step.reference,
      title: step.title,
      state: st.id,
      stateTitle: st.title ?? sentence(st.id),
      surfaceId: shown.instance.surfaceId,
      cause: how.cause,
      step: step.id,
      components,
      shownWhen: describeGuard(st.guard),
      messages: structuredClone(shown.instance.messages) as Json[],
      ...(how.cleared ? { cleared: true } : {}),
      ...(transition ? { transition } : how.cause === "preview" ? { transition: { verdict: "not-evaluated", action: "", from: { composition: "", state: "" }, intended: [], observed: { composition: step.reference.composition, state: st.id }, text: "A preview of one state, chosen under Test conditions: not a transition, so no intent is compared." } as TransitionEvaluation } : {}),
    });
    return true;
  }

  private refuseAuthorization(step: Step | { reference: CompositionReference; title: string }, reason: string, reasons?: EligibilityReason[]): false {
    this.host.withdraw(step.reference.composition);
    if (this.display && this.display.reference.composition === step.reference.composition) this.deactivate("withdrawn", "Approval withdrawn on this device: nothing on this screen runs, and no other version is used in its place.");
    this.add({ kind: "authorization", reference: step.reference, title: step.title, text: `${sentence(reason)}.`, ...(reasons ? { reasons } : {}) });
    this.say("This screen is no longer available.", "bad");
    this.end(`${step.title} cannot be used by agents now.`);
    return false;
  }

  private end(reason: string) {
    this.ended = reason;
    // A screen still usable when the run stops becomes a record: nothing on it is sent any more.
    if (this.display?.kind === "live") this.deactivate("stopped", "The run stopped here: this screen accepts nothing more.");
    this.notify();
  }

  private recordTool(t: ToolRecord, synthetic = false, key?: string) {
    this.add({ kind: "tool", tool: t.name, input: { ...t.input, ...(key ? { idempotencyKey: key } : {}) }, summary: t.summary, ok: t.ok, ...(t.output ? { output: structuredClone(t.output) } : {}), ...(synthetic ? { synthetic: true } : {}) });
  }

  /** A planner proposal the session will not apply: recorded, said, and the run stops. Nothing it proposed happens. */
  private refuseProposal(text: string): false {
    this.add({ kind: "task", event: "proposal-refused", text });
    this.say("I could not continue: what I was about to do is not allowed by this task.", "bad");
    this.end("A planner proposal was refused.");
    return false;
  }

  /**
   * Re-evaluate what the canvas shows, now (another tab or this one changed the authority). A withdrawn or stale
   * version stops accepting anything at once; it is never restored within the session.
   */
  async authorizationChanged(): Promise<void> {
    const d = this.display;
    // A screen that accepts nothing more (a commitment, or completion) is still evaluated: a withdrawal must apply
    // to it at once, whatever else stopped it. Only one the host already refuses needs nothing more.
    if (!d || this.host.isWithdrawn(d.reference.composition)) return;
    const auth = await authorizeReference(this.ctx(), d.reference);
    if (auth.ok) return;
    this.refuseAuthorization({ reference: d.reference, title: d.title }, auth.reason, auth.reasons);
  }

  // ---- Interaction ----------------------------------------------------------------------------------------

  /** A field's or button's visible label on a screen, by input name or component id. */
  private labels(instance: Instance) {
    const components = new Map<string, Json>();
    for (const m of instance.messages as Json[]) for (const c of (m.updateComponents?.components ?? []) as Json[]) components.set(String(c.id), c);
    const labelOf = (componentId: string) => {
      const c = components.get(componentId);
      return c && typeof c.label === "string" ? c.label : null;
    };
    const input = (name: string) => {
      const b = instance.inputs.find((i) => i.name === name);
      return (b ? labelOf(b.componentId) : null) ?? sentence(name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase());
    };
    return { input };
  }

  /** A host's message about a field, with the field's rendered label in place of its name. */
  private fieldMessage(instance: Instance, name: string, message: string): string {
    const label = this.labels(instance).input(name);
    return message.startsWith(name) ? `${label}${message.slice(name.length)}` : message;
  }

  /** A real event from the rendered screen: authorized now, then given to the host in the same step. */
  async act(raw: { name: string; surfaceId: string; sourceComponentId: string; context?: Json }, label: string | null, options: { diagnostic?: boolean; message?: unknown } = {}): Promise<ActResult | null> {
    const d = this.display;
    if (!d) return null;
    const event: ActionEvent = { name: raw.name, surfaceId: raw.surfaceId, sourceComponentId: raw.sourceComponentId, context: raw.context ?? {} };
    const recordable = this.host.redact(event);
    const definition = this.ctx().loaded.library.get(d.reference.composition, d.reference.version);
    const consequential = !!definition?.actions.find((a) => a.name === event.name)?.consequential;
    const diagnostic = options.diagnostic ? { diagnostic: true } : {};
    if (d.preview && !options.diagnostic) {
      this.add({ kind: "action", reference: d.reference, label, event: recordable, accepted: false, code: "preview", reason: "a preview of one state is not part of the run", consequential, diagnostic: true });
      return null;
    }
    const known = this.host.isWithdrawn(d.reference.composition);
    const auth = await authorizeReference(this.ctx(), d.reference);
    if (!auth.ok) this.host.withdraw(d.reference.composition);
    // Accepted or refused by the host now, with nothing awaited since the authority was read. A renderer-to-agent
    // message (A2UI 1.0, P2b) is governed as the message itself: in the wrong version it is refused, never re-wrapped.
    const result = options.message !== undefined ? this.host.actMessage(options.message) : this.host.act(event);
    if (options.message !== undefined && typeof window !== "undefined") {
      const w = window as unknown as { __a2uiActionMessages?: unknown[] };
      // The allowlisted form only (action-diagnostic.ts): the raw message is validated by the host and never kept.
      (w.__a2uiActionMessages ??= []).push({ ...actionDiagnostic(options.message, recordable.context), accepted: result.accepted, ...(result.accepted ? {} : { code: result.code }) });
    }
    const summary = this.summary(d.instance, label, event, recordable, result);
    const fields = !result.accepted && result.fields ? Object.fromEntries(Object.entries(result.fields).map(([k, v]) => [k, this.fieldMessage(d.instance, k, v)])) : undefined;
    this.add({ kind: "action", reference: d.reference, label, event: recordable, accepted: result.accepted, consequential, summary, ...diagnostic, ...(result.accepted ? (result.commitment ? { key: result.commitment.key } : {}) : { code: result.code, reason: result.reason, ...(fields ? { fields } : {}), ...(result.key ? { key: result.key } : {}) }) });
    if (!result.accepted) {
      if (!auth.ok && !known && !options.diagnostic) {
        this.refuseAuthorization({ reference: d.reference, title: d.title }, auth.reason, auth.reasons);
        return result;
      }
      if (!options.diagnostic) this.say(refusedText(result), result.code === "invalid-input" ? "warn" : "bad");
      else this.notify();
      return result;
    }
    if (result.commitment) this.confirming = { event: { ...recordable }, reference: d.reference, label, key: result.commitment.key };
    this.busy = true;
    this.notify();
    try {
      await this.respond(d, event, result);
    } finally {
      this.busy = false;
      this.notify();
    }
    return result;
  }

  /** What the person did, in their words: labels, non-private values, and that a private one was not recorded. */
  private summary(instance: Instance, label: string | null, event: ActionEvent, recordable: ActionEvent, result: ActResult): string {
    const pressed = label ?? sentence(event.name.replace(/_/g, " "));
    const bound = instance.actions.find((a) => a.name === event.name && a.componentId === event.sourceComponentId);
    const carried = bound?.carries ?? [];
    if (!result.accepted || carried.length === 0) return `You pressed ${pressed}.`;
    const { input } = this.labels(instance);
    const parts = carried.map((name) => (recordable.context[name] === REDACTED ? null : recordable.context[name] === "" ? null : `${input(name)} ${String(recordable.context[name])}`)).filter(Boolean);
    const privateOnes = carried.filter((name) => recordable.context[name] === REDACTED && String(event.context[name] ?? "") !== "").map((name) => input(name));
    return `You pressed ${pressed}${parts.length ? `: ${parts.join(", ")}` : ""}.${privateOnes.length ? ` ${privateOnes.join(", ")}: private, not recorded.` : ""}`;
  }

  /** The task's answer to an accepted action, applied through the same discovery, authorization and host. */
  private async respond(d: Display, event: ActionEvent, result: Extract<ActResult, { accepted: true }>): Promise<void> {
    const task = this.task!;
    const from = { composition: d.reference.composition, state: d.instance.state };
    const definition = this.ctx().loaded.library.get(d.reference.composition, d.reference.version)!;
    const leadsTo = definition.actions.find((a) => a.name === event.name)?.leadsTo ?? [];
    const after: After = { action: event.name, from, leadsTo, focused: event.sourceComponentId };
    const sensitive = new Set(definition.inputs.filter((i) => i.sensitive).map((i) => i.name));
    const carriedPrivate = result.action.carries.some((n) => sensitive.has(n));
    // A task is never given a private value.
    const values = Object.fromEntries(Object.entries(result.values).filter(([k]) => !sensitive.has(k)));
    await this.toolDelay();
    const taskEvent = { step: d.step, action: event.name, values, payload: result.action.payload };
    const plan: Plan = this.planner.respond(task, taskEvent, this.memory, this.conditions(), this.today());
    // The session checks the proposal against the contract before anything is applied.
    const privateNames = new Set([...this.steps.values()].flatMap((s) => s.definition.inputs.filter((i) => i.sensitive).map((i) => i.name)));
    const invalid = validatePlan(task, taskEvent, plan, { consequential: !!result.commitment }, privateNames);
    if (invalid) {
      this.refuseProposal(`The proposed next step was refused: ${invalid}.`);
      return;
    }
    if (plan.tool) this.recordTool(plan.tool, false, result.commitment?.key);
    if (plan.precondition) this.add({ kind: "task", event: "precondition", id: plan.precondition.id, text: plan.precondition.text });
    if (plan.cancel) {
      this.add({ kind: "task", event: "cancelled", text: plan.cancel.text });
      this.deactivate("cancelled", `Cancelled before the ${task.consequential.noun}: nothing was committed. This screen accepts nothing more.`, { outcome: { title: "Cancelled", lines: [plan.cancel.text] } });
      this.say(plan.cancel.text);
      this.end("The task was cancelled before anything was committed.");
      return;
    }
    if (plan.commit && result.commitment) {
      const c = result.commitment;
      this.add({ kind: "commitment", key: c.key, action: c.action, reference: d.reference, status: "pending", note: "Accepted once, from its confirmation step, and kept on this device before anything ran." });
      this.deactivate("waiting", "Waiting for the outcome. Nothing will be sent twice.");
      if (plan.commit.outcome === "pending") {
        this.say("Waiting for the outcome. Nothing will be sent twice.", "warn");
        return;
      }
      await this.settle(c.key, plan.commit.outcome);
      return;
    }
    let shown = true;
    if (plan.next) {
      shown = await this.present(plan.next.step, plan.next.data, { cause: "transition", after });
      if (!shown && !this.ended) {
        const last = this.records[this.records.length - 1];
        const refusal = last?.kind === "refused-surface" ? { stage: last.stage, ...(last.rule ? { rule: last.rule } : {}) } : { stage: "unknown" };
        const said = plan.refused?.(refusal) ?? { text: "I could not show the next screen. Please try again.", tone: "warn" as Tone };
        // J6: what was typed privately for this accepted action does not stay on the screen it was typed on.
        if (carriedPrivate && this.display?.instance.surfaceId === d.instance.surfaceId) {
          const step = this.steps.get(d.step);
          if (step) await this.showStep(step, d.data, { cause: "retry", cleared: true, focused: event.sourceComponentId });
        }
        this.say(said.text, said.tone);
        return;
      }
    } else if (carriedPrivate && this.display?.instance.surfaceId === d.instance.surfaceId && !this.ended) {
      const step = this.steps.get(d.step);
      if (step) await this.showStep(step, d.data, { cause: "retry", cleared: true, focused: event.sourceComponentId });
    }
    if (shown && plan.say && !this.ended) this.say(plan.say.text, plan.say.tone);
  }

  /** Report an outcome for a commitment by its key: the simulated tool answering, or reconciling a waiting one. */
  async settle(key: string, outcome: Exclude<Outcome, "pending">, how: "tool" | "reconcile" | "conflict" = "tool"): Promise<void> {
    const task = this.task;
    const c = this.host.commitments().find((x) => x.key === key);
    if (!c) return;
    const noun = task?.consequential.noun ?? "commitment";
    const reference: CompositionReference = { composition: c.composition, version: c.version, definitionSha256: c.compositionSha256 };
    const r = this.host.settle(key, outcome);
    if (!r.ok) {
      this.add({ kind: "commitment", key, action: c.action, reference, status: c.status, note: r.code === "conflict" ? `Refused: an outcome of ${outcome} cannot follow ${c.status}. A settled outcome is never overwritten.` : `Refused: ${r.reason}.`, refused: { code: r.code, reason: r.reason }, ...(how === "conflict" ? { diagnostic: true } : {}) });
      if (how !== "conflict") this.say(`That outcome could not be recorded. The ${noun} stays ${c.status}.`, "bad");
      return;
    }
    const auth = await authorizeReference(this.ctx(), reference);
    const afterWithdrawal = !auth.ok;
    this.add({ kind: "commitment", key, action: c.action, reference, status: outcome, note: `${how === "reconcile" ? "Reconciled by its key" : "Reported by the simulated tool"}: ${outcome}.${afterWithdrawal ? " Settled after its approval stopped being current: reconciling an accepted commitment stays allowed, and nothing new runs." : ""}` });
    this.settledLast = { key, status: outcome, action: c.action };
    if (outcome === "succeeded") {
      const summary = task ? this.planner.outcome(task, this.memory) : { title: "Completed (simulated)", lines: [] };
      this.say(`${summary.title}. ${summary.lines.map((l) => (/[.!?]$/.test(l) ? l : `${l}.`)).join(" ")}`, "ok");
      if (this.display && this.display.instance.surfaceId === c.surfaceId) this.deactivate(this.display.kind === "withdrawn" ? "withdrawn" : "completed", this.display.kind === "withdrawn" ? this.display.inactive! : "Completed: this screen accepts nothing more.", { outcome: summary });
      else if (this.display) this.display = { ...this.display, outcome: summary };
      this.end(`${summary.title}.`);
    } else if (outcome === "failed") {
      this.say("That did not go through. You can try again.", "warn");
      const next = task ? this.planner.retry(task, this.memory) : null;
      const step = next ? this.steps.get(next.step) : undefined;
      if (step && next && !afterWithdrawal) await this.showStep(step, next.data, { cause: "retry" });
    } else {
      this.say("Waiting for the outcome. Nothing will be sent twice.", "warn");
    }
    this.notify();
  }

  // ---- Negative tests (decision J2) ---------------------------------------------------------------------------

  /** Whether resending the confirming action is refused by the host by construction (never re-dispatched). */
  private confirmingRefused(): boolean {
    const c = this.confirming;
    if (!c) return false;
    const current = this.host.current();
    // Refused as stale (its screen was replaced) or as a duplicate (its screen still holds its commitment).
    return current?.surfaceId !== c.event.surfaceId || this.host.commitment()?.key === c.key;
  }

  /**
   * "Send the confirming action again": the last accepted consequential action, as it was recorded (a literal
   * payload; a consequential action carries no typed input), through the same authorization and host path. It is
   * sent only when the host must refuse it, so it can never dispatch anything a second time.
   */
  async testConfirmingAgain(): Promise<ActResult | null> {
    const c = this.confirming;
    if (!c || !this.confirmingRefused()) return null;
    return this.act({ name: c.event.name, surfaceId: c.event.surfaceId, sourceComponentId: c.event.sourceComponentId, context: { ...c.event.context } }, c.label, { diagnostic: true });
  }

  /**
   * "Press an action on a replaced screen": an action of the screen the current one replaced, with nothing typed,
   * through the same path. The host refuses it as stale by construction.
   */
  async testReplacedScreen(): Promise<ActResult | null> {
    const r = this.replaced;
    if (!r || this.host.current()?.surfaceId === r.instance.surfaceId) return null;
    const a = r.instance.actions[0];
    if (!a) return null;
    const context = { ...a.payload, ...Object.fromEntries(a.carries.map((n) => [n, ""])) };
    return this.act({ name: a.name, surfaceId: r.instance.surfaceId, sourceComponentId: a.componentId, context }, null, { diagnostic: true });
  }

  /** "Report a conflicting outcome" on the last settled commitment: refused, recorded for the designer. */
  async testConflictingOutcome(): Promise<void> {
    const s = this.settledLast;
    if (!s) return;
    await this.settle(s.key, s.status === "succeeded" ? "failed" : "succeeded", "conflict");
  }

  // ---- State previews -----------------------------------------------------------------------------------------

  /** A preview of one state of the current screen's composition: governed, never a transition, never said. */
  async previewExample(scenarioId: string): Promise<boolean> {
    const d = this.display;
    if (!d) return false;
    const step = [...this.steps.values()].find((s) => s.reference.composition === d.reference.composition);
    const scenario = step?.definition.scenarios.find((s) => s.id === scenarioId);
    if (!step || !scenario) return false;
    return this.showStep(step, scenario.data as Json, { cause: "preview", ...(scenario.state ? { state: scenario.state } : {}) });
  }

  /** Back to the run after a preview: the last screen the run itself showed, shown again. */
  async resume(): Promise<boolean> {
    const last = [...this.records].reverse().find((r) => r.kind === "surface" && r.cause !== "preview");
    if (!last || last.kind !== "surface") return false;
    const step = [...this.steps.values()].find((s) => s.reference.composition === last.reference.composition)!;
    return this.showStep(step, this.planner.resume(this.task!, step.id, last.state, this.memory), { cause: "retry" });
  }
}

// ---- Read-only preflight (T2) -----------------------------------------------------------------------------------

export interface PreflightStep {
  step: string;
  title: string;
  /** The named composition (fixed), or the one suggested for a capability step; "" when none. */
  composition: string;
  mode: "fixed" | "capability";
  candidates: Candidate[];
  /** The step the run starts on, or one it needs later. */
  role: "entry" | "later";
  ok: boolean;
  chosen: CompositionReference | null;
  reason: string | null;
  /** Versions agents cannot use, and why (designer information). */
  excluded: Array<{ reference: CompositionReference; reasons: EligibilityReason[] }>;
  /** The exact composition to open in the Library to look at it or fix it. */
  open: { composition: string; version: number } | null;
}

export interface Preflight {
  task: string;
  canStart: boolean;
  steps: PreflightStep[];
  generation: number;
}

/**
 * Whether a task can run now, step by step, read-only: the same discovery and selection a run uses, recording and
 * showing nothing. It is advice. A run still discovers, selects and authorizes at each step when it gets there.
 */
export async function preflight(ctx: PlaygroundContext, task: ScriptedTask, pinned?: CompositionReference, planner: Planner = scriptedPlanner): Promise<Preflight> {
  const result = await discover(ctx);
  const catalog = agentCatalog(result);
  const entry = pinned ? (stepFor(task, pinned.composition) ?? task.start) : task.start;
  const order = [entry, ...Object.keys(task.steps).filter((s) => s !== entry)];
  const steps = order.map((id): PreflightStep => {
    const req = task.steps[id]!;
    const pick = planner.select(task, id, catalog, id === entry ? pinned : undefined);
    const named = req.composition ?? req.suggest;
    const excluded = result.excluded.filter((x) => (named ? x.reference.composition === named : false)).map((x) => ({ reference: x.reference, reasons: x.reasons }));
    const versions = named ? (ctx.loaded.library.entry(named)?.versions ?? []) : [];
    const newest = versions.length ? versions[versions.length - 1]! : null;
    const open = pick.ok ? { composition: pick.chosen.reference.composition, version: pick.chosen.reference.version } : id === entry && pinned ? { composition: pinned.composition, version: pinned.version } : newest && named ? { composition: named, version: newest.version } : null;
    return { step: id, title: req.title, composition: named ?? "", mode: req.select, role: id === entry ? "entry" : "later", ok: pick.ok, chosen: pick.ok ? pick.chosen.reference : null, reason: pick.ok ? null : pick.reason, excluded, candidates: pick.candidates, open };
  });
  return { task: task.id, canStart: steps[0]!.ok, steps, generation: catalog.authorizationGeneration };
}

// ---- Evaluation and plain language ----------------------------------------------------------------------------

/** Compare an action's declared intent with what the returned data chose. Intent is never followed, only compared. */
export function evaluate(after: { action: string; from: { composition: string; state: string }; leadsTo: string[] }, shown: ShowResult): TransitionEvaluation {
  const base = { action: after.action, from: after.from, intended: after.leadsTo };
  if (!shown.ok) {
    return { ...base, verdict: "refused", observed: null, text: `Refused by the rules that apply: the next screen was not shown, so no state was reached.${after.leadsTo.length ? ` It was intended to lead to ${after.leadsTo.join(" or ")}.` : ""}` };
  }
  const observed = { composition: shown.instance.composition, state: shown.instance.state };
  if (after.leadsTo.length === 0) {
    return { ...base, verdict: "none-declared", observed, text: observed.composition === after.from.composition ? `No intended next state is declared for “${after.action}”. The data chose ${observed.state}.` : `No intended next state is declared for “${after.action}”. It led to another composition (${observed.composition}, ${observed.state}); intent names states within one composition.` };
  }
  const match = observed.composition === after.from.composition && after.leadsTo.includes(observed.state);
  return match
    ? { ...base, verdict: "matches", observed, text: `Matches the intended transition: “${after.action}” was intended to lead to ${after.leadsTo.join(" or ")}, and the data chose ${observed.state}.` }
    : { ...base, verdict: "does-not-match", observed, text: `Does not match the intended transition: “${after.action}” was intended to lead to ${after.leadsTo.join(" or ")}, but the data chose ${observed.composition === after.from.composition ? observed.state : `${observed.composition} (${observed.state})`}.` };
}

const RULES: Record<string, string> = {
  "rule.review-offers-alternatives": "a review before a transaction needs at least two options to compare.",
};

/** A refused screen, for the designer (the trace): the rule or stage that refused it. */
function plainRefusal(refusal: Json): string {
  const rule = refusal.failures?.[0]?.rule as string | undefined;
  if (rule && RULES[rule]) return `A design rule refused it: ${RULES[rule]}`;
  if (refusal.stage === "data") return "The data does not fit the composition's own data rules.";
  if (refusal.stage === "withdrawn") return "Its approval is withdrawn.";
  if (refusal.stage === "needs-recheck") return "It needs a new check.";
  if (refusal.stage === "outcome-pending") return "An earlier outcome is not known yet, so nothing replaces its screen.";
  if (rule) return `A design rule refused it (${rule}).`;
  return `${sentence(String(refusal.reason))}.`;
}

/** What the agent says to the person about a refused action: no keys, surfaces or identifiers. */
function refusedText(r: Extract<ActResult, { accepted: false }>): string {
  switch (r.code) {
    case "invalid-input":
      return "Some details need fixing. What you typed stays.";
    case "duplicate":
      return "Refused as a duplicate: this was already sent once, and it is not sent again.";
    case "locked":
      return "This screen already accepted its action, so it accepts nothing more.";
    case "stale":
      return "That screen is no longer the current one, so nothing on it runs.";
    case "withdrawn":
      return "This screen is no longer available.";
    case "needs-confirmation":
      return "That runs only from its confirmation screen.";
    default:
      return "That could not be done.";
  }
}

const sentence = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** Whether a value anywhere in a recorded structure is the private marker (for tests and the inspector). */
export const isRedacted = (v: unknown) => v === REDACTED;
