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
 * control that moves the step on shows the next step, any other says "Preview only, not run" once (or, for a control that
 * sends nothing, that it doesn't move the journey on), where it was
 * pressed. A quiet bar holds Previous, the position, Next and Start over; after the last step, the end state. Every step
 * is drawn afresh, so nothing typed or chosen is kept between steps. Focus goes to each step's heading, which is
 * announced; the toolbar's switch is the only way in and out (workspace.tsx).
 */
import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Flow } from "@dspack-studio/composer-core";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { useComposer } from "../../../app/state";
import type { Layout } from "../../workspace/frame";
import { Artboard } from "./artboard";
import { LazyThumb } from "./canvas";
import { useJourneyEdits } from "./edits";
import { ShownNoteText, useShownPress } from "../../workspace/shown-note";
import { STATE_WORDS, WALK_INTRO, movedWords, movesOnRows, movingWords, nameInWords, patchStep, quoted, stepLabel, stepViews, walkEndDetail, walkNext, walkPosition, type StepView } from "./model";
import { MoveTo } from "./position";
import { ScreenPicker } from "./picker";
import type { Screens } from "./screens";
import { overviewChoice, rememberOverview, type Mode, type Stop } from "./selection";
import { unmarkSuggested } from "./session";
import { StepSource } from "./source";
import { focusLater } from "../focus-later";
import { regionProps, useKeyboardScroll } from "../keyboard-scroll";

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
/** Focus something once the next frames have drawn it, unless something more recent has happened (A1, focus-later.ts). */
const focusSoon = (find: () => HTMLElement | null | undefined) => focusLater(find);

/** What a press in Walk through says when it does not move the step on. */
/** "press": an action that would send something, not run here. "local": a control that sends nothing (a dialog's opener
 * or Cancel): it changes only this screen, so the note leads with the journey, not with "not run" (L4). */
