"use client";

/**
 * The Interactive Playground (experimental, local and synthetic): a designer experiences an agent-driven journey
 * on the approved compositions, and inspects it when they want to.
 *
 * The workspace is the Library's own canvas-first frame and panel conventions: the conversation on the left, the
 * rendered composition at the centre, the execution inspector on the right. The journey is run by the
 * deterministic simulated agent (simulator.ts) through a session (session.ts): exact-version discovery, the one
 * eligibility gate, one governed host, the existing A2UI emission and Composer's own canvas. Nothing is booked,
 * paid or sent anywhere, and no model is used.
 *
 * What a designer reads first is in words: what the agent did, what is on screen, why. Exact references,
 * hashes, raw events and protocol messages stay one disclosure deeper.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { A2uiCanvas, type A2uiClientAction } from "@dspack-studio/a2ui-ingest";
import type { Instance } from "@dspack-studio/composer-core/compositions";
import { canvasScopeFor, registryFor } from "../../app/registries";
import type { Authority } from "./authority";
import type { CompositionReference } from "./discovery";
import { Icon } from "./icons";
import { PlaygroundSession, type PlaygroundContext, type SessionRecord, type SessionSnapshot, type Verdict } from "./session";
import { BEHAVIOURS, FIXTURES, matchGoal, TASKS, type ToolBehaviour } from "./simulator";

type Json = Record<string, any>;
type Panel = "library" | "inspector";
export type PlaygroundLaunch = { reference: CompositionReference; title: string; n: number } | null;
/** What outlives the view while the designer visits the Library: the running session and the tool behaviour. */
export interface PlaygroundKeep {
  session: PlaygroundSession | null;
  behaviour: ToolBehaviour;
  /** The last launch from the Library already started, so returning to the Playground does not start it again. */
  launched: number | null;
}

export interface PlaygroundProps {
  layout: "wide" | "medium" | "narrow";
  open: Record<Panel, boolean>;
  togglePanel: (p: Panel) => void;
  showInspector: () => void;
  drawerProps: (p: Panel) => Record<string, unknown>;
  panelRef: (p: Panel, el: HTMLElement | null) => void;
  toggleRef: (p: Panel, el: HTMLButtonElement | null) => void;
  context: () => PlaygroundContext | null;
  authority: Authority | null;
  launch: PlaygroundLaunch;
  keep: PlaygroundKeep;
  /** Withdraw an exact version's approval on this device, as the Library does; returns why not, or null. */
  withdraw: (ref: CompositionReference) => Promise<string | null>;
  openInLibrary: (ref: CompositionReference) => void;
  catalog: Json;
  announce: (text: string) => void;
}

const VERDICT: Record<Verdict, { label: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  matches: { label: "Matches intended transition", tone: "ok" },
  "does-not-match": { label: "Does not match intended transition", tone: "warn" },
  "none-declared": { label: "No transition intention declared", tone: "neutral" },
  refused: { label: "Transition refused by applicable rules", tone: "bad" },
  "not-evaluated": { label: "Isolated example, not a transition", tone: "neutral" },
};

const CODE: Record<string, string> = {
  "invalid-input": "Refused: some details are not valid",
  duplicate: "Refused as a duplicate",
  locked: "Refused: this screen accepts nothing more",
  stale: "Refused: not the current screen",
  withdrawn: "Refused: approval withdrawn",
  "needs-recheck": "Refused: needs a new check",
  "payload-mismatch": "Refused: what it sent is not this button's own",
  unauthorized: "Refused: not a declared action",
  "needs-confirmation": "Refused: needs its confirmation step",
  unrecorded: "Refused: could not be recorded",
  preview: "Not run: an isolated example",
};

/** "checkIn" -> "check in". */
const words = (name: string) => name.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
const sentence = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

function labelOf(instance: Instance, componentId: string): string | null {
  for (const m of instance.messages as Json[])
    for (const c of (m.updateComponents?.components ?? []) as Json[]) if (c.id === componentId) return typeof c.label === "string" ? c.label : typeof c.confirmLabel === "string" ? c.confirmLabel : null;
  return null;
}

/** What an action sent, in words; a private value is always said as private, never shown. */
function sent(context: Json): string {
  const entries = Object.entries(context);
  if (entries.length === 0) return "nothing else";
  return entries.map(([k, v]) => (v === "[sensitive]" ? `${words(k)} (private, not recorded)` : `${words(k)} ${v === "" ? "(empty)" : `“${String(v)}”`}`)).join(", ");
}

const refText = (r: CompositionReference) => `${r.composition} v${r.version}`;

