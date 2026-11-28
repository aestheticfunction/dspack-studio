/**
 * A Playground session (experimental, local and synthetic): a scripted task, run by the deterministic simulated
 * agent, through exact-version discovery, the one eligibility gate and one governed host.
 *
 * - One host governs the whole session (createHost, include): the screen a person sees is its current surface,
 *   so pressing anything on an earlier screen is refused as stale, and every replacement deletes the screen
 *   before it.
 * - Discovery and resolve() stay read-only. A session resolves each step's exact version through the same
 *   authorization (authorizeReference) and keeps the host, so a person can type into the screen and press it.
 * - The next screen is chosen only by the data the simulated tool returns, through the pipeline's own state
 *   selection. An action's declared intent (leadsTo) is compared with what happened, and never followed.
 *
 * The acceptance boundary on this device. Authorization is never carried over from an earlier step:
 * - before an action is given to the host, the authority is read and the exact version evaluated, and the host
 *   accepts or refuses it in the same synchronous step, with nothing awaited in between;
 * - before a new screen is shown, and again once it has been prepared (rendering is asynchronous), the
 *   authority is read again; a screen prepared across a withdrawal is never exposed;
 * - a tool's answer is presented only through the same check, so a withdrawal while the tool ran applies;
 * - a withdrawal makes the session's host refuse that composition from then on (host.withdraw). Nothing
 *   restores it within the session and nothing else is used in its place: a new session is needed;
 * - an accepted commitment can still be reconciled by its key after a withdrawal (host.settle), which is the
 *   one path that stays open.
 * Another tab's withdrawal applies once it has landed in the authority before one of these reads. Two tabs are
 * not atomic: an action read as authorized here can be accepted at the instant another tab withdraws.
 *
 * What is recorded (the timeline, the trace and its export) is built from redacted events only (host.redact):
 * a private value reaches the simulated tool that needs it, once, and is never recorded or kept.
 */
import { createHost, describeGuard, REDACTED, type ActionEvent, type ActResult, type CompositionDefinition, type FocusHint, type Host, type Instance, type Outcome, type ShowResult } from "@dspack-studio/composer-core/compositions";
import { commitmentJournal, keptCommitments, pendingFor, type ListableStore } from "./commitments";
import { agentCatalog, authorizeReference, discover, type CompositionReference, type DiscoveryContext, type DiscoveryResult } from "./discovery";
import type { EligibilityReason } from "./eligibility";
import { DEFAULT_QUERY, reserveOutcome, searchHotels, selectFor, unacceptable, withSelection, type Query, type ScriptedTask, type ToolBehaviour } from "./simulator";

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

export type SessionRecord = { n: number } & (
  | { kind: "request"; text: string }
  | { kind: "agent"; text: string; tone?: "ok" | "warn" | "bad" }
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
    }
  | { kind: "surface"; reference: CompositionReference; title: string; state: string; stateTitle: string; surfaceId: string; cause: "start" | "transition" | "preview" | "retry"; transition?: TransitionEvaluation; components: number; shownWhen: string; messages: Json[] }
  | { kind: "refused-surface"; reference: CompositionReference; title: string; stage: string; reason: string; plain: string; transition?: TransitionEvaluation; rule?: string }
  | { kind: "action"; reference: CompositionReference; label: string | null; event: ActionEvent; accepted: boolean; code?: string; reason?: string; fields?: Record<string, string>; consequential: boolean; key?: string }
  | { kind: "tool"; tool: string; input: Json; summary: string; ok: boolean }
  | { kind: "commitment"; key: string; action: string; reference: CompositionReference; status: Outcome; note: string; refused?: { code: string; reason: string } }
  | { kind: "authorization"; reference: CompositionReference; title: string; text: string; reasons?: EligibilityReason[] }
);

/** What the canvas shows: the current surface, and whether it still accepts anything. */
export interface Display {
  instance: Instance;
  reference: CompositionReference;
  title: string;
  /** Why it no longer accepts anything, when it does not (withdrawn, locked by a commitment, ended). */
  inactive: string | null;
  focus: FocusHint;
  /** The isolated preview of an example, never a runtime transition. */
  preview: boolean;
}

type Step = { id: string; reference: CompositionReference; title: string; data: Json; definition: CompositionDefinition };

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
}

const titleOf = (c: CompositionDefinition) => c.name;

