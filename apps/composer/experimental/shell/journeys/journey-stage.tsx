"use client";

/**
 * V5: a journey on Build's stage (V5.0 sections 6 to 9). Three focus stops on one stage, separate from the mode, with
 * the selection kept across them:
 *
 * - **Overview** (1): every step as a legible card in a grid, or as Outline, an ordered list of rows. Enter or a double
 *   press on a card opens it on the Storyboard. A journey whose steps all wait opens here, on Outline.
 * - **Storyboard** (2): the selected step's line and artboard (up to 560 px), and the strip docked at the stage's
 *   bottom. The strip is one tab stop, a listbox: arrows, Home and End move the selection, Enter goes to the step on
 *   the stage; "+ Add a step" is the stop after it. The selected card is centred when it can be.
 * - **Screen** (3): the artboard at up to 760 px; the strip folds to one line with Previous, Next and the position.
 *
 * The board scrolls inside the stage, so a tall screen never pushes the strip out of reach. A step in one of the three
 * states (waiting, removed, refused) says so in plain words, with its ways out, and nothing is drawn.
 *
 * **Walk through** (V5.0 section 10) is the experience, one screen at a time, with no stops: the artboard is operable, a
 * control that moves the step on shows the next step, any other says "Preview only, not run" once, where it was
 * pressed. A quiet bar holds Previous, the position, Next and Start over; after the last step, the end state. Every step
 * is drawn afresh, so nothing typed or chosen is kept between steps. Focus goes to each step's heading, which is
 * announced; the toolbar's switch is the only way in and out (workspace.tsx).
 */
import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Flow } from "@dspack-studio/composer-core";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { useComposer } from "../../../app/state";
import type { Layout } from "../../workspace/frame";
import { Artboard } from "./artboard";
import { LazyThumb } from "./canvas";
import { useJourneyEdits } from "./edits";
import { ShownNoteText, useShownPress } from "../../workspace/shown-note";
import { STATE_WORDS, WALK_INTRO, movesOnRows, nameInWords, patchStep, quoted, stepLabel, stepViews, walkEndDetail, walkNext, walkPosition, type StepView } from "./model";
import { ScreenPicker } from "./picker";
import type { Screens } from "./screens";
import { overviewChoice, rememberOverview, type Mode, type Stop } from "./selection";
import { unmarkSuggested } from "./session";
import { StepSource } from "./source";

export interface JourneyStageProps {
  journey: Flow;
  at: number;
  onSelectStep: (at: number) => void;
  screens: Screens;
  registryId: string | undefined;
  stop: Stop;
  setStop: (s: Stop) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  layout: Layout;
  /** V6b: drafting a waiting step's screen; absent with no model, where a step's screen is chosen instead. */
  onBuildForStep?: (flowId: string, stepId: string, sentence: string) => void;
  onOpenScreen: (id: string) => void;
  /**
   * B1: where a compact toolbar shows the step line. The step's heading (Edit's step line, Walk through's step) is drawn
   * there instead of above the artboard: still a heading, still the one keyboard progression moves focus to.
   */
  lineSlot?: HTMLElement | null;
  /** B1: whether Walk through's introduction is shown (the workspace's label shows and hides it), and its id. */
  intro: boolean;
  introId: string;
}

type OverviewAs = "cards" | "outline";

/** Where Overview was scrolled, per journey, for the session (V5.0 section 8: the viewport is kept per stop). */
const overviewScroll = new Map<string, number>();

/** Focus an element once the next frame has drawn it. */
const focusSoon = (find: () => HTMLElement | null | undefined) => requestAnimationFrame(() => requestAnimationFrame(() => find()?.focus()));

/** What a press in Walk through says when it does not move the step on. */
type WalkNote = { kind: "press"; words: string } | { kind: "shown"; press: ShownPress };

/** The action name an A2UI action carries. */
const sentName = (action: unknown): string | null => {
  const name = action && typeof action === "object" ? (action as { name?: unknown }).name : null;
  return typeof name === "string" && name ? name : null;
};

