"use client";

/**
 * The Interactive Playground (experimental, local and synthetic): a designer experiences an agent-driven journey
 * on the approved compositions, and inspects it when they want to.
 *
 * Refined after the independent review (docs/repositioning/m1/playground/README.md, decisions J1 to J8):
 * - Conversation for people, Trace for evidence (concept 1). The conversation holds what was said and what the
 *   person did, in their words. Every record of the run is in the inspector's Trace, with Screen and Version
 *   beside it. Reading an earlier step never changes the canvas.
 * - Experience and Inspect (concept 2): two arrangements of the same run. Switching never restarts the run, changes
 *   its version, clears what was typed or changes the test conditions. Everything a designer varies is under one
 *   Test conditions control; the one real change, withdrawing an approval, is set apart and named as real.
 * - Ended screens are records (concept 3): completed, waiting, withdrawn and preview screens are shown as they were,
 *   dimmed and not interactive, under a header that says so. Duplicate, stale and conflicting tests are named
 *   controls that go through the same host and are refused by it.
 *
 * The journey is run by the deterministic simulated agent (simulator.ts) through a session (session.ts): exact-version
 * discovery, the one eligibility gate, one governed host, the existing A2UI emission and Composer's own canvas.
 * Nothing is booked, paid or sent anywhere, and no model is used.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type A2uiClientAction, type OutboundActionMessage } from "@dspack-studio/a2ui-ingest";
import { ProtocolCanvas } from "./protocol-canvas";
import type { Instance } from "@dspack-studio/composer-core/compositions";
import { canvasScopeFor, registryFor } from "./registries";
import type { Authority } from "./authority";
import type { CompositionReference } from "./discovery";
import { Icon } from "./icons";
import { useSafeChoice } from "../confirm/question";
import { PlaygroundSession, preflight, type DisplayKind, type Preflight, type PlaygroundContext, type SessionRecord, type SessionSnapshot, type Verdict } from "./session";
import { contractOf, defaultConditions, matchGoal, taskFor, TASKS, type Conditions, type ScriptedTask } from "./simulator";
import type { CompletionStatus, Completeness } from "./completeness";

type Json = Record<string, any>;
type Panel = "library" | "inspector";
type Mode = "experience" | "inspect";
type InspectorTab = "trace" | "task" | "screen" | "version";
export type PlaygroundLaunch = { reference: CompositionReference; title: string; n: number } | null;
type Launch = { task: string; request: string; pinned?: { reference: CompositionReference; title: string } };

/** What outlives the view while the designer visits the Library: the run, its conditions, its mode and its launch. */
/**
 * The version each step would use when a run first looked, kept per run (not per mount: the Playground unmounts while
 * the designer visits the Library and the run carries on). A version approved later is "newer"; one that was already
 * the best match when the run started is not, whatever version the run was asked to use.
 */
const runBaselines = new WeakMap<object, Map<string, number>>();

export interface PlaygroundKeep {
  session: PlaygroundSession | null;
  /** Each task's test conditions, as declared by its contract (tool answers, commitment outcome, …). */
  conditions: Record<string, Conditions>;
  mode: Mode;
  /** The last launch from the Library already started, so returning to the Playground does not start it again. */
  launched: number | null;
  /** What the current run was started with: Start again repeats exactly this (T3). */
  run: Launch | null;
  /** Non-private values typed into the current screen, kept across a visit to the Library (T10). */
  typed: { surfaceId: string; epoch: number; values: Record<string, string> } | null;
}
export const newKeep = (): PlaygroundKeep => ({ session: null, conditions: {}, mode: "experience", launched: null, run: null, typed: null });
const conditionsOf = (keep: PlaygroundKeep, task: ScriptedTask): Conditions => ({ ...defaultConditions(task), ...keep.conditions[task.id] });

export interface PlaygroundProps {
  layout: "wide" | "medium" | "narrow";
  open: Record<Panel, boolean>;
  togglePanel: (p: Panel) => void;
  showInspector: () => void;
  setPanels: (open: Record<Panel, boolean>) => void;
  closeDrawer: (p: Panel) => void;
  drawerProps: (p: Panel) => Record<string, unknown>;
  panelRef: (p: Panel, el: HTMLElement | null) => void;
  toggleRef: (p: Panel, el: HTMLButtonElement | null) => void;
  context: () => PlaygroundContext | null;
  /** Changes whenever the Library's state does (approvals, withdrawals, versions). */
  revision: unknown;
  authority: Authority | null;
  launch: PlaygroundLaunch;
  keep: PlaygroundKeep;
  /** Withdraw an exact version's approval on this device, as the Library does; returns why not, or null. */
  withdraw: (ref: CompositionReference) => Promise<string | null>;
  /** Open an exact composition version in the Library, with its inspector. */
  openInLibrary: (target: { composition: string; version: number }) => void;
  catalog: Json;
  /** The A2UI version the run renders in (P2b): its catalog is `catalog`, and its hosts were created for it. */
  a2uiVersion?: "0.9.1" | "1.0";
  /** The workspace's A2UI version control (D1.1a, item 9), drawn in this toolbar: the run renders in that version. */
  protocolControl?: ReactNode;
  announce: (text: string) => void;
}

const VERDICT: Record<Verdict, { label: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  matches: { label: "Matches intended transition", tone: "ok" },
  "does-not-match": { label: "Does not match intended transition", tone: "warn" },
  "none-declared": { label: "No transition intention declared", tone: "neutral" },
  refused: { label: "Transition refused by applicable rules", tone: "bad" },
  "not-evaluated": { label: "A preview, not a transition", tone: "neutral" },
};

const CODE: Record<string, string> = {
  "invalid-input": "refused: some details are not valid",
  duplicate: "refused as a duplicate",
  locked: "refused: the screen accepts nothing more",
  stale: "refused: not the current screen",
  withdrawn: "refused: approval withdrawn",
  "needs-recheck": "refused: needs a new check",
  "payload-mismatch": "refused: not this button's own payload",
  unauthorized: "refused: not a declared action",
  "needs-confirmation": "refused: needs its confirmation step",
  unrecorded: "refused: could not be recorded",
  preview: "not run: a preview",
};

const RECORD_HEAD: Record<Exclude<DisplayKind, "live">, string> = {
  completed: "Screen as it was when you confirmed",
  waiting: "Waiting for the outcome",
  withdrawn: "Screen as it was",
  preview: "Preview of one state",
  cancelled: "Screen as it was when you cancelled",
  stopped: "Screen as it was when the run stopped",
};

const STATUS_TONE: Record<CompletionStatus, "ok" | "warn" | "bad" | "neutral"> = {
  "not-started": "neutral",
  "in-progress": "neutral",
  completed: "ok",
  incomplete: "warn",
  pending: "warn",
  unknown: "warn",
  failed: "bad",
  cancelled: "neutral",
};
const STATUS_LABEL: Record<CompletionStatus, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  completed: "Completed",
  incomplete: "Incomplete",
  pending: "Pending",
  unknown: "Outcome unknown",
  failed: "Failed",
  cancelled: "Cancelled",
};

const sentence = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const vTitle = (title: string) => title.replace(/ v\d+$/, "");

function labelOf(instance: Instance, componentId: string): string | null {
  for (const m of instance.messages as Json[])
    for (const c of (m.updateComponents?.components ?? []) as Json[]) if (c.id === componentId) return typeof c.label === "string" ? c.label : typeof c.confirmLabel === "string" ? c.confirmLabel : null;
  return null;
}

/** One line of the trace, for the designer. */
function traceLine(r: SessionRecord): { kind: string; text: string; tone?: "warn" | "bad" | "ok" } {
  switch (r.kind) {
    case "request":
      return { kind: "Request", text: r.text };
    case "agent":
      return { kind: "Agent", text: r.text, ...(r.tone === "bad" ? { tone: "bad" as const } : r.tone === "warn" ? { tone: "warn" as const } : {}) };
    case "discovered":
      return r.chosen ? { kind: "Found", text: `${r.title} v${r.chosen.version}: ${r.why[0]}` } : { kind: "Found", text: `${r.title}: no version agents can use`, tone: "bad" };
    case "surface":
      return { kind: r.cause === "preview" ? "Preview" : "Shown", text: `${vTitle(r.title)} · ${r.stateTitle}${r.cleared ? " · private value cleared" : ""}${r.transition && r.transition.verdict !== "none-declared" && r.cause !== "preview" ? ` · ${VERDICT[r.transition.verdict].label.toLowerCase()}` : ""}`, ...(r.transition?.verdict === "does-not-match" ? { tone: "warn" as const } : {}) };
    case "refused-surface":
      return { kind: "Not shown", text: `${vTitle(r.title)}: ${r.plain}`, tone: "bad" };
    case "action":
      return { kind: r.diagnostic ? "Test" : "Action", text: `${r.label ?? sentence(r.event.name.replace(/_/g, " "))}, ${r.accepted ? "accepted" : (CODE[r.code ?? ""] ?? `refused (${r.code})`)}`, ...(r.accepted ? {} : { tone: "warn" as const }) };
    case "tool":
      return { kind: "Tool", text: r.summary.replace(/\.$/, "") };
    case "commitment":
      return { kind: r.diagnostic ? "Test" : "Outcome", text: r.refused ? `${sentence(r.status)} kept; a conflicting outcome was refused` : sentence(r.status), ...(r.refused ? { tone: "warn" as const } : r.status === "succeeded" ? { tone: "ok" as const } : {}) };
    case "authorization":
      return { kind: "Approval", text: r.text, tone: "bad" };
    case "task":
      return { kind: r.event === "cancelled" ? "Cancelled" : r.event === "precondition" ? "Not met" : "Refused", text: r.text, tone: r.event === "proposal-refused" ? "bad" : r.event === "precondition" ? "warn" : undefined };
  }
}