export function PlaygroundView(props: PlaygroundProps) {
  const { layout, open, context, authority, launch, announce, keep } = props;
  const [session, setSession] = useState<PlaygroundSession | null>(keep.session);
  const [snap, setSnap] = useState<SessionSnapshot | null>(() => keep.session?.snapshot() ?? null);
  const [behaviour, setBehaviourState] = useState<ToolBehaviour>(keep.behaviour);
  const setBehaviour = (b: ToolBehaviour) => {
    keep.behaviour = b;
    setBehaviourState(b);
  };
  const [goal, setGoal] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawNote, setWithdrawNote] = useState<string | null>(null);
  const [example, setExample] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sessionRef = useRef<PlaygroundSession | null>(keep.session);
  // A session kept while the designer visited the Library: follow it again.
  useEffect(() => {
    const s = keep.session;
    if (!s) return;
    setSnap(s.snapshot());
    return s.subscribe(() => setSnap(s.snapshot()));
  }, [keep]);
  const logEnd = useRef<HTMLLIElement>(null);

  const begin = useCallback(
    async (request: string, pinned?: { reference: CompositionReference; title: string }) => {
      const ctx = context();
      if (!ctx) return;
      const next = await PlaygroundSession.create(() => context() ?? ctx, { behaviour: () => keep.behaviour });
      sessionRef.current = next;
      keep.session = next;
      setSession(next);
      setSelected(null);
      setExample("");
      setConfirmWithdraw(false);
      setWithdrawNote(null);
      next.subscribe(() => setSnap(next.snapshot()));
      setSnap(next.snapshot());
      if (pinned) {
        const task = TASKS.find((t) => Object.values(t.steps).some((s) => s.composition === pinned.reference.composition));
        if (!task) {
          next.unsupported(request, `The simulated agent has no scripted task that uses ${pinned.title}, so it cannot run a journey with it. It can run: ${TASKS.map((t) => `“${t.title}”`).join(", ")}.`);
          return;
        }
        await next.start(task, request, pinned.title, pinned.reference);
      } else {
        const m = matchGoal(request);
        if (!m.ok) next.unsupported(request, m.reason);
        else await next.start(m.task, request, m.matched);
      }
      const after = next.snapshot();
      const lastAgent = [...after.records].reverse().find((r) => r.kind === "agent");
      if (lastAgent && lastAgent.kind === "agent") announce(lastAgent.text);
      setTimeout(() => headingRef.current?.focus(), 0);
    },
    [context, announce, keep],
  );

  // Launched from the Library on an exact version ("Test in Playground").
  useEffect(() => {
    if (!launch || keep.launched === launch.n) return;
    keep.launched = launch.n;
    void begin(`Test ${launch.title} v${launch.reference.version} in the Playground`, launch);
  }, [launch, begin, keep]);

  // Another tab (or the Library) changed the authority: the session re-evaluates what it shows, at once.
  useEffect(() => {
    if (!authority) return;
    return authority.subscribe(() => void sessionRef.current?.authorizationChanged());
  }, [authority]);

  const display = snap?.display ?? null;
  const records = snap?.records ?? [];
  const surfaceId = display?.instance.surfaceId ?? null;

  // Focus and scroll after a replacement (R0-REVIEW 3.2): the host's hint, applied once the new screen renders.
  const lastFocused = useRef<string | null>(null);
  useEffect(() => {
    if (!display || !surfaceId || lastFocused.current === surfaceId) return;
    const first = lastFocused.current === null;
    lastFocused.current = surfaceId;
    if (first) return;
    const t = setTimeout(() => {
      const frame = frameRef.current;
      if (!frame) return;
      const hint = display.focus;
      const host = hint.componentId ? frame.querySelector<HTMLElement>(`[data-a2ui-id="${CSS.escape(hint.componentId)}"]`) : null;
      const target = host ? (host.querySelector<HTMLElement>("input, button, select, textarea, [tabindex]") ?? (host.firstElementChild as HTMLElement | null)) : null;
      if (target) {
        if (hint.kind === "heading" && target.tabIndex < 0 && !/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(target.tagName)) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "nearest" });
      } else headingRef.current?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [display, surfaceId]);

  // Keep the newest conversation entry in view.
  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: "nearest" });
  }, [records.length]);

  const onAction = useCallback(
    (action: A2uiClientAction) => {
      const s = sessionRef.current;
      const d = s?.snapshot().display;
      if (!s || !d) return;
      actionSeen.current = true;
      setQuiet(null);
      const a = action as unknown as { name: string; surfaceId: string; sourceComponentId: string; context?: Json };
      const label = labelOf(d.instance, a.sourceComponentId);
      void s.act(a, label).then(() => {
        const r = [...s.snapshot().records].reverse().find((x) => x.kind === "agent");
        if (r && r.kind === "agent") announce(r.text);
      });
    },
    [announce],
  );

  /** A button that sends nothing (a confirmation's "Not now") still gets feedback, said in words. */
  const [quiet, setQuiet] = useState<string | null>(null);
  const actionSeen = useRef(false);
  const onCanvasClick = useCallback((target: HTMLElement) => {
    const button = target.closest("button");
    if (!button) return;
    actionSeen.current = false;
    setQuiet(null);
    const label = button.textContent?.trim() || "That button";
    setTimeout(() => {
      if (actionSeen.current) return;
      setQuiet(`“${label}” sends nothing to the agent: it only closes or dismisses on screen.`);
      announce(`${label}: sends nothing to the agent.`);
    }, 0);
  }, [announce]);

  const registry = useMemo(() => registryFor("astryx", props.catalog), [props.catalog]);
  const scope = canvasScopeFor("astryx");

  // ---- What the inspector shows -------------------------------------------------------------------------------
  const focusRecord = selected !== null ? records.find((r) => r.n === selected) : [...records].reverse().find((r) => ["surface", "refused-surface", "action", "commitment", "authorization", "discovered"].includes(r.kind));
  const lastSurface = [...records].reverse().find((r) => r.kind === "surface") as Extract<SessionRecord, { kind: "surface" }> | undefined;
  const lastAction = [...records].reverse().find((r) => r.kind === "action") as Extract<SessionRecord, { kind: "action" }> | undefined;
  const lastTool = [...records].reverse().find((r) => r.kind === "tool") as Extract<SessionRecord, { kind: "tool" }> | undefined;
  const lastCommitment = [...records].reverse().find((r) => r.kind === "commitment") as Extract<SessionRecord, { kind: "commitment" }> | undefined;
  const discoveredFor = (composition: string) => [...records].reverse().find((r) => r.kind === "discovered" && (r.chosen?.composition === composition || r.excluded.some((x) => x.reference.composition === composition))) as Extract<SessionRecord, { kind: "discovered" }> | undefined;
  const lastAgent = [...records].reverse().find((r) => r.kind === "agent") as Extract<SessionRecord, { kind: "agent" }> | undefined;
  const lastRefusedAction = lastAction && !lastAction.accepted && lastAction.n > (lastSurface?.n ?? 0) ? lastAction : null;
  const definitionNow = display ? context()?.loaded.library.get(display.reference.composition, display.reference.version) : undefined;

  const inspect = (n: number) => {
    setSelected(n);
    props.showInspector();
  };

  // ---- Conversation panel ---------------------------------------------------------------------------------------
  const entry = (r: SessionRecord): ReactNode => {
    switch (r.kind) {
      case "request":
        return <p className="pg-msg pg-msg--you"><span className="pg-who">You</span>{r.text}</p>;
      case "agent":
        return <p className={`pg-msg pg-msg--agent${r.tone ? ` pg-msg--${r.tone}` : ""}`}><span className="pg-who">Simulated agent</span>{r.text}</p>;
      case "discovered":
        return r.chosen ? <p className="pg-event">Found {r.title} v{r.chosen.version}, the exact version it will use: {r.why[0]}.</p> : <p className="pg-event pg-event--bad">No eligible {r.title} version for this step.</p>;
      case "surface":
        return (
          <p className="pg-event">
            {r.cause === "preview" ? "Isolated example: " : "Showing "}
            {r.title} · <strong>{r.stateTitle}</strong>
            {r.transition && r.cause !== "preview" ? <span className={`pg-chip pg-chip--${VERDICT[r.transition.verdict].tone}`}>{VERDICT[r.transition.verdict].label}</span> : null}
          </p>
        );
      case "refused-surface":
        return <p className="pg-event pg-event--bad">Not shown: {r.plain}</p>;
      case "action":
        return (
          <p className={`pg-event${r.accepted ? "" : " pg-event--warn"}`}>
            You pressed <strong>{r.label ?? sentence(words(r.event.name))}</strong>
            {r.accepted ? `, which sent ${sent(r.event.context)}.` : ` · ${CODE[r.code ?? ""] ?? `Refused (${r.code})`}.`}
          </p>
        );
      case "tool":
        return <p className="pg-event pg-event--tool">Simulated tool: {r.summary}</p>;
      case "commitment":
        return <p className={`pg-event${r.refused ? " pg-event--bad" : ""}`}>Reservation {r.refused ? "outcome refused" : r.status} <span className="pg-dim">· {r.note}</span></p>;
      case "authorization":
        return <p className="pg-event pg-event--bad">Authorization: {r.text}</p>;
    }
  };

  const conversation = (
    <aside id="cl-library" className={`cl-panel cl-panel--library pg-panel${open.library ? " cl-panel--open" : ""}`} {...props.drawerProps("library")} hidden={!open.library} tabIndex={-1} ref={(el) => props.panelRef("library", el)} data-testid="pg-conversation">
      <div className="cl-panel__head">
        <h2 className="cl-h" id="cl-library-title">Conversation</h2>
      </div>
      {records.length === 0 ? (
        <p className="cl-dim">Ask the simulated agent for a scripted task, or start one from the canvas. Its messages, what you press and what the tools return appear here.</p>
      ) : (
        <ol className="pg-log" data-testid="pg-log">
          {records.map((r) => (
            <li key={r.n} className={`pg-log__item${focusRecord?.n === r.n && selected !== null ? " pg-log__item--on" : ""}`} data-kind={r.kind}>
              {entry(r)}
              {r.kind !== "request" && r.kind !== "agent" && (
                <button className="cl-link pg-inspect" onClick={() => inspect(r.n)} aria-label={`Inspect step ${r.n}`}>
                  Inspect
                </button>
              )}
            </li>
          ))}
          <li ref={logEnd} aria-hidden="true" className="pg-log__end" />
        </ol>
      )}
      <form
        className="pg-ask"
        onSubmit={(e) => {
          e.preventDefault();
          const text = goal.trim();
          if (!text) return;
          setGoal("");
          void begin(text);
        }}
      >
        <label className="cl-label" htmlFor="pg-goal">Ask the simulated agent</label>
        <div className="pg-ask__row">
          <input id="pg-goal" className="af-input cl-input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="For example: reserve a hotel in Lisbon" data-testid="pg-goal" autoComplete="off" />
          <button className="cl-tool" type="submit" data-testid="pg-ask">Send</button>
        </div>
        <p className="pg-hint">Scripted tasks only: {TASKS.map((t) => t.title).join(", ")}. Other requests are refused, not interpreted. No model is used.</p>
      </form>
    </aside>
  );

  // ---- Canvas -----------------------------------------------------------------------------------------------------
  const examples = definitionNow?.scenarios ?? [];
  const startCard = (
    <div className="pg-start" data-testid="pg-start">
      <p className="pg-start__lead">Experience a journey the way a person would meet it: an agent finds approved screens, fills them with data, and responds to what you type and press.</p>
      {TASKS.map((t) => (
        <div key={t.id} className="pg-task">
          <div>
            <h3 className="pg-task__title">{t.title}</h3>
            <p className="cl-dim">{t.summary}</p>
            <p className="pg-hint">Uses the compositions Hotel search and Hotel results. Each step uses an exact approved version that is eligible for agents, or does not run.</p>
          </div>
          <button className="cl-tool cl-tool--primary pg-primary" onClick={() => void begin(`${t.title}`)} data-testid={`pg-start-${t.id}`}>
            Start “{t.title}”
          </button>
        </div>
      ))}
      <p className="pg-hint">Simulated and local: nothing is booked, paid or sent anywhere.</p>
    </div>
  );

  const banner = (() => {
    if (!snap) return null;
    const out: ReactNode[] = [];
    if (snap.open)
      out.push(
        <div key="open" className="pg-banner pg-banner--warn" role="status" data-testid="pg-open-commitment" data-status={snap.open.status}>
          <p>
            <strong>Simulated reservation {snap.open.status}</strong>
            {snap.open.reattached ? " (kept from an earlier session on this device)" : ""}. Nothing is sent again while it is open; reconcile it by its key.
          </p>
          <div className="pg-banner__actions">
            <button className="cl-tool" onClick={() => void session?.settle(snap.open!.key, "succeeded", "reconcile")} data-testid="pg-reconcile-succeeded">Tool reports: succeeded</button>
            <button className="cl-tool" onClick={() => void session?.settle(snap.open!.key, "failed", "reconcile")} data-testid="pg-reconcile-failed">Tool reports: failed</button>
          </div>
        </div>,
      );
    if (display?.inactive)
      out.push(
        <p key="inactive" className={`pg-banner ${snap.settled?.status === "succeeded" && !snap.open ? "pg-banner--ok" : "pg-banner--bad"}`} role="status" data-testid="pg-inactive">
          {display.inactive}
        </p>,
      );
    if (snap.ended && !display?.inactive)
      out.push(
        <p key="ended" className="pg-banner pg-banner--bad" role="status" data-testid="pg-ended">
          {snap.ended}
        </p>,
      );
    if (lastRefusedAction?.fields)
      out.push(
        <div key="fields" className="pg-banner pg-banner--warn" role="status" data-testid="pg-fields">
          <p><strong>Check these details.</strong> Nothing was sent; what you typed stays.</p>
          <ul>
            {Object.entries(lastRefusedAction.fields).map(([k, v]) => (
              <li key={k}>{sentence(words(v))}.</li>
            ))}
          </ul>
        </div>,
      );
    return out.length ? <div className="pg-banners">{out}</div> : null;
  })();

  // Simulation controls: beside the canvas on wider screens; on a phone, one closed disclosure, so the rendered
  // composition comes first.
  const controlsBody = (
    <>
      <div className="cl-toolbar__row pg-controls" role="group" aria-label="Simulation controls">
            <label className="pg-control">
              <span>Simulated tools</span>
              <select className="af-select cl-input" value={behaviour} onChange={(e) => setBehaviour(e.target.value as ToolBehaviour)} data-testid="pg-behaviour" aria-describedby="pg-behaviour-detail">
                {BEHAVIOURS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </label>
            {examples.length > 0 && (
              <label className="pg-control">
                <span>Isolated example</span>
                <select
                  className="af-select cl-input"
                  value={example}
                  onChange={(e) => {
                    const v = e.target.value;
                    setExample(v);
                    if (v) void session?.previewExample(v);
                    else void session?.resume();
                  }}
                  data-testid="pg-example"
                >
                  <option value="">The journey (runtime)</option>
                  {examples.map((s) => (
                    <option key={s.id} value={s.id}>{s.title ?? sentence(words(s.id))}{s.expect === "refused" ? " · should be refused" : ""}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="cl-tool" onClick={() => void begin(snap?.task?.title ?? "Reserve a hotel")} data-testid="pg-restart">Start again</button>
          </div>
      <p className="pg-hint" id="pg-behaviour-detail">{BEHAVIOURS.find((b) => b.id === behaviour)!.detail} Destinations: {Object.values(FIXTURES).map((f) => `${f.name} (${f.note})`).join(" · ")}.</p>
    </>
  );
  const controlsNode =
    layout === "narrow" ? (
      <details className="pg-sim-details" data-testid="pg-controls">
        <summary>Simulation controls</summary>
        {controlsBody}
      </details>
    ) : (
      <div data-testid="pg-controls">{controlsBody}</div>
    );

  const canvas = (
    <section className="cl-canvas pg-canvas" aria-labelledby="cl-canvas-title" data-testid="pg-canvas">
      <div className="cl-toolbar">
        <div className="cl-toolbar__head">
          <h2 id="cl-canvas-title" className="cl-title" tabIndex={-1} ref={headingRef}>
            {display ? display.title.replace(/ v\d+$/, "") : "Playground"}
          </h2>
          {display && (
            <span className="cl-badge cl-badge--ok" data-testid="pg-version">
              v{display.reference.version} · exact version
            </span>
          )}
          <span className="pg-sim" data-testid="pg-simulated">Simulated · nothing is booked</span>
          <div className="cl-toolbar__panels" role="group" aria-label="Panels">
            {(["library", "inspector"] as Panel[]).map((p) => (
              <button key={p} ref={(el) => props.toggleRef(p, el)} className="cl-tool cl-toggle" aria-expanded={open[p]} aria-controls={`cl-${p}`} onClick={() => props.togglePanel(p)} data-testid={`toggle-${p}`} title={p === "library" ? "Conversation" : "Inspector"}>
                <Icon name={p === "library" ? "panel-left" : "panel-right"} />
                <span className="cl-tool__text">{p === "library" ? "Conversation" : "Inspector"}</span>
              </button>
            ))}
          </div>
        </div>
        {session && controlsNode}
      </div>
      {!session || records.length === 0 ? (
        startCard
      ) : (
        <>
          {lastAgent && (
            <p className={`pg-say${lastAgent.tone ? ` pg-say--${lastAgent.tone}` : ""}`} data-testid="pg-agent-says">
              <span className="pg-who">Simulated agent</span>
              {lastAgent.text}
            </p>
          )}
          {banner}
          {quiet && (
            <p className="pg-banners pg-banner pg-banner--neutral" role="status" data-testid="pg-quiet">
              {quiet}
            </p>
          )}
          {display ? (
            <div className="cl-stage">
              {display.preview && <p className="pg-banner pg-banner--neutral" data-testid="pg-preview-note">Isolated example: chosen in the controls, not reached by the journey. Nothing on it runs.</p>}
              <div {...scope.attrs} className="cl-frame" style={{ background: scope.background }} data-project-canvas="composer" data-surface={display.instance.surfaceId} data-state={display.instance.state} data-composition={display.reference.composition} ref={frameRef} onClickCapture={(e) => onCanvasClick(e.target as HTMLElement)} aria-busy={snap?.busy || undefined} data-testid="pg-frame">
                <A2uiCanvas key={display.instance.surfaceId} catalog={props.catalog} registry={registry} messages={display.instance.messages as unknown[]} onAction={onAction} />
              </div>
            </div>
          ) : (
            !snap?.task && (
              <div className="pg-banner pg-banner--neutral">
                <p>Nothing is running. {TASKS.map((t) => (
                  <button key={t.id} className="cl-link" onClick={() => void begin(t.title)}>Start “{t.title}”</button>
                ))}</p>
              </div>
            )
          )}
        </>
      )}
    </section>
  );

  // ---- Inspector --------------------------------------------------------------------------------------------------
  const transitionOf = (r: SessionRecord | undefined) => (r && (r.kind === "surface" || r.kind === "refused-surface") ? r.transition : undefined);
  const shownFor = display ? discoveredFor(display.reference.composition) : undefined;
  const summaryRows: Array<[string, ReactNode]> = display
    ? [
        ["Composition", <>{display.title} <span className="pg-dim">(exact version)</span></>],
        ["Showing", <>{lastSurface?.stateTitle ?? display.instance.state} <span className="pg-dim">· chosen by the data: {lastSurface?.shownWhen ?? ""}</span></>],
        ["Governance", lastSurface?.n === Math.max(...records.filter((r) => r.kind === "surface" || r.kind === "refused-surface").map((r) => r.n)) ? "Passed every design rule and check before it was shown." : "The last screen asked for was refused; this one stays."],
        ["Authorization", snap?.authorized === false ? <span className="pg-bad">Not eligible for agents now: nothing on this screen runs, and no other version is used in its place.</span> : "Eligible for agents now. Checked again before each screen and each action."],
        ...(display.inactive && snap?.authorized !== false ? ([["Screen", display.inactive]] as Array<[string, ReactNode]>) : []),
        ...(lastAction ? ([["Last action", <>{lastAction.label ?? words(lastAction.event.name)}: {lastAction.accepted ? `accepted, sent ${sent(lastAction.event.context)}` : (CODE[lastAction.code ?? ""] ?? lastAction.code)}</>]] as Array<[string, ReactNode]>) : []),
        ...(transitionOf(lastSurface) ? ([["Transition", <span className={`pg-chip pg-chip--${VERDICT[transitionOf(lastSurface)!.verdict].tone}`}>{VERDICT[transitionOf(lastSurface)!.verdict].label}</span>]] as Array<[string, ReactNode]>) : []),
        ...(lastTool ? ([["Simulated tool", lastTool.summary]] as Array<[string, ReactNode]>) : []),
        ...(snap?.open || lastCommitment ? ([["Commitment", snap?.open ? `${snap.open.status}: nothing is sent again until it is settled` : `${lastCommitment!.status}${lastCommitment!.refused ? " (a conflicting outcome was refused)" : ""}`]] as Array<[string, ReactNode]>) : []),
      ]
    : [];

  const detail = (r: SessionRecord | undefined): ReactNode => {
    if (!r) return null;
    switch (r.kind) {
      case "discovered":
        return (
          <>
            <p>{r.chosen ? `The agent chose ${r.title} v${r.chosen.version} from what discovery gives an agent: ${r.why.join("; ")}.` : r.refused}</p>
            <p className="pg-dim">{r.considered} eligible {r.title} {r.considered === 1 ? "version was" : "versions were"} considered, at authorization generation {r.generation}.</p>
          </>
        );
      case "surface":
        return (
          <>
            <p>{r.cause === "preview" ? "An isolated example, chosen in the controls." : `The data the simulated tool returned chose ${r.stateTitle}.`} {r.components} components, governed before they were shown.</p>
            {r.transition && <p className={`pg-verdict pg-verdict--${VERDICT[r.transition.verdict].tone}`} data-testid="pg-transition" data-verdict={r.transition.verdict}><strong>{VERDICT[r.transition.verdict].label}.</strong> {r.transition.text}</p>}
          </>
        );
      case "refused-surface":
        return (
          <>
            <p>Not shown: {r.plain}</p>
            {r.transition && <p className={`pg-verdict pg-verdict--${VERDICT[r.transition.verdict].tone}`} data-testid="pg-transition" data-verdict={r.transition.verdict}><strong>{VERDICT[r.transition.verdict].label}.</strong> {r.transition.text}</p>}
          </>
        );
      case "action":
        return (
          <>
            <p>
              {r.label ?? sentence(words(r.event.name))} {r.accepted ? `was accepted and sent ${sent(r.event.context)}.` : `was refused: ${r.reason}.`}
              {r.consequential ? " It is consequential: it runs once, only from its confirmation." : ""}
            </p>
            {r.fields && (
              <ul className="cl-plain">
                {Object.values(r.fields).map((f) => (
                  <li key={f}>{sentence(words(f))}</li>
                ))}
              </ul>
            )}
          </>
        );
      case "tool":
        return <p>{r.summary} It is a synthetic fixture: nothing ran anywhere.</p>;
      case "commitment":
        return <p>Reservation {r.status}. {r.note}</p>;
      case "authorization":
        return (
          <>
            <p>{r.text}</p>
            {r.reasons && (
              <ul className="cl-plain">
                {r.reasons.map((x) => (
                  <li key={x.text}>{x.text}</li>
                ))}
              </ul>
            )}
          </>
        );
      default:
        return <p>{"text" in r ? r.text : ""}</p>;
    }
  };

  const inspector = (
    <aside id="cl-inspector" className={`cl-panel cl-panel--inspector pg-panel${open.inspector ? " cl-panel--open" : ""}`} {...props.drawerProps("inspector")} hidden={!open.inspector} tabIndex={-1} ref={(el) => props.panelRef("inspector", el)} data-testid="pg-inspector">
      <div className="cl-panel__head">
        <h2 className="cl-h" id="cl-inspector-title">Inspector</h2>
      </div>
      {!display && !focusRecord ? (
        <p className="cl-dim">Start a task to see what the agent found, what is on screen and why, what each action sent, and what the simulated tools returned.</p>
      ) : (
        <>
          {display && (
            <section className="pg-section" aria-labelledby="pg-now">
              <h3 className="pg-h" id="pg-now">Now</h3>
              <dl className="pg-facts" data-testid="pg-now">
                {summaryRows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {focusRecord && (
            <section className="pg-section" aria-labelledby="pg-step" data-testid="pg-step">
              <h3 className="pg-h" id="pg-step">{selected !== null ? `Step ${focusRecord.n}` : "Latest step"}</h3>
              {detail(focusRecord)}
              {selected !== null && (
                <button className="cl-link" onClick={() => setSelected(null)}>Follow the latest step</button>
              )}
            </section>
          )}
          {shownFor && (
            <section className="pg-section" aria-labelledby="pg-why">
              <h3 className="pg-h" id="pg-why">Why this version</h3>
              {shownFor.chosen && (
                <>
                  <p data-testid="pg-why">{sentence(shownFor.why[0] ?? "")}.</p>
                  <details>
                    <summary>What this step needs from it</summary>
                    <ul className="cl-plain">{shownFor.why.slice(1).map((w) => <li key={w}>{sentence(w)}.</li>)}</ul>
                  </details>
                </>
              )}
              {shownFor.excluded.length > 0 && (
                <div data-testid="pg-not-chosen">
                  <p className="cl-label">Other versions, never given to the agent</p>
                  <ul className="cl-plain">
                    {shownFor.excluded.map((x) => (
                      <li key={`${x.reference.version}`}>v{x.reference.version}: {x.reasons.map((r) => r.text).join(" ")}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
          {snap && (snap.open || lastCommitment) && (
            <section className="pg-section" aria-labelledby="pg-commit">
              <h3 className="pg-h" id="pg-commit">Simulated reservation</h3>
              <p>{snap.open ? `${sentence(snap.open.status)}. Kept on this device (metadata only) before anything ran, so it survives a reload; it is settled only by its key.` : `${sentence(lastCommitment!.status)}. ${lastCommitment!.note}`}</p>
              {snap.settled && !snap.open && (
                <button className="cl-tool" onClick={() => void session?.settle(snap.settled!.key, snap.settled!.status === "succeeded" ? "failed" : "succeeded", "conflict")} data-testid="pg-conflict">
                  Report a conflicting outcome ({snap.settled.status === "succeeded" ? "failed" : "succeeded"})
                </button>
              )}
              <p className="pg-hint">This journal is for local simulation only. It is not safe for real transactions: two tabs pressing at the same instant are not prevented from both proceeding.</p>
            </section>
          )}
          {display && !display.inactive && (
            <section className="pg-section" aria-labelledby="pg-auth">
              <h3 className="pg-h" id="pg-auth">Test authorization</h3>
              <p className="cl-dim">Withdraw the approval of {display.title} on this device, as the Library does, to see the session refuse it at once. Restoring it happens in the Library and needs its checks to pass; this session never uses it again.</p>
              {confirmWithdraw ? (
                <div className="pg-confirm" data-testid="pg-withdraw-confirm">
                  <p>Withdraw approval of {display.title}? It stays unchanged, and no other version is used in its place.</p>
                  <button className="cl-tool" onClick={() => setConfirmWithdraw(false)}>Cancel</button>
                  <button
                    className="cl-tool pg-danger"
                    onClick={async () => {
                      setConfirmWithdraw(false);
                      const why = await props.withdraw(display.reference);
                      setWithdrawNote(why ? `Not withdrawn: ${why}` : null);
                      await sessionRef.current?.authorizationChanged();
                    }}
                    data-testid="pg-withdraw-confirm-button"
                  >
                    Withdraw approval
                  </button>
                </div>
              ) : (
                <button className="cl-tool" onClick={() => setConfirmWithdraw(true)} data-testid="pg-withdraw">
                  Withdraw approval of {display.title}…
                </button>
              )}
              {withdrawNote && <p className="pg-bad">{withdrawNote}</p>}
            </section>
          )}
          {display && !display.inactive ? null : display ? (
            <section className="pg-section">
              <button className="cl-link" onClick={() => props.openInLibrary(display.reference)} data-testid="pg-open-library">Open {display.title} in the Library</button>
            </section>
          ) : null}
          <details className="cl-tech pg-tech" data-testid="pg-technical">
            <summary>Technical details</summary>
            {display && (
              <>
                <p className="cl-label">Exact reference</p>
                <pre className="pg-pre">{JSON.stringify(display.reference, null, 2)}</pre>
                <p className="cl-label">Surface</p>
                <p><code>{display.instance.surfaceId}</code> · state <code>{display.instance.state}</code> · session <code>{session?.host.session}</code></p>
                <p className="cl-label">Pins</p>
                <pre className="pg-pre">{JSON.stringify(display.instance.pins, null, 2)}</pre>
              </>
            )}
            {focusRecord?.kind === "action" && (
              <>
                <p className="cl-label">Recorded event (private values redacted)</p>
                <pre className="pg-pre" data-testid="pg-event-json">{JSON.stringify(focusRecord.event, null, 2)}</pre>
              </>
            )}
            {(focusRecord?.kind === "surface" ? focusRecord : lastSurface) && (
              <details>
                <summary>A2UI creation batch ({((focusRecord?.kind === "surface" ? focusRecord : lastSurface)!.messages).length} messages)</summary>
                <pre className="pg-pre">{JSON.stringify((focusRecord?.kind === "surface" ? focusRecord : lastSurface)!.messages, null, 2)}</pre>
              </details>
            )}
            {session && (
              <details data-testid="pg-trace">
                <summary>Machine-readable trace</summary>
                <pre className="pg-pre" data-testid="pg-trace-json">{JSON.stringify(session.trace(), null, 2)}</pre>
              </details>
            )}
          </details>
        </>
      )}
    </aside>
  );

  return (
    <>
      <style>{PG_CSS}</style>
      {conversation}
      {canvas}
      {inspector}
    </>
  );
}

const PG_CSS = `
.pg-panel { display: flex; flex-direction: column; }
.pg-log { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 8px; flex: 1; align-content: start; }
.pg-log__item { position: relative; display: grid; gap: 2px; }
.pg-log__item--on .pg-event, .pg-log__item--on .pg-msg { box-shadow: inset 3px 0 0 var(--fg); }
.pg-log__end { height: 1px; }
.pg-msg { margin: 0; padding: 8px 10px; border-radius: 6px; line-height: 1.45; font-size: 14px; color: var(--fg-body); background: var(--bg-2); }
.pg-msg--you { background: transparent; border: 1px solid var(--line); }
.pg-msg--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-msg--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-msg--ok { border-left: 3px solid var(--green-bright); }
.pg-who { display: block; font-size: 12px; font-weight: 600; color: var(--fg-dim); margin-bottom: 2px; }
.pg-event { margin: 0; padding: 2px 10px; font-size: 13px; line-height: 1.45; color: var(--fg-dim); border-left: 2px solid var(--line); }
.pg-event strong { color: var(--fg-body); font-weight: 600; }
.pg-event--warn { border-left-color: var(--warn, #c9a227); }
.pg-event--bad { border-left-color: var(--err, #d9826b); }
.pg-event--tool { font-style: normal; }
.pg-inspect { justify-self: start; margin-left: 10px; font-size: 12px; min-height: 24px; }
.pg-dim { color: var(--fg-dim); }
.pg-bad { color: var(--err, #d9826b); }
.pg-chip { display: inline-block; margin-left: 6px; padding: 0 6px; border-radius: 10px; font-size: 12px; line-height: 18px; border: 1px solid var(--line); color: var(--fg-body); white-space: nowrap; }
.pg-chip--ok { border-color: var(--green-bright); }
.pg-chip--warn { border-color: var(--warn, #c9a227); }
.pg-chip--bad { border-color: var(--err, #d9826b); }
.pg-ask { border-top: 1px solid var(--line); padding-top: 10px; position: sticky; bottom: -14px; background: var(--bg-1); padding-bottom: 6px; }
.pg-ask__row { display: flex; gap: 6px; }
.pg-ask__row input { flex: 1; min-width: 0; }
.pg-hint { margin: 6px 0 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.pg-sim { font-size: 12px; color: var(--fg-dim); border: 1px dashed var(--line); border-radius: 4px; padding: 2px 8px; white-space: nowrap; }
.pg-controls { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; }
.pg-control { display: grid; gap: 4px; font-size: 12px; color: var(--fg-dim); min-width: 0; }
.pg-control select { min-width: 0; max-width: 100%; }
.pg-start { max-width: 640px; margin: 24px auto; display: grid; gap: 16px; }
.pg-start__lead { margin: 0; font-size: 16px; line-height: 1.5; color: var(--fg); }
.pg-task { display: grid; gap: 12px; border: 1px solid var(--line); border-radius: 6px; padding: 16px; background: var(--bg-1); }
.pg-task__title { margin: 0; font-size: 16px; font-weight: 600; color: var(--fg); }
.pg-task .cl-dim { margin: 4px 0 0; }
.pg-primary { justify-self: start; }
.pg-say { max-width: 720px; margin: 12px auto 8px; padding: 10px 12px; border-radius: 6px; background: var(--bg-2); font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.pg-say--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-say--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-say--ok { border-left: 3px solid var(--green-bright); }
.pg-banners { max-width: 720px; margin: 0 auto 8px; display: grid; gap: 8px; }
.pg-banner { margin: 0; padding: 8px 12px; border: 1px solid var(--line); border-radius: 6px; font-size: 14px; line-height: 1.45; }
.pg-banner p { margin: 0 0 6px; }
.pg-banner p:last-child { margin-bottom: 0; }
.pg-banner ul { margin: 4px 0 0; padding-left: 18px; }
.pg-banner--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-banner--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-banner--ok { border-left: 3px solid var(--green-bright); }
.pg-banner--neutral { color: var(--fg-dim); }
.pg-banner__actions { display: flex; flex-wrap: wrap; gap: 6px; }
.pg-section { border-top: 1px solid var(--line-soft); padding: 10px 0; }
.pg-section:first-of-type { border-top: 0; padding-top: 0; }
.pg-section p { margin: 0 0 6px; font-size: 14px; line-height: 1.5; }
.pg-h { margin: 0 0 6px; font-size: 14px; font-weight: 600; color: var(--fg); }
.pg-facts { margin: 0; display: grid; gap: 6px; }
.pg-facts div { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 8px; }
.pg-facts dt { font-size: 12px; color: var(--fg-dim); padding-top: 2px; }
.pg-facts dd { margin: 0; font-size: 14px; line-height: 1.45; min-width: 0; overflow-wrap: anywhere; }
.pg-verdict { border-left: 3px solid var(--line); padding-left: 8px; }
.pg-verdict--ok { border-left-color: var(--green-bright); }
.pg-verdict--warn { border-left-color: var(--warn, #c9a227); }
.pg-verdict--bad { border-left-color: var(--err, #d9826b); }
.pg-confirm { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.pg-confirm p { flex-basis: 100%; }
.pg-danger { border-color: var(--err, #d9826b); }
.pg-tech { margin-top: 8px; }
.pg-sim-details summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-size: 14px; color: var(--fg-body); }
.pg-sim-details[open] { padding-bottom: 6px; }
.pg-sim-details summary::after { content: " ▾"; margin-left: 4px; color: var(--fg-dim); }
.pg-sim-details[open] summary::after { content: " ▴"; }
.pg-pre { max-width: 100%; min-width: 0; overflow: auto; max-height: 280px; font-size: 12px; line-height: 1.4; background: var(--bg-2); padding: 8px; border-radius: 4px; white-space: pre; }
.pg-tech details { margin: 6px 0; }
.cl[data-layout="narrow"] .pg-facts div { grid-template-columns: 1fr; gap: 0; }
`;
