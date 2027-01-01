"use client";

/**
 * V6b: New… (docs/repositioning/d1-publication/v6/V6.0.md, section 3.4; criteria 4 and 29). Build's list opens it.
 *
 * - **A screen / A journey**, as radios; the request box under them, with the model and Options.
 * - **A model that is sent words** (H3): what it is sent, and where, stands between the box and the button, in both
 *   kinds. On the pilot, what is kept stands under the button: both above it, the button left a 390 px phone's view
 *   on a first run. Both describe the box, where Enter presses the button, so both are said before it is reached.
 * - **With a model,** Build makes a draft and closes the dialog. **With no model,** Build opens the closest example as an
 *   example, or, when none is close, says so here and opens nothing (section 4). The no-model sentence says which.
 * - The design system's **examples** are below the box, and a journey's **outlines** below the journey's box. Choosing one
 *   opens it and closes the dialog.
 * - The dialog is modal, named by its heading, contains focus, and returns focus to New… on Escape or Cancel. Whatever was
 *   typed and not built stays for the session (session.ts).
 * - The first-run guided build (V4.1's A2) starts inside it; the empty-press message (A3) is under Build.
 */
import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { intentLabel } from "@dspack-studio/composer-core";
import { composerCopy, ollamaSaved, pilotKeeps } from "../../../app/disclosure";
import { hostedLabel, useHostedAccess } from "../../../app/hosted-access";
import { useComposer } from "../../../app/state";
import { providerCopy } from "../../../app/views/build-view";
import { useModalSheet } from "../../workspace/frame";
import type { JourneyStarter } from "../build-starters";
import { LazyThumb } from "./canvas";
import type { Screen } from "./screens";
import { focusLater } from "../focus-later";

export type NewKind = "screen" | "journey";

/** A model, named for a designer: the replay is said to be one, never "scripted". */
export function modelLabel(ref: string): string {
  if (ref === "scripted") return "Example replay";
  if (ref === "hosted-ai") return `${hostedLabel()} (hosted)`;
  if (ref.startsWith("ollama:")) return `Local: ${ref.slice("ollama:".length)}`;
  if (ref.startsWith("openai:")) return `Local: ${ref.slice("openai:".length)}`;
  return ref;
}

export interface NewDialogProps {
  kind: NewKind;
  onKind: (kind: NewKind) => void;
  request: string;
  onRequest: (text: string) => void;
  goal: string;
  onGoal: (text: string) => void;
  /** The design system's name, as the project knows it. */
  system: string;
  /** Whether Build makes drafts (a model is connected, or the blocks beta), or opens the closest example. */
  makesDrafts: boolean;
  busy: boolean;
  planBusy: boolean;
  /** Build was pressed with nothing typed (A3). */
  emptyPress: boolean;
  /** With no model, the request no example is close to: said here, and nothing opens. */
  noneClose: string | null;
  intent: string;
  onIntent: (intent: string) => void;
  intoStep: string;
  onIntoStep: (key: string) => void;
  examples: Screen[];
  /** Each example's line under its name: what it is for. */
  subtitle: (screen: Screen) => string;
  registryId: string | undefined;
  journeys: JourneyStarter[];
  onRun: () => void;
  onOutline: () => void;
  onOpenExample: (id: string) => void;
  onJourney: (journey: JourneyStarter) => void;
  onEmptyJourney: () => void;
  onClose: () => void;
  onSettings: () => void;
  /** The guided first build's card, on its first step. */
  tour: ReactNode;
}

