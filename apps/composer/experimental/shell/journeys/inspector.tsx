"use client";

/**
 * V5: Build's Inspector (V5.0 sections 2, 3, 5 and 6). It says which thing it is editing: "Screen" for a kept screen,
 * "Example" for one of the design system's, "Step 7 · in Bring a new customer on board" for a step. Identifiers and
 * rule names stay under Technical details.
 *
 * A screen's Inspector names every step that uses it, as links that open the journey on that step and tell
 * same-named journeys apart (V6b, criterion 7). A kept screen's Reuse section makes a composition from it (A3,
 * v5/CONVERSION.md): the one place that offers it, and where the screen says a composition was made from it. One of
 * the design system's examples says it must be made the project's own screen first. A copy of an example names the
 * example it came from. Removing a screen asks once, in place, naming its uses; the steps keep their words.
 */
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Flow, FlowStep } from "@dspack-studio/composer-core";
import { useComposer } from "../../../app/state";
import { LazyThumb, drawnAs, refusalWords } from "./canvas";
import { journeyNameTaken, movedWords, movesOnRows, patchStep, quoted, removalSentence, stepState, titleShown, useLabel, usedIn, type Use } from "./model";
import { openCompositionFrom, startCompositionFrom } from "../places";
import { projectContext } from "../../workspace/context";
import { madeFromScreen } from "../../workspace/conversion-links";
import { ConversionDialog } from "./convert";
import { unmarkSuggested } from "./session";
import { StepSource } from "./source";
import { sourceLine } from "./provenance";
import { ScreenPicker } from "./picker";
import type { Screen, Screens } from "./screens";
import type { Selection } from "./selection";
import { MovesOnField } from "./moves-on";
import { useJourneyEdits } from "./edits";
import { MoveTo } from "./position";
import { focusLater } from "../focus-later";
import { Answered, Ask, useQuestion, type Question } from "../../confirm/question";

export interface InspectorProps {
  titleId: string;
  selection: Selection;
  screens: Screens;
  registryId: string | undefined;
  onChoose: (s: Selection) => void;
  onNavigate: (view: string) => void;
  onClose?: () => void;
  /** V6b: drafting a waiting step's screen; absent with no model, where a step's screen is chosen instead. */
  onBuildForStep?: (flowId: string, stepId: string, sentence: string) => void;
  onRemoved: (byKey: boolean) => void;
  /** The design system's name, as the project knows it. */
  system: string;
  /** Select a step of the journey shown (V5-2: a moved step keeps the selection). */
  onSelectStep: (at: number) => void;
  /** A step was removed; the selection is already on the step that took its place. */
  onStepRemoved: (byKey: boolean) => void;
}

export function Inspector(props: InspectorProps) {
  const { selection, screens, flows } = { ...props, flows: useComposer().flows };
  const close = props.onClose ? (
    <button type="button" className="bw-tool" onClick={props.onClose} data-testid="bw-inspector-close">
      Close
    </button>
  ) : null;
  if (selection.kind === "screen" || selection.kind === "example") {
    const screen = screens.byId.get(selection.id);
    if (screen) return <ScreenInspector {...props} screen={screen} close={close} />;
  }
  if (selection.kind === "journey") {
    const journey = flows.find((f) => f.id === selection.id);
    if (journey) return <JourneyInspector {...props} journey={journey} at={selection.at} close={close} />;
  }
  return (
    <>
      <div className="bw-panel__head">
        <h2 className="bw-h" id={props.titleId}>
          Inspector
        </h2>
        {close}
      </div>
      <p className="bw-dim">Choose a journey, a screen or an example in the list to see it here.</p>
    </>
  );
}

const useCount = (uses: readonly Use[]) => new Set(uses.map((u) => u.flowId)).size;

