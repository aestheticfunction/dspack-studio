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
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { refusalIn } from "../../../app/hosted-access";
import { useComposer, type BuildTurn } from "../../../app/state";
import { Artboard } from "./artboard";
import { drawScreen } from "./canvas";
import { TechnicalDetails } from "../../../app/views/build-view";
import { modelLabel } from "./new-dialog";
import { settled } from "./unkept";
import { releaseToastDock, setToastDock } from "../toast-dock";
import { Ask, useQuestion } from "../../confirm/question";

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

/** What the hosted endpoint said when it refused this draft's request, where it did. */
const refused = (failure: BuildFailure | null): string | undefined => (failure?.kind === "adapter" ? refusalIn(failure.reasons[0]?.message) : undefined);

/** Why trying again made nothing. */
export const notMade = (turn: BuildTurn): string => refused(buildFailure(turn.progress, { calls: turn.calls ?? [] })) ?? "the model could not make a screen this time.";

/** Why a draft can't be kept, in a designer's words: never a gate's code. */
export function whyNotKept(turn: BuildTurn, failure: BuildFailure | null, system: string): string {
  if (turn.kind === "vocab-gap") return `What you asked for needs a component ${system} does not have, so nothing was drafted.`;
  if (!failure) return turn.progress.surface ? "" : "Nothing was drafted.";
  switch (failure.kind) {
    case "adapter":
      // The endpoint's own refusal says which it is: a spent budget is not an outage, and trying again does not help (H-5).
      if (refused(failure)) return `${refused(failure)} Your request is kept.`;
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

/** A component's name from its id, as the gallery names components: "data-table" reads "Data table". */
function componentName(id: string): string {
  const words = id.replace(/[_.-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The components a refusal says the design system cannot draw (a renderer or catalog gap), by id. */
function undrawable(failure: BuildFailure | null): string[] {
  if (!failure || (failure.kind !== "emit-refusal" && failure.kind !== "emit-gate")) return [];
  // A refusal with the draft's own rule findings is a rule breach, whatever the catalog said after it.
  if (failure.reasons.some((r) => r.gate && /^S[123]$/.test(r.gate))) return [];
  const ids = new Set<string>();
  for (const r of failure.reasons) for (const m of r.message.matchAll(/component '([\w-]+)'/g)) ids.add(m[1]!);
  return [...ids];
}

/**
 * Why a draft can't be kept, as the designer reads it (V6 close, B3): first what is wrong, in plain words; then what
 * they can do; then, behind a disclosure, why each rule it broke exists. A rule it broke is said as one; something the
 * design system cannot draw, or does not have, is said as a gap, never as a rule. `rules` are the rules named, and the
 * only count said is theirs.
 */
export interface Refusal {
  kind: "rules" | "cant-draw" | "missing" | "other";
  /** What is wrong, said before the names (if any) and ending where they start. */
  what: string;
  /** Rules broken (kind "rules") or components not drawn (kind "cant-draw"), by name. */
  names: Array<{ id: string; name: string }>;
  /** What is wrong, said after the names. */
  after: string;
  /** What the designer can do. */
  todo: string;
  /** Why each rule exists, in its owner's words: [name, rationale]; never synthesized. */
  rationale: Array<[string, string]>;
}

export function explainRefusal(turn: BuildTurn, failure: BuildFailure | null, system: string): Refusal {
  const missing = turn.kind === "vocab-gap" ? ((turn.plan as { missingCapability?: string | null } | undefined)?.missingCapability ?? null) : null;
  if (turn.kind === "vocab-gap")
    return {
      kind: "missing",
      what: missing ? `It needs ${missing}, which ${system} doesn’t have, so nothing was drafted.` : `What you asked for needs a component ${system} doesn’t have, so nothing was drafted.`,
      names: [],
      after: "",
      todo: `Ask for it with ${system}’s own components instead, or see Design system for what ${system} has.`,
      rationale: [],
    };
  const rules = [...new Map((failure?.reasons ?? []).filter((r) => r.gate === "S3" && r.code).map((r) => [r.code!, r.rationale ?? ""])).entries()];
  const loose = [...new Set((failure?.reasons ?? []).filter((r) => !(r.gate === "S3" && r.code)).map((r) => r.rationale).filter((r): r is string => !!r))];
  if (rules.length > 0) {
    const n = rules.length;
    return {
      kind: "rules",
      what: `It breaks ${n === 1 ? "one" : n} of ${system}’s rules: `,
      names: rules.map(([code]) => ({ id: code, name: ruleName(code) })),
      after: ".",
      todo: `Try again for another draft, or ask for the screen differently in New….`,
      rationale: [...rules.filter(([, r]) => r).map(([code, r]) => [ruleName(code), r] as [string, string]), ...loose.map((r) => ["", r] as [string, string])],
    };
  }
  const gap = undrawable(failure);
  if (gap.length > 0 || failure?.kind === "emit-refusal")
    return {
      kind: "cant-draw",
      what: gap.length ? "It needs " : `It needs something ${system} can’t draw here`,
      names: gap.map((id) => ({ id, name: componentName(id) })),
      after: gap.length
        ? `, which ${system} can’t draw here. That is a gap in what ${system} can draw, not a rule this draft broke.`
        : `. That is a gap in what ${system} can draw, not a rule this draft broke.`,
      todo: `Ask for the screen without ${gap.length === 1 ? "it" : "them"}, or see Design system for what ${system} draws.`,
      rationale: [],
    };
  return { kind: "other", what: whyNotKept(turn, failure, system), names: [], after: "", todo: failure?.kind === "invariant" || refused(failure) ? "" : "Try again for another draft.", rationale: loose.map((r) => ["", r] as [string, string]) };
}

export interface DraftStageProps {
  turn: BuildTurn;
  /** The draft's name: the one Keep will keep it under. */
  name: string;
  system: string;
  registryId: string | undefined;
  keepable: boolean;
  /** Which try this draft is, where the same request has others (1 for the first), or null where it has none. */
  attempt: number | null;
  /** A Try again of this draft is running: this draft stays shown until the new one is settled. */
  retrying: boolean;
  /** W1: another draft is being made, so Try again waits for it, and says so. */
  waiting: boolean;
  /** A Try again that made nothing to add, or could not run: said beside the bar. */
  tryFailed: string | null;
  /** A try of this draft that is ready and not shown (V6 close, A3 and A4): said beside the bar, with Show. */
  ready: { fresh: number; n: number; replaces: boolean } | null;
  onShowReady: (fresh: number) => void;
  keeping: boolean;
  /** H3: where Try again (and Change it) send, said above the bar; null where they send nothing. */
  sends: string | null;
  /** A narrow window, where those words can leave the bar no room to stick. */
  narrow: boolean;
  onTryAgain: () => void;
  onDiscard: () => void;
  onKeep: () => void;
}

/** The id of the Keep bar's words, which Change it is described by as well where they are on screen with it. */
const followSendsId = (turn: number) => `bw-follow-sends-${turn}`;

export function DraftStage(props: DraftStageProps) {
  const { turn, name, system, registryId, keepable, retrying, tryFailed, keeping } = props;
  const { contract, profile } = useComposer();
  const question = useQuestion();
  // The draft asked about, by its own number: another one on the stage is not asked about.
  const asks = `draft:${turn.id}`;
  useEffect(() => {
    question.drop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.id]);
  const state = draftState(turn);
  // The safe path every surface is drawn by: a surface the gates refuse to emit is not drawn.
  const drawn = state === "passed" || state === "refused" ? drawScreen(contract, profile, `build-${turn.id}`, turn.progress.surface) : null;
  const refusal = state === "refused" ? explainRefusal(turn, buildFailure(turn.progress, { calls: turn.calls ?? [] }), system) : null;
  const outcome = state === "passed" ? "Passed every check" : state === "refused" ? (refusal?.kind === "cant-draw" ? `${system} can’t draw it` : `Did not pass ${system}’s checks`) : null;
  // The bar's height, for the toast to sit above it (notices.tsx) and for the artboard's end and a focused control to
  // stay clear of it (criterion 25). Cleared when the draft leaves the stage.
  const keepRef = useRef<HTMLDivElement>(null);
  const hasBar = state !== "drafting";
  useEffect(() => {
    const el = keepRef.current;
    const root = document.documentElement;
    if (!el) return;
    const set = () => {
      root.style.setProperty("--v6-keep-bar", `${Math.ceil(el.getBoundingClientRect().height)}px`);
      // H3: words and bar over 30% of a narrow window covered focused controls whole (SC 2.4.11), so there the bar stays
      // under the screen, as on a short window (workspace-css.ts). A toast docked in it does not count. It is decided by
      // the bar alone: while the bar asks its question it stays where it was, so nothing moves under a finger.
      const bar = el.querySelector('[data-testid="bw-keep-bar"]');
      if (!bar) return;
      const words = el.querySelector(".bw-keep__sends")?.getBoundingClientRect().height ?? 0;
      el.toggleAttribute("data-loose", props.narrow && words > 0 && words + bar.getBoundingClientRect().height > window.innerHeight * 0.3);
    };
    set();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(set);
    observer?.observe(el);
    window.addEventListener("resize", set);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", set);
      root.style.removeProperty("--v6-keep-bar");
    };
  }, [hasBar, props.narrow]);
  // B4: a toast is said here, in the Keep bar, above its buttons, while the bar is on screen: it covers nothing.
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    setToastDock(el);
    return () => releaseToastDock(el);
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
    const gap = refusal?.kind === "cant-draw" ? refusal : null;
    board = (
      <div className="bw-artboard bw-artboard--state" data-testid="bw-draft-refused">
        <p className="bw-artboard__lead">Not drawn</p>
        <p>
          {gap
            ? `${gap.names.length ? gap.names.map((n) => n.name).join(", ") : "Part of it"}: ${system} can’t draw ${gap.names.length === 1 ? "it" : "them"} here, so nothing is drawn. The Inspector says what you can do.`
            : `${system}’s checks stopped this draft before it could be drawn, so nothing is drawn. The Inspector says why.`}
        </p>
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
            ? refusal?.kind === "cant-draw"
              ? `${system} can’t draw it, so it can’t be kept.`
              : "It did not pass, so it can’t be kept."
            : "Nothing was drafted.";

  return (
    <article className="bw-draft" data-testid={`build-turn-${turn.id}`} tabIndex={-1} aria-label={`Draft: ${name}${props.attempt ? `, try ${props.attempt}` : ""}`} data-state={state}>
      <div className="bw-draft__head">
        <span className={`bw-pill bw-pill--${state}`} data-testid="bw-draft-pill">
          {draftMeta(turn)}
        </span>
        {/* R4: which try is on the stage, where the same request has others. */}
        {props.attempt && (
          <span className="bw-pill bw-pill--try" data-testid="bw-draft-try">
            Try {props.attempt}
          </span>
        )}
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
          <div ref={dockRef} className="bw-keep__toast" data-testid="bw-toast-dock" />
          {tryFailed && (
            <p className="bw-keep__failed" role="alert" data-testid="bw-try-failed">
              {tryFailed}
            </p>
          )}
          {/* On a narrow window the words leave the bar while it asks about discarding: Try again is not offered then, and
              the Inspector has its own. Kept there they made the question too tall for the window. */}
          {props.sends && !(props.narrow && question.asked === asks) && (
            <p className="bw-keep__sends" id={followSendsId(turn.id)} data-testid="follow-sends">
              {props.sends}
            </p>
          )}
          {question.asked === asks ? (
            <Ask
              q={question}
              title={`Discard ${turn.refinement ? "this change" : "this draft"}?`}
              act={{ label: "Discard the draft", run: () => (props.onDiscard(), "The draft is discarded."), doing: "Discarding the draft…", focusElsewhere: true, leaves: true, className: "sh-btn sh-btn--danger", testId: "bw-draft-discard-confirm" }}
              keep={{ label: "Don’t discard", className: "sh-btn", testId: "bw-draft-discard-keep" }}
              className="bw-keep-bar"
              testId="bw-draft-discard-question"
            >
              “{turn.prompt}” is not kept yet. Discarded, it is lost, and this can’t be undone. Your screens stay as they are.
            </Ask>
          ) : (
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
            {/* W1: while another draft is being made, Try again waits, and says why where it is. */}
            {props.waiting && !retrying && (
              <span className="bw-keep-bar__wait" id={`bw-try-wait-${turn.id}`} data-testid="bw-try-wait">
                Another draft is being made.
              </span>
            )}
            <button
              type="button"
              className={keepable ? "sh-btn sh-btn--quiet" : "sh-btn sh-btn--primary"}
              aria-disabled={retrying || props.waiting || undefined}
              aria-describedby={[props.sends && followSendsId(turn.id), props.waiting && !retrying && `bw-try-wait-${turn.id}`].filter(Boolean).join(" ") || undefined}
              onClick={() => !retrying && !props.waiting && props.onTryAgain()}
              data-testid="bw-try-again"
            >
              {retrying ? "Trying again…" : "Try again"}
            </button>
            <button type="button" className="sh-btn sh-btn--quiet" {...question.asks(asks, "over")} data-testid="bw-draft-discard">
              Discard
            </button>
            {keepable && (
              <button type="button" className="sh-btn sh-btn--primary" aria-disabled={keeping || retrying || undefined} onClick={() => !keeping && !retrying && props.onKeep()} data-testid={`build-accept-${turn.id}`}>
                {keeping ? "Keeping…" : "Keep screen"}
              </button>
            )}
          </div>
          )}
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
  /** Which try this draft is, when the same request has other tries (R4). */
  attempt: number | null;
  /** A change's draft: the draft it was made from, by name and, when it has other tries, which try. */
  changedFrom: { name: string; attempt: number | null } | null;
  /** A draft is being made: a change waits. */
  changing: boolean;
  onChange: (instruction: string) => void;
  /** H3: where Change it sends (the Keep bar's words), and whether they must be shown here too: the Inspector covers
   *  the bar on a narrow window, and on a short one the bar does not stick. */
  sends: string | null;
  sendsHere: boolean;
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
  const servedModel =
    turn.modelRef === "scripted" ? undefined : [...(turn.calls ?? [])].reverse().find((c) => c.source === "provider" && typeof c.model === "string" && c.model)?.model;
  const failure = state === "drafting" ? null : buildFailure(turn.progress, { calls: turn.calls ?? [] });
  // Why it can't be kept (V6.0 criterion 3, as the V6 close's B3 orders it): what is wrong, what to do, then why the
  // rule exists behind a disclosure. A rule is named from its id, as the Library names rules; the id itself, the gate
  // and the finding's own words stay under Technical details.
  const refusal = state === "refused" || state === "unavailable" ? explainRefusal(turn, failure, system) : null;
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
      {refusal && (refusal.what || refusal.names.length > 0) && (
        <section className="bw-field-group bw-why" data-testid="bw-draft-why" aria-labelledby={`${titleId}-why`}>
          <h3 className="bw-label" id={`${titleId}-why`}>
            {state === "unavailable" ? "Why nothing was drafted" : "Why it can’t be kept"}
          </h3>
          <p data-testid="bw-draft-what">
            {refusal.what}
            {refusal.names.map((n, i) => (
              <Fragment key={n.id}>
                {i > 0 && ", "}
                <strong className="bw-why__rule-name" data-testid={refusal.kind === "rules" ? `bw-draft-rule-${turn.id}` : `bw-draft-gap-${turn.id}`}>
                  {n.name}
                </strong>
              </Fragment>
            ))}
            {refusal.after}
          </p>
          {refusal.todo && (
            <p className="bw-why__todo" data-testid="bw-draft-todo">
              {refusal.todo}
            </p>
          )}
          {/* Why the rule exists, in its owner's words (never synthesized): one press away, not in the way. */}
          {refusal.rationale.length > 0 && (
            <details className="bw-why__more" data-testid="bw-draft-rationale">
              <summary>{refusal.rationale.length === 1 ? "Why this rule exists" : "Why these rules exist"}</summary>
              <ul className="bw-plain bw-why__rules">
                {refusal.rationale.map(([name, r], i) => (
                  <li key={i} data-testid={`build-rationale-${turn.id}`}>
                    {name && <strong className="bw-why__rule-name">{name}. </strong>}
                    {r}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
      <section className="bw-field-group" aria-labelledby={`${titleId}-asked`}>
        <h3 className="bw-label" id={`${titleId}-asked`}>
          {turn.refinement ? "You asked to change it" : "You asked for"}
        </h3>
        <p className="bw-quote">{turn.prompt}</p>
        {props.attempt && (
          <p className="bw-dim" data-testid="bw-draft-try-note">
            Try {props.attempt}: {props.attempt === 1 ? "the first draft made for this." : "made again from the same words."}
          </p>
        )}
        {props.changedFrom && (
          <p className="bw-dim" data-testid="bw-draft-source">
            A change to “{props.changedFrom.name}”{props.changedFrom.attempt ? `, try ${props.changedFrom.attempt}` : ""}.
          </p>
        )}
      </section>
      <section className="bw-field-group" aria-labelledby={`${titleId}-made`}>
        {/* The close's screens: where nothing was drafted, the model answered; it made nothing. */}
        <h3 className="bw-label" id={`${titleId}-made`} data-testid="bw-draft-made-by-label">
          {state === "unavailable" ? "Answered by" : "Made by"}
        </h3>
        {/* W6: the model that answered, where the reply names it; otherwise the model that was chosen. */}
        <p data-testid="bw-draft-made-by">{servedModel ? `${servedModel}${turn.modelRef === "hosted-ai" ? " (hosted)" : ""}` : modelLabel(turn.modelRef)}</p>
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
      {props.canChange && (
        <AskForChange
          titleId={titleId}
          changing={props.changing}
          onChange={props.onChange}
          sends={props.sendsHere ? props.sends : null}
          sendsId={props.sends ? (props.sendsHere ? `${titleId}-sends` : followSendsId(turn.id)) : undefined}
        />
      )}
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
function AskForChange({ titleId, changing, onChange, sends, sendsId }: { titleId: string; changing: boolean; onChange: (instruction: string) => void; sends: string | null; sendsId: string | undefined }) {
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
        {sends && (
          <p className="bw-change__sends" id={sendsId} data-testid="change-sends">
            {sends}
          </p>
        )}
        <button type="submit" className="sh-btn" aria-describedby={sendsId} aria-disabled={changing || !text.trim() || undefined} data-testid="build-refine">
          {changing ? "Drafting…" : "Change it"}
        </button>
      </form>
      <p className="bw-hint">Makes a new draft from this one and checks it again. This draft stays as it is.</p>
    </section>
  );
}