export function NewDialog(props: NewDialogProps) {
  const { kind, onKind, request, onRequest, goal, onGoal, system, makesDrafts, busy, planBusy, emptyPress, noneClose } = props;
  const { contract, flows, activeModel, setActiveModel, selectableModels, mode, buildModels, agentUp, configuredProviders } = useComposer();
  const ids = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const goalRef = useRef<HTMLTextAreaElement>(null);
  const optionsRef = useRef<HTMLDetailsElement>(null);
  useModalSheet(true, "new", () => dialog.current, "bw-modal__scrim");

  // The request box takes focus when the dialog opens and when the kind is chosen by pressing it.
  const focusBox = (which: NewKind) => focusLater(() => (which === "journey" ? goalRef : promptRef).current, { frames: 1 });
  useEffect(() => {
    focusBox(kind);
    // Once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      props.onClose();
    }
  };
  const onKindKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next: NewKind = e.key === "Home" ? "screen" : e.key === "End" ? "journey" : kind === "screen" ? "journey" : "screen";
    onKind(next);
    focusLater(() => document.querySelector<HTMLElement>(`[data-testid="build-kind-${next === "screen" ? "screen" : "flow"}"]`), { frames: 1 });
  };
  const choose = (next: NewKind) => {
    onKind(next);
    focusBox(next);
  };

  const intents = ((contract?.intents ?? []) as Array<{ id: string }>).map((i) => i.id);
  const purpose = (id: string) => intentLabel((contract ?? {}) as Record<string, unknown>, id);
  const title = kind === "screen" ? "New screen" : "New journey";

  const hosted = useHostedAccess();
  // Every model but the example replay is sent the designer's words (H3).
  const sendsWords = activeModel !== "" && activeModel !== "scripted";
  const pilotsWords = activeModel === "hosted-ai" && !!hosted;
  const described = sendsWords ? `${ids}-sends${pilotsWords ? ` ${ids}-kept` : ""}` : undefined;
  const sends = sendsWords && (
    <p className="bw-new__sends" id={`${ids}-sends`} data-testid="new-sends">
      {composerCopy(activeModel, ollamaSaved(configuredProviders), providerCopy(activeModel))}
    </p>
  );
  const keeps = pilotsWords && (
    <p className="bw-new__kept" id={`${ids}-kept`} data-testid="pilot-kept">
      {pilotKeeps(mode === "agent")}
    </p>
  );

  const options = (
    <details className="bw-options" ref={optionsRef} data-testid="build-options-wrap">
      <summary className="bw-options__summary" data-testid="build-settings">
        Options
      </summary>
      <div className="bw-options__body" data-testid="build-options">
        <label className="bw-field">
          <span className="bw-label">Purpose</span>
          <select className="bw-input" value={props.intent} onChange={(e) => props.onIntent(e.target.value)} data-testid="build-intent" aria-label="Purpose (overrides the one worked out from your request)">
            <option value="">Work it out from my request</option>
            {intents.map((id) => (
              <option key={id} value={id}>
                {purpose(id)}
              </option>
            ))}
          </select>
          <span className="bw-hint">The design system’s rules for this kind of screen. Usually worked out for you.</span>
        </label>
        {makesDrafts && flows.length > 0 && (
          <label className="bw-field">
            <span className="bw-label">Put it into</span>
            <select className="bw-input" value={props.intoStep} onChange={(e) => props.onIntoStep(e.target.value)} data-testid="build-flow-step" aria-label="Put the draft into a journey step">
              <option value="">No journey</option>
              {flows.flatMap((f) =>
                f.steps.map((s) => (
                  <option key={`${f.id}/${s.id}`} value={`${f.id}/${s.id}`}>
                    {f.name}: {s.title}
                  </option>
                )),
              )}
            </select>
            <span className="bw-hint">Keeping the draft also puts it into that step. You can change this on the draft.</span>
          </label>
        )}
        {!sendsWords && (
          <p className="bw-hint" data-testid="build-privacy">
            <strong>{modelLabel(activeModel)}.</strong> {activeModel === "scripted" ? "No model is called, and nothing leaves this machine." : composerCopy(activeModel, ollamaSaved(configuredProviders), providerCopy(activeModel))}
          </p>
        )}
        {mode !== "agent" && (
          <p className="bw-hint" data-testid="build-hosted-note">
            This project runs in your browser, with nothing to install: the checks and the rendering happen here.
            {buildModels.includes("hosted-ai") ? ` ${hostedLabel()} (hosted) drafts from your words.` : ""} To build with your own component library, run the
            local agent and connect it from Projects{agentUp ? "; it is running now." : "."}
          </p>
        )}
      </div>
    </details>
  );

  const modelPicker =
    selectableModels.length > 1 ? (
      <label className="bw-model">
        <span className="bw-sr">Model</span>
        <select className="bw-input bw-input--quiet" value={activeModel} onChange={(e) => setActiveModel(e.target.value)} data-testid="build-model" aria-label="Model">
          {selectableModels.map((m) => (
            <option key={m} value={m}>
              {modelLabel(m)}
            </option>
          ))}
        </select>
      </label>
    ) : null;

  // W2: with a model there and Example replay chosen, say that, and that the model menu above undoes it.
  const replayChosen = activeModel === "scripted" && selectableModels.some((m) => m !== "scripted");
  const noModel = !makesDrafts ? (
    replayChosen ? (
      <p className="bw-hint bw-new__nomodel" data-testid="availability-build">
        Example replay is chosen, so Build opens {system}’s closest example instead of making a screen from your words. Choose a model above to draft from them.
      </p>
    ) : (
      <p className="bw-hint bw-new__nomodel" data-testid="availability-build">
        No model is connected, so Build opens {system}’s closest example instead of making a screen from your words.{" "}
        {hosted?.available === false && <span data-testid="hosted-access">{hosted.message} </span>}
        <button type="button" className="bw-link" onClick={props.onSettings} data-testid="availability-settings">
          {agentUp ? "Choose a local model in Settings" : "Connect a local model in Settings"}
        </button>
      </p>
    )
  ) : null;

  const body = (
    <div className="bw-modal">
      <div className="bw-modal__scrim" aria-hidden="true" onClick={props.onClose} />
      <div ref={dialog} className="bw-modal__dialog" role="dialog" aria-modal="true" aria-labelledby={`${ids}-title`} data-testid="build-new-dialog" data-kind={kind} onKeyDown={onKey} tabIndex={-1}>
        <div className="bw-modal__head">
          <h2 className="bw-modal__title" id={`${ids}-title`}>
            {title}
          </h2>
          <button type="button" className="bw-tool" onClick={props.onClose} data-testid="build-new-cancel">
            Cancel
          </button>
        </div>
        {props.tour}
        <div className="bw-kind" role="radiogroup" aria-label="What to make" onKeyDown={onKindKey}>
          <button type="button" role="radio" aria-checked={kind === "screen"} tabIndex={kind === "screen" ? 0 : -1} onClick={() => choose("screen")} data-testid="build-kind-screen">
            A screen
          </button>
          <button type="button" role="radio" aria-checked={kind === "journey"} tabIndex={kind === "journey" ? 0 : -1} onClick={() => choose("journey")} data-testid="build-kind-flow">
            A journey
          </button>
        </div>
        {kind === "screen" ? (
          <>
            <div className="bw-compose">
              <textarea
                ref={promptRef}
                className="bw-prompt"
                rows={3}
                value={request}
                onChange={(e) => onRequest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    props.onRun();
                  }
                }}
                placeholder="Say what the screen is for, in your own words"
                aria-label="Describe the screen"
                aria-describedby={described}
                data-testid="build-prompt"
              />
              {sends}
              <div className="bw-compose__bar">
                {modelPicker}
                <span className="bw-spacer" />
                <button
                  type="button"
                  className="sh-btn sh-btn--primary"
                  aria-disabled={busy || !request.trim() || undefined}
                  aria-describedby={busy ? `${ids}-busy ${ids}-empty` : `${ids}-empty`}
                  onClick={props.onRun}
                  data-testid="build-run"
                >
                  {busy ? "Drafting…" : makesDrafts ? "Draft it" : "Open the closest example"}
                </button>
              </div>
              {/* W1: while a draft is being made, Draft it waits for it, and says so. */}
              {busy && (
                <p className="bw-new__note" id={`${ids}-busy`} data-testid="build-busy-note">
                  A draft is being made. This one can be drafted when it is done; your words stay here.
                </p>
              )}
              <p className="bw-new__note" id={`${ids}-empty`} role="status" data-testid="build-empty-note">
                {emptyPress ? "Say what the screen is for first, or start from an example below." : ""}
              </p>
              {noneClose !== null && (
                <p className="bw-new__note bw-new__note--none" role="alert" data-testid="build-none-close">
                  No {system} example is close to “{noneClose}”. Browse the examples, or connect a model.
                </p>
              )}
              {noModel}
              {keeps}
              {options}
            </div>
            {props.examples.length > 0 && (
              <section className="bw-new__section" aria-labelledby={`${ids}-ex`}>
                <h3 className="bw-new__h" id={`${ids}-ex`}>
                  Examples
                </h3>
                <ul className="bw-gallery bw-gallery--small" data-testid="bw-new-examples">
                  {props.examples.map((s) => (
                    <li key={s.id} className="bw-gcard">
                      <LazyThumb drawn={s.drawn} registryId={props.registryId} tag margin={80} />
                      <span className="bw-gcard__body">
                        <button type="button" className="bw-gcard__go" onClick={() => props.onOpenExample(s.id)} aria-label={`Open the example ${s.name}`} data-testid={`bw-new-example-${s.id}`}>
                          {s.name}
                        </button>
                        <span className="bw-gcard__meta">{props.subtitle(s)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : (
          <>
            <div className="bw-compose">
              <textarea ref={goalRef} className="bw-prompt" rows={3} value={goal} onChange={(e) => onGoal(e.target.value)} placeholder="Compare the plans, sign up, then book a call" aria-label="Describe the journey, step by step" aria-describedby={described} data-testid="build-flow-goal" />
              {sends}
              <div className="bw-compose__bar">
                {modelPicker}
                <span className="bw-spacer" />
                <button type="button" className="sh-btn sh-btn--primary" disabled={planBusy || !goal.trim()} onClick={props.onOutline} data-testid="flow-plan-run">
                  {planBusy ? "Outlining…" : "Outline the journey"}
                </button>
              </div>
              <p className="bw-hint">
                You edit the outline before anything is made.{" "}
                {makesDrafts ? "Then each step is drafted, one at a time." : `With no model, each step is given the ${system} example closest to it, or waits.`}
              </p>
              {keeps}
            </div>
            {props.journeys.length > 0 && (
              <section className="bw-new__section" aria-labelledby={`${ids}-jr`}>
                <h3 className="bw-new__h" id={`${ids}-jr`}>
                  Outlines written for {system}
                </h3>
                <ul className="bw-gallery bw-gallery--journeys">
                  {props.journeys.map((j) => (
                    <li key={j.id} className="bw-gcard bw-gcard--journey">
                      <span className="bw-gcard__body">
                        <button type="button" className="bw-gcard__go" onClick={() => props.onJourney(j)} aria-label={`Outline the journey: ${j.name}`} data-testid={`journey-${j.id}`}>
                          {j.name}
                        </button>
                        <span className="bw-gcard__meta">{j.summary}</span>
                        <ol className="bw-trail" aria-label="Steps">
                          {j.steps.map((s) => (
                            <li key={s.title}>{s.title}</li>
                          ))}
                        </ol>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="bw-hint">
              <button type="button" className="bw-link" onClick={props.onEmptyJourney} data-testid="bw-new-empty">
                Start an empty journey
              </button>{" "}
              and add its steps one at a time.
            </p>
          </>
        )}
      </div>
    </div>
  );
  return typeof document === "undefined" ? body : createPortal(body, document.body);
}