export function JourneyStage({ journey, at, onSelectStep, screens, registryId, stop, setStop, mode, setMode, onBuildForStep, onOpenScreen, lineSlot, intro, introId }: JourneyStageProps) {
  const { flows, saveFlows, activeProject } = useComposer();
  const ids = useId();
  const optionId = (where: "strip" | "overview", i: number) => `${ids}-${where}-${i}`;
  const views = useMemo(() => stepViews(journey, screens), [journey, screens]);
  const total = views.length;
  const index = Math.min(Math.max(at, 0), Math.max(total - 1, 0));
  const view: StepView | undefined = views[index];
  const edits = useJourneyEdits(journey, onSelectStep);
  const [picking, setPicking] = useState(false);
  const chooseButton = useRef<HTMLButtonElement>(null);

  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLHeadingElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  // A journey whose steps all wait has nothing to draw yet: it opens on Overview, as Outline (V5.0 section 8).
  const allWaiting = total > 0 && views.every((v) => v.state === "waiting");
  const [overviewAs, setOverviewAs] = useState<OverviewAs>(() => (allWaiting ? "outline" : overviewChoice()));
  useLayoutEffect(() => {
    if (allWaiting) setStop("overview");
    // Only when the journey is opened: the stage is keyed by the journey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A change of stop takes focus with it when focus was on the stage, or was lost with what the stage stopped showing.
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!opened.current) {
      opened.current = true;
      return;
    }
    const active = document.activeElement;
    if (active && active !== document.body && !root.current?.contains(active)) return;
    const r = root.current;
    const find = (...selectors: string[]) => selectors.map((q) => r?.querySelector<HTMLElement>(q)).find(Boolean);
    const target =
      stop === "overview"
        ? find('[data-testid="bw-overview"]', ".bw-outline__row[aria-current]", ".bw-outline__row")
        : stop === "storyboard"
          ? (strip.current ?? r?.querySelector<HTMLElement>('[data-testid="bw-add-step"]'))
          : line.current;
    target?.focus({ preventScroll: true });
  }, [stop]);

  /* ------------------------------------------- Walk through ------------------------------------------- */

  const walking = mode === "walk";
  const [ended, setEnded] = useState(false);
  const [note, setNote] = useState<WalkNote | null>(null);
  const [announce, setAnnounce] = useState("");
  // Each visit to a step draws it afresh: nothing typed or chosen is kept between steps, or on Start over.
  const [visit, setVisit] = useState(0);
  const walkHead = useRef<HTMLHeadingElement>(null);
  const endHead = useRef<HTMLHeadingElement>(null);
  const [pressArea, setPressArea] = useState<HTMLDivElement | null>(null);
  const actionSeen = useRef(false);
  const pressedWords = useRef<string | null>(null);

  // Entering puts focus on the step's heading (the workspace shows the introduction the first time only). Leaving
  // clears the walk.
  const enteredOnce = useRef(false);
  useLayoutEffect(() => {
    if (!walking && !enteredOnce.current) return;
    enteredOnce.current = true;
    setEnded(false);
    setNote(null);
    setAnnounce("");
    if (!walking) return;
    setVisit((v) => v + 1);
    focusSoon(() => walkHead.current);
  }, [walking]);

  const walkTo = (i: number) => {
    onSelectStep(i);
    setEnded(false);
    setNote(null);
    setVisit((v) => v + 1);
    setAnnounce(walkPosition(i, views.length, views[i]?.name ?? ""));
    focusSoon(() => walkHead.current);
  };
  /** A press on the artboard (an action's name), or Next (null). */
  const walkOn = (pressed: string | null) => {
    actionSeen.current = true;
    const move = walkNext(journey, index, pressed);
    if (move.kind === "step") walkTo(move.at);
    else if (move.kind === "end") {
      setEnded(true);
      setNote(null);
      setAnnounce("");
      focusSoon(() => endHead.current);
    } else {
      const screen = views[index]?.screen;
      const row = pressed && screen?.drawn.ok ? movesOnRows(screen.drawn.emitted.messages, journey.steps[index]?.advanceOn, screen.wireframed).rows.find((r) => r.name === pressed) : undefined;
      const words = pressedWords.current ? `“${pressedWords.current}”` : row ? quoted(row.words) : `“${nameInWords(pressed ?? "")}”`;
      setNote({ kind: "press", words });
    }
  };
  // The canvas keeps the first handler it is given, so a press reaches the walk as it is now.
  const walkOnNow = useRef(walkOn);
  walkOnNow.current = walkOn;
  // A control that sends nothing (a dialog's opener or cancel) still says it was not run; a shown control says why it
  // doesn't change (C5b), as Compositions does.
  const onPressCapture = (target: HTMLElement) => {
    const button = target.closest("button");
    if (!button) return;
    actionSeen.current = false;
    pressedWords.current = button.textContent?.trim() || null;
    setTimeout(() => {
      if (!actionSeen.current) setNote({ kind: "press", words: pressedWords.current ? `“${pressedWords.current}”` : "That control" });
      pressedWords.current = null;
    }, 0);
  };
  const onShown = useCallback((press: ShownPress) => {
    actionSeen.current = true;
    setNote({ kind: "shown", press });
  }, []);
  useShownPress(pressArea, onShown);

  const add = async () => {
    if (!(await edits.add())) return;
    // Say what the new step is for, where the Inspector is open; otherwise the strip, on the new step.
    focusSoon(() => {
      const sentence = document.querySelector<HTMLElement>('[data-testid="bw-step-sentence"]');
      return sentence && sentence.getClientRects().length > 0 ? sentence : (strip.current ?? root.current?.querySelector<HTMLElement>('[data-testid="bw-add-step"]'));
    });
  };
  const addButton = (
    <button type="button" className="bw-tool bw-add" onClick={() => void add()} aria-label="Add a step" data-testid="bw-add-step">
      <span aria-hidden="true">+</span>
      <span className="bw-add__words" aria-hidden="true">
        Add a step
      </span>
    </button>
  );

  if (!view) {
    return (
      <div ref={root} className="bw-journey" data-testid="bw-journey" data-stop={stop}>
        <div ref={main} className="bw-journey__main">
          <div className="bw-board--empty">
            <div className="bw-line">
              <h2 ref={line} className="bw-line__head" tabIndex={-1} data-testid="bw-step-line">
                <span className="bw-line__what">No steps yet</span>
              </h2>
            </div>
            <p className="bw-dim">A journey puts screens in order, to walk through them. Add its first step to start.</p>
          </div>
        </div>
        <div className="bw-dock">{addButton}</div>
      </div>
    );
  }

  const { step, screen, state, own, name, sentence } = view;
  const save = (surfaceId: string) => {
    // V6b: a step whose screen is chosen again no longer shows a suggestion.
    unmarkSuggested(activeProject?.id, journey.id, step.id);
    void saveFlows(patchStep(flows, journey.id, step.id, { surfaceId }));
  };
  const refocus = () => requestAnimationFrame(() => chooseButton.current?.focus());
  const label = `Steps of “${journey.name}”`;
  const width = stop === "screen" ? 760 : 560;
  const openOnStoryboard = (i: number) => {
    onSelectStep(i);
    setStop("storyboard");
  };

  if (walking) {
    const first = index === 0;
    return (
      <div ref={root} className="bw-journey bw-walk" data-testid="bw-journey" data-mode="walk" data-state={ended ? "end" : state}>
        <div ref={main} className="bw-journey__main" data-testid="bw-walk">
          {intro && !ended && (
            <p id={introId} className="bw-walk__intro" data-testid="bw-walk-intro">
              {WALK_INTRO}
            </p>
          )}
          {ended ? (
            <section className="bw-walk__end" data-testid="bw-walk-end" aria-labelledby={`${ids}-walk-end`}>
              <h2 ref={endHead} id={`${ids}-walk-end`} className="bw-walk__end-head" tabIndex={-1}>
                End of the journey
              </h2>
              <p>{walkEndDetail(total)}</p>
              <ol className="bw-walk__steps">
                {views.map((v) => (
                  <li key={v.step.id}>{v.name}</li>
                ))}
              </ol>
              <div className="bw-actions">
                <button type="button" className="sh-btn sh-btn--primary" onClick={() => walkTo(0)} data-testid="bw-walk-again">
                  Start over
                </button>
                <button type="button" className="sh-btn" onClick={() => setMode("edit")} data-testid="bw-walk-back">
                  Back to editing step {index + 1}
                </button>
              </div>
            </section>
          ) : (
            <>
              {(() => {
                const heading = (
                  <h2 ref={walkHead} className="bw-line__head" tabIndex={-1} aria-describedby={intro ? introId : undefined} data-testid="bw-walk-heading">
                    <span className="bw-line__what">
                      Step {index + 1}
                      <span className="bw-sr"> of {total},</span>
                    </span>{" "}
                    <span className="bw-line__what" aria-hidden="true">
                      ·
                    </span>{" "}
                    <span className="bw-line__name">{name}</span>
                  </h2>
                );
                const said = state === "ready" && sentence;
                return (
                  <>
                    {lineSlot && createPortal(heading, lineSlot)}
                    {(!lineSlot || said) && (
                      <div className="bw-line">
                        {!lineSlot && heading}
                        {said && <p className="bw-line__sentence">{sentence}</p>}
                      </div>
                    )}
                  </>
                );
              })()}
              {state === "ready" && screen ? (
                <div ref={setPressArea} onClickCapture={(e) => onPressCapture(e.target as HTMLElement)}>
                  <Artboard key={`${step.id}-${visit}`} drawn={screen.drawn} registryId={registryId} name={screen.name} width={560} operable onAction={(a) => walkOnNow.current(sentName(a))} />
                </div>
              ) : (
                // Waiting, removed and refused steps are walked as their sentence, with Next.
                <div className="bw-artboard bw-artboard--state" data-testid="bw-walk-sentence" style={{ ["--bw-board" as string]: "560px" }}>
                  <p className="bw-artboard__lead">{STATE_WORDS[state]}</p>
                  <p>{sentence || "Nothing is drawn for this step yet."}</p>
                </div>
              )}
              {note && (
                <div className="bw-walk__note" role="status" data-testid="bw-walk-note">
                  <p>
                    {note.kind === "shown" ? (
                      <ShownNoteText press={note.press} />
                    ) : (
                      <>
                        <strong>Preview only, not run.</strong> {note.words} doesn’t move this journey on.
                      </>
                    )}
                  </p>
                  <button type="button" className="bw-tool" onClick={() => setNote(null)} aria-label="Dismiss the note">
                    Dismiss
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        {!ended && (
          <div className="bw-dock bw-walkbar" role="group" aria-label="Walk through" data-testid="bw-walkbar">
            <button type="button" className="bw-tool" aria-disabled={first || undefined} onClick={() => !first && walkTo(index - 1)} data-testid="bw-walk-previous">
              <span aria-hidden="true">←</span> Previous
            </button>
            <p className="bw-walkbar__where">
              Step {index + 1} of {total}
            </p>
            {/* V6b, R7: on the last step the button says what it does: it ends the walkthrough. */}
            <button type="button" className="bw-tool" onClick={() => walkOn(null)} data-testid="bw-walk-next">
              {index === total - 1 ? (
                "Finish the journey"
              ) : (
                <>
                  Next <span aria-hidden="true">→</span>
                </>
              )}
            </button>
            <span className="bw-spacer" />
            <button type="button" className="bw-tool" onClick={() => walkTo(0)} data-testid="bw-walk-start-over">
              Start over
            </button>
          </div>
        )}
        <p className="bw-sr" aria-live="polite" data-testid="bw-walk-announce">
          {announce}
        </p>
      </div>
    );
  }

  const chooser = (words: string) => (
    <button ref={chooseButton} type="button" className="sh-btn" onClick={() => setPicking(true)} data-testid="bw-stage-choose">
      {words}
    </button>
  );

  // The step line. B1: in a compact toolbar it is drawn there as "3/3  Customer order detail", the count always shown
  // and as short as it can be, so the step's title keeps the room (on a 360 px phone, "3 of 3 · " left the title's first
  // twelve characters no margin, and none at all in the fallback faces). Its text stays "Step 3 of 3 Customer order
  // detail", as on the stage.
  const stepLine = lineSlot ? (
    <h2 ref={line} className="bw-line__head" tabIndex={-1} data-testid="bw-step-line">
      <span className="bw-line__what bw-line__count">
        <span aria-hidden="true">
          {index + 1}/{total}
        </span>
        <span className="bw-sr">
          Step {index + 1} of {total}
        </span>
      </span>{" "}
      <span className="bw-line__name">{name}</span>
      {own && screen && (
        <>
          {" "}
          <span className="bw-line__screen bw-sr">{screen.name}</span>
        </>
      )}
    </h2>
  ) : (
    <h2 ref={line} className="bw-line__head" tabIndex={-1} data-testid="bw-step-line">
      {/* On Screen the position is in the fold below; the heading keeps it for assistive technology. */}
      <span className={stop === "screen" ? "bw-line__what bw-sr" : "bw-line__what"}>
        Step {index + 1} of {total}
      </span>{" "}
      <span className="bw-line__name">{name}</span>
      {own && screen && (
        <>
          {" "}
          <span className="bw-line__screen">{screen.name}</span>
        </>
      )}
    </h2>
  );

  const board = (
    <>
      {lineSlot && createPortal(stepLine, lineSlot)}
      {(!lineSlot || sentence) && (
        <div className="bw-line">
          {!lineSlot && stepLine}
          {sentence && <p className="bw-line__sentence">{sentence}</p>}
        </div>
      )}
      {state === "ready" && screen && <Artboard drawn={screen.drawn} registryId={registryId} name={screen.name} width={width} />}
      {state === "refused" && screen && (
        <Artboard drawn={screen.drawn} registryId={registryId} name={screen.name} width={width}>
          <div className="bw-actions">
            <button type="button" className="sh-btn" onClick={() => onOpenScreen(screen.id)} data-testid="bw-stage-open">
              Open this screen
            </button>
            {chooser("Choose another screen…")}
          </div>
        </Artboard>
      )}
      {state === "waiting" && (
        <div className="bw-artboard bw-artboard--state" data-testid="bw-stage-waiting" style={{ ["--bw-board" as string]: `${width}px` }}>
          <p className="bw-artboard__lead">{STATE_WORDS.waiting}</p>
          {sentence && <p>{sentence}</p>}
          <div className="bw-actions">
            {onBuildForStep && (
              <button type="button" className="sh-btn sh-btn--primary" onClick={() => onBuildForStep(journey.id, step.id, sentence || step.title)} data-testid="bw-stage-build">
                Draft this screen…
              </button>
            )}
            {chooser("Choose a screen…")}
          </div>
        </div>
      )}
      {state === "removed" && (
        <div className="bw-artboard bw-artboard--state" data-testid="bw-stage-removed" style={{ ["--bw-board" as string]: `${width}px` }}>
          <p className="bw-artboard__lead">Its screen was removed</p>
          <p>The step keeps its title and sentence. Choose another screen, or let it wait for a new one.</p>
          <div className="bw-actions">
            {chooser("Choose another screen…")}
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => save("")} data-testid="bw-stage-wait">
              Wait for a new one
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div ref={root} className="bw-journey" data-testid="bw-journey" data-stop={stop} data-state={state}>
      <div ref={main} className="bw-journey__main">
        {stop === "overview" ? (
          <Overview
            journeyId={journey.id}
            views={views}
            index={index}
            as={overviewAs}
            setAs={(as) => {
              setOverviewAs(as);
              rememberOverview(as);
            }}
            onSelect={onSelectStep}
            onOpen={openOnStoryboard}
            registryId={registryId}
            optionId={(i) => optionId("overview", i)}
            label={label}
            main={main}
            addButton={addButton}
          />
        ) : (
          board
        )}
      </div>
      {stop === "storyboard" && (
        <div className="bw-dock">
          <Strip views={views} index={index} onSelect={onSelectStep} onEnter={() => line.current?.focus()} registryId={registryId} optionId={(i) => optionId("strip", i)} label={label} stripRef={strip} />
          {addButton}
        </div>
      )}
      {stop === "screen" && (
        <div className="bw-dock">
          <Fold index={index} total={total} name={name} onSelect={onSelectStep} />
        </div>
      )}
      {picking && (
        <ScreenPicker
          title={`Choose a screen for step ${index + 1}`}
          screens={screens}
          registryId={registryId}
          currentId={step.surfaceId}
          onPick={(id) => {
            setPicking(false);
            save(id);
            refocus();
          }}
          onCancel={() => {
            setPicking(false);
            refocus();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------ cards ------------------------------------------------ */

/**
 * One step as a card: its live picture (or its sentence while it waits), its number and name, and its state in words.
 * Not focusable: the listbox it is in holds focus and points at it (`aria-activedescendant`).
 */
function StepCard({ id, view, total, selected, onSelect, onOpen, registryId, margin, wide }: { id: string; view: StepView; total: number; selected: boolean; onSelect: () => void; onOpen?: () => void; registryId: string | undefined; margin: number; wide?: boolean }) {
  const drawn = view.state === "ready" || view.state === "refused" ? (view.screen?.drawn ?? null) : null;
  const words = STATE_WORDS[view.state];
  const source = useContext(StepSource)(view.step.id, view.screen);
  return (
    <div id={id} role="option" aria-selected={selected} aria-label={`${stepLabel(view, total)}${source ? `. ${source}` : ""}`} className="bw-card" data-state={view.state} data-testid={`bw-card-${view.step.id}`} onClick={onSelect} onDoubleClick={onOpen}>
      <LazyThumb drawn={drawn} registryId={registryId} sentence={view.state === "waiting" ? view.sentence || undefined : undefined} margin={margin} tag />
      <span className="bw-card__title">
        <span className="bw-card__n">{view.index + 1}</span> <span className="bw-card__name">{view.name}</span>
      </span>
      {wide && view.sentence && view.state !== "waiting" && <span className="bw-card__sentence">{view.sentence}</span>}
      {source && <span className="bw-card__source">{source}</span>}
      <span className={`bw-card__state bw-card__state--${view.state}`}>{words || view.moves}</span>
    </div>
  );
}

/** The strip: one tab stop, a horizontal listbox; the selected card is kept whole and centred when it can be. */
function Strip({ views, index, onSelect, onEnter, registryId, optionId, label, stripRef }: { views: StepView[]; index: number; onSelect: (i: number) => void; onEnter: () => void; registryId: string | undefined; optionId: (i: number) => string; label: string; stripRef: RefObject<HTMLDivElement | null> }) {
  const at = useRef(index);
  at.current = index;
  const centre = () => {
    const s = stripRef.current;
    const card = s?.children[at.current] as HTMLElement | undefined;
    if (!s || !card) return;
    const left = card.offsetLeft - (s.clientWidth - card.offsetWidth) / 2;
    s.scrollLeft = Math.max(0, Math.min(left, s.scrollWidth - s.clientWidth));
  };
  useLayoutEffect(centre, [index, views.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = stripRef.current;
    if (!s || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => centre());
    ro.observe(s);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = views.length - 1;
    const next = e.key === "ArrowRight" ? Math.min(index + 1, last) : e.key === "ArrowLeft" ? Math.max(index - 1, 0) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (e.key === "Enter") {
      e.preventDefault();
      onEnter();
      return;
    }
    if (next === null) return;
    e.preventDefault();
    if (next !== index) onSelect(next);
  };
  return (
    <div ref={stripRef} className="bw-strip" role="listbox" aria-orientation="horizontal" aria-label={label} tabIndex={0} aria-activedescendant={optionId(index)} onKeyDown={onKeyDown} data-testid="bw-strip">
      {views.map((v) => (
        <StepCard key={v.step.id} id={optionId(v.index)} view={v} total={views.length} selected={v.index === index} onSelect={() => onSelect(v.index)} registryId={registryId} margin={150} />
      ))}
    </div>
  );
}

/** Screen's fold: the strip as one line, with Previous, Next and the position. */
function Fold({ index, total, name, onSelect }: { index: number; total: number; name: string; onSelect: (i: number) => void }) {
  const first = index === 0;
  const last = index === total - 1;
  return (
    <div className="bw-fold" role="group" aria-label="Steps" data-testid="bw-fold">
      <button type="button" className="bw-tool" aria-disabled={first || undefined} onClick={() => !first && onSelect(index - 1)} data-testid="bw-fold-previous">
        <span aria-hidden="true">←</span> Previous
      </button>
      <p className="bw-fold__where" aria-live="polite">
        Step {index + 1} of {total} · {name}
      </p>
      <button type="button" className="bw-tool" aria-disabled={last || undefined} onClick={() => !last && onSelect(index + 1)} data-testid="bw-fold-next">
        Next <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

/* ------------------------------------------------ Overview ------------------------------------------------ */

function Overview({
  journeyId,
  views,
  index,
  as,
  setAs,
  onSelect,
  onOpen,
  registryId,
  optionId,
  label,
  main,
  addButton,
}: {
  journeyId: string;
  views: StepView[];
  index: number;
  as: OverviewAs;
  setAs: (as: OverviewAs) => void;
  onSelect: (i: number) => void;
  onOpen: (i: number) => void;
  registryId: string | undefined;
  optionId: (i: number) => string;
  label: string;
  main: RefObject<HTMLDivElement | null>;
  addButton: ReactNode;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const outline = useRef<HTMLOListElement>(null);

  /** Bring the selected card or row into view without moving anything that already shows it. */
  const reveal = () => {
    const m = main.current;
    const el = as === "cards" ? (grid.current?.children[index] as HTMLElement | undefined) : (outline.current?.children[index] as HTMLElement | undefined);
    if (!m || !el) return;
    if (m.scrollHeight > m.clientHeight + 1) {
      const box = m.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.top < box.top) m.scrollTop += r.top - box.top - 8;
      else if (r.bottom > box.bottom) m.scrollTop += Math.min(r.bottom - box.bottom + 8, r.top - box.top - 8);
    } else el.scrollIntoView({ block: "nearest" });
  };

  // Back where it was scrolled, unless the selection is outside it; and kept as it scrolls.
  useLayoutEffect(() => {
    const m = main.current;
    if (m) m.scrollTop = overviewScroll.get(journeyId) ?? 0;
    reveal();
    if (!m) return;
    const keep = () => overviewScroll.set(journeyId, m.scrollTop);
    m.addEventListener("scroll", keep, { passive: true });
    return () => m.removeEventListener("scroll", keep);
  }, [as]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    reveal();
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = views.length - 1;
    const cards = Array.from(grid.current?.children ?? []) as HTMLElement[];
    const top = cards[0]?.offsetTop ?? 0;
    const across = Math.max(1, cards.findIndex((c) => c.offsetTop !== top) === -1 ? cards.length : cards.findIndex((c) => c.offsetTop !== top));
    const next =
      e.key === "ArrowRight" ? index + 1 : e.key === "ArrowLeft" ? index - 1 : e.key === "ArrowDown" ? index + across : e.key === "ArrowUp" ? index - across : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (e.key === "Enter") {
      e.preventDefault();
      onOpen(index);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    const to = Math.min(Math.max(next, 0), last);
    if (to !== index) onSelect(to);
  };

  return (
    <div className="bw-overview-wrap">
      <div className="bw-overview-bar">
        <div className="bw-stops" role="group" aria-label="Show the steps as">
          <button type="button" className="bw-tool" aria-pressed={as === "cards"} onClick={() => setAs("cards")} data-testid="bw-overview-cards">
            Cards
          </button>
          <button type="button" className="bw-tool" aria-pressed={as === "outline"} onClick={() => setAs("outline")} data-testid="bw-overview-outline">
            Outline
          </button>
        </div>
        {/* The step count is the list's to say (criterion 6), once. */}
        <span className="bw-spacer" />
        {addButton}
      </div>
      {as === "cards" ? (
        <div ref={grid} className="bw-overview" role="listbox" aria-label={label} tabIndex={0} aria-activedescendant={optionId(index)} onKeyDown={onKeyDown} data-testid="bw-overview">
          {views.map((v) => (
            <StepCard key={v.step.id} id={optionId(v.index)} view={v} total={views.length} selected={v.index === index} onSelect={() => onSelect(v.index)} onOpen={() => onOpen(v.index)} registryId={registryId} margin={200} wide />
          ))}
        </div>
      ) : (
        <ol ref={outline} className="bw-outline" aria-label={label} data-testid="bw-outline">
          {views.map((v) => (
            <li key={v.step.id}>
              <button type="button" className="bw-outline__row" aria-current={v.index === index ? "step" : undefined} onClick={() => onOpen(v.index)} data-testid={`bw-outline-${v.step.id}`}>
                <span className="bw-outline__n">{v.index + 1}</span>
                <span className="bw-outline__text">
                  <span className="bw-outline__name">{v.name}</span>
                  {v.sentence && <span className="bw-outline__sentence">{v.sentence}</span>}
                </span>
                <span className={`bw-outline__state bw-outline__state--${v.state}`}>{v.state === "ready" ? (v.own && v.screen ? `Screen: ${v.screen.name}` : "Has its screen") : STATE_WORDS[v.state]}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
