"use client";

/**
 * V5, with V6b's creative path: Build as a workspace (docs/repositioning/d1-publication/v5/V5.0.md;
 * docs/repositioning/d1-publication/v6/V6.0.md, sections 3 to 6). Experimental build only: the shell swaps it in for
 * Build's Create view behind the literal flag (shell-part.tsx).
 *
 * The frame is Compositions' (../../workspace/frame.ts): a list, a stage and an Inspector, with the same three layouts
 * and the same panel behaviour. The list holds what Build has made and kept (drafts not kept yet, journeys, screens,
 * and the design system's examples behind their disclosure). The stage shows one thing at a time, always on the same
 * artboard:
 *
 * - **Home**, the first thing a project shows: the design system's examples as a gallery, the outlines written for it
 *   and, with a model, Describe a screen (home.tsx). The toolbar's title is the project's name.
 * - **A draft** a model made for a request, with its one Keep bar (draft.tsx).
 * - **An example**, read-only, with Use in a journey and Make it my screen (example.tsx).
 * - **A screen** the project kept, or **a journey** (journey-stage.tsx), as in V5.
 * - **A journey's outline**, edited before the journey is created (outline.tsx).
 *
 * New… is a dialog (new-dialog.tsx). With a model it makes a draft; with no model it opens the closest example, or
 * says none is close and opens nothing (V6.0 section 4). What was typed and not used stays for the session.
 *
 * Nothing new is stored: journeys go through the project's one flow funnel (`saveFlows`), screens through its contract
 * (`saveContract`), and drafts stay in memory, as results always have.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { canRefineTurn, type Flow } from "@dspack-studio/composer-core";
import { byOfferOrder, journeyPlan, journeyStarters, type JourneyStarter } from "../build-starters";
import { mintStepId, nextFlowId, type StepBinding } from "../../../app/flows";
import { planFlow } from "../../../app/planning";
import { useComposer, type BuildTurn } from "../../../app/state";
import { composerCopy, followSends, followUpModel, followUpTo, ollamaSaved } from "../../../app/disclosure";
import { BuildView, providerCopy } from "../../../app/views/build-view";
import { useLayout, useModalSheet, usePageTop, useSheetEscape, useTallEnough } from "../../workspace/frame";
import { Artboard, ScreenLine } from "./artboard";
import { OLDER_PAGES, takeOlderReturn } from "../places";
import { Inspector, Technical } from "./inspector";
import { JourneyStage } from "./journey-stage";
import { journeyMeta, uniqueJourneyName } from "./model";
import { useScreens, type Screen } from "./screens";
import { keepSelection, lastSelection, type Mode, type Selection, type Stop } from "./selection";
import { alreadyKept, discard, isDiscarded, keepable, notKept, settled, useDiscardVersion } from "./unkept";
import { LazyThumb, drawnAs, useRegistryId } from "./canvas";
import { WORKSPACE_CSS } from "./workspace-css";
import { confirmCss } from "../../confirm/confirm-css";
import { AnsweredOver } from "../../confirm/question";
import { SHELL_CSS } from "../shell-ui";
import { Home } from "./home";
import { NewDialog, type NewKind } from "./new-dialog";
import { DraftInspector, DraftStage, draftMeta, draftState, notMade } from "./draft";
import { ExampleStage } from "./example";
import { forgetPlace, keepPlace, keptPlace } from "./place";
import { OutlineStage } from "./outline";
import { nameFromRequest, uniqueScreenName } from "./names";
import { outlineFromWords } from "./outliner";
import { draftName, draftRef, isSuggested, newKind, proposeDraftName, proposedName, rememberKind, rememberRequest, requestFor, setDraftName, useDraftState, useSessionVersion } from "./session";
import { StepSource } from "./source";
import { closeExample, type Candidate } from "./suggest";
import { Chevron, STOPS, StopIcon, ViewMenu } from "./view-menu";
import { focusLater } from "../focus-later";
import { regionProps, useKeyboardScroll } from "../keyboard-scroll";

type Panel = "list" | "inspector";
type TourStep = 1 | 2 | 3;

/** Plain words for what an example is for, by purpose (V4.1, K3); else the purpose's own name. */
const PLAIN: Record<string, string> = {
  "structured-input": "A form to fill in",
  "data-collection": "Ask for details",
  "preference-settings": "Settings someone changes",
  "overlay-task": "A short task over the page",
  "record-detail": "One record in detail",
  "record-collection": "A list of records",
  "panel-navigation": "Sections in tabs",
  "status-feedback": "How something is going",
  "supplementary-detail": "Context beside the main view",
  "transactional-review": "Review before you commit",
  scheduling: "Choose a time",
  wayfinding: "Where you are",
  "destructive-action": "Confirm before something is lost",
};

/**
 * B1: under this toolbar width a journey's toolbar is compact (one row: the name block, View, the mode switch and the
 * Inspector). V5's full row (a 38-character name, Edit and Walk through, the three stops with their words and both
 * panel toggles) needs about 860 px; under 900 it wrapped. Decided by the toolbar's own width, not the window's.
 */
const COMPACT_BELOW = 900;
/** B1: from this toolbar width the compact row has room for View's word and the mode switch's full "Walk through". */
const ROOMY_FROM = 560;

/** Whether Walk through's introduction has been shown in this session: shown on first use, then behind its label. */
let walkIntroSaid = false;

/** Focus something once the next frames have drawn it, unless something more recent has happened (A1, focus-later.ts). */
const focusSoon = (find: () => HTMLElement | null | undefined) => focusLater(find);

