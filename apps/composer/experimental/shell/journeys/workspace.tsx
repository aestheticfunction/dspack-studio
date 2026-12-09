"use client";

/**
 * V5: Build as a workspace (docs/repositioning/d1-publication/v5/V5.0.md). Experimental build only: the shell swaps it
 * in for Build's Create view behind the literal flag (shell-part.tsx).
 *
 * The frame is Compositions' (../../workspace/frame.ts): a list, a stage and an Inspector, with the same three layouts
 * and the same panel behaviour. The list holds what Build has made and kept (results not kept yet, journeys, screens,
 * and the design system's examples behind their disclosure); the stage shows the request and its results, a screen, or
 * a journey; the Inspector edits what is selected. Build's request, starting points and results are the V4.1 studio,
 * kept mounted so nothing typed is lost when the stage shows something else.
 *
 * Nothing new is stored: journeys go through the project's one flow funnel (`saveFlows`), screens through its contract
 * (`saveContract`), and results not kept stay in memory, as they always have.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Flow } from "@dspack-studio/composer-core";
import { nextFlowId, type StepBinding } from "../../../app/flows";
import { useComposer, type BuildTurn } from "../../../app/state";
import { useLayout, useModalSheet, usePageTop, useSheetEscape, useTallEnough } from "../../workspace/frame";
import { BuildStudio, type StudioSeed } from "../build-studio";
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

type Panel = "list" | "inspector";

export function BuildWorkspace({ onNavigate }: { onNavigate: (view: string) => void }) {
  const composer = useComposer();
  const { flows, saveFlows, buildTurns, contract, activeProject, acceptBuildTurn, buildBusy, busy } = composer;
  const projectId = activeProject?.id ?? null;
  const layout = useLayout();
  const tall = useTallEnough();
  const [frameRef, top] = usePageTop<HTMLDivElement>(120);
  const screens = useScreens();
  const registryId = useRegistryId();
  useDiscardVersion();
  const ids = useId();

  const [sel, setSelState] = useState<Selection>(() => lastSelection(projectId));
  const setSel = useCallback(
    (next: Selection) => {
      setSelState(next);
      keepSelection(projectId, next);
    },
    [projectId],
  );
  const [stop, setStop] = useState<Stop>("storyboard");
  const [mode, setMode] = useState<Mode>("edit");
  const phone = usePhone();
  // Whether the list was open when Walk through began, to put it back on the way out; and the switch's Edit button.
  const listBeforeWalk = useRef<boolean | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const [seed, setSeed] = useState<StudioSeed | null>(null);
  // The journey step the studio points the next Keep at, so Keep in the list does the same (V4.1's binding).
  const [intoStep, setIntoStep] = useState<StepBinding | undefined>(undefined);

  // A selection that no longer exists (a screen removed, a journey gone) falls back to the request.
  const valid =
    sel.kind === "build" ||
    (sel.kind === "turn" && buildTurns.some((t) => t.id === sel.id && !isDiscarded(t))) ||
    (sel.kind === "screen" && screens.kept.some((s) => s.id === sel.id)) ||
    (sel.kind === "example" && screens.examples.some((s) => s.id === sel.id)) ||
    (sel.kind === "journey" && flows.some((f) => f.id === sel.id));
  const current: Selection = valid ? sel : { kind: "build" };
  const onStage = current.kind === "build" || current.kind === "turn" ? "build" : current.kind;

  /* ------------------------------------------------ panels ------------------------------------------------ */

  const narrow = layout === "narrow";
  const initial = (l: typeof layout, s: Selection): Record<Panel, boolean> => ({
    list: l === "wide",
    inspector: l !== "narrow" && s.kind !== "build" && s.kind !== "turn",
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
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const details = document.querySelector<HTMLDetailsElement>('[data-testid="bw-older-pages"]');
        if (details) details.open = true;
        document.querySelector<HTMLElement>(`[data-testid="${page.testId}"]`)?.focus();
      }),
    );
    // Once, when Build opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggles = useRef<Record<Panel, HTMLButtonElement | null>>({ list: null, inspector: null });

  const openPanel = (which: Panel) => {
    setOpen((o) => (layout === "wide" ? { ...o, [which]: true } : { list: which === "list", inspector: which === "inspector" }));
    if (narrow) requestAnimationFrame(() => panels.current[which]?.focus());
  };
  const closePanel = (which: Panel, returnFocus = true) => {
    setOpen((o) => ({ ...o, [which]: false }));
    if (returnFocus) requestAnimationFrame(() => toggles.current[which]?.focus());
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
    const inspects = next.kind !== "build" && next.kind !== "turn";
    if (narrow) setOpen({ list: false, inspector: false });
    else if (layout === "medium") setOpen(inspects ? { list: false, inspector: true } : { list: false, inspector: false });
    else setOpen((o) => ({ ...o, inspector: inspects }));
  };

  /* --------------------------------------------- results (K5) --------------------------------------------- */

  // A new result is selected in the list's Not kept group and shown on the stage, where the studio brings it into view
  // and gives it focus (V4.1, K5).
  const seen = useRef(buildTurns.length);
  const newest = buildTurns.at(-1)?.id;
  useEffect(() => {
    if (buildTurns.length <= seen.current) {
      seen.current = buildTurns.length;
      return;
    }
    seen.current = buildTurns.length;
    if (newest !== undefined) {
      setSel({ kind: "turn", id: newest });
      setMode("edit");
      // The studio brings it into view and focuses it (K5); if the stage was showing something else, it does once the
      // studio is shown again.
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-testid="build-turn-${newest}"]`);
        if (!el || el.contains(document.activeElement)) return;
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.scrollIntoView({ block: "start" });
        el.focus({ preventScroll: true });
      });
    }
  }, [buildTurns.length, newest, setSel]);

  const showTurn = (turn: BuildTurn) => {
    choose({ kind: "turn", id: turn.id });
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-testid="build-turn-${turn.id}"]`);
      if (!el) return;
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    });
  };

  /* -------------------------------------------- Walk through -------------------------------------------- */

  // The switch is the one way in and out (V5.0 section 10). Going in closes the list (it can be opened again); coming
  // out puts it back as it was and gives focus to the switch.
  const switchMode = (next: Mode) => {
    if (next === mode) return;
    if (next === "walk") {
      listBeforeWalk.current = open.list;
      setOpen((o) => ({ list: false, inspector: narrow ? false : o.inspector }));
      setMode("walk");
      return;
    }
    setMode("edit");
    const list = listBeforeWalk.current;
    listBeforeWalk.current = null;
    if (list !== null && !narrow) setOpen((o) => (layout === "wide" ? { ...o, list } : list ? { list: true, inspector: false } : o));
    requestAnimationFrame(() => editButton.current?.focus());
  };

  /* ------------------------------------------------ New… ------------------------------------------------ */

  const [newOpen, setNewOpen] = useState(false);
  const newButton = useRef<HTMLButtonElement>(null);
  const startNew = (kind: "surface" | "flow") => {
    setNewOpen(false);
    choose({ kind: "build" });
    setSeed({ nonce: Date.now(), kind });
  };
  const newEmptyJourney = async () => {
    setNewOpen(false);
    const flow: Flow = { id: nextFlowId(flows.map((f) => f.id)), name: uniqueJourneyName("Untitled journey", flows.map((f) => f.name)), steps: [] };
    const saved = await saveFlows([...flows, flow]);
    if (saved.saved) choose({ kind: "journey", id: flow.id, at: 0 });
  };
  const buildForStep = (flowId: string, stepId: string, sentence: string) => {
    choose({ kind: "build" });
    setSeed({ nonce: Date.now(), kind: "surface", prompt: sentence, intoStep: { flowId, stepId } });
  };

  /* ------------------------------------------------ list ------------------------------------------------ */

  const unkept = notKept(buildTurns);
  const screenName = (id: string) => screens.byId.get(id)?.name ?? null;
  const meta = useMemo(() => journeyMeta(flows, screenName), [flows, screens]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = flows.length === 0 && screens.kept.length === 0;
  const uniqueName = useCallback((name: string) => uniqueJourneyName(name, flows.map((f) => f.name)), [flows]);
  const isCurrent = (s: Selection) => JSON.stringify(s.kind === "journey" ? { k: s.kind, id: s.id } : s) === JSON.stringify(current.kind === "journey" ? { k: current.kind, id: current.id } : current);

  const keep = async (turn: BuildTurn) => {
    const binding = intoStep ?? (turn.flowStepHint ? { flowId: turn.flowStepHint.flowId, stepId: turn.flowStepHint.stepId } : undefined);
    await acceptBuildTurn(turn.id, undefined, binding);
  };
  const discardTurn = (turn: BuildTurn, at: number) => {
    discard(turn);
    if (current.kind === "turn" && current.id === turn.id) setSel({ kind: "build" });
    requestAnimationFrame(() => {
      const rest = [...document.querySelectorAll<HTMLElement>('[data-testid^="bw-unkept-"]')];
      (rest[Math.min(at, rest.length - 1)] ?? document.getElementById(`${ids}-list`))?.focus();
    });
  };
  // A result's checks are mentioned only when one stopped it (criterion 6): one that passed says nothing of them.
  const turnStatus = (t: BuildTurn) =>
    !settled(t)
      ? "Building…"
      : t.kind === "vocab-gap"
        ? "Needs a component the design system does not have"
        : t.progress.outcome === "passed"
          ? alreadyKept(t, contract)
            ? "Already one of this project’s screens"
            : ""
          : "Stopped at a check";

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
        <button ref={newButton} type="button" className="sh-btn sh-btn--primary bw-new__open" aria-expanded={newOpen} aria-controls={`${ids}-new`} onClick={() => setNewOpen((o) => !o)} data-testid="bw-new">
          New…
        </button>
        <div className="bw-new__menu" id={`${ids}-new`} hidden={!newOpen}>
          <button type="button" className="bw-new__item" onClick={() => startNew("surface")} data-testid="bw-new-screen">
            <span className="bw-new__title">A screen</span>
            <span className="bw-new__text">Say what it is for, or start from an example</span>
          </button>
          <button type="button" className="bw-new__item" onClick={() => startNew("flow")} data-testid="bw-new-journey">
            <span className="bw-new__title">A journey, outlined</span>
            <span className="bw-new__text">Several screens in order: you edit the outline first</span>
          </button>
          <button type="button" className="bw-new__item" onClick={() => void newEmptyJourney()} data-testid="bw-new-empty">
            <span className="bw-new__title">An empty journey</span>
            <span className="bw-new__text">Add its steps one at a time</span>
          </button>
        </div>
      </div>

      {unkept.length > 0 && (
        <section className="bw-group bw-group--unkept" data-testid="bw-unkept" aria-labelledby={`${ids}-unkept`}>
          <h2 className="bw-group__title" id={`${ids}-unkept`}>
            Not kept · lost if you reload or leave this project
          </h2>
          <ul className="bw-items">
            {unkept.map((t, i) => (
              <li key={t.id} className="bw-item bw-item--turn">
                <button type="button" className="bw-item__go" aria-current={isCurrent({ kind: "turn", id: t.id }) || undefined} onClick={() => showTurn(t)} data-testid={`bw-unkept-${t.id}`}>
                  <span className="bw-item__name">{t.prompt}</span>
                  {turnStatus(t) && <span className="bw-item__meta">{turnStatus(t)}</span>}
                </button>
                <span className="bw-item__actions">
                  {keepable(t, contract) && (
                    <button type="button" className="bw-tool" disabled={buildBusy || busy !== null} onClick={() => void keep(t)} aria-label={`Keep “${t.prompt}”`} data-testid={`bw-keep-${t.id}`}>
                      Keep
                    </button>
                  )}
                  {settled(t) && (
                    <button type="button" className="bw-tool" onClick={() => discardTurn(t, i)} aria-label={`Discard “${t.prompt}”`} data-testid={`bw-discard-${t.id}`}>
                      Discard
                    </button>
                  )}
                </span>
              </li>
            ))}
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
          <p>
            <strong>A screen</strong> is one design you keep from Build.
          </p>
          <p>
            <strong>A journey</strong> puts screens in order, to walk through them.
          </p>
          <p>
            <strong>A composition</strong> is a screen an agent fills with data. It lives in Compositions, and each version is approved before agents use it.
          </p>
        </div>
      )}

      {screens.examples.length > 0 && (
        <details className="bw-examples" data-testid="bw-examples">
          <summary>The design system’s examples ({screens.examples.length})</summary>
          <ul className="bw-items">
            {screens.examples.map((s) => (
              <ScreenItem key={s.id} screen={s} registryId={registryId} current={isCurrent({ kind: "example", id: s.id })} onChoose={() => choose({ kind: "example", id: s.id })} testId={`bw-example-${s.id}`} example />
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

  const journey = current.kind === "journey" ? flows.find((f) => f.id === current.id) ?? null : null;
  const shownScreen: Screen | null = current.kind === "screen" || current.kind === "example" ? screens.byId.get(current.id) ?? null : null;
  const title = onStage === "build" ? "Build" : journey ? journey.name : (shownScreen?.name ?? "Build");

  const stage = (
    <div className="bw-stage" data-testid="bw-stage" data-showing={onStage}>
      <div className="bw-stage__studio" hidden={onStage !== "build"}>
        <BuildStudio onNavigate={onNavigate} seed={seed} hiddenTurn={isDiscarded} uniqueName={uniqueName} onIntoStep={setIntoStep} />
      </div>
      {shownScreen && (
        <div className="bw-board">
          <ScreenLine screen={shownScreen} />
          <Artboard drawn={shownScreen.drawn} registryId={registryId} name={shownScreen.name} />
        </div>
      )}
      {journey && (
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
          onBuildForStep={buildForStep}
          onOpenScreen={(id) => choose({ kind: screens.byId.get(id)?.reference ? "example" : "screen", id })}
        />
      )}
    </div>
  );

  const inspector = (
    <aside
      ref={(el) => {
        panels.current.inspector = el;
      }}
      id={`${ids}-inspector`}
      className="bw-panel bw-panel--inspector"
      data-testid="bw-inspector"
      hidden={!open.inspector || mode === "walk"}
      tabIndex={-1}
      aria-labelledby={`${ids}-inspector-title`}
      {...(narrow ? { role: "dialog", "aria-modal": true } : {})}
    >
      <Inspector
        titleId={`${ids}-inspector-title`}
        selection={current}
        screens={screens}
        registryId={registryId}
        onChoose={choose}
        onNavigate={onNavigate}
        onClose={narrow ? () => closePanel("inspector") : undefined}
        onBuildForStep={buildForStep}
        onSelectStep={(at) => journey && setSel({ kind: "journey", id: journey.id, at })}
        onStepRemoved={() =>
          // Back to the strip, on the step that took its place; on a phone the Inspector is the sheet in front.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const sheetTitle = narrow ? document.getElementById(`${ids}-inspector-title`) : null;
              (sheetTitle ?? document.querySelector<HTMLElement>('[data-testid="bw-strip"]') ?? document.querySelector<HTMLElement>('[data-testid="bw-add-step"]'))?.focus();
            }),
          )
        }
        onRemoved={() => {
          choose({ kind: "build" });
          requestAnimationFrame(() => document.getElementById(`${ids}-list`)?.focus());
        }}
      />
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

  const frameMode = tall ? "fixed" : "flow";
  const toolbarTitle = onStage === "build" ? (
    <p className="bw-toolbar__title">{title}</p>
  ) : (
    <h1 className="bw-toolbar__title" data-testid="bw-title">
      {title}
    </h1>
  );

  return (
    <div ref={frameRef} className="bw" data-testid="build-frame" data-layout={layout} data-frame={frameMode} data-mode={mode} style={{ ["--bw-top" as string]: `${top}px` }}>
      <style>{WORKSPACE_CSS}</style>
      <div className="bw-toolbar" data-testid="build-toolbar" data-stops={showingJourney || undefined} data-journey={journey ? true : undefined}>
        <div className="bw-toolbar__name">{toolbarTitle}</div>
        {journey && (
          <div className="bw-mode" role="group" aria-label="Mode" data-testid="bw-mode">
            <button ref={editButton} type="button" className="bw-tool" aria-pressed={mode === "edit"} onClick={() => switchMode("edit")} data-testid="bw-mode-edit">
              Edit
            </button>
            <button
              type="button"
              className="bw-tool"
              aria-pressed={mode === "walk"}
              aria-disabled={journey.steps.length === 0 || undefined}
              title={journey.steps.length === 0 ? "Add a step to walk through it" : undefined}
              onClick={() => journey.steps.length > 0 && switchMode("walk")}
              data-testid="bw-mode-walk"
            >
              Walk through
            </button>
          </div>
        )}
        {/* On a phone the name and the switch take the first row; what follows, the second. */}
        {journey && <span className="bw-toolbar__break" aria-hidden="true" />}
        {walking && (
          <p className="bw-walk-label" data-testid="bw-walk-label">
            {phone ? "Nothing is sent" : "Walkthrough · nothing is sent"}
          </p>
        )}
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
      </div>
      <div className="bw-body">
        {list}
        {stage}
        {inspector}
        {sheet && <div className="bw-scrim" aria-hidden="true" onClick={() => closePanel(sheet as Panel)} />}
      </div>
    </div>
  );
}

const STOPS: ReadonlyArray<readonly [Stop, string, string]> = [
  ["overview", "Overview", "1"],
  ["storyboard", "Storyboard", "2"],
  ["screen", "Screen", "3"],
];

/** A phone's width, where the walkthrough's label is short and the stops show their pictures only. */
function usePhone(): boolean {
  const query = "(max-width: 480px)";
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const q = window.matchMedia(query);
    const update = () => setPhone(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return phone;
}

/** Each stop's picture: every step, the strip under one, one screen. Its words stay its name. */
function StopIcon({ which }: { which: Stop }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      {which === "overview" ? (
        <path d="M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5h-4.5zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5h-4.5z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : which === "storyboard" ? (
        <path d="M2.5 2.5h11v7h-11zM2.5 12h3M6.5 12h3M10.5 12h3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : (
        <path d="M2.5 2.5h11v11h-11z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      )}
    </svg>
  );
}

function PanelToggle({ which, open, controls, onToggle, refFor }: { which: Panel; open: boolean; controls: string; onToggle: () => void; refFor: (el: HTMLButtonElement | null) => void }) {
  const label = which === "list" ? "List" : "Inspector";
  return (
    <button ref={refFor} type="button" className="bw-tool bw-tool--icon" aria-expanded={open} aria-controls={controls} onClick={onToggle} aria-label={label} title={`${open ? "Hide" : "Show"} the ${label.toLowerCase()}`} data-testid={`bw-toggle-${which}`}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <rect x="2" y="2.5" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        {which === "list" ? <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.3" /> : <path d="M10 2.5v11" stroke="currentColor" strokeWidth="1.3" />}
      </svg>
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

