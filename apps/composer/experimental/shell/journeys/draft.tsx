"use client";

/**
 * V6b: a draft on an artboard (docs/repositioning/d1-publication/v6/V6.0.md, sections 3.2 and 3.3; criteria 1 to 3, 25
 * and 29). A draft is a screen a model made for the designer's request and nobody kept yet. It lives in memory, as
 * results always have (unkept.ts), and is lost when the designer leaves the project.
 *
 * - The stage shows it on the same artboard as a kept screen, with a pill that says it is a draft, a caption with the
 *   words it was made from, and one line about its checks. Under it is the one bar that decides it: **Try again**,
 *   **Discard** and **Keep screen**, in that order. The bar sticks to the bottom of the stage on a short screen and
 *   never covers the artboard's end or a control that has focus (criterion 25).
 * - A draft that did not pass offers no Keep. It is drawn only when the existing safe path draws it (`drawScreen`, the
 *   emit every surface goes through): where the gates refused it, nothing is drawn and the stage says so (criterion 3).
 * - A request the provider could not draft is **Not drafted**: the request is kept, with Try again (criterion 29).
 * - The Inspector leads with why a draft cannot be kept, in plain words; the gates and their codes are under Technical
 *   details only. A keepable draft is kept under the name and into the step chosen there.
 *
 * Nothing here decides governance: Keep goes through `acceptBuildTurn`, which keeps only a passing draft.
 */
import { buildFailure, intentLabel, type BuildFailure } from "@dspack-studio/composer-core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useComposer, type BuildTurn } from "../../../app/state";
import { Artboard } from "./artboard";
import { drawScreen } from "./canvas";
import { TechnicalDetails } from "../../../app/views/build-view";
import { modelLabel } from "./new-dialog";
import { settled } from "./unkept";

export type DraftState = "drafting" | "passed" | "refused" | "unavailable";

/** Where a draft is: still being made, passed, made and refused, or not made at all. */
export function draftState(turn: BuildTurn): DraftState {
  if (!settled(turn)) return "drafting";
  if (turn.kind === "vocab-gap" || !turn.progress.surface) return "unavailable";
  return turn.progress.outcome === "passed" ? "passed" : "refused";
}

/** What the pill and the toolbar say about a draft. */
export function draftMeta(turn: BuildTurn): string {
  const state = draftState(turn);
  return state === "drafting" ? "Drafting…" : state === "passed" ? "Draft · not kept" : state === "refused" ? "Draft · did not pass" : "Request kept";
}

/** Why a draft can't be kept, in a designer's words: never a gate's code. */
export function whyNotKept(turn: BuildTurn, failure: BuildFailure | null, system: string): string {
  if (turn.kind === "vocab-gap") return `What you asked for needs a component ${system} does not have, so nothing was drafted.`;
  if (!failure) return turn.progress.surface ? "" : "Nothing was drafted.";
  switch (failure.kind) {
    case "adapter":
      return `The model could not make a screen this time, so nothing was drafted. Your request is kept: try again.`;
    case "emit-refusal":
    case "emit-gate":
      return `It uses ${system}’s components in a way its rules don’t allow, so it can’t be drawn or kept.`;
    case "repair-exhausted":
      return `It still breaks ${system}’s rules for this kind of screen after several tries, so it can’t be kept.`;
    case "lint":
      return `It breaks ${system}’s rules for this kind of screen, so it can’t be kept.`;
    case "invariant":
      return `The block it started from was not valid, so nothing usable was made.`;
    default:
      return `It stopped at one of ${system}’s checks, so it can’t be kept.`;
  }
}

export interface DraftStageProps {
  turn: BuildTurn;
  /** The draft's name: the one Keep will keep it under. */
  name: string;
  system: string;
  registryId: string | undefined;
  keepable: boolean;
  /** Which try at its first draft this is (2 and on), or null for the first. */
  attempt: number | null;
  /** A Try again of this draft is running: this draft stays shown until the new one is settled. */
  retrying: boolean;
  /** A Try again that made nothing to add, or could not run: said beside the bar. */
  tryFailed: string | null;
  /** A try of this draft that is ready and not shown (V6 close, A3 and A4): said beside the bar, with Show. */
  ready: { fresh: number; n: number; replaces: boolean } | null;
  onShowReady: (fresh: number) => void;
  keeping: boolean;
  onTryAgain: () => void;
  onDiscard: () => void;
  onKeep: () => void;
}