/** A3: why a kept screen's project keeps no compositions, in Build's words (project-compositions.tsx says the same there). */
const REUSE_UNAVAILABLE: Record<"example" | "source" | "id", string> = {
  example: "An Example is not kept, so a composition made here would be lost when it closes. Duplicate it into your projects to make compositions from its screens.",
  source: "Compositions need a packaged design system, shadcn/ui or Astryx. This project’s vocabulary is imported or comes from a repository, so a composition can’t be made from this screen here.",
  id: "This project’s identifier cannot hold compositions on this device.",
};

/** A sentence that asks and then says what follows, in its two parts. */
function questionAndWhat(sentence: string): [string, string] {
  const end = sentence.lastIndexOf("”? ") + 2;
  return [sentence.slice(0, end), sentence.slice(end).trim()];
}

function ScreenInspector({ screen, screens, titleId, onChoose, onNavigate, onRemoved, close, system }: InspectorProps & { screen: Screen; close: ReactNode }) {
  const { flows, contract, saveContract, activeProject, isExample, blockProvenanceFor } = useComposer();
  const uses = usedIn(flows, screen.id);
  // A3: where this project keeps compositions, or why it keeps none; what was made from this screen; the dialog.
  const composable = activeProject ? projectContext(activeProject as never, { example: isExample }) : null;
  const context = composable?.ok ? composable.context : null;
  const [converting, setConverting] = useState(false);
  const made = useMemo(() => (context && !screen.reference ? madeFromScreen(context, screen.id) : []), [context?.kind === "project" ? context.id : null, screen.id, screen.reference, converting]);
  const openComposition = (id: string, version: number, made?: true) => {
    openCompositionFrom(id, version, made);
    onNavigate("compositions");
  };
  const screenName = (id: string) => screens.byId.get(id)?.name ?? null;
  // A1: a kept screen made from an example names its source from the stored record, still after a rename or removal,
  // and says when the two differ now (provenance.ts).
  const sourceSaid = sourceLine(screen, (id) => screens.byId.get(id), system);
  const question = useQuestion();
  const [asks, consequence] = questionAndWhat(removalSentence(screen.name, uses));
  useEffect(() => {
    question.drop();
    setConverting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen.id]);
  const remove = async (byKey: boolean) => {
    if (!contract) return "Not removed: the project is not ready.";
    const outcome = await saveContract({ ...contract, examples: ((contract.examples ?? []) as Array<{ id: string }>).filter((e) => e.id !== screen.id) }, { label: `Remove “${screen.name}”` });
    // SW-1: refused, because another tab changed the screens: why, and what to do, is said here too.
    if (!outcome.saved) return `“${screen.name}” is not removed: ${outcome.reason === "refused" ? outcome.messages.join(" ") : "it could not be saved."}`;
    onRemoved(byKey);
    return `“${screen.name}” is removed.`;
  };
  const what = screen.reference ? "Example" : "Screen";
  return (
    <>
      <div className="bw-panel__head">
        <h2 className="bw-h" id={titleId}>
          {what}
        </h2>
        {close}
      </div>
      <p className="bw-big" data-testid="bw-screen-name">
        {screen.name}
      </p>
      <p className="bw-dim">{screen.reference ? `Example · from ${system}` : `Kept · ${uses.length === 0 ? "not in a journey yet" : `used in ${useCount(uses)} journey${useCount(uses) === 1 ? "" : "s"}`}`}</p>
      {sourceSaid && (
        <p className="bw-dim" data-testid="bw-screen-source">
          {sourceSaid}
        </p>
      )}
      {!screen.drawn.ok && (
        <p className="bw-warn" data-testid="bw-screen-refused">
          {refusalWords(screen.drawn, system)}
        </p>
      )}
      <section className="bw-field-group" aria-labelledby={`${titleId}-used`}>
        <h3 className="bw-label" id={`${titleId}-used`}>
          Used in
        </h3>
        {uses.length === 0 ? (
          <p className="bw-dim">No journey uses it yet.</p>
        ) : (
          <ul className="bw-uses" data-testid="bw-used-in">
            {uses.map((u) => (
              <li key={`${u.flowId}/${u.stepId}`}>
                <button type="button" className="bw-link" onClick={() => onChoose({ kind: "journey", id: u.flowId, at: u.number - 1 })}>
                  {useLabel(u, flows, screenName)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="bw-field-group" data-testid="bw-reuse" aria-labelledby={`${titleId}-reuse`}>
        <h3 className="bw-label" id={`${titleId}-reuse`}>
          Reuse
        </h3>
        {screen.reference ? (
          // A3: one of the design system's examples is not the project's screen, so it is not converted.
          <p className="bw-dim" data-testid="bw-reuse-example">
            A composition is made from a screen of your own. Make this example your screen first, then make a composition from it.
          </p>
        ) : !context ? (
          <p className="bw-dim" data-testid="bw-reuse-unavailable">
            {REUSE_UNAVAILABLE[composable && !composable.ok ? composable.reason : "id"]}
          </p>
        ) : (
          <>
            <p className="bw-dim">A composition is a screen an agent fills with data, approved before agents use it. Making one from this screen gives a separate draft; the screen stays as it is.</p>
            {made.length === 1 && (
              <p className="bw-dim" data-testid="bw-made-from">
                A composition was made from this screen.{" "}
                <button type="button" className="bw-link" onClick={() => openComposition(made[0]!.id, made[0]!.version)} aria-label={`Open the composition “${made[0]!.name}”`} data-testid="bw-made-open">
                  Open it
                </button>
                .
              </p>
            )}
            {made.length > 1 && (
              <div data-testid="bw-made-from">
                <p className="bw-dim">{made.length} compositions were made from this screen.</p>
                <ul className="bw-uses">
                  {made.map((c) => (
                    <li key={c.id}>
                      <button type="button" className="bw-link" onClick={() => openComposition(c.id, c.version)} data-testid="bw-made-open">
                        Open “{c.name}”
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="bw-actions">
              <button type="button" className="sh-btn" onClick={() => setConverting(true)} data-testid="bw-make-composition">
                Make a composition from this screen…
              </button>
            </div>
          </>
        )}
      </section>
      {converting && context && (
        <ConversionDialog
          screen={screen}
          context={context}
          accepted={{ provenance: blockProvenanceFor(context.kind === "project" ? context.id : ""), examples: (contract?.examples ?? []) as Array<{ id?: unknown; name?: unknown; surface?: unknown }> }}
          onClose={() => setConverting(false)}
          onOpenComposition={openComposition}
          onUseBlock={() => {
            startCompositionFrom({ screenId: screen.id, name: screen.name, purpose: screen.intent });
            onNavigate("compositions");
          }}
        />
      )}
      {!screen.reference &&
        (question.asked === screen.id ? (
          <Ask
            q={question}
            title={asks}
            act={{ label: "Remove", run: remove, doing: `Removing “${screen.name}”…`, focusElsewhere: true, leaves: true, className: "sh-btn sh-btn--danger", testId: "bw-remove-confirm" }}
            keep={{ label: "Keep", className: "sh-btn", testId: "bw-remove-keep" }}
            className="bw-confirm"
            wordsTestId="bw-remove-question"
          >
            {consequence}
          </Ask>
        ) : (
          <button type="button" className="sh-btn sh-btn--quiet cf-asks" {...question.asks(screen.id, "instead")} data-testid="bw-remove-screen">
            Remove this screen…
          </button>
        ))}
      <Technical>
        <dl className="bw-dl">
          <dt>Id</dt>
          <dd>
            <code>{screen.id}</code>
          </dd>
          {screen.intent && (
            <>
              <dt>Purpose</dt>
              <dd>
                {screen.purpose} (<code>{screen.intent}</code>)
              </dd>
            </>
          )}
          {!screen.drawn.ok && screen.drawn.reason && (
            <>
              <dt>Rule</dt>
              <dd>{screen.drawn.reason}</dd>
            </>
          )}
        </dl>
      </Technical>
    </>
  );
}

export function Technical({ children, testId = "bw-technical" }: { children: ReactNode; testId?: string }) {
  return (
    <details className="bw-technical" data-testid={testId}>
      <summary>Technical details</summary>
      {children}
    </details>
  );
}

/* ------------------------------------------------ journeys ------------------------------------------------ */

function JourneyInspector({ journey, at, titleId, screens, registryId, onChoose, onBuildForStep, onSelectStep, onStepRemoved, close }: InspectorProps & { journey: Flow; at: number; close: ReactNode }) {
  const { flows, saveFlows, activeProject } = useComposer();
  const index = Math.min(at, journey.steps.length - 1);
  const step = journey.steps[index];
  const edits = useJourneyEdits(journey, onSelectStep);
  // Here, not in the step's own fields: they go with the step, and what was done is still said in the next one's.
  const question = useQuestion();
  useEffect(() => {
    question.drop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey.id, step?.id]);
  /** Whether it was saved (SW-1). Not saved, a notice says why, and the field says so beside what was typed in it. */
  const saveStep = async (patch: Partial<FlowStep>): Promise<boolean> => {
    if (!step) return false;
    if (!(await saveFlows(patchStep(flows, journey.id, step.id, patch))).saved) return false;
    // V6b: a step whose screen is chosen again no longer shows a suggestion.
    if (patch.surfaceId !== undefined) unmarkSuggested(activeProject?.id, journey.id, step.id);
    return true;
  };
  return (
    <>
      {step ? (
        <StepFields
          key={`${journey.id}/${step.id}`}
          journey={journey}
          step={step}
          number={index + 1}
          titleId={titleId}
          screens={screens}
          registryId={registryId}
          onSave={saveStep}
          onChoose={onChoose}
          onBuildForStep={onBuildForStep}
          onMove={(delta) => edits.move(index, delta)}
          onMoveTo={(to) => edits.moveTo(index, to)}
          onRemove={async (byKey) => {
            if ((await edits.remove(index)) === null) return "The removal wasn’t saved. The step is where it was.";
            onStepRemoved(byKey);
            return `Step ${index + 1} is removed.${step.surfaceId ? " Its screen is still in the list." : ""}`;
          }}
          question={question}
          close={close}
        />
      ) : (
        <div className="bw-panel__head">
          <h2 className="bw-h" id={titleId} tabIndex={-1}>
            Journey
          </h2>
          {close}
        </div>
      )}
      {!step && <Answered q={question} />}
      <JourneyName key={journey.id} journey={journey} />
    </>
  );
}

function StepFields({
  journey,
  step,
  number,
  titleId,
  screens,
  registryId,
  onSave,
  onChoose,
  onBuildForStep,
  onMove,
  onMoveTo,
  onRemove,
  question,
  close,
}: {
  journey: Flow;
  step: FlowStep;
  number: number;
  titleId: string;
  screens: Screens;
  registryId: string | undefined;
  onSave: (patch: Partial<FlowStep>) => Promise<boolean>;
  onChoose: (s: Selection) => void;
  onBuildForStep?: (flowId: string, stepId: string, sentence: string) => void;
  onMove: (delta: -1 | 1) => Promise<boolean>;
  onMoveTo: (to: number) => Promise<boolean>;
  onRemove: (byKey: boolean) => Promise<string>;
  question: Question;
  close: ReactNode;
}) {
  const { flows } = useComposer();
  const screen = step.surfaceId ? screens.byId.get(step.surfaceId) ?? null : null;
  const state = stepState(step, new Set(screens.byId.keys()), (id) => !(screens.byId.get(id)?.drawn.ok ?? false));
  // The screen's picture is too small for its corner tag, so its card says it in words, as Build's list does.
  const wire = screen ? drawnAs(screen.drawn, registryId) : null;
  const [title, setTitle] = useState(titleShown(step, screen?.name ?? null));
  const [sentence, setSentence] = useState(step.description ?? "");
  const [picking, setPicking] = useState(false);
  const chooseButton = useRef<HTMLButtonElement>(null);
  // SW-1: what was typed and not saved stays in its field, which says so, until it is saved or is what it was.
  const [unsaved, setUnsaved] = useState({ title: false, sentence: false });
  const commitTitle = async () => {
    const next = title.trim() || screen?.name || step.title;
    const saved = next === step.title || (await onSave({ title: next }));
    setUnsaved((u) => ({ ...u, title: !saved }));
  };
  const commitSentence = async () => {
    const next = sentence.trim().slice(0, 240);
    const saved = next === (step.description ?? "") || (await onSave({ description: next || undefined }));
    setUnsaved((u) => ({ ...u, sentence: !saved }));
  };
  const uses = screen ? usedIn(flows, screen.id) : [];
  const stepSentence = step.description?.trim() || step.title;
  const moves = screen?.drawn.ok ? movesOnRows(screen.drawn.emitted.messages, step.advanceOn, screen.wireframed) : null;
  const source = useContext(StepSource)(step.id, screen);
  return (
    <>
      <div className="bw-panel__head">
        <h2 className="bw-h" id={titleId} tabIndex={-1}>
          Step {number}
        </h2>
        {close}
      </div>
      <p className="bw-dim" data-testid="bw-step-where">
        {screen ? `${screen.name} · ` : ""}in “{journey.name}”
      </p>
      <label className="bw-field">
        <span className="bw-label">Title{unsaved.title && NOT_SAVED}</span>
        <input
          className="bw-input"
          value={title}
          placeholder={screen ? "Same as its screen" : "What this step is called"}
          aria-invalid={unsaved.title || undefined}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void commitTitle()}
          onKeyDown={(e) => {
            if (e.key === "Enter") void commitTitle();
          }}
          data-testid="bw-step-title"
        />
      </label>
      <label className="bw-field">
        <span className="bw-label">What happens here{unsaved.sentence && NOT_SAVED}</span>
        <textarea className="bw-input bw-input--area" rows={3} maxLength={240} value={sentence} placeholder="One sentence: what this step is for" aria-invalid={unsaved.sentence || undefined} onChange={(e) => setSentence(e.target.value)} onBlur={() => void commitSentence()} data-testid="bw-step-sentence" />
      </label>

      <section className="bw-field-group" aria-labelledby={`${titleId}-screen`}>
        <h3 className="bw-label" id={`${titleId}-screen`}>
          Screen
        </h3>
        <div className="bw-step-screen" data-testid="bw-step-screen" data-state={state}>
          {state === "waiting" && <p className="bw-state">Waiting for its screen</p>}
          {state === "removed" && <p className="bw-state bw-state--warn">Its screen was removed</p>}
          {screen && (
            <button type="button" className="bw-screen-card" onClick={() => onChoose({ kind: screen.reference ? "example" : "screen", id: screen.id })} aria-label={`Open the screen “${screen.name}”${wire ? `, ${wire.toLowerCase()}` : ""}`}>
              <span className="bw-screen-card__thumb">
                <LazyThumb drawn={screen.drawn} registryId={registryId} />
              </span>
              <span className="bw-screen-card__text">
                <span className="bw-item__name">{screen.name}</span>
                <span className="bw-item__meta">
                  {source ?? (screen.reference ? "Example" : "Kept")} · used in {useCount(uses)} journey{useCount(uses) === 1 ? "" : "s"}
                </span>
                {wire && <span className="bw-item__meta">{wire}</span>}
              </span>
            </button>
          )}
          {state === "refused" && screen && <p className="bw-warn">{refusalWords(screen.drawn, "the design system")}</p>}
        </div>
        <div className="bw-actions">
          {state === "waiting" && onBuildForStep && (
            <button type="button" className="sh-btn sh-btn--primary" onClick={() => onBuildForStep(journey.id, step.id, stepSentence)} data-testid="bw-build-this">
              Draft this screen…
            </button>
          )}
          <button ref={chooseButton} type="button" className="sh-btn" onClick={() => setPicking(true)} data-testid="bw-choose-screen">
            {state === "waiting" ? "Choose a screen…" : "Choose another screen…"}
          </button>
          {state === "removed" && (
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => void onSave({ surfaceId: "" })} data-testid="bw-wait-new">
              Wait for a new one
            </button>
          )}
        </div>
      </section>

      <MovesOnField step={step} number={number} total={journey.steps.length} moves={moves} titleId={titleId} onSave={onSave} />

      <StepPosition question={question} id={step.id} number={number} total={journey.steps.length} name={title.trim() || screen?.name || step.title} hasScreen={screen !== null} titleId={titleId} onMove={onMove} onMoveTo={onMoveTo} onRemove={onRemove} />

      <Technical>
        <dl className="bw-dl">
          <dt>Step id</dt>
          <dd>
            <code>{step.id}</code>
          </dd>
          <dt>Journey id</dt>
          <dd>
            <code>{journey.id}</code>
          </dd>
          {step.surfaceId && (
            <>
              <dt>Screen id</dt>
              <dd>
                <code>{step.surfaceId}</code>
              </dd>
            </>
          )}
          {moves && moves.rows.length + moves.stale.length > 0 && (
            <>
              <dt>Actions</dt>
              <dd data-testid="bw-step-actions">
                <ul className="bw-plain">
                  {moves.rows.map((r) => (
                    <li key={r.name}>
                      <code>{r.name}</code> · {quoted(r.words)}
                    </li>
                  ))}
                  {moves.stale.map((name) => (
                    <li key={name}>
                      <code>{name}</code> · no longer sent
                    </li>
                  ))}
                </ul>
              </dd>
            </>
          )}
          {step.terminal && (
            <>
              <dt>End</dt>
              <dd data-testid="bw-terminal">Ends the walkthrough when it moves on (set elsewhere)</dd>
            </>
          )}
          {state === "refused" && screen && !screen.drawn.ok && (
            <>
              <dt>Rule</dt>
              <dd>{screen.drawn.reason}</dd>
            </>
          )}
        </dl>
      </Technical>

      {picking && (
        <ScreenPicker
          title={`Choose a screen for step ${number}`}
          screens={screens}
          registryId={registryId}
          currentId={step.surfaceId}
          onPick={(id) => {
            setPicking(false);
            void onSave({ surfaceId: id });
            focusLater(() => chooseButton.current, { frames: 1 });
          }}
          onCancel={() => {
            setPicking(false);
            focusLater(() => chooseButton.current, { frames: 1 });
          }}
        />
      )}
    </>
  );
}

/**
 * V5-2, V6e: where the step is in its journey (V6.0 section 10, criterion 21). Its number, Move to step N (one move to
 * any position), and Earlier and Later. Every move keeps focus on the control used and the selection on the step, and
 * the status below says where it went; at either end Earlier or Later says it cannot move further and keeps focus
 * (aria-disabled, not disabled). No keyboard shortcut: Alt+arrow is the browser's. Removing asks once, in place.
 */
function StepPosition({
  question,
  id,
  number,
  total,
  name,
  hasScreen,
  titleId,
  onMove,
  onMoveTo,
  onRemove,
}: {
  question: Question;
  /** The step: a question is about it, wherever it is moved. */
  id: string;
  number: number;
  total: number;
  name: string;
  hasScreen: boolean;
  titleId: string;
  onMove: (delta: -1 | 1) => Promise<boolean>;
  onMoveTo: (to: number) => Promise<boolean>;
  onRemove: (byKey: boolean) => Promise<string>;
}) {
  const [said, setSaid] = useState("");
  const say = (words: string) => setSaid(words);
  const step = async (delta: -1 | 1) => say((await onMove(delta)) ? movedWords(number - 1 + delta, total) : "The move wasn’t saved. The step is where it was.");
  const first = number === 1;
  const last = number === total;
  return (
    <section className="bw-field-group bw-position" aria-labelledby={`${titleId}-position`} data-testid="bw-step-position-section">
      <h3 className="bw-label" id={`${titleId}-position`}>
        Position
      </h3>
      <p className="bw-position__where" data-testid="bw-step-position-where">
        Step {number} of {total}
      </p>
      {total > 1 && (
        <>
          <MoveTo at={number - 1} total={total} onMoveTo={onMoveTo} say={say} testIds={{ field: "bw-step-position", move: "bw-step-move", error: "bw-step-position-error" }} />
          <div className="bw-actions">
            <button type="button" className="sh-btn" aria-disabled={first || undefined} onClick={() => !first && void step(-1)} data-testid="bw-step-earlier">
              Move earlier
            </button>
            <button type="button" className="sh-btn" aria-disabled={last || undefined} onClick={() => !last && void step(1)} data-testid="bw-step-later">
              Move later
            </button>
          </div>
        </>
      )}
      <p className="bw-position__said" role="status" data-testid="bw-step-position-status">
        {said}
      </p>
      {question.asked === id ? (
        <Ask
          q={question}
          title={`Remove step ${number}, “${name}”?`}
          act={{ label: "Remove step", run: onRemove, doing: `Removing step ${number}…`, focusElsewhere: true, className: "sh-btn sh-btn--danger", testId: "bw-step-remove-confirm" }}
          keep={{ label: "Keep it", className: "sh-btn", testId: "bw-step-remove-cancel" }}
          className="bw-confirm"
          wordsTestId="bw-step-remove-question"
        >
          {hasScreen ? "Its screen stays in the list." : "Its title and sentence go with it."}
        </Ask>
      ) : (
        <button type="button" className="sh-btn sh-btn--quiet bw-remove-step cf-asks" {...question.asks(id, "instead")} data-testid="bw-step-remove">
          Remove step…
        </button>
      )}
      <Answered q={question} />
    </section>
  );
}

/**
 * SW-1: in the label of a field whose text was typed and not saved; the notice has said why. In the label, so that nothing
 * below moves as the field is left, under the very press that leaves it.
 */
const NOT_SAVED = (
  <span className="bw-not-saved" data-testid="bw-not-saved">
    {" "}
    · not saved
  </span>
);

function JourneyName({ journey }: { journey: Flow }) {
  const { flows, saveFlows } = useComposer();
  const [name, setName] = useState(journey.name);
  const [taken, setTaken] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const commit = async () => {
    const next = name.trim();
    if (!next || next === journey.name) {
      setName(journey.name);
      setTaken(false);
      setUnsaved(false);
      return;
    }
    if (journeyNameTaken(next, flows, journey.id)) {
      setTaken(true);
      return;
    }
    setTaken(false);
    setUnsaved(!(await saveFlows(flows.map((f) => (f.id === journey.id ? { ...f, name: next } : f)))).saved);
  };
  return (
    <section className="bw-field-group bw-field-group--journey" aria-label="Journey">
      <label className="bw-field">
        <span className="bw-label">Journey name{unsaved && !taken && NOT_SAVED}</span>
        <input
          className="bw-input"
          value={name}
          aria-invalid={taken || unsaved || undefined}
          aria-describedby={taken ? "bw-journey-name-error" : undefined}
          onChange={(e) => {
            setName(e.target.value);
            if (taken) setTaken(false);
          }}
          onBlur={() => void commit()}
          onKeyDown={(e) => {
            if (e.key === "Enter") void commit();
            if (e.key === "Escape" && name !== journey.name) {
              e.preventDefault();
              setName(journey.name);
              setTaken(false);
              setUnsaved(false);
            }
          }}
          data-testid="bw-journey-name"
        />
      </label>
      {taken && (
        <p className="bw-error" id="bw-journey-name-error" role="alert" data-testid="bw-journey-name-error">
          Another journey has this name.
        </p>
      )}
    </section>
  );
}