type WalkNote = { kind: "press"; words: string } | { kind: "local"; words: string } | { kind: "shown"; press: ShownPress };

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
  // C1: the stage scrolls; when what it shows has nothing to tab to (a kept screen is read, not operated, so its
  // artboard is inert), the stage itself is the tab stop, named, so a keyboard can scroll to the end.
  const reach = useKeyboardScroll(main, `${walking}/${stop}/${index}/${visit}`);
  const mainRegion = regionProps(reach, walking ? `Walk through “${journey.name}”: step ${index + 1}` : stop === "overview" ? `Overview of “${journey.name}”` : `Step ${index + 1} of “${journey.name}”`);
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
      if (!actionSeen.current) setNote({ kind: "local", words: pressedWords.current ? `“${pressedWords.current}”` : "That control" });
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
        <div ref={main} className="bw-journey__main" {...mainRegion}>
          <div className="bw-board--empty">
            <div className="bw-line">
              <h2 ref={line} className="bw-line__head" tabIndex={-1} data-testid="bw-step-line">
                <span className="bw-line__what">No steps yet</span>
              </h2>
            </div>
            <p className="bw-dim">A journey puts screens in order, to walk through them. Add its first step to start.</p>
          </div>
        </div>
        <div className="bw-dock" data-toast-avoid="">{addButton}</div>
      </div>
    );
  }

  const { step, screen, state, own, name, sentence } = view;
  const save = async (surfaceId: string) => {
    // SW-1: not saved, and a notice says why: the step keeps its screen, and its suggestion if that is what it was.
    if (!(await saveFlows(patchStep(flows, journey.id, step.id, { surfaceId }))).saved) return;
    // V6b: a step whose screen is chosen again no longer shows a suggestion.
    unmarkSuggested(activeProject?.id, journey.id, step.id);
  };
  const refocus = () => focusLater(() => chooseButton.current, { frames: 1 });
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
        <div ref={main} className="bw-journey__main" data-testid="bw-walk" {...mainRegion}>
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
                <div className="bw-walk__note" data-toast-avoid="" role="status" data-testid="bw-walk-note">
                  <p>
                    {note.kind === "shown" ? (
                      <ShownNoteText press={note.press} />
                    ) : note.kind === "local" ? (
                      <>{note.words} doesn’t move this journey on. It changes only this screen, and sends nothing.</>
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
          <div className="bw-dock bw-walkbar" data-toast-avoid="" role="group" aria-label="Walk through" data-testid="bw-walkbar">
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
      <div ref={main} className="bw-journey__main" {...mainRegion}>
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
            onMoveTo={edits.moveTo}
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
        <div className="bw-dock" data-toast-avoid="">
          <Strip views={views} index={index} onSelect={onSelectStep} onEnter={() => line.current?.focus()} registryId={registryId} optionId={(i) => optionId("strip", i)} label={label} stripRef={strip} />
          {addButton}
        </div>
      )}
      {stop === "screen" && (
        <div className="bw-dock" data-toast-avoid="">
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
function StepCard({ id, view, total, selected, onSelect, onOpen, registryId, margin, wide, drop, lifted }: { id: string; view: StepView; total: number; selected: boolean; onSelect: () => void; onOpen?: () => void; registryId: string | undefined; margin: number; wide?: boolean; drop?: "before" | "after"; lifted?: boolean }) {
  const drawn = view.state === "ready" || view.state === "refused" ? (view.screen?.drawn ?? null) : null;
  const words = STATE_WORDS[view.state];
  const source = useContext(StepSource)(view.step.id, view.screen);
  return (
    <div id={id} role="option" aria-selected={selected} aria-label={`${stepLabel(view, total)}${source ? `. ${source}` : ""}`} className="bw-card" data-state={view.state} data-drop={drop} data-lifted={lifted || undefined} data-testid={`bw-card-${view.step.id}`} onClick={onSelect} onDoubleClick={onOpen}>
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

/**
 * The strip: one tab stop, a horizontal listbox; the selected card is kept whole and centred when it can be.
 *
 * V6e (criterion 23): under it, how many steps lie beyond each end ("9 earlier", "10 later"), counting every card not
 * wholly in view, kept as the strip scrolls. It is visual only (`aria-hidden`), outside the listbox: each card already
 * says its position and the total, so nothing is announced twice.
 */
function Strip({ views, index, onSelect, onEnter, registryId, optionId, label, stripRef }: { views: StepView[]; index: number; onSelect: (i: number) => void; onEnter: () => void; registryId: string | undefined; optionId: (i: number) => string; label: string; stripRef: RefObject<HTMLDivElement | null> }) {
  const at = useRef(index);
  at.current = index;
  const [beyond, setBeyond] = useState({ earlier: 0, later: 0 });
  const count = () => {
    const s = stripRef.current;
    if (!s) return;
    const box = s.getBoundingClientRect();
    let earlier = 0;
    let later = 0;
    for (const c of Array.from(s.children) as HTMLElement[]) {
      const r = c.getBoundingClientRect();
      if (r.left < box.left - 0.5) earlier++;
      else if (r.right > box.right + 0.5) later++;
    }
    setBeyond((b) => (b.earlier === earlier && b.later === later ? b : { earlier, later }));
  };
  const centre = () => {
    const s = stripRef.current;
    const card = s?.children[at.current] as HTMLElement | undefined;
    if (!s || !card) return;
    const left = card.offsetLeft - (s.clientWidth - card.offsetWidth) / 2;
    s.scrollLeft = Math.max(0, Math.min(left, s.scrollWidth - s.clientWidth));
    count();
  };
  useLayoutEffect(centre, [index, views.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = stripRef.current;
    if (!s) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(count);
    };
    s.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => centre());
    ro?.observe(s);
    return () => {
      cancelAnimationFrame(frame);
      s.removeEventListener("scroll", onScroll);
      ro?.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Alt, Control and Command with an arrow belong to the browser (history, the page), never to the strip.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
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
    <div className="bw-strip-wrap">
      <div ref={stripRef} className="bw-strip" role="listbox" aria-orientation="horizontal" aria-label={label} tabIndex={0} aria-activedescendant={optionId(index)} onKeyDown={onKeyDown} data-testid="bw-strip">
        {views.map((v) => (
          <StepCard key={v.step.id} id={optionId(v.index)} view={v} total={views.length} selected={v.index === index} onSelect={() => onSelect(v.index)} registryId={registryId} margin={150} />
        ))}
      </div>
      {(beyond.earlier > 0 || beyond.later > 0) && (
        <div className="bw-strip__beyond" aria-hidden="true">
          {beyond.earlier > 0 && (
            <span className="bw-strip__earlier" aria-hidden="true" data-testid="bw-strip-earlier">
              {beyond.earlier} earlier
            </span>
          )}
          <span className="bw-spacer" />
          {beyond.later > 0 && (
            <span className="bw-strip__later" aria-hidden="true" data-testid="bw-strip-later">
              {beyond.later} later
            </span>
          )}
        </div>
      )}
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

/** Whether the main pointer is a finger (V6e: Overview offers Move to… there, never a drag). */
function useCoarsePointer(): boolean {
  const query = "(pointer: coarse)";
  const [coarse, setCoarse] = useState(() => typeof matchMedia === "function" && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia(query);
    const on = () => setCoarse(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return coarse;
}

/** A card being moved in Overview: by the keys (with the banner) or by a drag. `to` is where it would go. */
type Moving = { from: number; to: number; how: "keys" | "drag" };
/** A press on a card that may become a drag once it has moved far enough. */
type Press = { pointer: number; from: number; x: number; y: number; started: boolean };
const DRAG_AFTER = 6;

/**
 * Where a drag at (x, y) would put the card that was at `from`: before or after the card under the pointer (or the
 * nearest one), by which half of it the pointer is on.
 */
function dropAt(cards: HTMLElement[], from: number, x: number, y: number): number {
  let best = -1;
  let far = Infinity;
  cards.forEach((c, i) => {
    const r = c.getBoundingClientRect();
    const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
    const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    const d = dx * dx + dy * dy;
    if (d < far) {
      far = d;
      best = i;
    }
  });
  if (best < 0) return from;
  const r = cards[best]!.getBoundingClientRect();
  const gap = x < r.left + r.width / 2 ? best : best + 1;
  return Math.min(Math.max(gap <= from ? gap : gap - 1, 0), cards.length - 1);
}

function Overview({
  journeyId,
  views,
  index,
  as,
  setAs,
  onSelect,
  onOpen,
  onMoveTo,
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
  /** V6e: one move, from one position to another; resolves true once saved (the selection goes with the step). */
  onMoveTo: (from: number, to: number) => Promise<boolean>;
  registryId: string | undefined;
  optionId: (i: number) => string;
  label: string;
  main: RefObject<HTMLDivElement | null>;
  addButton: ReactNode;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const outline = useRef<HTMLOListElement>(null);
  const moveArea = useRef<HTMLDivElement>(null);
  const total = views.length;
  const coarse = useCoarsePointer();
  const [moving, setMovingState] = useState<Moving | null>(null);
  const movingRef = useRef<Moving | null>(null);
  const setMoving = (m: Moving | null) => {
    movingRef.current = m;
    setMovingState(m);
  };
  const [asking, setAsking] = useState(false);
  const [live, setLive] = useState("");
  const press = useRef<Press | null>(null);
  // After a drag, the click its release makes selects nothing and opens nothing.
  const swallowClick = useRef(false);

  /** Bring a card or row into view without moving anything that already shows it. */
  const reveal = (at = index) => {
    const m = main.current;
    const el = as === "cards" ? (grid.current?.children[at] as HTMLElement | undefined) : (outline.current?.children[at] as HTMLElement | undefined);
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

  const nameAt = (i: number) => views[i]?.name ?? "";
  /** Choose where the moving card would go, and say so. */
  const aim = (to: number) => {
    const m = movingRef.current;
    if (!m) return;
    const t = Math.min(Math.max(to, 0), total - 1);
    if (t === m.to) return;
    setMoving({ ...m, to: t });
    setLive(movingWords(m.from, t, total, nameAt));
    if (m.how === "keys") reveal(t);
  };
  const startMoving = () => {
    if (total < 2) return;
    setMoving({ from: index, to: index, how: "keys" });
    setLive(`Moving step ${index + 1}, ${quoted([nameAt(index)])}. Use the arrow keys, Home and End to choose its new place; Enter puts it there; Escape leaves it where it was.`);
    grid.current?.focus();
  };
  const leave = () => {
    const m = movingRef.current;
    if (!m) return;
    setMoving(null);
    setLive(`Step ${m.from + 1} left where it was.`);
  };
  const put = async () => {
    const m = movingRef.current;
    if (!m) return;
    setMoving(null);
    if (m.to === m.from) {
      setLive(`Step ${m.from + 1} left where it was.`);
      return;
    }
    const saved = await onMoveTo(m.from, m.to);
    setLive(saved ? movedWords(m.to, total) : "The move wasn’t saved. The step is where it was.");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Alt, Control and Command with an arrow belong to the browser (history, the page), never to Overview.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const last = total - 1;
    const cards = Array.from(grid.current?.children ?? []) as HTMLElement[];
    const top = cards[0]?.offsetTop ?? 0;
    const across = Math.max(1, cards.findIndex((c) => c.offsetTop !== top) === -1 ? cards.length : cards.findIndex((c) => c.offsetTop !== top));
    const m = movingRef.current;
    const from = m ? m.to : index;
    const next =
      e.key === "ArrowRight" ? from + 1 : e.key === "ArrowLeft" ? from - 1 : e.key === "ArrowDown" ? from + across : e.key === "ArrowUp" ? from - across : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (m) {
      // V6e (criterion 22): while a card moves, the keys choose its place; Enter puts it there; Escape leaves it.
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (m.how === "drag") {
          press.current = null;
          swallowClick.current = true;
        }
        leave();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (m.how === "keys") void put();
        return;
      }
      if (next === null || m.how === "drag") return;
      e.preventDefault();
      aim(next);
      return;
    }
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

  // A drag: mouse or pen only, from a card, once the pointer has moved a few pixels. A finger scrolls instead.
  const cardIndex = (target: EventTarget | null) => {
    const card = (target as HTMLElement | null)?.closest?.('[role="option"]');
    return card && grid.current?.contains(card) ? Array.prototype.indexOf.call(grid.current.children, card) : -1;
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (movingRef.current || e.button !== 0 || e.pointerType === "touch" || total < 2) return;
    const from = cardIndex(e.target);
    if (from < 0) return;
    press.current = { pointer: e.pointerId, from, x: e.clientX, y: e.clientY, started: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.pointer !== e.pointerId) return;
    if (!p.started) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_AFTER) return;
      p.started = true;
      grid.current?.setPointerCapture?.(e.pointerId);
      setMoving({ from: p.from, to: p.from, how: "drag" });
      setLive(`Moving step ${p.from + 1}, ${quoted([nameAt(p.from)])}.`);
    }
    const cards = Array.from(grid.current?.children ?? []) as HTMLElement[];
    aim(dropAt(cards, p.from, e.clientX, e.clientY));
    // Near the stage's top or bottom edge, the stage scrolls so a far place can be reached.
    const m = main.current;
    if (m) {
      const box = m.getBoundingClientRect();
      if (e.clientY < box.top + 40) m.scrollTop -= 16;
      else if (e.clientY > box.bottom - 40) m.scrollTop += 16;
    }
  };
  const endPress = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const p = press.current;
    if (!p || p.pointer !== e.pointerId) return;
    press.current = null;
    if (!p.started) return;
    swallowClick.current = true;
    if (grid.current?.hasPointerCapture?.(e.pointerId)) grid.current.releasePointerCapture(e.pointerId);
    if (cancelled) leave();
    else void put();
  };

  // Leaving the cards (and the move's banner) leaves the card where it was.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (movingRef.current?.how !== "keys") return;
    if (e.relatedTarget instanceof Node && moveArea.current?.contains(e.relatedTarget)) return;
    leave();
  };

  const dropSide = (i: number): "before" | "after" | undefined => (moving && moving.to !== moving.from && i === moving.to ? (moving.to < moving.from ? "before" : "after") : undefined);
  const moveName = coarse ? `Move step ${index + 1} to…` : `Move step ${index + 1}…`;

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
        {as === "cards" && total > 1 && (
          <button
            type="button"
            className="bw-tool"
            aria-expanded={coarse ? asking : undefined}
            onClick={() => {
              if (coarse) setAsking((a) => !a);
              else startMoving();
            }}
            data-testid="bw-overview-move"
          >
            {moveName}
          </button>
        )}
        {addButton}
      </div>
      {as === "cards" && coarse && asking && total > 1 && (
        <div className="bw-overview-moveto" data-testid="bw-overview-moveto">
          <MoveTo
            at={index}
            total={total}
            focusFirst
            onMoveTo={async (to) => {
              const saved = await onMoveTo(index, to);
              if (saved) {
                setAsking(false);
                focusSoon(() => grid.current);
              }
              return saved;
            }}
            say={setLive}
            testIds={{ field: "bw-overview-position", move: "bw-overview-position-move", error: "bw-overview-position-error" }}
          >
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => setAsking(false)} data-testid="bw-overview-position-cancel">
              Cancel
            </button>
          </MoveTo>
        </div>
      )}
      {/* What a move does, said once each time it changes: outside the list, so nothing is announced twice. */}
      <p className="bw-sr" aria-live="polite" data-testid="bw-overview-live">
        {live}
      </p>
      {as === "cards" ? (
        <div ref={moveArea} className="bw-overview-moves" onBlur={onBlur}>
          <div
            ref={grid}
            className="bw-overview"
            role="listbox"
            aria-label={label}
            tabIndex={0}
            aria-activedescendant={optionId(index)}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endPress(e, false)}
            onPointerCancel={(e) => endPress(e, true)}
            onClickCapture={(e) => {
              if (!swallowClick.current) return;
              swallowClick.current = false;
              e.preventDefault();
              e.stopPropagation();
            }}
            onDoubleClickCapture={(e) => {
              if (movingRef.current) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onDragStart={(e) => e.preventDefault()}
            data-moving={moving ? moving.how : undefined}
            data-testid="bw-overview"
          >
            {views.map((v) => (
              <StepCard
                key={v.step.id}
                id={optionId(v.index)}
                view={v}
                total={total}
                selected={v.index === index}
                onSelect={() => (movingRef.current?.how === "keys" ? aim(v.index) : onSelect(v.index))}
                onOpen={() => onOpen(v.index)}
                registryId={registryId}
                margin={200}
                wide
                drop={dropSide(v.index)}
                lifted={moving?.from === v.index}
              />
            ))}
          </div>
          {moving?.how === "keys" && (
            <div className="bw-moving" data-toast-avoid="" role="group" aria-label={`Moving step ${moving.from + 1}`} data-testid="bw-overview-moving">
              <p className="bw-moving__text">
                Moving step {moving.from + 1}. <strong>{moving.to === moving.from ? "Where it was" : `Now step ${moving.to + 1} of ${total}`}</strong>
                <span className="bw-moving__keys"> · Arrow keys, Home and End choose its place; Enter puts it there; Escape leaves it.</span>
              </p>
              <span className="bw-moving__actions">
                <button
                  type="button"
                  className="sh-btn"
                  onClick={() => {
                    void put();
                    grid.current?.focus();
                  }}
                  data-testid="bw-overview-drop"
                >
                  Put it here
                </button>
                <button
                  type="button"
                  className="sh-btn sh-btn--quiet"
                  onClick={() => {
                    leave();
                    grid.current?.focus();
                  }}
                  data-testid="bw-overview-cancel"
                >
                  Cancel
                </button>
              </span>
            </div>
          )}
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