export function DraftStage(props: DraftStageProps) {
  const { turn, name, system, registryId, keepable, retrying, tryFailed, keeping } = props;
  const { contract, profile } = useComposer();
  const state = draftState(turn);
  // The safe path every surface is drawn by: a surface the gates refuse to emit is not drawn.
  const drawn = state === "passed" || state === "refused" ? drawScreen(contract, profile, `build-${turn.id}`, turn.progress.surface) : null;
  const outcome = state === "passed" ? "Passed every check" : state === "refused" ? `Did not pass ${system}’s checks` : null;
  // The bar's height, for the toast to sit above it (notices.tsx) and for the artboard's end and a focused control to
  // stay clear of it (criterion 25). Cleared when the draft leaves the stage.
  const keepRef = useRef<HTMLDivElement>(null);
  const hasBar = state !== "drafting";
  useEffect(() => {
    const el = keepRef.current;
    const root = document.documentElement;
    if (!el) return;
    const set = () => root.style.setProperty("--v6-keep-bar", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    set();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--v6-keep-bar");
    };
  }, [hasBar]);

  let board: ReactNode;
  if (state === "drafting") {
    board = (
      <div className="bw-artboard bw-artboard--state" data-testid="bw-draft-drafting" role="status">
        <p className="bw-artboard__lead">Drafting…</p>
        <p>Composer is working out what the screen is for, making it from {system}’s components and checking it.</p>
      </div>
    );
  } else if (state === "unavailable") {
    board = (
      <div className="bw-artboard bw-artboard--state" data-testid="bw-draft-unavailable">
        <p className="bw-artboard__lead">Not drafted</p>
        <p>{whyNotKept(turn, buildFailure(turn.progress, { calls: turn.calls ?? [] }), system)}</p>
        <p className="bw-draft__asked">
          You asked for <q>{turn.prompt}</q>
        </p>
      </div>
    );
  } else if (drawn?.ok) {
    // Operable, as Build's results always were: a draft's fields and buttons take focus and can be tried (their actions do
    // nothing), and it stays in the accessibility tree while the person decides whether to keep it. A kept screen in Edit
    // is the one that is read, not operated (V5).
    board = <Artboard drawn={drawn} registryId={registryId} name={name} system={system} operable onAction={() => undefined} testId={`build-canvas-${turn.id}`} />;
  } else {
    board = (
      <div className="bw-artboard bw-artboard--state" data-testid="bw-draft-refused">
        <p className="bw-artboard__lead">Not drawn</p>
        <p>{system}’s checks stopped this draft before it could be drawn, so nothing is drawn. The Inspector says why.</p>
      </div>
    );
  }

  const barText =
    state === "drafting"
      ? null
      : keepable
        ? "Keep it? It joins the project’s screens. Discard removes it; nothing else changes."
        : state === "passed"
          ? "This screen is already one of the project’s."
          : state === "refused"
            ? "It did not pass, so it can’t be kept."
            : "Nothing was drafted.";

  return (
    <article className="bw-draft" data-testid={`build-turn-${turn.id}`} tabIndex={-1} aria-label={`Draft: ${name}${props.attempt ? `, try ${props.attempt}` : ""}`} data-state={state}>
      <div className="bw-draft__head">
        <span className={`bw-pill bw-pill--${state}`} data-testid="bw-draft-pill">
          {draftMeta(turn)}
        </span>
        <p className="bw-draft__caption" data-testid="bw-draft-caption">
          {turn.refinement ? "You asked to change it: " : "You asked for "}“{turn.prompt}”
        </p>
        {/* A scripted draft is a replay of something the design system already has, never made for the request. */}
        {turn.modelRef === "scripted" && (
          <p className="bw-draft__replay" data-testid="bw-draft-replay">
            {turn.refinement ? "Example replay: your change was not applied." : "Example replay: not generated from your request."}
          </p>
        )}
        {outcome && (
          <p className={`bw-draft__outcome bw-draft__outcome--${state}`} data-testid="bw-draft-outcome">
            {outcome}
          </p>
        )}
      </div>
      {board}
      {state !== "drafting" && (
        <div ref={keepRef} className="bw-keep" data-testid="bw-keep">
          {tryFailed && (
            <p className="bw-keep__failed" role="alert" data-testid="bw-try-failed">
              {tryFailed}
            </p>
          )}
          <div className="bw-keep-bar" role="group" aria-label="This draft" data-testid="bw-keep-bar">
            {/* A try that is ready and not shown takes the bar's sentence (V6 close, A3 and A4): said once in the live
                region, and seen here, where a designer on a phone with the list closed sees it too, in room the bar
                already has. */}
            {props.ready ? (
              <p className="bw-keep-bar__text bw-keep-bar__ready" data-testid="bw-try-ready">
                {props.ready.replaces ? `Try ${props.ready.n} is ready. It takes this draft’s place when you move on.` : `Try ${props.ready.n} is ready, under Drafts.`}{" "}
                <button type="button" className="bw-link" onClick={() => props.onShowReady(props.ready!.fresh)} data-testid="bw-try-ready-show">
                  Show try {props.ready.n}
                </button>
              </p>
            ) : (
              barText && <p className="bw-keep-bar__text">{barText}</p>
            )}
            <span className="bw-spacer" />
            {/* With nothing to keep, Try again is the way forward (V6.0 section 3.3). */}
            <button type="button" className={keepable ? "sh-btn sh-btn--quiet" : "sh-btn sh-btn--primary"} aria-disabled={retrying || undefined} onClick={() => !retrying && props.onTryAgain()} data-testid="bw-try-again">
              {retrying ? "Trying again…" : "Try again"}
            </button>
            <button type="button" className="sh-btn sh-btn--quiet" onClick={props.onDiscard} data-testid="bw-draft-discard">
              Discard
            </button>
            {keepable && (
              <button type="button" className="sh-btn sh-btn--primary" aria-disabled={keeping || retrying || undefined} onClick={() => !keeping && !retrying && props.onKeep()} data-testid={`build-accept-${turn.id}`}>
                {keeping ? "Keeping…" : "Keep screen"}
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

/* ------------------------------------------------ Inspector ------------------------------------------------ */

export interface DraftInspectorProps {
  turn: BuildTurn;
  titleId: string;
  close: ReactNode;
  system: string;
  keepable: boolean;
  name: string;
  onName: (name: string) => void;
  /** Where Keep puts it: "", "flowId/stepId", or "flowId/+" (a new last step). */
  into: string;
  onInto: (key: string) => void;
  /** The id Keep saves it under (empty: one is minted), under Technical details, as every keepable result offered it. */
  exampleId: string;
  onExampleId: (id: string) => void;
  /** The draft passed, so a change can be asked of it (V6a's Refine). */
  canChange: boolean;
  /** A change's draft: the name of the draft it was made from. */
  changedFrom: string | null;
  /** A draft is being made: a change waits. */
  changing: boolean;
  onChange: (instruction: string) => void;
}

/** A rule's name from its id, as the Library names rules: "rule.button-carries-text" reads "Button carries text". */
function ruleName(id: string): string {
  const words = id.replace(/^rule\./, "").replace(/[_.-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function DraftInspector(props: DraftInspectorProps) {
  const { turn, titleId, close, system, keepable } = props;
  const { contract, flows } = useComposer();
  const state = draftState(turn);
  const failure = state === "drafting" ? null : buildFailure(turn.progress, { calls: turn.calls ?? [] });
  const why = state === "refused" || state === "unavailable" ? whyNotKept(turn, failure, system) : "";
  // The rules it broke, by name, each with its owner's rationale (V6.0 criterion 3): governance's findings carry the rule's
  // id, which reads as a name once its "rule." prefix and hyphens are gone, as the Library names rules. The id itself, the
  // gate and the finding's own words stay under Technical details.
  const rules = [...new Map((failure?.reasons ?? []).filter((r) => r.gate === "S3" && r.code).map((r) => [r.code!, r.rationale])).entries()];
  const rationales = [...new Set((failure?.reasons ?? []).filter((r) => !(r.gate === "S3" && r.code)).map((r) => r.rationale).filter((r): r is string => !!r))];
  const unmet = new Set((failure?.reasons ?? []).map((r) => `${r.gate ?? ""} ${r.code || r.message}`)).size;
  const purpose = turn.intent ? intentLabel((contract ?? {}) as Record<string, unknown>, turn.intent) : "";
  const gates = ((turn.progress.attempts ?? []) as Array<{ gates?: Array<{ gate: string; status: string }> }>).at(-1)?.gates ?? [];
  return (
    <>
      <div className="bw-panel__head">
        <h2 className="bw-h" id={titleId}>
          {state === "unavailable" ? "Request" : "Draft"}
        </h2>
        {close}
      </div>
      <p className="bw-dim">Not kept · lost if you leave this project</p>
      {why && (
        <section className="bw-field-group bw-why" data-testid="bw-draft-why" aria-labelledby={`${titleId}-why`}>
          <h3 className="bw-label" id={`${titleId}-why`}>
            {state === "unavailable" ? "Why nothing was drafted" : "Why it can’t be kept"}
          </h3>
          {rules.length > 0 && (
            <ul className="bw-plain bw-why__rules" data-testid="bw-draft-rules">
              {rules.map(([code, rationale]) => (
                <li key={code} data-testid={`bw-draft-rule-${turn.id}`}>
                  <strong className="bw-why__rule-name">{ruleName(code)}</strong>
                  {rationale && <span data-testid={`build-rationale-${turn.id}`}> Why this rule exists: {rationale}</span>}
                </li>
              ))}
            </ul>
          )}
          <p>{why}</p>
          {/* A rationale that came without a rule's id, in its owner's words (never synthesized): why the rule exists. */}
          {rationales.length > 0 && (
            <ul className="bw-plain bw-why__rules">
              {rationales.map((r, i) => (
                <li key={i} data-testid={`build-rationale-${turn.id}`}>
                  Why this rule exists: {r}
                </li>
              ))}
            </ul>
          )}
          {state === "refused" && failure && failure.reasons.length > 0 && (
            <p className="bw-dim">
              {unmet} of {system}’s rules {unmet === 1 ? "is" : "are"} not met. Technical details lists {unmet === 1 ? "it" : "them"}.
            </p>
          )}
        </section>
      )}
      <section className="bw-field-group" aria-labelledby={`${titleId}-asked`}>
        <h3 className="bw-label" id={`${titleId}-asked`}>
          {turn.refinement ? "You asked to change it" : "You asked for"}
        </h3>
        <p className="bw-quote">{turn.prompt}</p>
        {props.changedFrom && (
          <p className="bw-dim" data-testid="bw-draft-source">
            A change to “{props.changedFrom}”.
          </p>
        )}
      </section>
      <section className="bw-field-group" aria-labelledby={`${titleId}-made`}>
        <h3 className="bw-label" id={`${titleId}-made`}>
          Made by
        </h3>
        <p>{modelLabel(turn.modelRef)}</p>
      </section>
      {purpose && (
        <section className="bw-field-group" aria-labelledby={`${titleId}-purpose`}>
          <h3 className="bw-label" id={`${titleId}-purpose`}>
            Purpose
          </h3>
          <p>{purpose}</p>
        </section>
      )}
      {state !== "drafting" && state !== "unavailable" && (
        <section className="bw-field-group" aria-labelledby={`${titleId}-checks`}>
          <h3 className="bw-label" id={`${titleId}-checks`}>
            Checks
          </h3>
          <p>{state === "passed" ? `Passed every one of ${system}’s checks.` : `Did not pass ${system}’s checks.`}</p>
        </section>
      )}
      {keepable && (
        <section className="bw-field-group" aria-labelledby={`${titleId}-keep`}>
          <h3 className="bw-label" id={`${titleId}-keep`}>
            When you keep it
          </h3>
          <label className="bw-field">
            <span className="bw-label">Keep it as</span>
            <input className="bw-input" value={props.name} maxLength={80} onChange={(e) => props.onName(e.target.value)} data-testid="bw-draft-name" />
          </label>
          <label className="bw-field">
            <span className="bw-label">Put it into</span>
            <select className="bw-input" value={props.into} onChange={(e) => props.onInto(e.target.value)} data-testid="bw-draft-into">
              <option value="">No journey</option>
              {flows.map((f) => (
                <optgroup key={f.id} label={f.name}>
                  {f.steps
                    .filter((s) => !s.surfaceId)
                    .map((s) => (
                      <option key={s.id} value={`${f.id}/${s.id}`}>
                        {s.title} (waiting)
                      </option>
                    ))}
                  <option value={`${f.id}/+`}>A new last step</option>
                </optgroup>
              ))}
            </select>
          </label>
        </section>
      )}
      {props.canChange && <AskForChange titleId={titleId} changing={props.changing} onChange={props.onChange} />}
      {/* Everything a result's Technical details had (V5.0 criterion 6): the replay notice, the checks, the interface
          block, the pipeline, the receipt and its timing; the model, the purpose and why it stopped first. */}
      <TechnicalDetails
        turn={turn}
        className="bw-technical"
        idField={keepable ? { value: props.exampleId, onChange: props.onExampleId } : null}
        lead={
          <dl className="bw-dl">
            <dt>Model</dt>
            <dd>
              <code>{turn.modelRef}</code>
            </dd>
            {turn.intent && (
              <>
                <dt>Purpose</dt>
                <dd>
                  <code>{turn.intent}</code>
                </dd>
              </>
            )}
            {(gates.length > 0 || failure) && (
              <>
                <dt>Checks</dt>
                <dd data-testid="bw-draft-gates">
                  <ul className="bw-plain">
                    {gates.map((g) => (
                      <li key={g.gate}>
                        <code>{g.gate}</code> {g.status}
                      </li>
                    ))}
                  </ul>
                  {/* What stopped it, as the older pages' failure box said it: every reason, its target, and the audit report. */}
                  {failure && (
                    <div data-testid={`build-failure-${turn.id}`}>
                      <p>
                        Stopped at {failure.stoppedAt}: {failure.headline}
                      </p>
                      <ul className="bw-plain">
                        {failure.reasons.map((r, i) => (
                          <li key={i}>
                            {r.gate || r.code ? (
                              <code>
                                {[r.gate, r.code].filter(Boolean).join(" ")}
                                {r.target ? ` · ${r.target}` : ""}
                              </code>
                            ) : null}{" "}
                            {r.message}
                          </li>
                        ))}
                        {failure.reasons.length === 0 && <li>No structured reason was reported; the full audit report is below.</li>}
                      </ul>
                      <details>
                        <summary>Full audit report</summary>
                        <pre className="bw-mono bw-audit">{JSON.stringify(turn.progress.report ?? {}, null, 1)}</pre>
                      </details>
                    </div>
                  )}
                </dd>
              </>
            )}
          </dl>
        }
      />
    </>
  );
}

/**
 * Ask for a change: words applied to this draft, checked again, as a new draft (V6a's Refine). The draft it came from
 * stays as it is; the new one keeps its name and where Keep would put it.
 */
function AskForChange({ titleId, changing, onChange }: { titleId: string; changing: boolean; onChange: (instruction: string) => void }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (changing || !text.trim()) return;
    onChange(text.trim());
    setText("");
  };
  return (
    <section className="bw-field-group" aria-labelledby={`${titleId}-change`} data-testid="bw-ask-change">
      <h3 className="bw-label" id={`${titleId}-change`}>
        Ask for a change
      </h3>
      <form
        className="bw-change"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea className="bw-input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Make the title say Welcome" aria-label="What to change in this draft" data-testid="bw-change-prompt" />
        <button type="submit" className="sh-btn" aria-disabled={changing || !text.trim() || undefined} data-testid="build-refine">
          {changing ? "Drafting…" : "Change it"}
        </button>
      </form>
      <p className="bw-hint">Makes a new draft from this one and checks it again. This draft stays as it is.</p>
    </section>
  );
}