/** One Playground session. Every method that changes it records what happened and notifies. */
export class PlaygroundSession {
  readonly host: Host;
  private records: SessionRecord[] = [];
  private display: Display | null = null;
  private busy = false;
  private ended: string | null = null;
  private n = 0;
  private listeners = new Set<() => void>();
  /** The session's steps, by id: the exact version each step uses once it is resolved. */
  private steps = new Map<string, Step>();
  /** The last query and results the simulated agent has: what it answers the next action from (no private value). */
  private query: Query | null = null;
  private results: Json | null = null;
  /** The results with the person's choice, once a hotel is chosen: what a retry or a resumed journey shows. */
  private chosen: Json | null = null;
  private settledLast: SessionSnapshot["settled"] = null;
  private task: ScriptedTask | null = null;

  private constructor(
    private readonly ctx: () => PlaygroundContext,
    host: Host,
    private readonly behaviour: () => ToolBehaviour,
    /** Awaited by each simulated tool call (tests interleave a withdrawal here). */
    private readonly toolDelay: () => Promise<void>,
  ) {
    this.host = host;
  }

  static async create(ctx: () => PlaygroundContext, options: { behaviour: () => ToolBehaviour; toolDelay?: () => Promise<void> }): Promise<PlaygroundSession> {
    const c = ctx();
    // The journal records, with each commitment, the authorization generation of the version it was accepted on.
    let session: PlaygroundSession | null = null;
    const generation = () => {
      const d = session?.display;
      return d ? (ctx().approvalGen.get(`${d.reference.composition}@${d.reference.version}`) ?? 0) : 0;
    };
    const host = await createHost({ governor: c.governor, compositions: [], ...(c.store ? { journal: commitmentJournal(c.store, generation) } : {}) });
    session = new PlaygroundSession(ctx, host, options.behaviour, options.toolDelay ?? (() => Promise.resolve()));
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
    };
  }

  /** The machine-readable trace: what is recorded, and nothing else. */
  trace(): Json {
    return { schema: "composer.playground-trace/1", scope: "local-synthetic", task: this.task?.id ?? null, session: this.host.session, records: structuredClone(this.records) };
  }

  private add(r: Omit<SessionRecord, "n"> & Record<string, unknown>) {
    this.records.push({ ...(r as object), n: ++this.n } as SessionRecord);
    this.notify();
  }
  private notify() {
    for (const l of this.listeners) l();
  }
  private say(text: string, tone?: "ok" | "warn" | "bad") {
    this.add({ kind: "agent", text, ...(tone ? { tone } : {}) });
  }

  // ---- Running a task -----------------------------------------------------------------------------------------

  /** A request no scripted task matches: said plainly, and nothing runs. */
  unsupported(request: string, reason: string): void {
    this.add({ kind: "request", text: request });
    this.say(reason, "warn");
  }

  /** Start a scripted task. `pinned`: the exact version the Playground was launched on from the Library. */
  async start(task: ScriptedTask, request: string, matched: string, pinned?: CompositionReference): Promise<void> {
    this.task = task;
    this.add({ kind: "request", text: request });
    this.say(`This is the scripted task “${task.title}” (your request says “${matched}”). ${task.summary} Everything here is simulated: nothing is booked or paid.`);
    const pinnedStep = pinned ? Object.entries(task.steps).find(([, r]) => r.composition === pinned.composition)?.[0] : undefined;
    if (pinnedStep === "results") {
      this.query = { ...DEFAULT_QUERY };
      const r = searchHotels(this.query);
      if (!r.ok) return;
      this.results = r.value;
      this.say(`You started on Hotel results, so I use a synthetic search for ${DEFAULT_QUERY.destination}, ${DEFAULT_QUERY.guests} guests, ${DEFAULT_QUERY.checkIn} to ${DEFAULT_QUERY.checkOut}.`);
      await this.present("results", r.value, { cause: "start", pinned });
      return;
    }
    await this.present(task.start, {}, { cause: "start", ...(pinned && pinnedStep === task.start ? { pinned } : {}) });
  }

  /**
   * Discover, choose and authorize the exact version a step uses, then show its next screen from `data`. The
   * step's version is chosen once per session; later screens of the same step use exactly that version.
   */
  private async present(stepId: string, data: Json, how: { cause: "start" | "transition" | "retry"; pinned?: CompositionReference; after?: { action: string; from: { composition: string; state: string }; leadsTo: string[]; focused?: string } }): Promise<boolean> {
    const task = this.task!;
    const req = task.steps[stepId]!;
    let step = this.steps.get(stepId);
    if (!step) {
      const ctx = this.ctx();
      const result: DiscoveryResult = await discover(ctx, { examples: true });
      const catalog = agentCatalog(result);
      const title = ctx.loaded.library.entry(req.composition)?.versions[0]?.name ?? req.composition;
      const pick = selectFor(catalog, req, title, how.pinned);
      const excluded = result.excluded.filter((x) => x.reference.composition === req.composition).map((x) => ({ reference: x.reference, reasons: x.reasons }));
      if (!pick.ok) {
        this.add({ kind: "discovered", step: stepId, title, chosen: null, why: [], refused: pick.reason, considered: pick.considered, generation: catalog.authorizationGeneration, excluded });
        this.say(pick.reason, "bad");
        this.end("The task cannot continue: no eligible version meets this step.");
        return false;
      }
      this.add({ kind: "discovered", step: stepId, title, chosen: pick.chosen.reference, why: pick.why, considered: pick.considered, generation: catalog.authorizationGeneration, excluded });
      const definition = ctx.loaded.library.get(pick.chosen.reference.composition, pick.chosen.reference.version)!;
      step = { id: stepId, reference: pick.chosen.reference, title: `${titleOf(definition)} v${definition.version}`, data, definition };
      // Join the session's host, with the version's own current check, after authorizing the exact reference.
      const auth = await authorizeReference(ctx, step.reference);
      if (!auth.ok) return this.refuseAuthorization(step, auth.reason, auth.reasons);
      const included = await this.host.include(definition, pendingFor(keptCommitments(ctx.store), definition.id, definition.version));
      if (!included.included) {
        this.say(`Not used: ${included.reason}.`, "bad");
        return false;
      }
      const approval = ctx.checks.get(`${definition.id}@${definition.version}`)?.approval;
      if (!approval || !this.host.approve(definition.id, approval).approved) return this.refuseAuthorization(step, "its current check could not authorize it in this session");
      this.steps.set(stepId, step);
    }
    return this.showStep(step, data, how);
  }

  private async showStep(step: Step, data: Json, how: { cause: "start" | "transition" | "retry" | "preview"; after?: { action: string; from: { composition: string; state: string }; leadsTo: string[]; focused?: string }; state?: string }): Promise<boolean> {
    const before = await authorizeReference(this.ctx(), step.reference);
    if (!before.ok) return this.refuseAuthorization(step, before.reason, before.reasons);
    const shown = await this.host.show(step.reference.composition, { data, ...(how.state ? { state: how.state } : {}), ...(how.after?.focused ? { focused: how.after.focused } : {}) });
    // Rendering is asynchronous: authorize again before anything prepared across a change is exposed.
    const after = await authorizeReference(this.ctx(), step.reference);
    if (!after.ok) {
      this.host.withdraw(step.reference.composition);
      if (this.display) this.display = { ...this.display, inactive: "Its approval was withdrawn while the next screen was prepared: nothing on it runs." };
      this.add({ kind: "authorization", reference: step.reference, title: step.title, text: "The approval was withdrawn while the next screen was being prepared, so that screen was never shown.", ...(after.reasons ? { reasons: after.reasons } : {}) });
      this.say(`${step.title} is no longer eligible: ${after.reason}. Nothing new is shown from it, and no other version is used in its place.`, "bad");
      this.end("Authorization was withdrawn during the session.");
      return false;
    }
    const transition = how.after ? evaluate(how.after, shown) : undefined;
    if (!shown.ok) {
      const refusal = shown.refusal as Json;
      const rule = refusal.failures?.[0]?.rule as string | undefined;
      const plain = plainRefusal(refusal);
      this.add({ kind: "refused-surface", reference: step.reference, title: step.title, stage: String(refusal.stage), reason: String(refusal.reason), plain, ...(transition ? { transition } : {}), ...(rule ? { rule } : {}) });
      this.say(`${step.title} could not show that: ${plain} ${this.display ? "The previous screen stays." : ""}`.trim(), "warn");
      return false;
    }
    const st = step.definition.states.find((s) => s.id === shown.instance.state)!;
    const components = shown.instance.messages.reduce((k, m) => k + ((((m as Json).updateComponents?.components ?? []) as unknown[]).length), 0);
    this.display = { instance: shown.instance, reference: step.reference, title: step.title, inactive: null, focus: shown.focus, preview: how.cause === "preview" };
    this.add({
      kind: "surface",
      reference: step.reference,
      title: step.title,
      state: st.id,
      stateTitle: st.title ?? sentence(st.id),
      surfaceId: shown.instance.surfaceId,
      cause: how.cause,
      components,
      shownWhen: describeGuard(st.guard),
      messages: structuredClone(shown.instance.messages) as Json[],
      ...(transition ? { transition } : how.cause === "preview" ? { transition: { verdict: "not-evaluated", action: "", from: { composition: "", state: "" }, intended: [], observed: { composition: step.reference.composition, state: st.id }, text: "An isolated example, chosen in the controls: not a transition, so no intent is compared." } as TransitionEvaluation } : {}),
    });
    return true;
  }

  private refuseAuthorization(step: Step | { reference: CompositionReference; title: string }, reason: string, reasons?: EligibilityReason[]): false {
    this.host.withdraw(step.reference.composition);
    if (this.display && this.display.reference.composition === step.reference.composition) this.display = { ...this.display, inactive: "Not eligible for agents now: nothing on this screen runs." };
    this.add({ kind: "authorization", reference: step.reference, title: step.title, text: `${sentence(reason)}.`, ...(reasons ? { reasons } : {}) });
    this.say(`${step.title} is not eligible for agents now, so nothing new is shown from it and nothing on it runs. No other version is used in its place.`, "bad");
    this.end("Authorization is not current for a composition this session uses.");
    return false;
  }

  private end(reason: string) {
    this.ended = reason;
    this.notify();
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

  /** A real event from the rendered screen: authorized now, then given to the host in the same step. */
  async act(raw: { name: string; surfaceId: string; sourceComponentId: string; context?: Json }, label: string | null): Promise<ActResult | null> {
    const d = this.display;
    if (!d) return null;
    const event: ActionEvent = { name: raw.name, surfaceId: raw.surfaceId, sourceComponentId: raw.sourceComponentId, context: raw.context ?? {} };
    const recordable = this.host.redact(event);
    const definition = this.ctx().loaded.library.get(d.reference.composition, d.reference.version);
    const consequential = !!definition?.actions.find((a) => a.name === event.name)?.consequential;
    if (d.preview) {
      this.add({ kind: "action", reference: d.reference, label, event: recordable, accepted: false, code: "preview", reason: "an isolated example is not part of the journey", consequential });
      this.say("This is an isolated example from the controls, so nothing it sends is run. Continue the journey to see what an action does.", "warn");
      return null;
    }
    const known = this.host.isWithdrawn(d.reference.composition);
    const auth = await authorizeReference(this.ctx(), d.reference);
    if (!auth.ok) {
      this.host.withdraw(d.reference.composition);
    }
    // Accepted or refused by the host now, with nothing awaited since the authority was read.
    const result = this.host.act(event);
    this.add({ kind: "action", reference: d.reference, label, event: recordable, accepted: result.accepted, consequential, ...(result.accepted ? (result.commitment ? { key: result.commitment.key } : {}) : { code: result.code, reason: result.reason, ...(result.fields ? { fields: result.fields } : {}), ...(result.key ? { key: result.key } : {}) }) });
    if (!result.accepted) {
      // Said once: a session that already refuses this composition only says the action was refused.
      if (!auth.ok && !known) {
        this.refuseAuthorization({ reference: d.reference, title: d.title }, auth.reason, auth.reasons);
        return result;
      }
      this.say(refusedText(result), result.code === "invalid-input" ? "warn" : "bad");
      if (result.code === "duplicate" || result.code === "locked") this.notify();
      return result;
    }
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

  /** The simulated agent's answer to an accepted action: a synthetic tool, then the next screen it chooses. */
  private async respond(d: Display, event: ActionEvent, result: Extract<ActResult, { accepted: true }>): Promise<void> {
    const from = { composition: d.reference.composition, state: d.instance.state };
    const definition = this.ctx().loaded.library.get(d.reference.composition, d.reference.version)!;
    const leadsTo = definition.actions.find((a) => a.name === event.name)?.leadsTo ?? [];
    const after = { action: event.name, from, leadsTo, focused: event.sourceComponentId };
    const behaviour = this.behaviour();
    const payload = result.action.payload;
    switch (event.name) {
      case "search":
      case "search_again": {
        const values = result.values;
        const q: Query = event.name === "search" ? { destination: values.destination ?? "", checkIn: values.checkIn ?? "", checkOut: values.checkOut ?? "", guests: Number(values.guests) } : { ...(this.query ?? DEFAULT_QUERY), destination: values.destination ?? "" };
        await this.toolDelay();
        const r = searchHotels(q);
        // The tool's input as recorded: never a private value (the tool does not read one).
        this.add({ kind: "tool", tool: "search_hotels", input: { destination: q.destination, checkIn: q.checkIn, checkOut: q.checkOut, guests: q.guests }, summary: `search_hotels ${r.summary}.`, ok: r.ok });
        if (!r.ok) {
          this.say(`The search tool could not use that: ${r.errors.join(" ")}`, "warn");
          if (event.name === "search") await this.present("search", { errors: r.errors }, { cause: "transition", after });
          return;
        }
        this.query = q;
        this.results = r.value;
        const data = behaviour === "unacceptable-data" ? unacceptable(r.value) : r.value;
        const shown = await this.present("results", data, { cause: "transition", after });
        if (shown) this.say(r.value.hotels.length === 0 ? `Nothing was found for ${r.value.destination}. Try another destination from this screen.` : `I found ${r.value.hotels.length} synthetic ${r.value.hotels.length === 1 ? "hotel" : "hotels"} in ${r.value.destination} for ${r.value.nights} ${r.value.nights === 1 ? "night" : "nights"}. Choose one to see the confirmation.`);
        return;
      }
      case "choose": {
        const hotelId = String(payload.hotelId);
        await this.toolDelay();
        const results = this.results!;
        const next = behaviour === "unexpected-next" ? results : behaviour === "unacceptable-data" ? unacceptable(results) : withSelection(results, hotelId);
        this.add({ kind: "tool", tool: "hold_choice", input: { hotelId }, summary: behaviour === "unexpected-next" ? "hold_choice returned the results again, without the selection (simulated unexpected data)." : behaviour === "unacceptable-data" ? "hold_choice returned data with a stay of zero nights (simulated unacceptable data)." : `hold_choice returned the choice of ${next?.selection?.name ?? hotelId}, with its total.`, ok: !!next });
        if (!next) return;
        if (next.selection) this.chosen = next;
        if (await this.present("results", next, { cause: "transition", after })) {
          if (behaviour === "normal") this.say(`Check the details of ${next.selection.name}, then confirm the simulated reservation, or go back.`);
        }
        return;
      }
      case "back": {
        await this.present("results", this.results!, { cause: "transition", after });
        return;
      }
      case "new_search": {
        await this.present("search", {}, { cause: "transition", after });
        return;
      }
      case "reserve": {
        const c = result.commitment!;
        this.add({ kind: "commitment", key: c.key, action: c.action, reference: d.reference, status: "pending", note: "Accepted once, from its confirmation step, and kept on this device before anything ran." });
        this.display = { ...d, inactive: "This screen accepted the reservation: it accepts nothing more until it is replaced." };
        await this.toolDelay();
        const outcome = reserveOutcome(behaviour);
        this.add({ kind: "tool", tool: "reserve_hotel", input: { hotelId: String(payload.hotelId), idempotencyKey: c.key }, summary: outcome === "pending" ? "reserve_hotel has no outcome yet (simulated)." : `reserve_hotel reported ${outcome} (simulated; nothing was booked).`, ok: outcome === "succeeded" });
        if (outcome === "pending") {
          this.say("The simulated reservation has no outcome yet. The screen stays, and pressing again sends nothing. Reconcile it by its key in the controls.", "warn");
          return;
        }
        await this.settle(c.key, outcome);
        return;
      }
      default:
        this.say(`The simulated agent has no scripted response to “${event.name}”. The host accepted it; nothing else happens.`, "warn");
    }
  }

  /** Report an outcome for a commitment by its key: the simulated tool answering, or reconciling after unknown. */
  async settle(key: string, outcome: Exclude<Outcome, "pending">, how: "tool" | "reconcile" | "conflict" = "tool"): Promise<void> {
    const c = this.host.commitments().find((x) => x.key === key);
    if (!c) return;
    const reference: CompositionReference = { composition: c.composition, version: c.version, definitionSha256: c.compositionSha256 };
    const r = this.host.settle(key, outcome);
    if (!r.ok) {
      this.add({ kind: "commitment", key, action: c.action, reference, status: c.status, note: r.code === "conflict" ? `Refused: an outcome of ${outcome} cannot follow ${c.status}. A settled outcome is never overwritten.` : `Refused: ${r.reason}.`, refused: { code: r.code, reason: r.reason } });
      this.say(r.code === "conflict" ? `The conflicting outcome (${outcome}) was refused: the reservation is already ${c.status}, and that is final.` : `The outcome could not be recorded: ${r.reason}.`, "bad");
      return;
    }
    const auth = await authorizeReference(this.ctx(), reference);
    const afterWithdrawal = !auth.ok;
    this.add({ kind: "commitment", key, action: c.action, reference, status: outcome, note: `${how === "reconcile" ? "Reconciled by its key" : "Reported by the simulated tool"}: ${outcome}.${afterWithdrawal ? " Settled after its approval stopped being current: reconciling an accepted commitment stays allowed, and nothing new runs." : ""}` });
    this.settledLast = { key, status: outcome, action: c.action };
    if (outcome === "succeeded") {
      this.say(`Reserved (simulated): ${this.chosen?.selection?.name ?? "the chosen hotel"}. Nothing was booked or paid; this is a synthetic outcome.`, "ok");
      if (this.display) this.display = { ...this.display, inactive: "Completed: the simulated reservation succeeded. This screen accepts nothing more." };
      this.end("The simulated reservation succeeded.");
    } else if (outcome === "failed") {
      this.say("The simulated reservation failed. Trying again is safe: it is a new screen with a new key.", "warn");
      const step = this.steps.get("results");
      if (step && !afterWithdrawal && this.chosen) await this.showStep(step, this.chosen, { cause: "retry" });
      else if (afterWithdrawal) this.say("Nothing new is shown: its approval is not current.", "bad");
    } else {
      this.say("The outcome is unknown. Nothing is sent again; reconcile it by its key in the controls.", "warn");
    }
    this.notify();
  }

  /** An isolated example of the current screen's composition: a governed surface, never a transition. */
  async previewExample(scenarioId: string): Promise<boolean> {
    const d = this.display;
    if (!d) return false;
    const step = [...this.steps.values()].find((s) => s.reference.composition === d.reference.composition);
    const scenario = step?.definition.scenarios.find((s) => s.id === scenarioId);
    if (!step || !scenario) return false;
    this.say(`Showing the “${scenario.title ?? scenarioId}” example of ${step.title} on its own. It is not part of the journey.`);
    return this.showStep(step, scenario.data as Json, { cause: "preview", ...(scenario.state ? { state: scenario.state } : {}) });
  }

  /** Resume the journey after an isolated example: the last screen the journey itself showed, again. */
  async resume(): Promise<boolean> {
    const last = [...this.records].reverse().find((r) => r.kind === "surface" && r.cause !== "preview");
    if (!last || last.kind !== "surface") return false;
    const step = [...this.steps.values()].find((s) => s.reference.composition === last.reference.composition)!;
    const data = step.id === "results" ? (last.state === "confirm" && this.chosen ? this.chosen : this.results!) : {};
    this.say("Back to the journey.");
    return this.showStep(step, data, { cause: "retry" });
  }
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

function plainRefusal(refusal: Json): string {
  const rule = refusal.failures?.[0]?.rule as string | undefined;
  if (rule && RULES[rule]) return `A design rule refuses it: ${RULES[rule]}`;
  if (refusal.stage === "data") return "the data does not fit the composition's own data rules.";
  if (refusal.stage === "withdrawn") return "its approval is withdrawn.";
  if (refusal.stage === "needs-recheck") return "it needs a new check.";
  if (refusal.stage === "outcome-pending") return "an earlier reservation has no outcome yet, so nothing replaces its screen.";
  if (rule) return `a design rule refuses it (${rule}).`;
  return `${String(refusal.reason)}.`;
}

function refusedText(r: Extract<ActResult, { accepted: false }>): string {
  switch (r.code) {
    case "invalid-input":
      return `Some details need fixing before searching: ${Object.values(r.fields ?? {}).join("; ")}. What you typed stays.`;
    case "duplicate":
      return "Refused as a duplicate: this reservation was already accepted once, and it is not sent again.";
    case "locked":
      return "This screen already accepted a reservation, so it accepts nothing more.";
    case "stale":
      return "That screen is no longer the current one, so nothing on it runs.";
    case "withdrawn":
      return "Its approval was withdrawn, so nothing on this screen runs.";
    case "needs-confirmation":
      return "A consequential action runs only from its confirmation screen.";
    default:
      return `Refused (${r.code}): ${r.reason}.`;
  }
}

const sentence = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** Whether a value anywhere in a recorded structure is the private marker (for tests and the inspector). */
export const isRedacted = (v: unknown) => v === REDACTED;