export function PlaygroundView(props: PlaygroundProps) {
  const { layout, open, context, authority, launch, announce, keep } = props;
  const [session, setSession] = useState<PlaygroundSession | null>(keep.session);
  const [snap, setSnap] = useState<SessionSnapshot | null>(() => keep.session?.snapshot() ?? null);
  const [conditionState, setConditionState] = useState<Record<string, Conditions>>(keep.conditions);
  const [mode, setModeState] = useState<Mode>(keep.mode);
  const [tab, setTab] = useState<InspectorTab>("trace");
  const [goal, setGoal] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const withdrawKeep = useRef<HTMLButtonElement>(null);
  const withdrawAsk = useRef<HTMLButtonElement>(null);
  const [withdrawNote, setWithdrawNote] = useState<string | null>(null);
  const [testNote, setTestNote] = useState<string | null>(null);
  const [example, setExample] = useState("");
  const [check, setCheck] = useState<Record<string, Preflight>>({});
  const [newer, setNewer] = useState<string | null>(null);
  // What each step would have chosen when the current run started: only a version approved after that is "newer"
  // (D1.1a). A run started on an older exact version on purpose (Test in Playground on v1) says nothing false.
  const frameRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const sessionRef = useRef<PlaygroundSession | null>(keep.session);
  const conditionsRef = useRef<HTMLDetailsElement>(null);
  // CS-4: the focus on Cancel, and Escape cancels. Afterwards it is on what asked, or, the conditions closed by the withdrawal, on theirs.
  useSafeChoice(confirmWithdraw, withdrawKeep, () => (conditionsRef.current?.open ? withdrawAsk.current : conditionsRef.current?.querySelector("summary")), () => setConfirmWithdraw(false));
  const setCondition = (task: ScriptedTask, group: string, option: string) => {
    keep.conditions = { ...keep.conditions, [task.id]: { ...conditionsOf(keep, task), [group]: option } };
    setConditionState(keep.conditions);
  };

  // A run kept while the designer visited the Library: follow it again.
  useEffect(() => {
    const s = keep.session;
    if (!s) return;
    setSnap(s.snapshot());
    return s.subscribe(() => setSnap(s.snapshot()));
  }, [keep]);

  const begin = useCallback(
    async (start: Launch | { text: string }, again = false) => {
      const ctx = context();
      if (!ctx) return;
      const previous = sessionRef.current;
      // The conditions are read at each step from what the designer set for this run's task (read through keep).
      const holder: { s: PlaygroundSession | null } = { s: null };
      const next = await PlaygroundSession.create(() => context() ?? ctx, { conditions: () => (holder.s?.task ? conditionsOf(keep, holder.s.task) : {}) });
      holder.s = next;
      // Start again repeats the same run: a version approved after it first started is still newer.
      const baseline = again && previous ? runBaselines.get(previous) : undefined;
      if (baseline) runBaselines.set(next, baseline);
      sessionRef.current = next;
      keep.session = next;
      keep.typed = null;
      setSession(next);
      setSelected(null);
      setExample("");
      setConfirmWithdraw(false);
      setWithdrawNote(null);
      setTestNote(null);
      setNewer(null);
      next.subscribe(() => setSnap(next.snapshot()));
      setSnap(next.snapshot());
      if ("text" in start) {
        // Typed: only a request that begins with a declared phrase starts a task (J1).
        const m = matchGoal(start.text);
        if (!m.ok) {
          next.unsupported(start.text, m.reason);
          keep.run = null;
        } else {
          keep.run = { task: m.task.id, request: m.task.title };
          await next.start(m.task, start.text, { remainder: m.remainder });
        }
      } else {
        // Start, Start again and Test in Playground name the task itself (T1), with the exact launch (T3).
        keep.run = start;
        const task = TASKS.find((t) => t.id === start.task);
        if (!task) next.unsupported(start.request, `The simulated agent has no scripted task that uses ${start.pinned?.title ?? "this"}. It can run: ${TASKS.map((t) => `“${t.title}”`).join(", ")}.`);
        else await next.start(task, start.request, start.pinned ? { pinned: start.pinned.reference } : {});
      }
      const r = [...next.snapshot().records].reverse().find((x) => x.kind === "agent");
      if (r && r.kind === "agent") announce(r.text);
      setTimeout(() => headingRef.current?.focus(), 0);
    },
    // conditions are read through keep; context and announce are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [context, announce, keep],
  );

  // Launched from the Library on an exact version ("Test in Playground").
  useEffect(() => {
    if (!launch || keep.launched === launch.n) return;
    keep.launched = launch.n;
    const task = taskFor(launch.reference.composition);
    void begin({ task: task?.id ?? "", request: `Test ${launch.title} v${launch.reference.version}`, pinned: { reference: launch.reference, title: launch.title } });
  }, [launch, begin, keep]);

  // Another tab (or the Library) changed the authority: the run re-evaluates what it shows, at once.
  useEffect(() => {
    if (!authority) return;
    return authority.subscribe(() => void sessionRef.current?.authorizationChanged());
  }, [authority]);

  const display = snap?.display ?? null;
  const records = useMemo(() => snap?.records ?? [], [snap]);
  const surfaceId = display?.instance.surfaceId ?? null;
  const canvasKey = display ? `${display.instance.surfaceId}:${display.epoch}` : null;
  const task: ScriptedTask | null = snap?.task ?? (keep.run ? (TASKS.find((t) => t.id === keep.run!.task) ?? null) : null);

  // Read-only preflight (T2): before a run, and to notice a change since the run started (T10). Advice only.
  useEffect(() => {
    const ctx = context();
    if (!ctx) return;
    let live = true;
    void (async () => {
      const all: Record<string, Preflight> = {};
      for (const t of TASKS) all[t.id] = await preflight(ctx, t);
      if (live) setCheck(all);
      const s = sessionRef.current?.snapshot();
      const runTask = s?.task;
      if (!s || !runTask) return void (live && setNewer(null));
      const now = await preflight(ctx, runTask);
      const run = sessionRef.current;
      let atStart = run ? runBaselines.get(run) : undefined;
      if (!atStart) {
        atStart = new Map(now.steps.flatMap((x) => (x.chosen ? [[x.step, x.chosen.version] as const] : [])));
        if (run) runBaselines.set(run, atStart);
      }
      let note: string | null = null;
      for (const used of s.steps) {
        const step = now.steps.find((x) => x.step === used.step);
        if (step?.chosen && step.chosen.version > used.reference.version && step.chosen.version > (atStart.get(used.step) ?? 0)) note = `${step.title} v${step.chosen.version} was approved on this device after this run started. This run stays on v${used.reference.version}.`;
      }
      const blocked = [...s.records].reverse().find((r) => r.kind === "discovered" && !r.chosen);
      if (!note && blocked && blocked.kind === "discovered" && !s.display) {
        const step = now.steps.find((x) => x.step === blocked.step);
        if (step?.ok && step.chosen) note = `${step.title} v${step.chosen.version} can now be used by agents. This run stopped before it.`;
      }
      if (live) setNewer(note);
    })();
    return () => {
      live = false;
    };
    // revision: the Library's state; records.length: the run's progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.revision, records.length, context]);

  // Keep what was typed (not private) across a visit to the Library (T10): read when the Playground is left, put
  // back once when it opens again on the same screen. The run is not kept across a reload.
  const displayRef = useRef(display);
  displayRef.current = display;
  useEffect(() => {
    const d = displayRef.current;
    const typed = keep.typed;
    let t: ReturnType<typeof setTimeout> | undefined;
    if (d && d.kind === "live" && typed && typed.surfaceId === d.instance.surfaceId && typed.epoch === d.epoch) {
      t = setTimeout(() => {
        const frame = frameRef.current;
        if (!frame) return;
        for (const [name, value] of Object.entries(typed.values)) {
          const b = d.instance.inputs.find((i) => i.name === name && !i.sensitive);
          const el = b ? frame.querySelector<HTMLInputElement>(`[data-a2ui-id="${CSS.escape(b.componentId)}"] input`) : null;
          if (!el || el.value === value) continue;
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, value);
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }, 120);
    }
    return () => {
      if (t) clearTimeout(t);
    };
    // Once per opening of the Playground.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus after a replacement (R0-REVIEW 3.2): the host's hint, applied once the new screen renders.
  const lastFocused = useRef<string | null>(null);
  useEffect(() => {
    if (!display || !surfaceId || lastFocused.current === surfaceId) return;
    const first = lastFocused.current === null;
    lastFocused.current = surfaceId;
    if (first || display.kind !== "live") return;
    const t = setTimeout(() => {
      const frame = frameRef.current;
      if (!frame) return;
      // The hint never takes focus from something the person has already moved to on the new screen (typing into a
      // field there would otherwise lose its remaining keystrokes).
      const active = document.activeElement;
      if (active && active !== frame && frame.contains(active)) return;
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

  // T7: the newest conversation entry stays in view, above the ask form, without moving focus.
  const conversation = useMemo(() => {
    const out: Array<{ n: number; kind: "request" | "agent" | "marker" | "you"; text: string; tone?: string }> = [];
    let shownComposition: string | null = null;
    for (const r of records) {
      if (r.kind === "request") out.push({ n: r.n, kind: "request", text: r.text });
      else if (r.kind === "agent") out.push({ n: r.n, kind: "agent", text: r.text, ...(r.tone ? { tone: r.tone } : {}) });
      else if (r.kind === "surface" && r.cause !== "preview" && r.reference.composition !== shownComposition) {
        shownComposition = r.reference.composition;
        out.push({ n: r.n, kind: "marker", text: vTitle(r.title) });
      } else if (r.kind === "action" && !r.diagnostic) out.push({ n: r.n, kind: "you", text: r.summary ?? `You pressed ${r.label ?? r.event.name}.` });
    }
    return out;
  }, [records]);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conversation.length, open.library]);

  /** What is typed into a non-private field of the screen shown now: kept for a visit to the Library (T10). */
  const onTyped = useCallback(
    (target: HTMLElement) => {
      const d = displayRef.current;
      if (!d || d.kind !== "live" || !(target instanceof HTMLInputElement)) return;
      const id = target.closest("[data-a2ui-id]")?.getAttribute("data-a2ui-id");
      const b = d.instance.inputs.find((i) => i.componentId === id);
      if (!b || b.sensitive) return;
      const same = keep.typed && keep.typed.surfaceId === d.instance.surfaceId && keep.typed.epoch === d.epoch;
      keep.typed = { surfaceId: d.instance.surfaceId, epoch: d.epoch, values: { ...(same ? keep.typed!.values : {}), [b.name]: target.value } };
    },
    [keep],
  );

  /** A button that sends nothing (a confirmation's "Not now") still gets feedback, said in words. */
  const [quiet, setQuiet] = useState<string | null>(null);
  const actionSeen = useRef(false);
  const onCanvasClick = useCallback(
    (target: HTMLElement) => {
      const button = target.closest("button");
      if (!button) return;
      actionSeen.current = false;
      setQuiet(null);
      const label = button.textContent?.trim() || "That button";
      setTimeout(() => {
        if (actionSeen.current) return;
        setQuiet(`“${label}” sends nothing to the agent.`);
        announce(`${label}: sends nothing to the agent.`);
      }, 0);
    },
    [announce],
  );

  const onAction = useCallback(
    (action: A2uiClientAction, message?: OutboundActionMessage) => {
      const s = sessionRef.current;
      const d = s?.snapshot().display;
      if (!s || !d) return;
      actionSeen.current = true;
      setQuiet(null);
      const a = action as unknown as { name: string; surfaceId: string; sourceComponentId: string; context?: Json };
      // At 1.0 the renderer's own message is what the host governs (Host.actMessage); at 0.9.1, the action, as before.
      void s.act(a, labelOf(d.instance, a.sourceComponentId), message ? { message } : {}).then(() => {
        const r = [...s.snapshot().records].reverse().find((x) => x.kind === "agent");
        if (r && r.kind === "agent") announce(r.text);
      });
    },
    [announce],
  );

  const registry = useMemo(() => registryFor("astryx", props.catalog), [props.catalog]);
  const scope = canvasScopeFor("astryx");

  // ---- Modes (J3) ---------------------------------------------------------------------------------------------
  const setMode = (m: Mode) => {
    const again = m === mode;
    keep.mode = m;
    setModeState(m);
    if (m === "inspect") {
      // Entering Inspect shows the Trace; pressing Inspect again only brings the inspector back, on the same tab.
      if (!again) setTab("trace");
      props.setPanels(layout === "wide" ? { library: open.library, inspector: true } : { library: false, inspector: true });
    } else props.setPanels(layout === "narrow" ? { library: false, inspector: false } : { library: true, inspector: false });
    announce(m === "inspect" ? "Inspect: the trace and test conditions are shown. The run is unchanged." : "Experience: the conversation and the screen. The run is unchanged.");
  };

  const restart = () => {
    const run = keep.run;
    void begin(run ?? { task: TASKS[0]!.id, request: TASKS[0]!.title }, true);
  };
  const restartLabel = keep.run?.pinned ? `Start again on ${keep.run.pinned.title} v${keep.run.pinned.reference.version}` : "Start again";

  // ---- What is current ------------------------------------------------------------------------------------------
  const lastOf = <K extends SessionRecord["kind"]>(kind: K) => [...records].reverse().find((r) => r.kind === kind) as Extract<SessionRecord, { kind: K }> | undefined;
  // The latest screen asked for. A screen shown again only to clear a private value belongs to the refusal before it.
  const lastScreen = [...records].reverse().find((r) => (r.kind === "surface" && !r.cleared) || r.kind === "refused-surface");
  const lastSurface = lastOf("surface");
  const lastJourneySurface = [...records].reverse().find((r) => r.kind === "surface" && r.cause !== "preview") as Extract<SessionRecord, { kind: "surface" }> | undefined;
  const lastAgent = lastOf("agent");
  const lastAction = [...records].reverse().find((r) => r.kind === "action" && !r.diagnostic) as Extract<SessionRecord, { kind: "action" }> | undefined;
  const lastTool = lastOf("tool");
  const lastCommitment = [...records].reverse().find((r) => r.kind === "commitment" && !r.diagnostic) as Extract<SessionRecord, { kind: "commitment" }> | undefined;
  const refusedNow = lastScreen?.kind === "refused-surface" ? lastScreen : undefined;
  const blocked = snap?.ended && (!display || display.kind === "stopped") ? ([...records].reverse().find((r) => r.kind === "discovered" && !r.chosen) as Extract<SessionRecord, { kind: "discovered" }> | undefined) : undefined;
  const lineIsCurrent = !!lastAgent && (!lastScreen || lastAgent.n > lastScreen.n);
  const fields = lastAction && !lastAction.accepted && lastAction.fields && lastAction.n > (lastScreen?.n ?? 0) ? lastAction.fields : null;
  const definitionNow = display ? context()?.loaded.library.get(display.reference.composition, display.reference.version) : undefined;
  const discoveredFor = (composition: string) => [...records].reverse().find((r) => r.kind === "discovered" && (r.chosen?.composition === composition || r.excluded.some((x) => x.reference.composition === composition))) as Extract<SessionRecord, { kind: "discovered" }> | undefined;
  const focusRecord = selected !== null ? records.find((r) => r.n === selected) : undefined;
  const inspect = (n: number) => {
    setSelected(n);
    setTab("trace");
    if (!open.inspector) props.showInspector();
  };
  const openRef = (ref: { composition: string; version: number }, title: string, id?: string) => (
    <button className="cl-link pg-open" onClick={() => props.openInLibrary(ref)} data-testid={id ?? "pg-open-library"}>
      Open {title} v{ref.version} in Compositions
    </button>
  );
  const stepComposition = (step: string) => task?.steps[step]?.composition ?? task?.steps[step]?.suggest ?? "";
  const runTitle = (ref: CompositionReference) => task?.steps[Object.keys(task.steps).find((k) => stepComposition(k) === ref.composition) ?? ""]?.title ?? ref.composition;
  const completeness: Completeness | null = useMemo(() => (snap && session ? session.completeness() : null), [snap, session]);

  // ---- Conversation panel (concept 1) ------------------------------------------------------------------------
  const conversationPanel = (
    <aside id="cl-library" className={`cl-panel cl-panel--library pg-panel pg-panel--conv${open.library ? " cl-panel--open" : ""}`} {...props.drawerProps("library")} hidden={!open.library} tabIndex={-1} ref={(el) => props.panelRef("library", el)} data-testid="pg-conversation">
      <div className="cl-panel__head">
        <h2 className="cl-h" id="cl-library-title">Conversation</h2>
        {layout === "narrow" && (
          <button className="cl-tool" onClick={() => props.closeDrawer("library")} data-testid="pg-close-conversation">
            Close
          </button>
        )}
      </div>
      {conversation.length === 0 ? (
        <p className="pg-empty">Ask the simulated agent for a task, or start one on the canvas. What it says and what you do appear here.</p>
      ) : (
        <ol className="pg-log" data-testid="pg-log" ref={logRef} tabIndex={0} aria-label="Conversation so far">
          {conversation.map((c) => (
            <li key={c.n} className={`pg-log__item pg-log__item--${c.kind}`} data-kind={c.kind}>
              {c.kind === "request" ? (
                <p className="pg-msg pg-msg--you"><span className="pg-who">You</span>{c.text}</p>
              ) : c.kind === "agent" ? (
                <p className={`pg-msg pg-msg--agent${c.tone ? ` pg-msg--${c.tone}` : ""}`}><span className="pg-who">Simulated agent</span>{c.text}</p>
              ) : c.kind === "marker" ? (
                <p className="pg-marker">{c.text}</p>
              ) : (
                <p className="pg-did">{c.text}</p>
              )}
            </li>
          ))}
        </ol>
      )}
      <form
        className="pg-ask"
        onSubmit={(e) => {
          e.preventDefault();
          const text = goal.trim();
          if (!text) return;
          setGoal("");
          void begin({ text });
        }}
      >
        <label className="cl-label" htmlFor="pg-goal">Ask the simulated agent</label>
        <div className="pg-ask__row">
          <input id="pg-goal" className="af-input cl-input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={TASKS[0]!.title} data-testid="pg-goal" autoComplete="off" />
          <button className="cl-tool" type="submit" data-testid="pg-ask">Send</button>
        </div>
        <p className="pg-hint">It runs scripted tasks only, named by how a request begins: {TASKS.map((t) => `“${t.title}”`).join(", ")}. Nothing else is interpreted.</p>
      </form>
    </aside>
  );

  // ---- Test conditions (concept 2) -------------------------------------------------------------------------
  const scenarios = definitionNow?.scenarios ?? [];
  const testResult = (r: { accepted: boolean; code?: string; reason?: string } | null) => {
    const text = !r ? "Nothing to send now." : r.accepted ? "Accepted." : `Refused: ${CODE[r.code ?? ""]?.replace(/^refused:? ?/, "") ?? r.code}.`;
    setTestNote(text);
    announce(text);
  };
  const current = task ? { ...defaultConditions(task), ...conditionState[task.id] } : {};
  const conditionSummary = task ? task.conditions.map((g) => { const o = g.options.find((x) => x.id === current[g.id]) ?? g.options[0]!; return g.id === "outcome" ? `${sentence(task.consequential.noun)} ${o.label.toLowerCase()}` : o.label; }).join(" · ") : "";
  const conditions = session && task && (
    <details className="pg-conditions" ref={conditionsRef} data-testid="pg-conditions">
      <summary data-testid="pg-conditions-toggle">
        Test conditions: <span className="pg-conditions__now">{conditionSummary}</span>
      </summary>
      <div className="pg-conditions__pop" role="group" aria-label="Test conditions">
        <section className="pg-cgroup">
          <h3 className="pg-ch">Synthetic data</h3>
          <p className="pg-cnote" data-testid="pg-fixtures">{task.wording.fixtures}</p>
        </section>
        {task.conditions.map((g) => (
          <fieldset key={g.id} className="pg-cgroup">
            <legend className="pg-ch">{g.label}</legend>
            {g.options.map((b) => (
              <label key={b.id} className="pg-radio" title={b.detail}>
                <input type="radio" name={`pg-${g.id}`} checked={current[g.id] === b.id} onChange={() => setCondition(task, g.id, b.id)} data-testid={`pg-${g.id}-${b.id}`} />
                <span>{b.label}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <fieldset className="pg-cgroup">
          <legend className="pg-ch">Open {task.consequential.noun}</legend>
          {!snap?.open && <p className="pg-cnote">None open.</p>}
          {snap?.open && (
            <div className="pg-cactions" data-testid="pg-reconcile">
              <span className="pg-cnote">The {task.consequential.noun} is {snap.open.status}{snap.open.reattached ? " (kept from an earlier run on this device)" : ""}. Report its outcome:</span>
              <button className="cl-tool" onClick={() => void session.settle(snap.open!.key, "succeeded", "reconcile")} data-testid="pg-reconcile-succeeded">Tool reports: succeeded</button>
              <button className="cl-tool" onClick={() => void session.settle(snap.open!.key, "failed", "reconcile")} data-testid="pg-reconcile-failed">Tool reports: failed</button>
            </div>
          )}
        </fieldset>
        <section className="pg-cgroup">
          <h3 className="pg-ch">Negative tests</h3>
          <p className="pg-cnote">Each goes through the same authorization and host as a press, and is recorded in the trace, not the conversation.</p>
          <div className="pg-cactions">
            <button className="cl-tool" disabled={!snap?.tests.confirming} onClick={() => void session.testConfirmingAgain().then(testResult)} data-testid="pg-test-confirming">Send the confirming action again</button>
            <button className="cl-tool" disabled={!snap?.tests.replaced} onClick={() => void session.testReplacedScreen().then(testResult)} data-testid="pg-test-replaced">Press an action on a replaced screen</button>
            <button
              className="cl-tool"
              disabled={!snap?.settled}
              onClick={() =>
                void session.testConflictingOutcome().then(() => {
                  const r = [...session.snapshot().records].reverse().find((x) => x.kind === "commitment");
                  testResult(r && r.kind === "commitment" && r.refused ? { accepted: false, code: "conflict", reason: r.refused.reason } : null);
                  if (r && r.kind === "commitment" && r.refused) setTestNote(`Refused: the outcome stays ${r.status}. A settled outcome is never overwritten.`);
                })
              }
              data-testid="pg-test-conflict"
            >
              Report a conflicting outcome
            </button>
          </div>
          {testNote && <p className="pg-cresult" role="status" data-testid="pg-test-result">{testNote}</p>}
        </section>
        {scenarios.length > 0 && (
          <section className="pg-cgroup">
            <h3 className="pg-ch">Preview one state</h3>
            <p className="pg-cnote">Shows one example of the current composition on its own. Not part of the run, and not written into the conversation.</p>
            <div className="pg-cactions">
              <select
                className="af-select cl-input"
                aria-label="Example to preview"
                value={example}
                onChange={(e) => {
                  const v = e.target.value;
                  setExample(v);
                  if (v) void session.previewExample(v);
                }}
                data-testid="pg-example"
              >
                <option value="">Choose an example</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>{s.title ?? sentence(s.id.replace(/[-_]/g, " "))}{s.expect === "refused" ? " · should be refused" : ""}</option>
                ))}
              </select>
            </div>
          </section>
        )}
        {display && (
          <section className="pg-cgroup pg-real" aria-labelledby="pg-real-title" data-testid="pg-real">
            <h3 className="pg-ch" id="pg-real-title">Real change on this device</h3>
            <p className="pg-cnote pg-cnote--real">
              <strong>Withdraw approval on this device.</strong> This is real, not simulated. It withdraws {display.title} in Compositions too, and every later run is refused until it is restored there, which needs its checks to pass and your decision. This run will not use it again.
            </p>
            {confirmWithdraw ? (
              <div className="pg-halves" data-testid="pg-withdraw-confirm">
                <button className="cl-tool" ref={withdrawKeep} onClick={() => setConfirmWithdraw(false)}>Cancel</button>
                <button
                  className="cl-tool pg-danger"
                  onClick={async () => {
                    setConfirmWithdraw(false);
                    // The screen changes at once: the conditions close so the result is seen.
                    if (conditionsRef.current) conditionsRef.current.open = false;
                    const why = await props.withdraw(display.reference);
                    setWithdrawNote(why ? `Not withdrawn: ${why}` : null);
                    await sessionRef.current?.authorizationChanged();
                  }}
                  data-testid="pg-withdraw-confirm-button"
                >
                  Withdraw approval of v{display.reference.version}
                </button>
              </div>
            ) : (
              <div className="pg-halves">
                <button className="cl-tool" ref={withdrawAsk} disabled={display.kind === "withdrawn"} onClick={() => setConfirmWithdraw(true)} data-testid="pg-withdraw">
                  Withdraw approval of {display.title}…
                </button>
              </div>
            )}
            {withdrawNote && <p className="pg-bad">{withdrawNote}</p>}
          </section>
        )}
      </div>
    </details>
  );

  // ---- Canvas ------------------------------------------------------------------------------------------------
  const startCard = (
    <div className="pg-start" data-testid="pg-start">
      <p className="pg-start__lead">Choose a task to experience the way a person would meet it. A simulated agent finds approved screens, fills them with data, and responds to what you type and press.</p>
      <p className="pg-real-note">Real: the screens are the approved compositions, checked against the design rules as they are shown. Simulated: the agent and its tools. Nothing is booked, created, paid or sent.</p>
      {TASKS.map((t) => {
        const p = check[t.id] ?? null;
        // The first step that cannot run (to open in the Library), and every later step that cannot either.
        const entry = p ? (p.steps.find((x) => !x.ok) ?? p.steps[0]) : undefined;
        const later = p ? p.steps.filter((x) => !x.ok && x.role === "later") : [];
        return (
          <div key={t.id} className="pg-task" data-testid={`pg-task-${t.id}`} data-ready={p ? String(p.canStart) : undefined}>
            <h3 className="pg-task__title">{t.title}</h3>
            <p className="pg-task__text">{t.purpose}</p>
            {!p ? (
              <p className="pg-hint">Checking which compositions agents can use…</p>
            ) : p.canStart && later.length === 0 ? (
              <p className="pg-ready" data-testid="pg-preflight">
                Ready: {p.steps.map((s) => `${s.title}${s.chosen ? ` v${s.chosen.version}` : ""}${s.mode === "capability" ? " (by capability)" : ""}`).join(" · ")}
              </p>
            ) : (
              <div className="pg-blocked" data-testid="pg-preflight">
                {p.canStart ? (
                  <p><strong>Can start, but cannot finish yet.</strong> A later step has nothing agents can use.</p>
                ) : (
                  <p><strong>Cannot run yet.</strong> {entry!.mode === "capability" ? `No composition agents can use meets “${entry!.title}”.` : `${entry!.title} has no version agents can use.`}</p>
                )}
                <ul className="pg-reasons">
                  {(p.canStart ? [] : entry!.excluded).map((x) => (
                    <li key={x.reference.version}>v{x.reference.version}: {x.reasons.map((r) => r.text).join(" ")}</li>
                  ))}
                  {later.map((x) => (
                    <li key={x.step}>Later: {x.title} {x.mode === "capability" ? "(chosen by capability) has no composition that meets it" : "has no version agents can use"}{x.excluded[0] ? `: ${x.excluded[0].reasons.map((r) => r.text).join(" ")}` : "."}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="pg-task__actions">
              {p && !(p.canStart && later.length === 0) && entry?.open ? (
                <>
                  <button className="cl-tool cl-tool--primary" onClick={() => props.openInLibrary(entry.open!)} data-testid="pg-fix-in-library">
                    Open {entry.title} v{entry.open.version} in Compositions
                  </button>
                  {/* R21: this starts the same run as Start; its name says where that run will stop. */}
                  <button className="cl-tool" onClick={() => void begin({ task: t.id, request: t.title })} data-testid={`pg-start-${t.id}`}>
                    {p.canStart ? `Start and stop at ${later[0]?.title ?? "the missing step"}` : "Start and see where it stops"}
                  </button>
                </>
              ) : (
                <button className="cl-tool cl-tool--primary" onClick={() => void begin({ task: t.id, request: t.title })} data-testid={`pg-start-${t.id}`}>
                  Start “{t.title}”
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const blockedPanel = blocked && (
    <div className="pg-state pg-state--bad" role="status" data-testid="pg-blocked">
      <p className="pg-state__title">{blocked.mode === "capability" ? `No composition agents can use meets “${blocked.title}”, so this run stopped.` : `${blocked.title} has no version agents can use, so this run stopped.`}</p>
      {blocked.excluded.length > 0 && (
        <ul className="pg-reasons">
          {blocked.excluded.map((x) => (
            <li key={x.reference.version}>v{x.reference.version}: {x.reasons.map((r) => r.text).join(" ")}</li>
          ))}
        </ul>
      )}
      <div className="pg-state__actions">
        {(() => {
          const versions = context()?.loaded.library.entry(stepComposition(blocked.step))?.versions ?? [];
          const v = versions[versions.length - 1];
          return v ? (
            <button className="cl-tool cl-tool--primary" onClick={() => props.openInLibrary({ composition: v.id, version: v.version })} data-testid="pg-fix-in-library">
              Open {blocked.title} v{v.version} in Compositions
            </button>
          ) : null;
        })()}
        <button className="cl-tool" onClick={restart}>{restartLabel}</button>
      </div>
    </div>
  );

  const stateBlock = (() => {
    if (!display) return null;
    const title = display.title;
    if (display.kind === "completed" && display.outcome)
      return (
        <div className="pg-state pg-state--ok" role="status" data-testid="pg-outcome">
          <p className="pg-state__title">{display.outcome.title}</p>
          {display.outcome.lines.map((l) => (
            <p key={l} className="pg-state__line">{l}</p>
          ))}
          {mode === "inspect" && completeness && completeness.status !== "completed" && (
            <p className="pg-state__line" data-testid="pg-outcome-task">
              The tool reported success, but the task is {STATUS_LABEL[completeness.status].toLowerCase()}. <button className="cl-link" onClick={() => setTab("task")}>See why</button>
            </p>
          )}
          <div className="pg-state__actions">
            <button className="cl-tool cl-tool--primary" onClick={restart} data-testid="pg-new-run">Start a new run</button>
            {openRef(display.reference, vTitle(title), "pg-outcome-open")}
          </div>
        </div>
      );
    if (display.kind === "stopped" && !blocked)
      return (
        <div className="pg-state pg-state--bad" role="status" data-testid="pg-stopped">
          <p className="pg-state__title">The run stopped.</p>
          <p className="pg-state__line">{snap?.ended}</p>
          <div className="pg-state__actions">
            <button className="cl-tool" onClick={restart}>{restartLabel}</button>
          </div>
        </div>
      );
    if (display.kind === "cancelled")
      return (
        <div className="pg-state pg-state--neutral" role="status" data-testid="pg-cancelled">
          <p className="pg-state__title">{display.outcome?.title ?? "Cancelled"}</p>
          {(display.outcome?.lines ?? []).map((l) => (
            <p key={l} className="pg-state__line">{l}</p>
          ))}
          <div className="pg-state__actions">
            <button className="cl-tool cl-tool--primary" onClick={restart} data-testid="pg-new-run">Start a new run</button>
          </div>
        </div>
      );
    if (display.kind === "waiting")
      return (
        <div className="pg-state pg-state--warn" role="status" data-testid="pg-waiting" data-status={snap?.open?.status}>
          <p className="pg-state__title">Waiting for the outcome. Nothing will be sent twice.</p>
          {mode === "inspect" && <p className="pg-state__line">The {task?.consequential.noun} is {snap?.open?.status ?? "open"}. Report its outcome under Test conditions.</p>}
        </div>
      );
    if (display.kind === "withdrawn")
      return (
        <div className="pg-state pg-state--bad" role="status" data-testid="pg-withdrawn">
          <p className="pg-state__title">Approval withdrawn on this device</p>
          <p className="pg-state__line">This is real, not simulated. {title} is withdrawn in Compositions. This run will not use it again, and no other version is used in its place.</p>
          <div className="pg-state__actions">
            {openRef(display.reference, vTitle(title), "pg-withdrawn-open")}
            <button className="cl-tool" onClick={restart}>{restartLabel}</button>
          </div>
        </div>
      );
    return null;
  })();

  const mismatch = mode === "inspect" && lastSurface?.transition?.verdict === "does-not-match" && lastSurface.n === lastJourneySurface?.n ? lastSurface : undefined;
  const strip = (() => {
    if (fields)
      return (
        <div className="pg-strip pg-strip--warn" role="status" data-testid="pg-fields">
          <p><strong>Check these details.</strong> Nothing was sent; what you typed stays.</p>
          <ul>
            {Object.entries(fields).map(([k, v]) => (
              <li key={k}>{v}.</li>
            ))}
          </ul>
        </div>
      );
    if (refusedNow && display?.kind === "live")
      return (
        <div className="pg-strip pg-strip--warn" role="status" data-testid="pg-refused">
          {mode === "inspect" ? (
            <>
              <p><strong>The next screen was not shown.</strong> {refusedNow.plain} The previous screen stays, and still works.</p>
              <p className="pg-strip__links">
                <button className="cl-link" onClick={() => inspect(refusedNow.n)}>Inspect step {refusedNow.n}</button> · {openRef(refusedNow.reference, vTitle(refusedNow.title), "pg-refused-open")}
              </p>
            </>
          ) : (
            <p>{lastAgent && lastAgent.n > refusedNow.n ? lastAgent.text : "The next screen was not shown. The previous screen stays."}</p>
          )}
        </div>
      );
    if (mismatch)
      return (
        <div className="pg-strip pg-strip--warn" role="status" data-testid="pg-mismatch">
          <p><strong>Does not match the intended transition.</strong> {mismatch.transition!.text} <button className="cl-link" onClick={() => inspect(mismatch.n)}>Inspect</button></p>
        </div>
      );
    return null;
  })();

  // The agent's line above the composition: only when the conversation panel is closed, and only if it was said for
  // the screen shown now (T4).
  const showLine = !!lastAgent && lineIsCurrent && !open.library && !(refusedNow && display?.kind === "live") && !(display && display.kind !== "live" && display.kind !== "preview");

  const frame = display && (
    <div className={`pg-record${display.kind !== "live" ? " pg-record--inert" : ""}`} data-state-kind={display.kind}>
      {display.kind !== "live" && (
        <p className="pg-record__head">
          <span>{RECORD_HEAD[display.kind]}</span> <span className="pg-record__tag">Not interactive</span>
          {display.kind === "preview" && (
            <button
              className="cl-link pg-record__back"
              onClick={() => {
                setExample("");
                void session?.resume();
              }}
              data-testid="pg-back-to-run"
            >
              Back to the run
            </button>
          )}
        </p>
      )}
      <div className="cl-stage">
        <div
          {...scope.attrs}
          className="cl-frame"
          style={{ background: scope.background }}
          data-project-canvas="composer"
          data-surface={display.instance.surfaceId}
          data-state={display.instance.state}
          data-state-kind={display.kind}
          data-composition={display.reference.composition}
          ref={frameRef}
          aria-busy={snap?.busy || undefined}
          aria-disabled={display.kind !== "live" || undefined}
          inert={display.kind !== "live" || undefined}
          onClickCapture={(e) => onCanvasClick(e.target as HTMLElement)}
          onInputCapture={(e) => onTyped(e.target as HTMLElement)}
          data-testid="pg-frame"
        >
          <ProtocolCanvas key={canvasKey!} a2uiVersion={props.a2uiVersion ?? "0.9.1"} catalog={props.catalog} registry={registry} messages={display.instance.messages as unknown[]} onAction={display.kind === "live" ? onAction : undefined} />
        </div>
      </div>
    </div>
  );

  const canvas = (
    <section className="cl-canvas pg-canvas" aria-labelledby="cl-canvas-title" data-testid="pg-canvas" data-mode={mode}>
      <div className="cl-toolbar pg-toolbar">
        <div className="cl-toolbar__head">
          {/* V6d (criterion 19): the toolbar's title is the page's one h1. The place's name is in the bar, so before a
              screen is shown the title says what the page asks for, or names the task running. */}
          <h1 id="cl-canvas-title" className="cl-title" tabIndex={-1} ref={headingRef}>
            {display ? vTitle(display.title) : !session || records.length === 0 ? "Choose a task" : (task?.title ?? "Simulated run")}
          </h1>
          <div className="cl-toolbar__versions">
            {display && (
              <span className="cl-badge cl-badge--ok" data-testid="pg-version">
                v{display.reference.version} · exact version
              </span>
            )}
          </div>
          <div className="cl-toolbar__status">
            <span className="pg-sim" data-testid="pg-simulated">{task?.wording.simulated ?? "Simulated"}</span>
          </div>
          <div className="cl-toolbar__view">
            {layout !== "narrow" && props.protocolControl}
            <div className="cl-toolbar__panels" role="group" aria-label="Panels">
              {(["library", "inspector"] as Panel[]).map((p) => (
                <button key={p} ref={(el) => props.toggleRef(p, el)} className="cl-tool cl-toggle" aria-expanded={open[p]} aria-controls={`cl-${p}`} onClick={() => props.togglePanel(p)} data-testid={`toggle-${p}`} title={p === "library" ? "Conversation" : "Inspector"}>
                  <Icon name={p === "library" ? "panel-left" : "panel-right"} />
                  <span className="cl-tool__text">{p === "library" ? "Conversation" : "Inspector"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {layout === "narrow" && props.protocolControl && <div className="pg-protocol">{props.protocolControl}</div>}
        {session && (
          <div className="pg-controls">
            <div className="pg-mode" role="group" aria-label="Playground mode" data-testid="pg-mode">
              {(["experience", "inspect"] as Mode[]).map((m) => (
                <button key={m} className={`pg-mode__opt${mode === m ? " pg-mode__opt--on" : ""}`} aria-pressed={mode === m} onClick={() => setMode(m)} data-testid={`pg-mode-${m}`}>
                  {m === "experience" ? "Experience" : "Inspect"}
                </button>
              ))}
            </div>
            {mode === "inspect" && conditions}
            <button className="cl-tool" onClick={restart} aria-label={restartLabel} data-testid="pg-restart">
              {layout === "narrow" ? "Start again" : restartLabel}
            </button>
          </div>
        )}
      </div>
      {newer && (
        <div className="pg-strip pg-strip--info" role="status" data-testid="pg-newer">
          <p>
            {newer}{" "}
            <button className="cl-link" onClick={() => void begin({ task: (task ?? TASKS[0]!).id, request: (task ?? TASKS[0]!).title })} data-testid="pg-newer-run">
              Start a new run
            </button>
          </p>
        </div>
      )}
      {!session || records.length === 0 ? (
        startCard
      ) : (
        <>
          {showLine && (
            <p className={`pg-say${lastAgent!.tone ? ` pg-say--${lastAgent!.tone}` : ""}`} data-testid="pg-agent-says">
              <span className="pg-who pg-who--inline">Simulated agent</span> {lastAgent!.text}
            </p>
          )}
          {blockedPanel}
          {stateBlock}
          {strip}
          {quiet && (
            <p className="pg-strip pg-strip--neutral" role="status" data-testid="pg-quiet">
              {quiet}
            </p>
          )}
          {frame}
          {!display && !blocked && snap?.ended === null && conversation.every((c) => c.kind === "request" || c.kind === "agent") && (
            <div className="pg-state pg-state--neutral">
              <p className="pg-state__line">Nothing is running. {TASKS.map((t) => <button key={t.id} className="cl-link" onClick={() => void begin({ task: t.id, request: t.title })}>Start “{t.title}”</button>)}</p>
            </div>
          )}
        </>
      )}
    </section>
  );

  // ---- Inspector: Trace, Screen, Version (concept 1) --------------------------------------------------------
  const transitionOf = (r: SessionRecord | undefined) => (r && (r.kind === "surface" || r.kind === "refused-surface") ? r.transition : undefined);
  const nowRows: Array<[string, ReactNode]> = display
    ? [
        ["Composition", <>{display.title} <span className="pg-dim">(exact version)</span></>],
        ["Showing", <>{lastSurface?.stateTitle ?? display.instance.state} <span className="pg-dim">· chosen by the data: {lastSurface?.shownWhen ?? ""}</span></>],
        ["State", display.kind === "live" ? "Usable" : `${RECORD_HEAD[display.kind as Exclude<DisplayKind, "live">]} · not interactive`],
        ["Governance", lastScreen?.kind === "refused-surface" ? "The last screen asked for was refused by the rules; this one stays." : "Real: passed every design rule and check before it was shown."],
        ["Approval", snap?.authorized === false ? <span className="pg-bad">Withdrawn on this device: nothing on this screen runs, and no other version is used in its place.</span> : "Agents can use it now. Checked again before each screen and each action."],
        ...(lastAction ? ([["Last action", <>{lastAction.label ?? lastAction.event.name}: {lastAction.accepted ? "accepted" : (CODE[lastAction.code ?? ""] ?? lastAction.code)}</>]] as Array<[string, ReactNode]>) : []),
        ...(transitionOf(lastJourneySurface) && transitionOf(lastJourneySurface)!.verdict !== "none-declared" ? ([["Transition", <span className={`pg-chip pg-chip--${VERDICT[transitionOf(lastJourneySurface)!.verdict].tone}`}>{VERDICT[transitionOf(lastJourneySurface)!.verdict].label}</span>]] as Array<[string, ReactNode]>) : []),
        ...(lastTool ? ([["Simulated tool", lastTool.summary]] as Array<[string, ReactNode]>) : []),
        ...(snap?.open || lastCommitment ? ([[sentence(task?.consequential.noun ?? "Commitment"), snap?.open ? `${snap.open.status}: nothing is sent again until it is settled` : `${lastCommitment!.status}`]] as Array<[string, ReactNode]>) : []),
      ]
    : [];

  const detail = (r: SessionRecord): ReactNode => {
    switch (r.kind) {
      case "discovered":
        return (
          <>
            <p>When this step was reached: {r.chosen ? `the agent chose ${r.title} v${r.chosen.version}, ${r.why[0]}.` : r.refused}</p>
            <p className="pg-dim">{r.mode === "capability" ? "Chosen by capability: every composition agents can use was compared with what the step declares it needs, by declared data, inputs and actions, not by meaning." : "Fixed: the task names this composition; only its eligible versions were considered."}</p>
            {r.candidates && r.candidates.length > 0 && r.mode === "capability" && (
              <details data-testid="pg-candidates">
                <summary>Candidates ({r.candidates.length})</summary>
                <ul className="cl-plain">
                  {r.candidates.map((c) => (
                    <li key={`${c.reference.composition}@${c.reference.version}`}>
                      {c.title} v{c.reference.version}: {c.meets ? "meets the step" : `does not meet it: ${c.unmet.join("; ")}`}.
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {r.excluded.length > 0 && (
              <ul className="cl-plain">
                {r.excluded.map((x) => (
                  <li key={x.reference.version}>v{x.reference.version} was not available to agents: {x.reasons.map((y) => y.text).join(" ")}</li>
                ))}
              </ul>
            )}
            {openRef(r.chosen ?? { composition: r.excluded[0]?.reference.composition ?? "", version: r.excluded[r.excluded.length - 1]?.reference.version ?? 1 }, r.title, "pg-trace-open")}
          </>
        );
      case "surface":
        return (
          <>
            <p>{r.cause === "preview" ? "A preview of one state, chosen under Test conditions." : r.cleared ? "Shown again after the next screen was refused, so the private value typed for the accepted action does not stay on screen." : `The data the simulated tool returned chose ${r.stateTitle}.`} {r.components} components, governed before they were shown.</p>
            {r.transition && <p className={`pg-verdict pg-verdict--${VERDICT[r.transition.verdict].tone}`} data-testid="pg-transition" data-verdict={r.transition.verdict}><strong>{VERDICT[r.transition.verdict].label}.</strong> {r.transition.text}</p>}
            {openRef(r.reference, vTitle(r.title), "pg-trace-open")}
          </>
        );
      case "refused-surface":
        return (
          <>
            <p>Not shown: {r.plain}</p>
            {r.transition && <p className={`pg-verdict pg-verdict--${VERDICT[r.transition.verdict].tone}`} data-testid="pg-transition" data-verdict={r.transition.verdict}><strong>{VERDICT[r.transition.verdict].label}.</strong> {r.transition.text}</p>}
            {openRef(r.reference, vTitle(r.title), "pg-trace-open")}
          </>
        );
      case "action":
        return (
          <>
            <p>{r.summary ?? r.label}</p>
            <p>{r.accepted ? "Accepted by the host." : `Refused by the host: ${r.reason}.`}{r.consequential ? " It is consequential: it runs once, only from its confirmation." : ""}{r.diagnostic ? " Sent as a negative test." : ""}</p>
            {r.fields && (
              <ul className="cl-plain">
                {Object.values(r.fields).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <details className="cl-tech">
              <summary>Recorded event (private values redacted)</summary>
              <pre className="pg-pre" data-testid="pg-event-json">{JSON.stringify(r.event, null, 2)}</pre>
            </details>
          </>
        );
      case "tool":
        return (
          <>
            <p>{r.summary} {r.synthetic ? "A synthetic prerequisite for a run started midway: shown, never counted as evidence." : "It is a synthetic fixture: nothing ran anywhere."}</p>
            <details className="cl-tech">
              <summary>Tool input and answer</summary>
              <pre className="pg-pre">{JSON.stringify({ input: r.input, ...(r.output ? { output: r.output } : {}) }, null, 2)}</pre>
            </details>
          </>
        );
      case "commitment":
        return <p>{sentence(task?.consequential.noun ?? "commitment")} {r.status}. {r.note}</p>;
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
            {openRef(r.reference, runTitle(r.reference), "pg-trace-open")}
          </>
        );
      default:
        return <p>{"text" in r ? r.text : ""}</p>;
    }
  };

  const traceTab = (
    <div role="tabpanel" id="pg-tab-trace" aria-labelledby="pg-tabbtn-trace" data-testid="pg-trace-tab">
      {records.length === 0 ? (
        <p className="pg-empty">Start a task to see its trace.</p>
      ) : (
        <>
          {selected !== null && (
            <p className="pg-viewing" data-testid="pg-viewing">
              Viewing step {selected} of {records.length} ·{" "}
              <button className="cl-link" onClick={() => setSelected(null)} data-testid="pg-back-to-latest">Back to latest</button>
            </p>
          )}
          <ol className="pg-trace" data-testid="pg-trace-list">
            {records.map((r) => {
              const line = traceLine(r);
              const on = selected === r.n;
              return (
                <li key={r.n} className={`pg-trace__item${on ? " pg-trace__item--on" : ""}`} data-kind={r.kind}>
                  <button className={`pg-trace__row${line.tone ? ` pg-trace__row--${line.tone}` : ""}`} aria-expanded={on} onClick={() => setSelected(on ? null : r.n)} data-testid={`pg-trace-${r.n}`}>
                    <span className="pg-trace__n">{r.n}</span>
                    <span className="pg-trace__kind">{line.kind}</span>
                    <span className="pg-trace__text">{line.text}</span>
                  </button>
                  {on && <div className="pg-trace__detail" data-testid="pg-step">{detail(r)}</div>}
                </li>
              );
            })}
          </ol>
          {session && (
            <details className="cl-tech pg-tech" data-testid="pg-trace">
              <summary>Machine-readable trace</summary>
              <pre className="pg-pre" data-testid="pg-trace-json">{JSON.stringify(session.trace(), null, 2)}</pre>
            </details>
          )}
        </>
      )}
    </div>
  );

  const taskTab = (
    <div role="tabpanel" id="pg-tab-task" aria-labelledby="pg-tabbtn-task" data-testid="pg-task-tab">
      {!task || !completeness ? (
        <p className="pg-empty">Start a task to see what it must accomplish.</p>
      ) : (
        <>
          <p className="pg-asof">Objective</p>
          <p className="pg-objective" data-testid="pg-objective"><strong>{task.title}.</strong> {task.purpose}</p>
          <p className={`pg-verdict pg-verdict--${STATUS_TONE[completeness.status]}`} data-testid="pg-completeness" data-status={completeness.status}>
            <strong>{STATUS_LABEL[completeness.status]}.</strong> {sentence(completeness.headline.replace(/^[^:]+: ?/, ""))}
            {completeness.entity && <span className="pg-dim"> For {completeness.entity.value}.</span>}
          </p>
          <ul className="pg-reqs" data-testid="pg-requirements">
            {completeness.requirements.map((q) => (
              <li key={q.id} className={`pg-req${q.met ? " pg-req--met" : ""}`} data-requirement={q.id} data-met={String(q.met)}>
                <span className="pg-req__mark" aria-hidden="true">{q.met ? "✓" : "○"}</span>
                <span className="pg-req__body">
                  <span>{q.text}{q.required ? "" : " (informational)"}</span>
                  <span className="pg-req__note">
                    <span className="cl-sr">{q.met ? "Met. " : "Outstanding. "}</span>
                    {q.met ? "Evidence: " : q.rejected.length ? "Not yet: nothing that counts. " : "Not yet."}
                    {q.evidence.map((n, i) => (
                      <span key={n}>{i > 0 ? ", " : ""}<button className="cl-link" onClick={() => inspect(n)} data-testid={`pg-evidence-${q.id}-${n}`}>step {n}</button></span>
                    ))}
                  </span>
                  {q.rejected.length > 0 && (
                    <details className="pg-req__rejected" data-testid={`pg-rejected-${q.id}`}>
                      <summary>Did not count ({q.rejected.length})</summary>
                      <ul className="cl-plain">
                        {q.rejected.map((x) => (
                          <li key={`${x.n}-${x.why}`}><button className="cl-link" onClick={() => inspect(x.n)}>Step {x.n}</button>: {x.why}.</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {completeness.notes.length > 0 && (
            <ul className="cl-plain pg-notes" data-testid="pg-completeness-notes">
              {completeness.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}
          <p className="pg-real-note">Judged only from this run's trace: what the tools answered, what the host accepted, and the outcome of what was confirmed. Separate from approval: a screen can pass every design check while the task is incomplete.</p>
          <details className="cl-tech pg-tech" data-testid="pg-contract">
            <summary>Task contract and evaluation (machine-readable)</summary>
            <p className="cl-label">Contract</p>
            <pre className="pg-pre" data-testid="pg-contract-json">{JSON.stringify(contractOf(task), null, 2)}</pre>
            <p className="cl-label">Evaluation</p>
            <pre className="pg-pre" data-testid="pg-completeness-json">{JSON.stringify(completeness, null, 2)}</pre>
          </details>
        </>
      )}
    </div>
  );

  const screenTab = (
    <div role="tabpanel" id="pg-tab-screen" aria-labelledby="pg-tabbtn-screen" data-testid="pg-screen-tab">
      {!display ? (
        <p className="pg-empty">No screen is shown.</p>
      ) : (
        <>
          <dl className="pg-facts" data-testid="pg-now">
            {nowRows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="pg-real-note">Real: this screen is the approved composition, checked against the design rules as it was shown. Simulated: the agent and its tools.</p>
          {openRef(display.reference, vTitle(display.title))}
          <details className="cl-tech pg-tech" data-testid="pg-technical">
            <summary>Technical details</summary>
            <p className="cl-label">Exact reference</p>
            <pre className="pg-pre">{JSON.stringify(display.reference, null, 2)}</pre>
            <p className="cl-label">Surface</p>
            <p><code>{display.instance.surfaceId}</code> · state <code>{display.instance.state}</code> · session <code>{session?.host.session}</code></p>
            <p className="cl-label">Pins</p>
            <pre className="pg-pre">{JSON.stringify(display.instance.pins, null, 2)}</pre>
            {lastSurface && (
              <details>
                <summary>A2UI creation batch ({lastSurface.messages.length} messages)</summary>
                <pre className="pg-pre">{JSON.stringify(lastSurface.messages, null, 2)}</pre>
              </details>
            )}
          </details>
        </>
      )}
    </div>
  );

  const versionFor = display ? discoveredFor(display.reference.composition) : blocked;
  const versionTab = (
    <div role="tabpanel" id="pg-tab-version" aria-labelledby="pg-tabbtn-version" data-testid="pg-version-tab">
      {!versionFor ? (
        <p className="pg-empty">No version has been chosen yet.</p>
      ) : (
        <>
          <p className="pg-asof">When this step was reached:</p>
          {versionFor.chosen ? (
            <>
              <p data-testid="pg-why">{sentence(versionFor.why[0] ?? "")}.</p>
              <details>
                <summary>What this step needs from it</summary>
                <ul className="cl-plain">{versionFor.why.slice(1).map((w) => <li key={w}>{sentence(w)}.</li>)}</ul>
              </details>
            </>
          ) : (
            <p>{versionFor.refused}</p>
          )}
          {versionFor.excluded.length > 0 && (
            <div data-testid="pg-not-chosen">
              <p className="cl-label">Other versions, never given to the agent</p>
              <ul className="pg-versions">
                {versionFor.excluded.map((x) => (
                  <li key={x.reference.version}>
                    <span>v{x.reference.version}: {x.reasons.map((r) => r.text).join(" ")}</span> {openRef({ composition: x.reference.composition, version: x.reference.version }, versionFor.title, `pg-version-open-${x.reference.version}`)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <details className="cl-tech">
            <summary>Technical details</summary>
            <p>{versionFor.considered} eligible {versionFor.considered === 1 ? "version was" : "versions were"} considered, at authorization generation {versionFor.generation}.</p>
          </details>
        </>
      )}
    </div>
  );

  const tabs: InspectorTab[] = ["trace", "task", "screen", "version"];
  const inspector = (
    <aside id="cl-inspector" className={`cl-panel cl-panel--inspector pg-panel${open.inspector ? " cl-panel--open" : ""}`} {...props.drawerProps("inspector")} hidden={!open.inspector} tabIndex={-1} ref={(el) => props.panelRef("inspector", el)} data-testid="pg-inspector" data-toast-avoid="">
      <div className="cl-panel__head">
        <h2 className="cl-h" id="cl-inspector-title">Inspector</h2>
        {layout === "narrow" && (
          <button className="cl-tool" onClick={() => props.closeDrawer("inspector")} data-testid="pg-close-inspector">
            Close
          </button>
        )}
      </div>
      <div className="pg-tabs" role="tablist" aria-label="Inspector">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            id={`pg-tabbtn-${t}`}
            aria-selected={tab === t}
            aria-controls={`pg-tab-${t}`}
            tabIndex={tab === t ? 0 : -1}
            className={`pg-tab${tab === t ? " pg-tab--on" : ""}`}
            onClick={() => setTab(t)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const next = tabs[(tabs.indexOf(t) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]!;
              setTab(next);
              setTimeout(() => document.getElementById(`pg-tabbtn-${next}`)?.focus(), 0);
            }}
            data-testid={`pg-tab-${t}`}
          >
            {t === "trace" ? "Trace" : t === "task" ? "Task" : t === "screen" ? "Screen" : "Version"}
          </button>
        ))}
      </div>
      {tab === "trace" ? traceTab : tab === "task" ? taskTab : tab === "screen" ? screenTab : versionTab}
    </aside>
  );

  return (
    <>
      <style>{PG_CSS}</style>
      {conversationPanel}
      {canvas}
      {inspector}
    </>
  );
}

const PG_CSS = `
.pg-panel--conv { display: flex; flex-direction: column; overflow: hidden; padding-bottom: 0; }
.pg-log { list-style: none; margin: 0; padding: 0 2px 8px 0; display: grid; gap: 8px; flex: 1 1 auto; min-height: 0; overflow: auto; align-content: start; }
.pg-log:focus-visible { outline-offset: -2px; }
.pg-log__item { display: grid; }
.pg-empty { color: var(--fg-dim); font-size: 14px; line-height: 1.5; margin: 8px 0; flex: 1 1 auto; }
.pg-msg { margin: 0; padding: 8px 10px; border-radius: 6px; line-height: 1.45; font-size: 14px; color: var(--fg-body); background: var(--bg-2); }
.pg-msg--you { background: transparent; border: 1px solid var(--line); }
.pg-msg--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-msg--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-msg--ok { border-left: 3px solid var(--green-bright); }
.pg-who { display: block; font-size: 12px; font-weight: 600; color: var(--fg-dim); margin-bottom: 2px; }
.pg-did { margin: 0 0 0 10px; font-size: 14px; line-height: 1.45; color: var(--fg-body); }
.pg-marker { margin: 4px 0 0; font-size: 12px; font-weight: 600; color: var(--fg-dim); display: flex; align-items: center; gap: 8px; }
.pg-marker::after { content: ""; flex: 1; border-top: 1px solid var(--line-soft); }
.pg-ask { flex: none; border-top: 1px solid var(--line); padding: 10px 0 12px; background: var(--bg-1); }
.pg-ask__row { display: flex; gap: 6px; }
.pg-ask__row input { flex: 1; min-width: 0; }
.pg-hint { margin: 6px 0 0; font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.pg-dim { color: var(--fg-dim); }
.pg-bad { color: var(--err, #d9826b); }
.pg-chip { display: inline-block; padding: 0 6px; border-radius: 10px; font-size: 12px; line-height: 18px; border: 1px solid var(--line); color: var(--fg-body); white-space: nowrap; }
.pg-chip--ok { border-color: var(--green-bright); }
.pg-chip--warn { border-color: var(--warn, #c9a227); }
.pg-chip--bad { border-color: var(--err, #d9826b); }
.pg-sim { font-size: 12px; color: var(--fg-dim); border: 1px dashed var(--line); border-radius: 4px; padding: 2px 8px; white-space: nowrap; }
.pg-toolbar { margin-bottom: 8px; }
/* V6d: the same title size as the Compositions bar and the Agents toolbar. */
.cl:not([data-layout="narrow"]) .pg-toolbar .cl-title { font-size: 17px; }
.pg-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; position: relative; }
.pg-mode { display: inline-flex; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
.pg-mode__opt { font: inherit; font-size: 13px; min-height: var(--cl-target); padding: 0 12px; background: transparent; border: 0; color: var(--fg-dim); cursor: pointer; }
.pg-mode__opt + .pg-mode__opt { border-left: 1px solid var(--line); }
.pg-mode__opt--on { background: var(--bg-2); color: var(--fg); font-weight: 600; }
.pg-conditions { position: static; }
.pg-conditions > summary { list-style: none; display: inline-flex; align-items: center; gap: 4px; min-height: var(--cl-target); padding: 0 10px; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; font-size: 13px; color: var(--fg-body); max-width: 100%; }
.pg-conditions > summary::-webkit-details-marker { display: none; }
.pg-conditions > summary::after { content: " ▾"; color: var(--fg-dim); }
.pg-conditions[open] > summary::after { content: " ▴"; }
.pg-conditions__now { color: var(--fg-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 34ch; }
.pg-conditions__pop { position: absolute; z-index: 20; top: calc(100% + 6px); left: 0; right: 0; max-width: 560px; max-height: min(70vh, 640px); overflow: auto; background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu); padding: 12px 14px; display: grid; gap: 12px; }
.cl[data-layout="narrow"] .pg-conditions { flex-basis: 100%; }
.cl[data-layout="narrow"] .pg-conditions__pop { position: static; max-height: none; box-shadow: none; margin-top: 6px; }
.pg-cgroup { border: 0; margin: 0; padding: 0; display: grid; gap: 6px; min-width: 0; }
.pg-ch { margin: 0; padding: 0; font-size: 12px; font-weight: 600; color: var(--fg-dim); }
.pg-cnote { margin: 0; font-size: 14px; line-height: 1.45; color: var(--fg-body); }
.pg-cnote--real { color: var(--fg); }
.pg-cresult { margin: 0; font-size: 14px; color: var(--fg); }
.pg-radio { display: flex; align-items: center; gap: 8px; min-height: 32px; font-size: 14px; color: var(--fg-body); cursor: pointer; }
.cl[data-layout="narrow"] .pg-radio { min-height: 44px; }
.pg-cactions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
/* A second press where the withdrawal was pressed never confirms it (IS-RL-8; INSPECTOR-SAFETY.md IX-D2): the control, and
   Cancel after it, keep to the row's first half, whatever the composition is called; the withdrawing button is in the second.
   36 px apart, so that no one tap, repeated, reaches both (F-6; TR-D2; confirm/place.ts says why). */
.pg-halves { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 36px; align-items: start; }
.pg-halves .cl-tool { white-space: normal; text-align: left; max-width: 100%; justify-self: start; }
.pg-real { border: 1px solid var(--err, #d9826b); border-radius: 6px; padding: 10px 12px; }
.pg-danger { border-color: var(--err, #d9826b); }
.pg-start { max-width: 640px; margin: 24px auto; display: grid; gap: 16px; }
.pg-start__lead { margin: 0; font-size: 16px; line-height: 1.5; color: var(--fg); }
.pg-real-note { margin: 0; font-size: 14px; line-height: 1.5; color: var(--fg-dim); }
.pg-task { display: grid; gap: 10px; border: 1px solid var(--line); border-radius: 6px; padding: 16px; background: var(--bg-1); }
.pg-task__title { margin: 0; font-size: 16px; font-weight: 600; color: var(--fg); }
.pg-task__text { margin: 0; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.pg-task__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.pg-ready { margin: 0; font-size: 14px; color: var(--fg-body); }
.pg-blocked p { margin: 0 0 4px; font-size: 14px; line-height: 1.5; }
.pg-reasons { margin: 4px 0 0; padding-left: 18px; font-size: 14px; line-height: 1.5; }
.pg-who--inline { display: inline; margin: 0 4px 0 0; }
.pg-say { max-width: 720px; margin: 0 auto 8px; padding: 6px 12px; border-radius: 6px; background: var(--bg-2); font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.pg-say--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-say--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-say--ok { border-left: 3px solid var(--green-bright); }
.pg-strip, .pg-state { max-width: 720px; margin: 0 auto 8px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 6px; font-size: 14px; line-height: 1.45; }
.pg-strip p, .pg-state p { margin: 0 0 4px; }
.pg-strip p:last-child, .pg-state p:last-child { margin-bottom: 0; }
.pg-strip ul { margin: 4px 0 0; padding-left: 18px; }
.pg-strip--warn, .pg-state--warn { border-left: 3px solid var(--warn, #c9a227); }
.pg-strip--info { border-left: 3px solid var(--fg-dim); }
.pg-strip--neutral, .pg-state--neutral { color: var(--fg-dim); }
.pg-state--bad { border-left: 3px solid var(--err, #d9826b); }
.pg-state--ok { border-left: 3px solid var(--green-bright); }
.pg-state__title { font-weight: 600; color: var(--fg); font-size: 15px; }
.pg-state__line { color: var(--fg-body); }
.pg-state__actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
.pg-strip__links { font-size: 14px; }
.pg-open { font-size: 14px; }
.pg-record__head { max-width: 720px; margin: 0 auto 6px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--fg); }
.pg-record__tag { font-size: 12px; font-weight: 500; color: var(--fg-dim); border: 1px solid var(--line); border-radius: 4px; padding: 1px 6px; }
.pg-record__back { margin-left: auto; }
.pg-record--inert .cl-frame { opacity: 0.6; filter: grayscale(0.35); pointer-events: none; }
.pg-tabs { display: flex; gap: 0; border-bottom: 1px solid var(--line); margin-bottom: 10px; }
.pg-tab { font: inherit; font-size: 14px; min-height: var(--cl-target); padding: 0 12px; background: transparent; border: 0; border-bottom: 2px solid transparent; color: var(--fg-dim); cursor: pointer; }
.pg-tab--on { color: var(--fg); border-bottom-color: var(--fg); font-weight: 600; }
.pg-viewing { margin: 0 0 8px; font-size: 14px; color: var(--fg); background: var(--bg-2); padding: 6px 8px; border-radius: 4px; position: sticky; top: -14px; z-index: 1; }
.pg-trace { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.pg-trace__row { width: 100%; display: grid; grid-template-columns: 2.2em 6.5em minmax(0, 1fr); gap: 6px; align-items: baseline; text-align: left; padding: 6px 6px; min-height: 32px; background: transparent; border: 1px solid transparent; border-radius: 4px; font: inherit; font-size: 14px; line-height: 1.4; color: var(--fg-body); cursor: pointer; }
.cl[data-layout="narrow"] .pg-trace__row { min-height: 44px; }
.pg-trace__row:hover { border-color: var(--line); }
.pg-trace__row--warn { box-shadow: inset 3px 0 0 var(--warn, #c9a227); }
.pg-trace__row--bad { box-shadow: inset 3px 0 0 var(--err, #d9826b); }
.pg-trace__row--ok { box-shadow: inset 3px 0 0 var(--green-bright); }
.pg-trace__item--on .pg-trace__row { background: var(--bg-2); border-color: var(--fg-dim); }
.pg-trace__n { font-size: 12px; color: var(--fg-dim); text-align: right; }
.pg-trace__kind { font-size: 12px; font-weight: 600; color: var(--fg-dim); }
.pg-trace__text { min-width: 0; overflow-wrap: anywhere; }
.pg-trace__detail { padding: 8px 8px 10px 2.8em; display: grid; gap: 6px; font-size: 14px; line-height: 1.5; }
.pg-trace__detail p { margin: 0; }
.pg-facts { margin: 0 0 10px; display: grid; gap: 6px; }
.pg-facts div { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 8px; }
.pg-facts dt { font-size: 12px; color: var(--fg-dim); padding-top: 2px; }
.pg-facts dd { margin: 0; font-size: 14px; line-height: 1.45; min-width: 0; overflow-wrap: anywhere; }
.pg-asof { margin: 0 0 4px; font-size: 12px; color: var(--fg-dim); }
.pg-versions { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 14px; line-height: 1.45; }
.pg-verdict { border-left: 3px solid var(--line); padding-left: 8px; }
.pg-verdict--ok { border-left-color: var(--green-bright); }
.pg-verdict--warn { border-left-color: var(--warn, #c9a227); }
.pg-verdict--bad { border-left-color: var(--err, #d9826b); }
.pg-tech { margin-top: 8px; }
.pg-objective { margin: 0 0 10px; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.pg-reqs { list-style: none; margin: 10px 0; padding: 0; display: grid; gap: 8px; }
.pg-req { display: grid; grid-template-columns: 1.4em minmax(0, 1fr); gap: 6px; font-size: 14px; line-height: 1.45; color: var(--fg-body); }
.pg-req__mark { color: var(--fg-dim); text-align: center; }
.pg-req--met .pg-req__mark { color: var(--green-bright); }
.pg-req__body { display: grid; gap: 2px; min-width: 0; }
.pg-req__note { font-size: 13px; color: var(--fg-dim); }
.pg-req__rejected summary { font-size: 13px; color: var(--fg-dim); cursor: pointer; }
.pg-notes { font-size: 13px; color: var(--fg-body); }
.pg-pre { max-width: 100%; min-width: 0; overflow: auto; max-height: 280px; font-size: 12px; line-height: 1.4; background: var(--bg-2); padding: 8px; border-radius: 4px; white-space: pre; }
.pg-tech details { margin: 6px 0; }
.cl[data-layout="narrow"] .pg-facts div { grid-template-columns: 1fr; gap: 0; }
/* On a phone the composition comes first (T11): three compact rows above it, each holding 44 px targets. */
.cl[data-layout="narrow"] .cl-toolbar.pg-toolbar { padding: 6px 0; gap: 4px; margin-bottom: 6px; }
.cl[data-layout="narrow"] .pg-say { margin-bottom: 4px; padding: 5px 10px; }
.cl[data-layout="narrow"] .pg-toolbar .cl-toolbar__head { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "title view" "versions status"; row-gap: 2px; }
.cl[data-layout="narrow"] .pg-toolbar .cl-toolbar__status { justify-content: flex-end; }
.cl[data-layout="narrow"] .pg-controls { flex-wrap: nowrap; }
.cl[data-layout="narrow"] .pg-controls:has(.pg-conditions) { flex-wrap: wrap; }
`;