export function BuildWorkspace({ onNavigate }: { onNavigate: (view: string) => void }) {
  const composer = useComposer();
  const {
    flows,
    saveFlows,
    buildTurns,
    contract,
    activeProject,
    acceptBuildTurn,
    buildBusy,
    runBuild,
    activeModel,
    selectableModels,
    experimental,
    flowComposition,
    setFlowComposition,
    readiness,
    referenceId,
    references,
    manifest,
    mode: composerMode,
    configuredProviders,
  } = composer;
  const projectId = activeProject?.id ?? null;
  const layout = useLayout();
  const tall = useTallEnough();
  // The Keep bar no longer sticks at this height (workspace-css.ts), so what it says may be out of sight.
  const shortWindow = useMedia("(max-height: 600px)");
  const [frameRef, top] = usePageTop<HTMLDivElement>(120);
  const screens = useScreens();
  const registryId = useRegistryId();
  const discardVersion = useDiscardVersion();
  const sessionVersion = useSessionVersion();
  const ids = useId();
  const turnsRef = useRef(buildTurns);
  turnsRef.current = buildTurns;

  // A packaged design system by its own name; a connected repository by its manifest's.
  const packaged = composerMode === "agent" ? null : referenceId;
  const system = (packaged ? references.find((r) => r.id === packaged)?.label : undefined) ?? manifest?.name ?? "your design system";
  // With a model (or the blocks beta), a request makes a draft; with none, it opens the closest example (section 4).
  const makesDrafts = (activeModel !== "" && activeModel !== "scripted") || experimental.blocks;
  // W2: Example replay chosen while a model is there is not "no model": what is said names the choice, and how to undo it.
  const replayChosen = !makesDrafts && activeModel === "scripted" && selectableModels.some((m) => m !== "scripted");
  const journeys = useMemo(() => journeyStarters(packaged, contract), [packaged, contract]);
  const candidates = useMemo<Candidate[]>(
    () => screens.examples.map((s) => ({ id: s.id, name: s.name, intent: s.intent, ...(s.prompt ? { prompt: s.prompt } : {}), drawable: s.drawn.ok })),
    [screens.examples],
  );
  const subtitle = useCallback((s: Screen) => PLAIN[s.intent] ?? s.purpose, []);
  // Home's examples: something to make first, anything destructive last (V4.1, K3).
  const homeExamples = useMemo(() => [...screens.examples].sort(byOfferOrder), [screens.examples]);
  // Examples the design system has and Composer can't draw now: named on Home, never offered.
  // (`screens.examples` holds only the ones it can draw, so these are read from every screen, in the contract's order.)
  const unavailable = useMemo(() => {
    const refused = [...screens.byId.values()].filter((s) => s.reference && !s.drawn.ok);
    return { names: refused.map((s) => s.name), casualties: [...new Set(refused.flatMap((s) => (s.drawn.ok ? [] : s.drawn.casualties)))] };
  }, [screens.byId]);

  // V6e (O5): with nothing chosen yet in this project this session, Build reopens the journey it showed last here, on
  // the step that was selected (place.ts), as soon as the project's journeys are known: at once for a project in this
  // browser, or when the local agent's manifest arrives.
  const [sel, setSelState] = useState<Selection>(() => {
    const left = lastSelection(projectId);
    if (left.kind !== "build" || composer.isExample) return left;
    const kept = keptPlace(projectId, flows);
    return kept ? { kind: "journey", id: kept.id, at: kept.at } : left;
  });
  const chosen = useRef(sel.kind !== "build");
  const setSel = useCallback(
    (next: Selection) => {
      chosen.current = true;
      setSelState(next);
      keepSelection(projectId, next);
      // Leaving the journeys for anything else: a reload returns to that, not to a journey left behind.
      if (next.kind !== "journey") forgetPlace(projectId);
    },
    [projectId],
  );
  useEffect(() => {
    if (chosen.current || composer.isExample) return;
    const kept = keptPlace(projectId, flows);
    if (!kept) return;
    chosen.current = true;
    const next: Selection = { kind: "journey", id: kept.id, at: kept.at };
    setSelState(next);
    keepSelection(projectId, next);
  }, [projectId, flows, composer.isExample]);
  const [stop, setStop] = useState<Stop>("storyboard");
  const [mode, setMode] = useState<Mode>("edit");
  const phone = usePhone();
  // Whether the list was open when Walk through began, to put it back on the way out; and the switch's Edit button.
  const listBeforeWalk = useRef<boolean | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const [walkIntro, setWalkIntro] = useState(false);
  const walkIntroId = `${ids}-walk-intro`;
  // B1: the toolbar's own width decides whether a journey's toolbar is compact, and whether it has room for words.
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  const [barWidth, setBarWidth] = useState(0);
  useLayoutEffect(() => {
    if (!bar) return;
    setBarWidth(bar.getBoundingClientRect().width);
    const watch = new ResizeObserver(([entry]) => entry && setBarWidth(entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width));
    watch.observe(bar);
    return () => watch.disconnect();
  }, [bar]);
  // Where a compact toolbar shows the step line: the stage's heading is drawn there (JourneyStage's `lineSlot`).
  const [lineSlot, setLineSlot] = useState<HTMLDivElement | null>(null);

  // A selection that no longer exists (a screen removed, a journey gone, a draft discarded) falls back to Home.
  const valid =
    sel.kind === "build" ||
    (sel.kind === "turn" && buildTurns.some((t) => t.id === sel.id && !isDiscarded(t))) ||
    (sel.kind === "screen" && screens.kept.some((s) => s.id === sel.id)) ||
    (sel.kind === "example" && screens.examples.some((s) => s.id === sel.id)) ||
    (sel.kind === "journey" && flows.some((f) => f.id === sel.id)) ||
    (sel.kind === "outline" && flowComposition.plan !== null);
  const current: Selection = valid ? sel : { kind: "build" };
  // C1: the stage scrolls; when what it shows has nothing to tab to (a kept screen is read, not operated), the stage is
  // itself the tab stop, named after what it shows, so a keyboard can scroll to the end.
  const stageRef = useRef<HTMLDivElement>(null);
  const stageReach = useKeyboardScroll(stageRef, `${current.kind}/${"id" in current ? String(current.id) : ""}`);

  // V6e (O5): where Build is in a journey, kept on this device by the step's id, so reordering never changes which step
  // comes back. Nothing is kept for an example workspace.
  const placeJourney = current.kind === "journey" ? flows.find((f) => f.id === current.id) : undefined;
  const placeAt = current.kind === "journey" && placeJourney ? Math.max(0, Math.min(current.at, placeJourney.steps.length - 1)) : -1;
  const placeStep = placeJourney?.steps[placeAt]?.id;
  useEffect(() => {
    if (composer.isExample || !placeJourney) return;
    if (placeStep) keepPlace(projectId, { journey: placeJourney.id, step: placeStep, at: placeAt });
    else forgetPlace(projectId);
  }, [projectId, composer.isExample, placeJourney, placeStep, placeAt]);
  const onStage = current.kind === "build" ? "home" : current.kind === "turn" ? "draft" : current.kind;

  /* ------------------------------------------------ panels ------------------------------------------------ */

  const narrow = layout === "narrow";
  const initial = (l: typeof layout, s: Selection): Record<Panel, boolean> => ({
    list: l === "wide",
    inspector: l !== "narrow" && s.kind !== "build",
  });
  const [open, setOpen] = useState<Record<Panel, boolean>>(() => initial(layout, current));
  const lastLayout = useRef(layout);
  useEffect(() => {
    if (lastLayout.current === layout) return;
    lastLayout.current = layout;
    setOpen(initial(layout, current));
    // The layout's own defaults; the selection is read as it is now.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);
  const panels = useRef<Record<Panel, HTMLElement | null>>({ list: null, inspector: null });
  // V6a, refinement R1: back from an older page, the Technical details that opened it are open again and focus is on
  // its link, so a keyboard user is where they left Build.
  useEffect(() => {
    const page = takeOlderReturn();
    if (!page) return;
    setOpen((o) => (layout === "wide" ? { ...o, list: true } : { list: true, inspector: false }));
    focusLater(() => document.querySelector<HTMLElement>(`[data-testid="${page.testId}"]`), {
      before: () => {
        const details = document.querySelector<HTMLDetailsElement>('[data-testid="bw-older-pages"]');
        if (details) details.open = true;
      },
    });
    // Once, when Build opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggles = useRef<Record<Panel, HTMLButtonElement | null>>({ list: null, inspector: null });

  const openPanel = (which: Panel) => {
    setOpen((o) => (layout === "wide" ? { ...o, [which]: true } : { list: which === "list", inspector: which === "inspector" }));
    if (narrow) focusLater(() => panels.current[which], { frames: 1 });
  };
  const closePanel = (which: Panel, returnFocus = true) => {
    setOpen((o) => ({ ...o, [which]: false }));
    if (returnFocus) focusLater(() => toggles.current[which], { frames: 1 });
  };
  const togglePanel = (which: Panel) => (open[which] ? closePanel(which, false) : openPanel(which));

  const sheet = narrow ? (open.list ? "list" : open.inspector && mode !== "walk" ? "inspector" : null) : null;
  useModalSheet(narrow, sheet, (p) => panels.current[p as Panel] ?? null, "bw-scrim");
  useSheetEscape(narrow, sheet ? () => closePanel(sheet as Panel) : null);

  /** Show something on the stage: the list's sheet closes on a phone, and the Inspector follows what is chosen. */
  const choose = (next: Selection) => {
    setSel(next);
    setMode("edit");
    listBeforeWalk.current = null;
    const inspects = next.kind !== "build";
    if (narrow) setOpen({ list: false, inspector: false });
    else if (layout === "medium") setOpen(inspects ? { list: false, inspector: true } : { list: false, inspector: false });
    else setOpen((o) => ({ ...o, inspector: inspects }));
  };

  const focusTitle = () => focusSoon(() => document.querySelector<HTMLElement>('[data-testid="bw-title"]'));
  // Arriving in Build with focus nowhere (a new project, whose dialog closed with Projects; a project card that left with
  // its page): focus goes to the page's name, so the next Tab starts from Build, not from the top of the page (V6 close, A5).
  // A fallback: a move asked for on the way in (back from an older page, to the link that opened it) is made instead.
  useEffect(() => {
    focusLater(
      () => {
        const active = document.activeElement;
        return !active || active === document.body ? document.querySelector<HTMLElement>('[data-testid="bw-title"]') : null;
      },
      { fallback: true },
    );
  }, []);
  /** New… when the list shows it; else the list's toggle, which shows it. */
  const focusNew = () =>
    focusSoon(() => {
      const button = document.querySelector<HTMLElement>('[data-testid="bw-new"]');
      return button && button.getClientRects().length > 0 ? button : toggles.current.list;
    });
  const focusDraft = (id: number) =>
    focusLater(
      () => {
        const el = document.querySelector<HTMLElement>(`[data-testid="build-turn-${id}"]`);
        return el && !el.contains(document.activeElement) ? el : null;
      },
      { preventScroll: true, before: (el) => el.scrollIntoView({ block: "nearest" }) },
    );

  /* ------------------------------------------------ drafts ------------------------------------------------ */

  // Try again (V6.0 criterion 29, as the owner corrected it after the V6b review): a new draft is made by repeating
  // what made the old one, beside it. A draft that passed is never removed: when the new one passes too, both stay. A
  // draft that did not pass, or was not drafted, gives way to a new one that could be drawn. `retries` maps a new draft
  // to the one it repeats; `attempts` numbers the drafts made by Try again from the same first draft (that one is 1).
  // V6 close R1: all of it is kept with the project's drafts for the session (session.ts), not in this page, so leaving
  // Build and coming back finds the same tries, and a try that settled meanwhile is settled when Build is back.
  const [retries, setRetries] = useDraftState<ReadonlyMap<number, number>>(projectId, "retries", () => new Map());
  const pendingRetry = draftRef<{ old: number; root: number; n: number; mark: number; name: string } | null>(projectId, "pendingRetry", () => null);
  const [attempts, setAttempts] = useDraftState<Readonly<Record<number, { root: number; n: number }>>>(projectId, "attempts", () => ({}));
  // What each try was asked with (V6 close, A2 and A3): the moment Try again was pressed, to tell whether the designer
  // has done anything since, and the draft's name at that moment, which is the name its outcome is said under.
  const asked = draftRef(projectId, "asked", () => new Map<number, { mark: number; name: string }>());
  const [tryFailed, setTryFailed] = useDraftState<ReadonlyMap<number, string>>(projectId, "tryFailed", () => new Map());
  // A try that is ready but not shown, said beside the bar of the draft it repeats (A3, A4): `replaces` when it takes
  // that draft's place once the designer moves on from it.
  const [ready, setReady] = useDraftState<ReadonlyMap<number, { fresh: number; n: number; replaces: boolean }>>(projectId, "ready", () => new Map());
  // What a draft that arrives without taking focus says (a polite live region). Cleared and set again, so that the same
  // sentence twice is said twice (A3).
  const [draftNews, setDraftNews] = useState("");
  const announce = (text: string) => {
    setDraftNews("");
    requestAnimationFrame(() => setDraftNews(text));
  };
  // Where Keep puts each draft, and a repository project's example id for it.
  const [into, setInto] = useDraftState<Readonly<Record<number, string>>>(projectId, "into", () => ({}));
  const [exampleIds, setExampleIds] = useDraftState<Readonly<Record<number, string>>>(projectId, "exampleIds", () => ({}));
  const pendingInto = draftRef(projectId, "pendingInto", () => "");
  const [keeping, setKeeping] = useState<number | null>(null);

  // A new draft is shown on the stage with focus, unless it is a Try again (the old draft stays shown until the new one
  // is settled) or a journey step's (an outline drafts its steps while the journey is on the stage).
  const seen = useRef(buildTurns.length);
  const newest = buildTurns.at(-1);
  useEffect(() => {
    if (buildTurns.length <= seen.current) {
      seen.current = buildTurns.length;
      return;
    }
    seen.current = buildTurns.length;
    if (!newest) return;
    if (pendingRetry.current !== null) {
      // Another try at a draft: its name and where it goes are the draft's, and the draft stays shown until it is settled.
      const { old, root, n, mark, name } = pendingRetry.current;
      pendingRetry.current = null;
      asked.current.set(newest.id, { mark, name });
      setRetries((m) => new Map(m).set(newest.id, old));
      setAttempts((m) => ({ ...m, [newest.id]: { root, n } }));
      const repeated = buildTurns.find((t) => t.id === old);
      if (repeated) proposeDraftName(projectId, newest.id, nameOf(repeated));
      setInto((m) => (m[old] ? { ...m, [newest.id]: m[old]! } : m));
      return;
    }
    // A change asked of a draft keeps its name and where it goes: it is the same screen, changed.
    const parent = newest.refinement && newest.parentId !== undefined ? buildTurns.find((t) => t.id === newest.parentId) : undefined;
    if (parent) proposeDraftName(projectId, newest.id, nameOf(parent));
    const key = pendingInto.current || (parent ? (into[parent.id] ?? "") : "") || (newest.flowStepHint ? `${newest.flowStepHint.flowId}/${newest.flowStepHint.stepId}` : "");
    pendingInto.current = "";
    if (key) setInto((m) => ({ ...m, [newest.id]: key }));
    // W4: a draft made for a journey's step is named after the step, not after the sentence it was asked with.
    if (!parent && key && !key.endsWith("/+")) {
      const at = key.indexOf("/");
      const step = flows.find((f) => f.id === key.slice(0, at))?.steps.find((s) => s.id === key.slice(at + 1));
      const title = (step?.title ?? newest.flowStepHint?.title ?? "").trim();
      if (title) proposeDraftName(projectId, newest.id, title);
    }
    if (newest.flowStepHint) return;
    choose({ kind: "turn", id: newest.id });
    focusDraft(newest.id);
    // A new draft, once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildTurns.length]);

  // A Try again settles. Whether it is shown is the designer's: it is selected, with focus, only while they are still
  // waiting on it (V6 close, A2): the draft it repeats is on the stage, nothing was pressed, typed or scrolled since Try
  // again, no dialog or sheet is open, nothing is selected, and focus is on Try again or nowhere. Otherwise their place,
  // focus, text, selection and scroll stay, and the new draft is said: in the live region, and beside the bar of the
  // draft on the stage, where it can be shown with one press (A3).
  useEffect(() => {
    if (retries.size === 0) return;
    let next: Map<number, number> | null = null;
    for (const [newId, oldId] of retries) {
      const fresh = buildTurns.find((t) => t.id === newId);
      if (!fresh || !settled(fresh)) continue;
      next ??= new Map(retries);
      next.delete(newId);
      const old = buildTurns.find((t) => t.id === oldId);
      const ask = asked.current.get(newId);
      asked.current.delete(newId);
      const name = ask?.name ?? (old ? nameOf(old) : nameOf(fresh));
      const n = attempts[fresh.id]?.n ?? 2;
      const shown = current.kind === "turn" && current.id === oldId;
      const waiting = shown && stillWaiting(ask?.mark);
      const freshState = draftState(fresh);
      const oldState = old && !isDiscarded(old) && !old.accepted ? draftState(old) : null;
      const clearNote = () =>
        setTryFailed((m) => {
          if (!m.has(oldId)) return m;
          const k = new Map(m);
          k.delete(oldId);
          return k;
        });
      const show = () => {
        setSel({ kind: "turn", id: fresh.id });
        focusDraft(fresh.id);
      };
      const offer = (replaces: boolean) => setReady((m) => new Map(m).set(oldId, { fresh: fresh.id, n, replaces }));

      if (oldState === null) {
        // The draft it repeats is gone (discarded or kept meanwhile): the new one is simply a draft.
        if (waiting) show();
        else announce(`Another draft of “${name}” is ready: try ${n}.`);
      } else if (oldState === "passed") {
        if (freshState === "passed") {
          // Both passed: both stay, and the designer chooses.
          clearNote();
          if (waiting) show();
          else {
            if (shown) offer(false);
            announce(`Another draft of “${name}” is ready: try ${n}. It is listed under Drafts, not kept.`);
          }
        } else {
          discard(fresh);
          const what =
            fresh.kind === "vocab-gap"
              ? "Trying again made nothing: what you asked for needs a component the design system does not have."
              : freshState === "refused"
                ? "Trying again made a draft that did not pass the checks, so it was not added."
                : `Trying again made nothing: ${notMade(fresh)}`;
          setTryFailed((m) => new Map(m).set(oldId, `${what} This draft is unchanged.`));
          if (!shown) announce(`${what} “${name}” is unchanged.`);
        }
      } else if (freshState === "passed" || freshState === "refused") {
        // The old one did not pass or was not drafted, and the new one could be drawn: it takes the old one's place (A4),
        // at once unless the designer is using the old one; then once they move on from it.
        if (shown && !waiting) {
          offer(true);
          announce(`A new draft of “${name}” is ready: try ${n}. It takes the place of the one that ${oldState === "refused" ? "did not pass" : "was not drafted"} when you move on.`);
        } else {
          replace(old!, fresh);
          if (waiting) show();
          else announce(`A new draft of “${name}” is ready: try ${n}. It replaces the one that ${oldState === "refused" ? "did not pass" : "was not drafted"}.`);
        }
      } else {
        discard(fresh);
        const what =
          fresh.kind === "vocab-gap"
            ? "Trying again made nothing: what you asked for needs a component the design system does not have."
            : `Trying again made nothing: ${notMade(fresh)}`;
        const kept = oldState === "unavailable" ? "Your request is kept." : "This draft is unchanged.";
        setTryFailed((m) => new Map(m).set(oldId, `${what} ${kept}`));
        if (!shown) announce(`${what} “${name}” is unchanged.`);
      }
    }
    if (next) setRetries(next);
    // Read once per change of the drafts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildTurns, retries]);

  /**
   * Whether the designer is still waiting on a Try again pressed at `mark` (A2): nothing pressed, typed or scrolled since,
   * no dialog or sheet open, nothing selected, and focus on Try again or nowhere. Where focus is alone cannot tell: Safari
   * does not focus a pressed button, so a press elsewhere in the draft leaves focus on the page.
   */
  const stillWaiting = (mark: number | undefined) => {
    if (mark === undefined || focusLater.actedSince(mark)) return false;
    if (Array.from(document.querySelectorAll('[aria-modal="true"]')).some((el) => el.getClientRects().length > 0)) return false;
    const selection = document.getSelection();
    if (selection && !selection.isCollapsed) return false;
    const active = document.activeElement as HTMLElement | null;
    return !active || active === document.body || active.dataset.testid === "bw-try-again";
  };

  /** A draft that did not pass, or was not drafted, gives way to one that could be drawn: its name and place go with it. */
  const replace = (old: BuildTurn, fresh: BuildTurn) => {
    proposeDraftName(projectId, fresh.id, nameOf(old));
    setInto((m) => (m[old.id] ? { ...m, [fresh.id]: m[old.id]! } : m));
    discard(old);
    setTryFailed((m) => {
      if (!m.has(old.id)) return m;
      const k = new Map(m);
      k.delete(old.id);
      return k;
    });
  };

  // A try that is ready beside a draft: once the designer moves on from that draft, a try that replaces it takes its
  // place (A4); once the try itself is shown, or is gone, nothing more is said.
  useEffect(() => {
    if (ready.size === 0) return;
    let next: Map<number, { fresh: number; n: number; replaces: boolean }> | null = null;
    for (const [oldId, r] of ready) {
      const old = buildTurns.find((t) => t.id === oldId);
      const fresh = buildTurns.find((t) => t.id === r.fresh);
      const onOld = current.kind === "turn" && current.id === oldId;
      const gone = !old || isDiscarded(old) || !!old.accepted || !fresh || isDiscarded(fresh) || !!fresh.accepted;
      if (!gone && onOld) continue;
      next ??= new Map(ready);
      next.delete(oldId);
      if (!gone && r.replaces) replace(old!, fresh!);
    }
    if (next) setReady(next);
    // When the selection or the drafts change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, buildTurns, ready, discardVersion]);

  const showReady = (fresh: number) => {
    setSel({ kind: "turn", id: fresh });
    focusDraft(fresh);
  };

  // Kept: the screen it became is shown, with focus on its name.
  useEffect(() => {
    if (keeping === null) return;
    const turn = buildTurns.find((t) => t.id === keeping);
    if (!turn?.accepted) return;
    setKeeping(null);
    choose({ kind: "screen", id: turn.accepted });
    focusTitle();
    // When the kept draft says what it became.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildTurns, keeping]);

  // B5: what a draft is called. Its name field may be blank while the designer types; everywhere else, and at Keep, a
  // blank name is the name Composer proposed for it.
  const proposedOf = (t: BuildTurn) => proposedName(projectId, t.id) || nameFromRequest(t.prompt) || "Untitled screen";
  const fieldName = (t: BuildTurn) => draftName(projectId, t.id, proposedOf(t));
  const nameOf = (t: BuildTurn) => fieldName(t).trim() || proposedOf(t);
  /** Which try a draft is (R4): a try's number; 1 for the draft others were tried from; none for a draft with no others. */
  const tryOf = (t: BuildTurn): number | null => attempts[t.id]?.n ?? (Object.values(attempts).some((a) => a.root === t.id) ? 1 : null);
  const retryingOf = new Set(retries.values());

  // The model a draft's Try again and Change it use, and what is said beside them about where that sends (H3).
  const followModel = (turn: BuildTurn) => followUpModel(turn.modelRef, selectableModels, activeModel);
  const canChange = (turn: BuildTurn) => canRefineTurn(turn.progress) && !isDiscarded(turn) && !turn.accepted;
  const followWords = (turn: BuildTurn) => {
    const to = followUpTo(followModel(turn), activeModel, composerMode === "agent");
    return to && followSends(to, canChange(turn), (ref) => composerCopy(ref, ollamaSaved(configuredProviders), providerCopy(ref)));
  };

  // Try again repeats what made the draft: a change, against the draft it was made from (with that draft's request and
  // screen, as the change was first asked); a request, as it was asked.
  const tryAgain = (turn: BuildTurn) => {
    if (buildBusy || retryingOf.has(turn.id)) return;
    const source = turn.refinement && turn.parentId !== undefined ? buildTurns.find((t) => t.id === turn.parentId) : undefined;
    if (turn.refinement && !(source && canRefineTurn(source.progress))) {
      setTryFailed((m) => new Map(m).set(turn.id, "The draft this change was made from is no longer here, so the change can’t be tried again."));
      return;
    }
    setTryFailed((m) => {
      const n = new Map(m);
      n.delete(turn.id);
      return n;
    });
    const root = attempts[turn.id]?.root ?? turn.id;
    const n = 1 + Math.max(1, ...Object.values(attempts).filter((a) => a.root === root).map((a) => a.n));
    pendingRetry.current = { old: turn.id, root, n, mark: focusLater.mark(), name: nameOf(turn) };
    const modelRef = followModel(turn);
    const run = source
      ? runBuild({ goal: turn.prompt, modelRef, refine: source.id })
      : // R5: a first request is tried again with the plan it was made with, so it is not planned (or read) anew.
        runBuild({ goal: turn.prompt, modelRef, ...(turn.intent ? { intentOverride: turn.intent } : {}), ...(turn.plan ? { plan: turn.plan } : {}) });
    void run.then((outcome) => {
      if (outcome === "not-run" && pendingRetry.current?.old === turn.id) pendingRetry.current = null;
    });
  };

  // Ask for a change (V6a's Refine, kept): offered on every draft that passed, and applied to that draft. The change is a
  // new draft; the one it came from stays as it is until kept or discarded.
  const askChange = (turn: BuildTurn, instruction: string) => {
    if (buildBusy || !canRefineTurn(turn.progress)) return;
    void runBuild({ goal: instruction, modelRef: followModel(turn), refine: turn.id });
  };

  const keep = async (turn: BuildTurn) => {
    if (keeping !== null) return;
    // B5: a kept screen's name is its own among the project's screens and the design system's examples it shows: the
    // same request kept twice is "Name" and "Name 2", and stays so, since the name is stored with the screen.
    const name = uniqueScreenName(nameOf(turn), [...screens.byId.values()].map((s) => s.name));
    const key = into[turn.id] ?? "";
    let binding: StepBinding | undefined;
    setKeeping(turn.id);
    if (key.endsWith("/+")) {
      // Into a new last step of that journey: the step is added, waiting, then the kept screen goes into it.
      const flowId = key.slice(0, -2);
      const flow = flows.find((f) => f.id === flowId);
      if (flow) {
        const stepId = mintStepId(name, new Set(flow.steps.map((s) => s.id)));
        const saved = await saveFlows(flows.map((f) => (f.id === flowId ? { ...f, steps: [...f.steps, { id: stepId, title: name, surfaceId: "" }] } : f)));
        if (saved.saved) binding = { flowId, stepId };
        else if (saved.reason === "refused" && composerMode !== "agent") {
          // SW-1: the journey changed in another tab, so the step was not added and the notice says so. The draft is not
          // kept without the place asked for: "Kept" would take that notice's place.
          setKeeping((k) => (k === turn.id ? null : k));
          return;
        }
      }
    } else if (key) {
      const at = key.indexOf("/");
      if (at > 0) binding = { flowId: key.slice(0, at), stepId: key.slice(at + 1) };
    }
    await acceptBuildTurn(turn.id, exampleIds[turn.id]?.trim() || undefined, binding, name);
    // Not kept (refused, or the save failed): the notice says why, and the draft stays, ready to Keep again.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!turnsRef.current.find((t) => t.id === turn.id)?.accepted) setKeeping((k) => (k === turn.id ? null : k));
      }),
    );
  };

  const unkept = notKept(buildTurns).filter((t) => !retries.has(t.id));
  const discardDraft = (turn: BuildTurn) => {
    const at = unkept.findIndex((t) => t.id === turn.id);
    discard(turn);
    const rest = unkept.filter((t) => t.id !== turn.id);
    const next = rest[Math.min(Math.max(at, 0), rest.length - 1)];
    if (next) {
      choose({ kind: "turn", id: next.id });
      focusDraft(next.id);
    } else {
      choose({ kind: "build" });
      focusNew();
    }
  };

  /* -------------------------------------------- Walk through -------------------------------------------- */

  // The switch is the one way in and out (V5.0 section 10). Going in closes the list (it can be opened again); coming
  // out puts it back as it was and gives focus to the switch.
  const switchMode = (next: Mode) => {
    if (next === mode) return;
    if (next === "walk") {
      listBeforeWalk.current = open.list;
      setOpen((o) => ({ list: false, inspector: narrow ? false : o.inspector }));
      // B1: the introduction on first use; after that it waits behind the "Nothing is sent" label.
      setWalkIntro(!walkIntroSaid);
      walkIntroSaid = true;
      setMode("walk");
      return;
    }
    setWalkIntro(false);
    setMode("edit");
    const list = listBeforeWalk.current;
    listBeforeWalk.current = null;
    if (list !== null && !narrow) setOpen((o) => (layout === "wide" ? { ...o, list } : list ? { list: true, inspector: false } : o));
    focusLater(() => editButton.current, { frames: 1 });
  };

  /* ------------------------------------------------ New… ------------------------------------------------ */

  const [newOpen, setNewOpen] = useState(false);
  const [kind, setKindState] = useState<NewKind>(() => newKind());
  const request = requestFor(projectId);
  const [emptyPress, setEmptyPress] = useState(false);
  const [noneClose, setNoneClose] = useState<string | null>(null);
  const [intent, setIntent] = useState("");
  const [intoStep, setIntoStep] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const [askedFor, setAskedFor] = useState<{ id: string; request: string } | null>(null);
  const outlineHeading = useRef<HTMLHeadingElement>(null);
  const setKind = (next: NewKind) => {
    setKindState(next);
    rememberKind(next);
  };
  const setRequest = (text: string) => {
    rememberRequest(projectId, text);
    if (text.trim()) setEmptyPress(false);
    setNoneClose(null);
  };

  const openNew = (next?: NewKind, seed?: { request?: string; intoStep?: string }) => {
    if (next) setKind(next);
    if (seed?.request !== undefined) setRequest(seed.request);
    setIntoStep(seed?.intoStep ?? "");
    setEmptyPress(false);
    setNoneClose(null);
    setNewOpen(true);
  };

  // The guided build's state is declared here because closing New… ends its first step.
  const [tour, setTour] = useState<{ step: TourStep } | null>(null);

  const closeNew = () => {
    setNewOpen(false);
    setEmptyPress(false);
    setNoneClose(null);
    if (tour?.step === 1) setTour(null);
    focusNew();
  };

  const openExample = (id: string, asked?: string) => {
    setAskedFor(asked !== undefined ? { id, request: asked } : null);
    choose({ kind: "example", id });
    focusTitle();
  };

  const run = () => {
    const words = request.trim();
    if (!words) {
      if (!buildBusy) setEmptyPress(true);
      return;
    }
    if (makesDrafts) {
      if (buildBusy) return;
      pendingInto.current = intoStep;
      setRequest("");
      setNewOpen(false);
      void runBuild({ goal: words, modelRef: activeModel, ...(intent ? { intentOverride: intent } : {}) }).then((outcome) => {
        // Nothing was made (another build was running): what was typed comes back, so nothing is lost.
        if (outcome === "not-run") rememberRequest(projectId, words);
      });
      if (tour?.step === 1) setTour({ step: 2 });
      return;
    }
    // No model: the closest example, when one is close enough; else say so here and open nothing.
    const close = closeExample(words, candidates);
    if (!close) {
      setNoneClose(words);
      return;
    }
    setRequest("");
    setNewOpen(false);
    openExample(close.id, words);
    if (tour?.step === 1) setTour({ step: 2 });
  };

  const showOutline = () => {
    choose({ kind: "outline" });
    focusSoon(() => outlineHeading.current);
  };
  const outline = async () => {
    const goal = flowComposition.goal.trim();
    if (!contract || !goal || planBusy) return;
    setPlanBusy(true);
    try {
      const { plan: planned, calls } = await planFlow(goal, activeModel, contract);
      // W3 and W8: an outline made without a model is made again from the designer's words, with nothing added.
      const plan = outlineFromWords(goal, planned, contract);
      setFlowComposition((c) => ({ ...c, mode: "flow", plan, planCalls: calls, build: null }));
      setNewOpen(false);
      showOutline();
    } finally {
      setPlanBusy(false);
    }
  };
  const startJourney = (j: JourneyStarter) => {
    setFlowComposition((c) => ({ ...c, mode: "flow", goal: j.goal, plan: journeyPlan(j), planCalls: [], build: null }));
    setNewOpen(false);
    showOutline();
  };
  const newEmptyJourney = async () => {
    setNewOpen(false);
    const flow: Flow = { id: nextFlowId(flows.map((f) => f.id)), name: uniqueJourneyName("Untitled journey", flows.map((f) => f.name)), steps: [] };
    const saved = await saveFlows([...flows, flow]);
    if (saved.saved) {
      choose({ kind: "journey", id: flow.id, at: 0 });
      focusTitle();
    } else focusNew();
  };
  // A waiting step's "Draft this screen…": New… with the step's sentence, the draft pointed at that step. With no model
  // a step's screen is chosen instead, so it is not offered.
  const buildForStep = makesDrafts ? (flowId: string, stepId: string, sentence: string) => openNew("screen", { request: sentence, intoStep: `${flowId}/${stepId}` }) : undefined;

  /* ------------------------------------------- the guided build ------------------------------------------- */

  // V4.1's A2, inside New…: step 1 is a card in the dialog with a request written for the designer; step 2 is on the
  // stage beside what it opened; step 3 says where work goes next. One live region says each step, from one place.
  const tourExample = useMemo(() => screens.examples.find((s) => s.prompt && closeExample(s.prompt, candidates)?.id === s.id) ?? null, [screens.examples, candidates]);
  const tourTitle = useRef<HTMLParagraphElement>(null);
  const startTour = () => {
    if (!tourExample?.prompt) return;
    setTour({ step: 1 });
    openNew("screen", { request: tourExample.prompt });
  };
  const endTour = () => {
    setTour(null);
    focusNew();
  };
  const tourDraft = tour && current.kind === "turn" ? (buildTurns.find((t) => t.id === current.id) ?? null) : null;
  const tourWords: Record<TourStep, { title: string; text: string }> = {
    1: {
      title: "Ask for a screen",
      text: makesDrafts
        ? "We’ve written a request for you, in plain words. Change it if you like, then press Draft it."
        : `We’ve written a request for you, in plain words. ${replayChosen ? "Example replay is chosen" : "No model is connected"}, so Build opens ${system}’s example closest to it.`,
    },
    2: makesDrafts
      ? tourDraft && !settled(tourDraft)
        ? { title: "Drafting and checking", text: `Composer is working out what the screen is for, making it from ${system}’s components and checking it.` }
        : {
            title: "Look at the draft",
            text: `It is drawn with ${system}’s components and checked against its rules. When it is right, press Keep screen: nothing is kept until you do.`,
          }
      : {
          title: "Look at the example",
          text: `This is ${system}’s own example, drawn with its components. It was not made from your words. Make it your screen to keep a copy you can change, or use it in a journey as it is.`,
        },
    3: {
      title: "Where your work goes next",
      text: "Screens you keep are in the list, beside your journeys: put them in order in a journey and walk through it. When a screen is worth reusing, the Reuse section of its Inspector makes a composition from it.",
    },
  };
  const tourCard = (step: TourStep) => (
    <div className="bw-tour" role="region" aria-label="Guided first build" data-testid="build-tour" data-step={step}>
      <p className="bw-tour__count">Step {step} of 3</p>
      <div className="bw-tour__body">
        <p className="bw-tour__title" ref={step === 3 ? tourTitle : undefined} tabIndex={step === 3 ? -1 : undefined}>
          {tourWords[step].title}
        </p>
        <p className="bw-tour__text">{tourWords[step].text}</p>
      </div>
      <div className="bw-tour__actions">
        {step === 2 && (
          <button
            type="button"
            className="sh-btn"
            onClick={() => {
              setTour({ step: 3 });
              focusSoon(() => tourTitle.current);
            }}
            data-testid="build-tour-next"
          >
            Next
          </button>
        )}
        <button type="button" className={step === 3 ? "sh-btn sh-btn--primary" : "sh-btn sh-btn--quiet"} onClick={step === 1 ? closeNew : endTour} data-testid="build-tour-done">
          {step === 3 ? "Done" : "End the walkthrough"}
        </button>
      </div>
    </div>
  );

  /* ------------------------------------------------ list ------------------------------------------------ */

  const screenName = (id: string) => screens.byId.get(id)?.name ?? null;
  const meta = useMemo(() => journeyMeta(flows, screenName), [flows, screens]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = flows.length === 0 && screens.kept.length === 0;
  const [help, setHelp] = useState(false);
  const uniqueName = useCallback((name: string) => uniqueJourneyName(name, flows.map((f) => f.name)), [flows]);
  const isCurrent = (s: Selection) => JSON.stringify(s.kind === "journey" ? { k: s.kind, id: s.id } : s) === JSON.stringify(current.kind === "journey" ? { k: current.kind, id: current.id } : current);

  // A draft's row says only what is unusual about it: still drafting, not drafted, or did not pass; then which try it is,
  // and the change it was asked for, so drafts of the same screen are told apart (V6b M1).
  const draftStatus = (t: BuildTurn) => {
    const state = draftState(t);
    const status =
      state === "drafting"
        ? "Drafting…"
        : state === "unavailable"
          ? "Not drafted"
          : state === "refused"
            ? "Did not pass"
            : alreadyKept(t, contract)
              ? "Already one of this project’s screens"
              : "";
    const n = tryOf(t);
    const attempt = n ? `Try ${n}` : "";
    const change = t.refinement ? `Changed: ${t.prompt}` : "";
    return [status, attempt, change].filter(Boolean).join(" · ");
  };
  /** The draft a change was made from: its name, and which try it was when it has others (R4). */
  const changedFrom = (t: BuildTurn) => {
    const source = t.refinement && t.parentId !== undefined ? buildTurns.find((s) => s.id === t.parentId) : undefined;
    return source ? { name: nameOf(source), attempt: tryOf(source) } : null;
  };

  const sentences = (
    <>
      <p>
        <strong>A screen</strong> is one design you keep: a draft you kept, or your own copy of an example.
      </p>
      <p>
        <strong>A journey</strong> puts screens in order, to walk through them.
      </p>
      <p>
        <strong>A composition</strong> is a screen an agent fills with data. It lives in Compositions, and each version is approved before agents use it.
      </p>
    </>
  );

  const list = (
    <aside
      ref={(el) => {
        panels.current.list = el;
      }}
      id={`${ids}-list`}
      className="bw-panel bw-panel--list"
      data-testid="bw-list"
      hidden={!open.list}
      tabIndex={-1}
      // V6a (criterion 19): the place's name is in the bar only, so the list has no heading that repeats it. It is named
      // for what it holds, and its groups are the page's second level.
      aria-label="Screens and journeys"
      {...(narrow ? { role: "dialog", "aria-modal": true } : {})}
    >
      {narrow && (
        <div className="bw-panel__head bw-panel__head--end">
          <button type="button" className="bw-tool" onClick={() => closePanel("list")} data-testid="bw-list-close">
            Close
          </button>
        </div>
      )}
      <div className="bw-new">
        <button type="button" className="sh-btn sh-btn--primary bw-new__open" aria-haspopup="dialog" onClick={() => openNew()} data-testid="bw-new">
          New…
        </button>
        {!empty && (
          <button
            type="button"
            className="bw-tool bw-tool--icon bw-help"
            aria-expanded={help}
            aria-controls={`${ids}-help`}
            aria-label="What screens, journeys and compositions are"
            title="What screens, journeys and compositions are"
            onClick={() => setHelp((h) => !h)}
            data-testid="bw-help"
          >
            ?
          </button>
        )}
      </div>
      {!empty && (
        <div className="bw-help-panel" id={`${ids}-help`} hidden={!help} data-testid="bw-help-panel">
          {sentences}
        </div>
      )}

      {unkept.length > 0 && (
        <section className="bw-group bw-group--unkept" data-testid="bw-unkept" aria-labelledby={`${ids}-unkept`}>
          <h2 className="bw-group__title" id={`${ids}-unkept`}>
            Drafts · not kept
          </h2>
          <ul className="bw-items">
            {unkept.map((t) => (
              <li key={t.id} className="bw-item bw-item--turn">
                <button
                  type="button"
                  className="bw-item__go"
                  aria-current={isCurrent({ kind: "turn", id: t.id }) || undefined}
                  onClick={() => {
                    choose({ kind: "turn", id: t.id });
                    focusDraft(t.id);
                  }}
                  data-testid={`bw-unkept-${t.id}`}
                >
                  <span className="bw-item__name">{draftState(t) === "unavailable" && !t.refinement ? t.prompt : nameOf(t)}</span>
                  {draftStatus(t) && <span className="bw-item__meta">{draftStatus(t)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {flowComposition.plan && (
        <section className="bw-group" aria-labelledby={`${ids}-outline`}>
          <h2 className="bw-group__title" id={`${ids}-outline`}>
            Outline · not created
          </h2>
          <ul className="bw-items">
            <li className="bw-item">
              <button type="button" className="bw-item__go" aria-current={current.kind === "outline" || undefined} onClick={showOutline} data-testid="bw-outline-item">
                <span className="bw-item__name">{flowComposition.plan.name || "Untitled journey"}</span>
                <span className="bw-item__meta">
                  {flowComposition.plan.steps.length} step{flowComposition.plan.steps.length === 1 ? "" : "s"}
                </span>
              </button>
            </li>
          </ul>
        </section>
      )}

      {flows.length > 0 && (
        <section className="bw-group" aria-labelledby={`${ids}-journeys`}>
          <h2 className="bw-group__title" id={`${ids}-journeys`}>
            Journeys
          </h2>
          <ul className="bw-items">
            {flows.map((f) => (
              <li key={f.id} className="bw-item">
                <button type="button" className="bw-item__go" aria-current={isCurrent({ kind: "journey", id: f.id, at: 0 }) || undefined} onClick={() => choose({ kind: "journey", id: f.id, at: current.kind === "journey" && current.id === f.id ? current.at : 0 })} data-testid={`bw-journey-${f.id}`}>
                  <span className="bw-item__name">{f.name}</span>
                  <span className="bw-item__meta">{meta.get(f.id)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {screens.kept.length > 0 && (
        <section className="bw-group" aria-labelledby={`${ids}-screens`}>
          <h2 className="bw-group__title" id={`${ids}-screens`}>
            Screens
          </h2>
          <ul className="bw-items">
            {screens.kept.map((s) => (
              <ScreenItem key={s.id} screen={s} registryId={registryId} current={isCurrent({ kind: "screen", id: s.id })} onChoose={() => choose({ kind: "screen", id: s.id })} testId={`bw-screen-${s.id}`} />
            ))}
          </ul>
        </section>
      )}

      {empty && (
        <div className="bw-empty" data-testid="bw-empty">
          <p className="bw-empty__lead">Nothing kept yet.</p>
          {sentences}
        </div>
      )}

      {screens.examples.length > 0 && (
        <details className="bw-examples" data-testid="bw-examples">
          <summary>
            Examples from {system} ({screens.examples.length})
          </summary>
          <ul className="bw-items">
            {screens.examples.map((s) => (
              <ScreenItem key={s.id} screen={s} registryId={registryId} current={isCurrent({ kind: "example", id: s.id })} onChoose={() => openExample(s.id)} testId={`bw-example-${s.id}`} example />
            ))}
          </ul>
        </details>
      )}

      {/* The V5 review, condition V1: Build's older pages are not on a toolbar; the two that still hold what Build does
          not show are opened from here. */}
      <Technical testId="bw-older-pages">
        <p className="bw-older__lead">Two older pages hold what Build does not show yet.</p>
        <ul className="bw-plain bw-older">
          {OLDER_PAGES.map((p) => (
            <li key={p.id}>
              <button type="button" className="bw-link" onClick={() => onNavigate(p.id)} data-testid={p.testId}>
                {p.action}
              </button>
              <span className="bw-older__holds">{p.holds}</span>
            </li>
          ))}
        </ul>
      </Technical>
    </aside>
  );

  /* ------------------------------------------------ stage ------------------------------------------------ */

  const journey = current.kind === "journey" ? (flows.find((f) => f.id === current.id) ?? null) : null;
  // B1: a journey's toolbar is one row wherever V5's would wrap (V6b review, section 5.3, option B).
  const compact = journey !== null && barWidth > 0 && barWidth < COMPACT_BELOW;
  const roomy = barWidth >= ROOMY_FROM;
  const shownScreen: Screen | null = current.kind === "screen" || current.kind === "example" ? (screens.byId.get(current.id) ?? null) : null;
  const draft = current.kind === "turn" ? (buildTurns.find((t) => t.id === current.id) ?? null) : null;
  // A journey step's screen says where it came from: an example the outline suggested this session, or one chosen.
  const stepSource = useCallback(
    (stepId: string, screen: Screen | null) =>
      journey && screen?.reference ? (isSuggested(projectId, journey.id, stepId) ? `Suggested example · ${system}` : `Example · ${system}`) : null,
    // The session's suggestions are read again whenever they change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [journey, projectId, system, sessionVersion],
  );

  const title =
    onStage === "home"
      ? (activeProject?.name ?? "Build")
      : draft
        ? draftState(draft) === "unavailable"
          ? "Not drafted"
          : nameOf(draft)
        : journey
          ? journey.name
          : current.kind === "outline"
            ? flowComposition.plan?.name || "Untitled journey"
            : (shownScreen?.name ?? "Build");
  const counts = [
    screens.kept.length > 0 && `${screens.kept.length} screen${screens.kept.length === 1 ? "" : "s"}`,
    flows.length > 0 && `${flows.length} journey${flows.length === 1 ? "" : "s"}`,
  ].filter(Boolean);
  const titleMeta =
    onStage === "home"
      ? counts.length
        ? counts.join(" · ")
        : "Nothing kept yet"
      : draft
        ? draftMeta(draft)
        : journey
          ? // What kind of thing it is, as for a screen: its step count is said once, in the list (V5.0 criterion 6).
            "Journey"
          : current.kind === "outline"
            ? "Outline · not created yet"
            : shownScreen
              ? shownScreen.reference
                ? "Example"
                : "Screen"
              : "";

  const stage = (
    <div ref={stageRef} className="bw-stage" data-testid="bw-stage" data-showing={onStage} {...regionProps(stageReach, title)}>
      {tour && tour.step > 1 && tourCard(tour.step)}
      {onStage === "home" && (
        <Home
          system={system}
          examples={homeExamples}
          unavailable={unavailable}
          subtitle={subtitle}
          registryId={registryId}
          journeys={journeys}
          makesDrafts={makesDrafts}
          replayChosen={replayChosen}
          canTour={!!tourExample && !tour}
          onOpenExample={(id) => openExample(id)}
          onJourney={startJourney}
          onDescribe={() => openNew("screen")}
          onOutline={() => openNew("journey")}
          onTour={startTour}
        />
      )}
      {draft && (
        <DraftStage
          key={draft.id}
          turn={draft}
          name={nameOf(draft)}
          system={system}
          registryId={registryId}
          keepable={keepable(draft, contract)}
          attempt={tryOf(draft)}
          retrying={retryingOf.has(draft.id)}
          waiting={buildBusy}
          tryFailed={tryFailed.get(draft.id) ?? null}
          ready={ready.get(draft.id) ?? null}
          onShowReady={showReady}
          keeping={keeping === draft.id}
          sends={followWords(draft)}
          narrow={narrow}
          onTryAgain={() => tryAgain(draft)}
          onDiscard={() => discardDraft(draft)}
          onKeep={() => void keep(draft)}
        />
      )}
      {shownScreen?.reference && (
        <ExampleStage
          key={shownScreen.id}
          screen={shownScreen}
          system={system}
          registryId={registryId}
          askedFor={askedFor && askedFor.id === shownScreen.id ? askedFor.request : null}
          onMine={(id) => {
            choose({ kind: "screen", id });
            focusTitle();
          }}
          onUsed={(flowId, at) => {
            setStop("storyboard");
            choose({ kind: "journey", id: flowId, at });
            focusTitle();
          }}
        />
      )}
      {shownScreen && !shownScreen.reference && (
        <div className="bw-board">
          <ScreenLine screen={shownScreen} />
          <Artboard drawn={shownScreen.drawn} registryId={registryId} name={shownScreen.name} system={system} />
        </div>
      )}
      {journey && (
        <StepSource.Provider value={stepSource}>
          <JourneyStage
            key={journey.id}
            journey={journey}
            at={current.kind === "journey" ? current.at : 0}
            onSelectStep={(at) => setSel({ kind: "journey", id: journey.id, at })}
            screens={screens}
            registryId={registryId}
            stop={stop}
            setStop={setStop}
            mode={mode}
            setMode={switchMode}
            layout={layout}
            lineSlot={compact ? lineSlot : null}
            intro={walkIntro}
            introId={walkIntroId}
            onBuildForStep={buildForStep}
            onOpenScreen={(id) => (screens.byId.get(id)?.reference ? openExample(id) : choose({ kind: "screen", id }))}
          />
        </StepSource.Provider>
      )}
      {current.kind === "outline" && (
        <OutlineStage
          system={system}
          screens={screens}
          registryId={registryId}
          makesDrafts={makesDrafts}
          uniqueName={uniqueName}
          headingRef={outlineHeading}
          onCreated={(flowId) => {
            choose({ kind: "journey", id: flowId, at: 0 });
            focusTitle();
          }}
          onDiscard={() => {
            setFlowComposition((c) => ({ ...c, plan: null, planCalls: [], build: null }));
            choose({ kind: "build" });
            focusNew();
          }}
        />
      )}
    </div>
  );

  const inspectorTitle = `${ids}-inspector-title`;
  const closeInspector = narrow ? (
    <button type="button" className="bw-tool" onClick={() => closePanel("inspector")} data-testid="bw-inspector-close">
      Close
    </button>
  ) : null;
  const inspector = (
    <aside
      ref={(el) => {
        panels.current.inspector = el;
      }}
      id={`${ids}-inspector`}
      className="bw-panel bw-panel--inspector"
      data-testid="bw-inspector"
      data-toast-avoid=""
      hidden={!open.inspector || mode === "walk"}
      tabIndex={-1}
      aria-labelledby={inspectorTitle}
      {...(narrow ? { role: "dialog", "aria-modal": true } : {})}
    >
      {draft ? (
        <DraftInspector
          key={draft.id}
          turn={draft}
          titleId={inspectorTitle}
          close={closeInspector}
          system={system}
          keepable={keepable(draft, contract)}
          name={fieldName(draft)}
          onName={(name) => setDraftName(projectId, draft.id, name)}
          into={into[draft.id] ?? ""}
          onInto={(key) => setInto((m) => ({ ...m, [draft.id]: key }))}
          exampleId={exampleIds[draft.id] ?? ""}
          onExampleId={(id) => setExampleIds((m) => ({ ...m, [draft.id]: id }))}
          canChange={canChange(draft)}
          sends={followWords(draft)}
          sendsHere={narrow || shortWindow}
          attempt={tryOf(draft)}
          changedFrom={changedFrom(draft)}
          changing={buildBusy}
          onChange={(instruction) => askChange(draft, instruction)}
        />
      ) : current.kind === "outline" ? (
        <>
          <div className="bw-panel__head">
            <h2 className="bw-panel__title" id={inspectorTitle}>
              Outline
            </h2>
            {closeInspector}
          </div>
          <div className="bw-section">
            <p className="bw-dim">Not created yet. Nothing is saved until you create the journey.</p>
            <p className="bw-dim">
              {makesDrafts
                ? "Steps without a screen are drafted one at a time once the journey is created. Each draft joins the list, and goes into its step when you keep it."
                : `With no model, a step is given ${system}’s example closest to its words, when one is close. A step no example is close to waits for its screen.`}
            </p>
          </div>
        </>
      ) : (
        <StepSource.Provider value={stepSource}>
          <Inspector
            titleId={inspectorTitle}
            selection={current}
            screens={screens}
            registryId={registryId}
            system={system}
            onChoose={(s) => {
              // A link in the Inspector (Used in, a step's screen) opens another thing in its place: focus goes to that
              // thing's name, not to the page, as the link leaves with what it was in (V6 close, A5).
              if (s.kind === "example") openExample(s.id);
              else {
                choose(s);
                focusTitle();
              }
            }}
            onNavigate={onNavigate}
            onClose={narrow ? () => closePanel("inspector") : undefined}
            onBuildForStep={buildForStep}
            onSelectStep={(at) => journey && setSel({ kind: "journey", id: journey.id, at })}
            onStepRemoved={(byKey) =>
              // Back to the strip, on the step that took its place; on a phone the Inspector is the sheet in front.
              focusLater(() => {
                const sheetTitle = narrow ? document.getElementById(inspectorTitle) : null;
                return sheetTitle ?? document.querySelector<HTMLElement>('[data-testid="bw-strip"]') ?? document.querySelector<HTMLElement>('[data-testid="bw-add-step"]');
                // By a pointer the page stays where it is: what the question held is still under it.
              }, { preventScroll: !byKey })
            }
            onRemoved={(byKey) => {
              choose({ kind: "build" });
              // On a phone the list may be closed: then on the words that say it is done.
              const seen = (el: HTMLElement | null) => (el?.getClientRects().length ? el : null);
              focusLater(() => seen(document.getElementById(`${ids}-list`)) ?? document.querySelector<HTMLElement>('[data-testid="confirm-answer-over"]'), { frames: 1, preventScroll: !byKey });
            }}
          />
        </StepSource.Provider>
      )}
    </aside>
  );

  /* --------------------------------------------- focus stops --------------------------------------------- */

  // 1, 2 and 3 change the stop, and Escape leaves Screen, when a journey is on the stage in Edit and focus is not in a
  // text field, a dialog or a sheet (V5.0 section 8).
  const showingJourney = journey !== null && mode === "edit";
  const walking = journey !== null && mode === "walk";
  useEffect(() => {
    if (!showingJourney) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="spinbutton"]')) return;
      if (document.querySelector("dialog[open]")) return;
      if (Array.from(document.querySelectorAll('[aria-modal="true"]')).some((el) => el.getClientRects().length > 0)) return;
      const next: Stop | null = e.key === "1" ? "overview" : e.key === "2" ? "storyboard" : e.key === "3" ? "screen" : e.key === "Escape" && stop === "screen" ? "storyboard" : null;
      if (!next) return;
      e.preventDefault();
      setStop(next);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showingJourney, stop]);

  // Escape in Walk through (V5.0 section 10): an open menu, select or dialog inside the artboard takes it first (it says
  // so by handling the key); then an open sheet; then Walk through returns to Edit, on the step that was showing.
  // Escape never leaves the journey.
  //
  // The V5 review's integration checks (#178): a control in the artboard says it handled the key by preventing its
  // default or by stopping it. React listens on the document, so a key a renderer stops still reaches the other
  // listeners on the document, this one among them: stopped, it reads `cancelBubble`. The invitation dialog stops
  // Escape from inside its panel: it closes, focus returns to its opener, and the walk stays.
  // A control that says it is expanded keeps Escape too (a menu or list open from it handles the key there), except a
  // dialog's opener: an open dialog takes Escape only from inside its panel, so on its opener the key would do nothing,
  // and the walk returns to Edit as it does from any other control.
  const toEdit = useRef(switchMode);
  toEdit.current = switchMode;
  useEffect(() => {
    if (!walking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.cancelBubble) return;
      if (document.querySelector("dialog[open]")) return;
      if (Array.from(document.querySelectorAll('[aria-modal="true"]')).some((el) => el.getClientRects().length > 0)) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('[data-project-canvas] [aria-expanded="true"]:not([aria-haspopup="dialog"])')) return;
      e.preventDefault();
      toEdit.current("edit");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [walking]);

  // Before the project can build (no contract, or its emit failed), Build's own readiness view says why.
  if (!readiness.ready) return <BuildView onNavigate={onNavigate} />;

  const frameMode = tall ? "fixed" : "flow";

  // The switch between Edit and Walk through (V5.0 section 10). B1: where the row is short, the second segment reads
  // "Walk"; its name stays "Walk through".
  const modeSwitch = (j: Flow, fullWords: boolean) => (
    <div className="bw-mode" role="group" aria-label="Mode" data-testid="bw-mode">
      <button ref={editButton} type="button" className="bw-tool" aria-pressed={mode === "edit"} onClick={() => switchMode("edit")} data-testid="bw-mode-edit">
        Edit
      </button>
      <button
        type="button"
        className="bw-tool"
        aria-pressed={mode === "walk"}
        aria-label={fullWords ? undefined : "Walk through"}
        aria-disabled={j.steps.length === 0 || undefined}
        title={j.steps.length === 0 ? "Add a step to walk through it" : undefined}
        onClick={() => j.steps.length > 0 && switchMode("walk")}
        data-testid="bw-mode-walk"
      >
        {fullWords ? "Walk through" : "Walk"}
      </button>
    </div>
  );
  // Walk through's label says nothing is sent, always. B1: it also shows and hides the introduction, which is shown
  // on first use only.
  const walkLabel = (
    <button
      type="button"
      className="bw-walk-label"
      aria-expanded={walkIntro}
      aria-controls={walkIntro ? walkIntroId : undefined}
      onClick={() => setWalkIntro((shown) => !shown)}
      data-testid="bw-walk-label"
    >
      {phone ? "Nothing is sent" : "Walkthrough · nothing is sent"}
      <Chevron />
    </button>
  );

  return (
    <div ref={frameRef} className="bw" data-testid="build-frame" data-layout={layout} data-frame={frameMode} data-mode={mode} style={{ ["--bw-top" as string]: `${top}px` }}>
      {/* The shell's buttons, dialogs and menus, then the workspace's own rules over them. Build used to sit inside the
          older studio page, which brought the shell's stylesheet; now the workspace brings it. */}
      <style>{SHELL_CSS + WORKSPACE_CSS + confirmCss}</style>
      <AnsweredOver />
      <div ref={setBar} className="bw-toolbar" data-testid="build-toolbar" data-stops={showingJourney || undefined} data-journey={journey ? true : undefined} data-compact={compact || undefined}>
        {compact && journey ? (
          // B1: the name block is the list's opener. Its button lies under the two headings and covers the block, so the
          // journey's name stays the page's h1 and the step line a heading that takes focus. The headings let a press
          // through (pointer-events: none), so a press anywhere on the block is a press of the button.
          <div className="bw-toolbar__name bw-toolbar__name--opener">
            <PanelToggle which="list" open={open.list} controls={`${ids}-list`} onToggle={() => togglePanel("list")} refFor={(el) => (toggles.current.list = el)} label={`${title}, list`} className="bw-opener" />
            <span className="bw-toolbar__row">
              <h1 className="bw-toolbar__title" data-testid="bw-title" tabIndex={-1}>
                {title}
              </h1>
              <Chevron />
            </span>
            <div className="bw-toolbar__line" ref={setLineSlot} data-testid="bw-toolbar-line" />
            {/* Overview has no step line: what the stage shows is said instead. */}
            <span className="bw-toolbar__meta" data-testid="bw-title-meta">
              {titleMeta}
            </span>
          </div>
        ) : (
          <div className="bw-toolbar__name">
            {/* V6b: one heading names what the stage shows, always; the line beside it says what kind of thing it is. */}
            <h1 className="bw-toolbar__title" data-testid="bw-title" tabIndex={-1}>
              {title}
            </h1>
            {titleMeta && (
              <span className="bw-toolbar__meta" data-testid="bw-title-meta">
                {titleMeta}
              </span>
            )}
          </div>
        )}
        {compact && journey ? (
          <div className="bw-toolbar__controls">
            {showingJourney && <ViewMenu stop={stop} setStop={setStop} words={roomy} />}
            {modeSwitch(journey, roomy)}
            {walking && walkLabel}
            {!walking && (
              <PanelToggle which="inspector" open={open.inspector} controls={`${ids}-inspector`} onToggle={() => togglePanel("inspector")} refFor={(el) => (toggles.current.inspector = el)} />
            )}
          </div>
        ) : (
          <>
            {journey && modeSwitch(journey, true)}
            {walking && walkLabel}
            <span className="bw-spacer" />
            {showingJourney && (
              <div className="bw-stops" role="group" aria-label="Focus level" data-testid="bw-stops">
                {STOPS.map(([which, words, key]) => (
                  <button key={which} type="button" className="bw-tool" aria-pressed={stop === which} aria-keyshortcuts={key} title={`${words} (${key})`} onClick={() => setStop(which)} data-testid={`bw-stop-${which}`}>
                    <StopIcon which={which} />
                    <span className="bw-stop__words">{words}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="bw-toolbar__panels">
              <PanelToggle which="list" open={open.list} controls={`${ids}-list`} onToggle={() => togglePanel("list")} refFor={(el) => (toggles.current.list = el)} />
              {!walking && <PanelToggle which="inspector" open={open.inspector} controls={`${ids}-inspector`} onToggle={() => togglePanel("inspector")} refFor={(el) => (toggles.current.inspector = el)} />}
            </div>
          </>
        )}
      </div>
      <div className="bw-body">
        {list}
        {stage}
        {inspector}
        {sheet && <div className="bw-scrim" aria-hidden="true" onClick={() => closePanel(sheet as Panel)} />}
      </div>
      {newOpen && (
        <NewDialog
          kind={kind}
          onKind={setKind}
          request={request}
          onRequest={setRequest}
          goal={flowComposition.goal}
          onGoal={(goal) => setFlowComposition((c) => ({ ...c, goal }))}
          system={system}
          makesDrafts={makesDrafts}
          busy={buildBusy}
          planBusy={planBusy}
          emptyPress={emptyPress}
          noneClose={noneClose}
          intent={intent}
          onIntent={setIntent}
          intoStep={intoStep}
          onIntoStep={setIntoStep}
          examples={homeExamples}
          subtitle={subtitle}
          registryId={registryId}
          journeys={journeys}
          onRun={run}
          onOutline={() => void outline()}
          onOpenExample={(id) => {
            setNewOpen(false);
            if (tour?.step === 1) setTour(null);
            openExample(id);
          }}
          onJourney={(j) => {
            if (tour?.step === 1) setTour(null);
            startJourney(j);
          }}
          onEmptyJourney={() => void newEmptyJourney()}
          onClose={closeNew}
          onSettings={() => {
            setNewOpen(false);
            setTour(null);
            onNavigate("settings");
          }}
          tour={tour?.step === 1 ? tourCard(1) : null}
        />
      )}
      {/* The guided build's one live region: outside the dialog and the stage, so it is the same element at every step
          and is never made inert by the dialog. */}
      {typeof document !== "undefined" &&
        createPortal(
          <p className="bw-sr" role="status" aria-live="polite" data-testid="build-tour-live">
            {tour ? `Guided first build, step ${tour.step} of 3: ${tourWords[tour.step].title}` : ""}
          </p>,
          document.body,
        )}
      {/* A draft that arrives without being shown says so here, and takes no focus (V6b M1). */}
      {typeof document !== "undefined" &&
        createPortal(
          <p className="bw-sr" role="status" aria-live="polite" data-testid="bw-draft-live">
            {draftNews}
          </p>,
          document.body,
        )}
    </div>
  );
}

/** A phone's width, where the walkthrough's label is short. */
const usePhone = (): boolean => useMedia("(max-width: 480px)");

function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const q = window.matchMedia(query);
    const update = () => setMatches(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** A panel's toggle. B1: in a compact journey toolbar the list's toggle is the name block's opener (`className`), named
    for the journey (`label`). */
function PanelToggle({
  which,
  open,
  controls,
  onToggle,
  refFor,
  label,
  className,
}: {
  which: Panel;
  open: boolean;
  controls: string;
  onToggle: () => void;
  refFor: (el: HTMLButtonElement | null) => void;
  label?: string;
  className?: string;
}) {
  const word = which === "list" ? "List" : "Inspector";
  return (
    <button
      ref={refFor}
      type="button"
      className={className ?? "bw-tool bw-tool--icon"}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      aria-label={label ?? word}
      title={`${open ? "Hide" : "Show"} the ${word.toLowerCase()}`}
      data-testid={`bw-toggle-${which}`}
    >
      {!className && (
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <rect x="2" y="2.5" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          {which === "list" ? <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.3" /> : <path d="M10 2.5v11" stroke="currentColor" strokeWidth="1.3" />}
        </svg>
      )}
    </button>
  );
}

function ScreenItem({ screen, registryId, current, onChoose, testId, example }: { screen: Screen; registryId: string | undefined; current: boolean; onChoose: () => void; testId: string; example?: boolean }) {
  // The V5 review, condition V3: a screen drawn partly or wholly as a wireframe says so, as Compositions' gallery does.
  const wire = drawnAs(screen.drawn, registryId);
  return (
    <li className="bw-item bw-item--screen">
      <button type="button" className="bw-item__go" aria-current={current || undefined} onClick={onChoose} data-testid={testId}>
        <span className="bw-item__thumb">
          <LazyThumb drawn={screen.drawn} registryId={registryId} />
        </span>
        <span className="bw-item__text">
          <span className="bw-item__name">{screen.name}</span>
          {example ? (
            <span className="bw-item__meta">
              Example{screen.purpose ? ` · ${screen.purpose}` : ""}
              {wire ? ` · ${wire}` : ""}
            </span>
          ) : !screen.drawn.ok ? (
            <span className="bw-item__meta bw-item__meta--warn">Doesn’t pass the rules now</span>
          ) : wire ? (
            <span className="bw-item__meta" data-testid={`${testId}-wire`}>
              {wire}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}
