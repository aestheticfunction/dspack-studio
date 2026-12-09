"use client";

/**
 * V4: Build's first run and working view (experimental build). docs/repositioning/d1-publication/v4/V4.md, section 5.
 *
 * Before anything is made, Build is a studio's first page: it says what Composer makes, puts the request first, offers
 * starting points for one screen and for a whole journey, and keeps the technical settings one step away. Once a build
 * or an outline exists, the same page becomes the working view: the request at the top, then the results, newest first.
 *
 * Nothing about building changes. Every start goes through `runBuild` exactly as Build's own controls do: a screen
 * starter passes its worked example's brief and purpose; a journey starter fills the flow composer with an outline
 * written in advance, which is said to be so and builds nothing until the designer accepts it. Results are the default
 * build's `TurnBlock`, with its replay notice, checks and Accept unchanged. When live generation is off, the page says
 * what happens instead before anything is typed.
 */
import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { canAcceptTurn, canRefineTurn, describeCalls, existingExampleFor, flowPlanSourceNote, intentLabel, planDeterministic, type FlowPlan } from "@dspack-studio/composer-core";
import { mintStepId, nextFlowId, type StepBinding } from "../../app/flows";
import { planFlow } from "../../app/planning";
// V5-5: starting points draw with the registry Compositions and the rest of Build draw with (V5.0 criterion 10).
import { canvasScopeFor, registryFor } from "../workspace/registries";
import { useComposer, type BuildTurn, type FlowBuildState } from "../../app/state";
import { browserEmit } from "../../app/validation";
import { BuildView, TurnBlock, providerCopy, stepSpacingMs } from "../../app/views/build-view";
import { readRecord, writeRecord } from "../workspace/storage";
import { journeyPlan, journeyStarters, screenStarters, type JourneyStarter, type ScreenStarter } from "./build-starters";
import { SHELL_CSS } from "./shell-ui";
import { Thumbnail, drawingKeyOf } from "../workspace/thumbnail";
import { drawnAs } from "./journeys/canvas";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A model, named for a designer: the replay is said to be one, never "scripted". */
export function modelLabel(ref: string): string {
  if (ref === "scripted") return "Example replay";
  if (ref === "hosted-ai") return "Claude Haiku (hosted)";
  if (ref.startsWith("ollama:")) return `Local: ${ref.slice("ollama:".length)}`;
  if (ref.startsWith("openai:")) return `Local: ${ref.slice("openai:".length)}`;
  return ref;
}

type Tour = { from: number; next: boolean };

/**
 * V5: what Build's workspace asks the studio to start (shell/journeys/workspace.tsx). A new `nonce` starts it again:
 * a screen (the request, with `prompt` in it and the next Keep pointed at `intoStep` when a journey's step is waiting
 * for its screen) or a journey's outline.
 */
export interface StudioSeed {
  nonce: number;
  kind: "surface" | "flow";
  prompt?: string;
  intoStep?: StepBinding;
}

export function BuildStudio({
  onNavigate,
  seed = null,
  hiddenTurn,
  uniqueName,
  onIntoStep,
}: {
  onNavigate: (view: string) => void;
  /** V5: what the workspace's New… or a waiting step asked for. */
  seed?: StudioSeed | null;
  /** V5: results discarded from the workspace's Not kept list, no longer shown here. */
  hiddenTurn?: (turn: BuildTurn) => boolean;
  /** V5.0 D5: a new journey's name, made unique among the project's journeys. */
  uniqueName?: (name: string) => string;
  /** V5: the journey step the next Keep points at, so the workspace's own Keep does the same. */
  onIntoStep?: (binding: StepBinding | undefined) => void;
}) {
  const composer = useComposer();
  const {
    mode,
    agentUp,
    contract,
    profile,
    manifest,
    readiness,
    referenceId,
    buildTurns,
    buildBusy,
    buildModels,
    selectableModels,
    generationAvailability,
    runBuild,
    activeModel,
    setActiveModel,
    flows,
    saveFlows,
    flowComposition,
    setFlowComposition,
  } = composer;
  const [prompt, setPrompt] = useState("");
  const [intentOverride, setIntentOverride] = useState("");
  const [intoStepKey, setIntoStepKey] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [introHidden, setIntroHidden] = useState<boolean | null>(null);
  const [tour, setTour] = useState<Tour | null>(null);
  // V5 (A3): an empty Build press says why, beside the button, until something is typed.
  const [emptyPress, setEmptyPress] = useState(false);
  const tourTitle = useRef<HTMLParagraphElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const goalRef = useRef<HTMLTextAreaElement>(null);
  const planHeading = useRef<HTMLHeadingElement>(null);
  const focusPlan = useRef(false);
  const ids = useId();

  const { mode: kind, goal: flowGoal, plan: flowPlan, build: flowBuild } = flowComposition;
  const setKind = (next: "surface" | "flow") => setFlowComposition((c) => ({ ...c, mode: next }));
  const setFlowGoal = (goal: string) => setFlowComposition((c) => ({ ...c, goal }));
  const setFlowPlan = (next: FlowPlan | null | ((prev: FlowPlan | null) => FlowPlan | null)) =>
    setFlowComposition((c) => ({ ...c, plan: typeof next === "function" ? next(c.plan) : next }));
  const setFlowBuild = (next: FlowBuildState | null | ((prev: FlowBuildState | null) => FlowBuildState | null)) =>
    setFlowComposition((c) => ({ ...c, build: typeof next === "function" ? next(c.build) : next }));

  const intents = useMemo(() => ((contract?.intents ?? []) as Array<{ id: string }>).map((i) => i.id), [contract]);
  const purpose = (id: string) => intentLabel((contract ?? {}) as Record<string, unknown>, id);
  // A packaged design system by its own name; a connected repository by its manifest's.
  const packaged = mode === "agent" ? null : referenceId;
  const system = (packaged ? composer.references.find((r) => r.id === packaged)?.label : undefined) ?? (manifest as { name?: string } | null)?.name ?? "your design system";
  const starters = useMemo(() => screenStarters(contract), [contract]);
  // Each starter's picture is emitted once, by the path a build's result is drawn with. A starter whose example cannot
  // be drawn is not offered (its replay could not be drawn either); the page names it and says why.
  const pictured = useMemo(() => starters.map((starter) => ({ starter, ...pictureOf(contract, profile, starter) })), [starters, contract, profile]);
  const drawable = pictured.filter((p) => p.emitted);
  const undrawable = pictured.filter((p) => !p.emitted);
  const journeys = useMemo(() => journeyStarters(packaged, contract), [packaged, contract]);
  const replayOnly = generationAvailability === "replay-only";
  const canRefine = buildTurns.some((t) => canRefineTurn(t.progress));
  const started = buildTurns.length > 0 || flowPlan !== null || buildBusy;

  useEffect(() => {
    setIntroHidden(readRecord("buildIntro").value.dismissed);
  }, []);
  const acceptedCount = buildTurns.filter((t) => t.accepted).length;
  useEffect(() => setIntoStepKey(""), [acceptedCount]);
  useEffect(() => {
    if (focusPlan.current && flowPlan) {
      focusPlan.current = false;
      planHeading.current?.focus();
    }
  }, [flowPlan]);

  // V4.1 (K5): a new result is brought into view and takes focus, wherever the build was started from (the prompt, the
  // Build button, a starter, Starting points), so it is never off screen and focus never falls to the page. Results the
  // studio already had when it opened are left where they are.
  const seenTurns = useRef(buildTurns.length);
  const newestTurn = buildTurns.at(-1)?.id;
  useEffect(() => {
    if (buildTurns.length <= seenTurns.current) {
      seenTurns.current = buildTurns.length;
      return;
    }
    seenTurns.current = buildTurns.length;
    if (newestTurn === undefined) return;
    const el = document.querySelector<HTMLElement>(`[data-testid="build-turn-${newestTurn}"]`);
    if (!el) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    // V5 (A2): the guided first build's card sits right above the result it describes; the two come into view
    // together, card first, and the result still takes focus.
    const card = el.previousElementSibling?.matches('[data-testid="build-tour"]') ? el.previousElementSibling : null;
    (card ?? el).scrollIntoView({ block: "start" });
    el.focus({ preventScroll: true });
  }, [buildTurns.length, newestTurn]);

  const intoFlowStep = useMemo<StepBinding | undefined>(() => {
    const at = intoStepKey.indexOf("/");
    return at <= 0 ? undefined : { flowId: intoStepKey.slice(0, at), stepId: intoStepKey.slice(at + 1) };
  }, [intoStepKey]);
  useEffect(() => onIntoStep?.(intoFlowStep), [intoFlowStep, onIntoStep]);

  const focusBox = useRef<"surface" | "flow" | null>(null);
  // V5: the workspace's New… and a waiting step's "Build this screen" start the studio here, with focus where typing
  // starts. A screen opens the starting points beside the request; a waiting step's sentence is put in the request and
  // the next Keep is pointed at that step.
  useEffect(() => {
    if (!seed) return;
    setFlowComposition((c) => ({ ...c, mode: seed.kind }));
    if (seed.kind === "surface") {
      if (seed.prompt !== undefined) setPrompt(seed.prompt);
      if (seed.intoStep) {
        setIntoStepKey(`${seed.intoStep.flowId}/${seed.intoStep.stepId}`);
        setOptionsOpen(true);
      } else setMoreOpen(true);
    }
    focusBox.current = seed.kind;
    // A new nonce is a new request; the rest of the seed comes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.nonce]);

  // The V5 review, condition V2: the request box takes focus, in view, once it is drawn. A journey's box is drawn only
  // after the kind changes, a render later than the seed, so the focus waits for that render rather than a frame;
  // without a model the box can sit below the starting points, so it is brought into view as it takes focus.
  useEffect(() => {
    const want = focusBox.current;
    if (!want) return;
    if (!readiness.ready) {
      focusBox.current = null;
      return;
    }
    const box = (want === "flow" ? goalRef : promptRef).current;
    if (!box) return;
    focusBox.current = null;
    // A frame later, as before, so what the seed opened beside the box (the starting points, Options) is laid out.
    requestAnimationFrame(() => {
      box.focus();
      box.scrollIntoView({ block: "nearest" });
    });
  });

  if (!readiness.ready) return <BuildView onNavigate={onNavigate} />;

  const submit = (refine: boolean) => {
    if (!prompt.trim() && !buildBusy && !refine) setEmptyPress(true);
    if (!prompt.trim() || buildBusy) return;
    void runBuild({ goal: prompt.trim(), modelRef: activeModel, refine, ...(intentOverride ? { intentOverride } : {}) });
    setPrompt("");
  };

  const startScreen = (s: ScreenStarter) => {
    if (buildBusy) return;
    setKind("surface");
    // V4.1 (K5): Starting points close once one is chosen, and the new result takes focus where it appears (below).
    setMoreOpen(false);
    void runBuild({ goal: s.prompt, modelRef: activeModel, refine: false, intentOverride: s.intent });
    promptRef.current?.focus();
  };

  const startJourney = (j: JourneyStarter) => {
    if (planBusy || flowBuild?.running) return;
    setMoreOpen(false);
    focusPlan.current = true;
    setFlowComposition((c) => ({ ...c, mode: "flow", goal: j.goal, plan: journeyPlan(j), planCalls: [], build: null }));
  };

  const hideIntro = (hidden: boolean) => {
    setIntroHidden(hidden);
    writeRecord("buildIntro", { dismissed: hidden });
  };

  // The walkthrough's request is a worked example's own brief that the deterministic planner routes to that example's
  // purpose, so a replay answers it with exactly that example.
  const tourStarter =
    drawable.map((p) => p.starter).find((s) => planDeterministic(s.prompt, (contract ?? {}) as Record<string, unknown>).intent === s.intent) ?? drawable[0]?.starter;
  const startTour = () => {
    if (!tourStarter) return;
    setKind("surface");
    setPrompt(tourStarter.prompt);
    setTour({ from: buildTurns.length, next: false });
    requestAnimationFrame(() => promptRef.current?.focus());
  };

  /* ---------------- The flow composer's planning and sequential driver: the same as BuildView's. ---------------- */

  const planTheFlow = async () => {
    if (!contract || !flowGoal.trim() || planBusy) return;
    setPlanBusy(true);
    setFlowBuild(null);
    try {
      const { plan, calls } = await planFlow(flowGoal.trim(), activeModel, contract);
      focusPlan.current = true;
      setFlowComposition((c) => ({ ...c, plan, planCalls: calls }));
    } finally {
      setPlanBusy(false);
    }
  };
  const patchPlanStep = (at: number, patch: Partial<FlowPlan["steps"][number]>) =>
    setFlowPlan((p) => (p ? { ...p, steps: p.steps.map((s, i) => (i === at ? { ...s, ...patch } : s)) } : p));
  const movePlanStep = (at: number, delta: -1 | 1) =>
    setFlowPlan((p) => {
      if (!p) return p;
      const to = at + delta;
      if (to < 0 || to >= p.steps.length) return p;
      const steps = p.steps.slice();
      [steps[at], steps[to]] = [steps[to]!, steps[at]!];
      return { ...p, steps };
    });
  const removePlanStep = (at: number) => setFlowPlan((p) => (p ? { ...p, steps: p.steps.filter((_, i) => i !== at) } : p));
  const addPlanStep = () => setFlowPlan((p) => (p ? { ...p, steps: [...p.steps, { title: `Step ${p.steps.length + 1}`, goal: "", intent: intents[0] ?? "" }] } : p));
  const driveStep = async (at: number, flowId: string, stepIds: string[], plan: FlowPlan) => {
    const step = plan.steps[at];
    const stepId = stepIds[at];
    if (!step || !stepId) return "not-run" as const;
    return runBuild({ goal: step.goal.trim() || step.title, modelRef: activeModel, intentOverride: step.intent, flowStepHint: { flowId, stepId, title: step.title } });
  };
  const acceptPlan = async () => {
    if (!flowPlan || flowPlan.steps.length === 0 || planBusy || buildBusy || flowBuild?.running) return;
    const plan = flowPlan;
    const flowId = nextFlowId(flows.map((f) => f.id));
    const taken = new Set<string>();
    const flowSteps = plan.steps.map((s) => {
      const stepId = mintStepId(s.title, taken);
      taken.add(stepId);
      // V5.0 D4: the outline's goal for a step is its sentence, kept while the step waits for its screen and after.
      const description = s.goal.trim().slice(0, 240);
      return { id: stepId, title: s.title, surfaceId: "", ...(description ? { description } : {}) };
    });
    const name = uniqueName ? uniqueName(plan.name.trim() || "Untitled journey") : plan.name.trim() || "Untitled flow";
    const created = await saveFlows([...flows, { id: flowId, name, description: flowGoal.trim().slice(0, 240), steps: flowSteps }]);
    if (!created.saved) return;
    const stepIds = flowSteps.map((s) => s.id);
    setFlowBuild({ flowId, stepIds, running: true, at: 0 });
    for (let i = 0; i < plan.steps.length; i++) {
      if (i > 0 && stepSpacingMs(activeModel) > 0) await sleep(stepSpacingMs(activeModel));
      setFlowBuild((fb) => (fb ? { ...fb, at: i } : fb));
      const outcome = await driveStep(i, flowId, stepIds, plan);
      if (outcome !== "passed") break;
    }
    setFlowBuild((fb) => (fb ? { ...fb, running: false, at: null } : fb));
  };

  /* ---------------- Parts ---------------- */

  const onKindKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === "Home" ? "surface" : e.key === "End" ? "flow" : kind === "surface" ? "flow" : "surface";
    setKind(next);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-testid="build-kind-${next === "surface" ? "screen" : "flow"}"]`)?.focus());
  };

  const availability = replayOnly ? (
    <div className={`bs-avail${started ? " bs-avail--compact" : ""}`} role="note" data-testid="availability-build">
      <span className="bs-avail__mark" aria-hidden="true" />
      <div className="bs-avail__body">
        <p className="bs-avail__title">{started ? "No model is connected." : "No model is connected, so your own words build an example."}</p>
        {started ? (
          <p className="bs-avail__text">Each build replays {system}&rsquo;s closest worked example through the full checks; it does not follow your exact words.</p>
        ) : (
          <>
            <p className="bs-avail__text">
              The starting points above build now, through the same checks a generated screen goes through. A request typed here builds {system}&rsquo;s closest
              worked example instead of following your words.
            </p>
            <button type="button" className="sh-btn sh-btn--quiet bs-avail__go" onClick={() => onNavigate("settings")} data-testid="availability-settings">
              {agentUp ? "Choose a local model in Settings" : "Connect a local model in Settings"}
            </button>
          </>
        )}
      </div>
    </div>
  ) : null;

  const tourTurn: BuildTurn | undefined = tour ? buildTurns[tour.from] : undefined;
  const tourSettled = !!tourTurn && !tourTurn.planPending && tourTurn.progress.status !== "streaming";
  const tourAlready =
    !!tourTurn && tourTurn.modelRef === "scripted" && !!tourTurn.progress.surface && !!existingExampleFor((contract?.examples ?? []) as never[], tourTurn.intent, tourTurn.progress.surface);
  const tourStep = !tour ? 0 : !tourTurn ? 1 : tourTurn.accepted || tour.next ? 3 : 2;
  // V5 (A2): once its result exists, the card sits right above it in the results, so the two are seen together.
  const tourBesideResult = !!tourTurn && !hiddenTurn?.(tourTurn);
  const endTour = () => {
    setTour(null);
    requestAnimationFrame(() => (kind === "flow" ? goalRef : promptRef).current?.focus());
  };
  const tourPart = tour ? (
    <div className="bs-tour" role="region" aria-label="Guided first build" data-testid="build-tour" data-step={tourStep}>
      <p className="bs-tour__count" aria-hidden="true">
        {tourStep} of 3
      </p>
      <div className="bs-tour__body" aria-live="polite">
        {tourStep === 1 && (
          <>
            <p className="bs-tour__title">Ask for a screen</p>
            <p className="bs-tour__text">We&rsquo;ve written a request for you, in plain words. Change it if you like, then press Build.</p>
          </>
        )}
        {tourStep === 2 && !tourSettled && (
          <>
            <p className="bs-tour__title">Building and checking</p>
            <p className="bs-tour__text">Composer is working out what the screen is for, building it from {system}&rsquo;s components and checking it.</p>
          </>
        )}
        {tourStep === 2 && tourSettled && (
          <>
            <p className="bs-tour__title">Look at the result</p>
            <p className="bs-tour__text">
              Below, the picture is drawn with {system}&rsquo;s components
              {tourTurn!.progress.outcome === "passed" ? <>, and it passed every one of {system}&rsquo;s checks: Technical details lists them.</> : "."}{" "}
              {tourAlready
                ? "This replay is a screen the project already has, so there is nothing new to keep. A new result has a Keep button that adds it to the project."
                : canAcceptTurn(tourTurn!.progress)
                  ? // The V5 review, V1: the result's button by its own words (build-view.tsx, TurnBlock).
                    `When it is right, press “${tourTurn!.modelRef === "scripted" ? "Keep this sample" : "Keep this screen"}” to keep it. Nothing is kept until you do.`
                  : "This one did not pass, so it cannot be kept; the result says why."}
            </p>
            {(tourAlready || !canAcceptTurn(tourTurn!.progress)) && (
              <button
                type="button"
                className="sh-btn"
                onClick={() => {
                  setTour((t) => (t ? { ...t, next: true } : t));
                  // A2: focus goes to the step it moves to, never to the page.
                  requestAnimationFrame(() => tourTitle.current?.focus());
                }}
                data-testid="build-tour-next"
              >
                Next
              </button>
            )}
          </>
        )}
        {tourStep === 3 && (
          <>
            <p className="bs-tour__title" ref={tourTitle} tabIndex={-1}>
              Where your work goes next
            </p>
            <p className="bs-tour__text">
              Screens you keep are in Build&rsquo;s list, beside your journeys: choose one to see it on the stage, or put it into a journey. When a screen is
              worth reusing, start a composition for it in Compositions: an agent fills it with different data, and each version is approved before agents use
              it.
            </p>
            <div className="bs-tour__actions">
              <button type="button" className="sh-btn" onClick={() => onNavigate("compositions")} data-testid="build-tour-compositions">
                Open Compositions
              </button>
            </div>
          </>
        )}
      </div>
      <button type="button" className={tourStep === 3 ? "sh-btn sh-btn--primary" : "sh-btn sh-btn--quiet"} onClick={endTour} data-testid="build-tour-done">
        {tourStep === 3 ? "Done" : "End walkthrough"}
      </button>
    </div>
  ) : null;

  const options = (
    <div className="bs-options" id={`${ids}-options`} hidden={!optionsOpen} data-testid="build-options">
      <label className="sh-field">
        <span className="sh-field__label">Purpose</span>
        <select className="bs-select" value={intentOverride} onChange={(e) => setIntentOverride(e.target.value)} data-testid="build-intent" aria-label="Purpose (overrides the one worked out from your request)">
          <option value="">Work it out from my request</option>
          {intents.map((id) => (
            <option key={id} value={id}>
              {purpose(id)}
            </option>
          ))}
        </select>
        <span className="sh-field__hint">The design system&rsquo;s rules for this kind of screen. Usually worked out for you.</span>
      </label>
      {flows.some((f) => f.steps.length > 0) && (
        <label className="sh-field">
          <span className="sh-field__label">Also use it for a journey step</span>
          <select className="bs-select" value={intoStepKey} onChange={(e) => setIntoStepKey(e.target.value)} data-testid="build-flow-step" aria-label="Also use it for a journey step">
            <option value="">No, keep it on its own</option>
            {flows.flatMap((f) =>
              f.steps.map((s) => (
                <option key={`${f.id}/${s.id}`} value={`${f.id}/${s.id}`}>
                  {f.name}: {s.title}
                </option>
              )),
            )}
          </select>
          <span className="sh-field__hint">Keeping the next result also puts it into that step. Cleared after each one kept.</span>
        </label>
      )}
      <div className="bs-options__notes">
        <p className="bs-note" data-testid="build-privacy">
          <strong>{modelLabel(activeModel)}.</strong>{" "}
          {activeModel === "scripted" ? "No model is called, and nothing leaves this machine." : providerCopy(activeModel)}{" "}
          <span className="bs-mono">{activeModel}</span>
        </p>
        {mode !== "agent" && (
          <p className="bs-note" data-testid="build-hosted-note">
            This project runs in your browser, with nothing to install: the checks and the rendering happen here.
            {buildModels.includes("hosted-ai") ? " Claude Haiku (hosted) generates from your words." : ""} To build with your own component library,
            run the local agent (<span className="bs-mono">pnpm --filter agent dev</span>) and connect it from Projects
            {agentUp ? "; it is running now." : "."}
          </p>
        )}
      </div>
    </div>
  );

  const composerBox = (
    <div className="bs-compose" data-testid="build-composer">
      <div className="bs-compose__top">
        <div className="bs-kind" role="radiogroup" aria-label="What to make" onKeyDown={onKindKey}>
          <button type="button" role="radio" aria-checked={kind === "surface"} tabIndex={kind === "surface" ? 0 : -1} onClick={() => setKind("surface")} data-testid="build-kind-screen">
            A screen
          </button>
          <button type="button" role="radio" aria-checked={kind === "flow"} tabIndex={kind === "flow" ? 0 : -1} onClick={() => setKind("flow")} data-testid="build-kind-flow">
            A journey
          </button>
        </div>
        <span className="bs-compose__hint">{kind === "surface" ? "One screen, built and checked." : "Several screens in order: you edit the outline first."}</span>
      </div>
      {kind === "surface" ? (
        <textarea
          ref={promptRef}
          className="bs-prompt"
          rows={2}
          value={prompt}
          onChange={(e) => {
            setPrompt(e.target.value);
            if (e.target.value.trim()) setEmptyPress(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit(false);
            }
          }}
          placeholder={tourStarter ? `For example: ${tourStarter.prompt}` : "Describe the screen you need"}
          aria-label="Describe what you want to build"
          data-testid="build-prompt"
        />
      ) : (
        <textarea
          ref={goalRef}
          className="bs-prompt"
          rows={3}
          value={flowGoal}
          onChange={(e) => setFlowGoal(e.target.value)}
          placeholder="Compare the plans, sign up, then book a call"
          aria-label="Describe the journey, step by step"
          data-testid="build-flow-goal"
        />
      )}
      <div className="bs-compose__bar">
        <label className="bs-model">
          <span className="bs-sr">Model</span>
          <select className="bs-select bs-select--quiet" value={activeModel} onChange={(e) => setActiveModel(e.target.value)} data-testid="build-model" aria-label="Model">
            {selectableModels.map((m) => (
              <option key={m} value={m}>
                {modelLabel(m)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="sh-btn sh-btn--quiet bs-opt" aria-expanded={optionsOpen} aria-controls={`${ids}-options`} onClick={() => setOptionsOpen((o) => !o)} data-testid="build-settings">
          Options
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" className="bs-chev">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
        <span className="bs-spacer" />
        {kind === "surface" ? (
          <>
            {started && (
              <button
                type="button"
                className="sh-btn"
                disabled={buildBusy || !prompt.trim() || !canRefine}
                onClick={() => submit(true)}
                title={canRefine ? "Applies your words to the latest result and checks it again" : "Build something first"}
                aria-label="Refine the previous surface with this instruction"
                data-testid="build-refine"
              >
                Refine
              </button>
            )}
            {/* V4.1 (K5): aria-disabled, not disabled, so pressing Build never drops focus to the page; submit() refuses. */}
            <button
              type="button"
              className="sh-btn sh-btn--primary"
              aria-disabled={buildBusy || !prompt.trim()}
              aria-describedby={emptyPress && kind === "surface" ? `${ids}-empty` : undefined}
              onClick={() => submit(false)}
              aria-label="Build a governed surface for this goal"
              data-testid="build-run"
            >
              {buildBusy ? "Building…" : "Build"}
            </button>
          </>
        ) : (
          <button type="button" className={`sh-btn${flowPlan ? "" : " sh-btn--primary"}`} disabled={planBusy || !flowGoal.trim()} onClick={() => void planTheFlow()} data-testid="flow-plan-run">
            {planBusy ? "Outlining…" : flowPlan ? "Outline again" : "Outline the journey"}
          </button>
        )}
      </div>
      {/* V5 (A3): the sentence an empty Build press gives, under the button; always present, so it is announced. */}
      <p className="bs-empty" id={`${ids}-empty`} role="status" data-testid="build-empty-note">
        {emptyPress && kind === "surface"
          ? `Say what the screen is for first, or start from an example ${started ? "in Starting points" : replayOnly ? "above" : "below"}.`
          : ""}
      </p>
      {options}
    </div>
  );

  const planEditor =
    kind === "flow" && flowPlan ? (
      <section className="bs-plan" data-testid="flow-plan-editor" aria-labelledby={`${ids}-plan`}>
        <div className="bs-plan__head">
          <h2 className="bs-h2" id={`${ids}-plan`} tabIndex={-1} ref={planHeading}>
            The journey&rsquo;s outline
          </h2>
          <p className="bs-note" data-testid="flow-plan-source">
            {flowPlanSourceNote(flowPlan, flowComposition.planCalls)}
          </p>
          {flowComposition.planCalls && flowComposition.planCalls.length > 0 && (
            <p className="bs-note bs-mono" data-testid="flow-plan-receipt">
              {describeCalls(flowComposition.planCalls)}
            </p>
          )}
        </div>
        <label className="sh-field bs-plan__name">
          <span className="sh-field__label">Name</span>
          <input className="sh-input" value={flowPlan.name} onChange={(e) => setFlowPlan((p) => (p ? { ...p, name: e.target.value } : p))} disabled={flowBuild?.running === true} aria-label="Flow name" data-testid="flow-plan-name" />
        </label>
        <ol className="bs-steps">
          {flowPlan.steps.map((step, i) => (
            <li key={i} className="bs-step">
              <span className="bs-step__n" aria-hidden="true">
                {i + 1}
              </span>
              <div className="bs-step__fields">
                <input className="sh-input bs-step__title" value={step.title} onChange={(e) => patchPlanStep(i, { title: e.target.value })} disabled={flowBuild?.running === true} aria-label={`Step ${i + 1} title`} data-testid={`flow-plan-title-${i}`} />
                <input
                  className="sh-input"
                  value={step.goal}
                  onChange={(e) => patchPlanStep(i, { goal: e.target.value })}
                  disabled={flowBuild?.running === true}
                  placeholder="What this screen should do, in your words"
                  aria-label={`Step ${i + 1} generation goal`}
                  data-testid={`flow-plan-goal-${i}`}
                />
                <select className="bs-select" value={step.intent} onChange={(e) => patchPlanStep(i, { intent: e.target.value })} disabled={flowBuild?.running === true} aria-label={`Step ${i + 1} purpose`} data-testid={`flow-plan-intent-${i}`}>
                  {intents.map((id) => (
                    <option key={id} value={id}>
                      {purpose(id)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bs-step__actions">
                {flowBuild === null ? (
                  <>
                    <button type="button" className="sh-icon-btn" disabled={i === 0} onClick={() => movePlanStep(i, -1)} aria-label={`Move step ${i + 1} up`} title="Move up" data-testid={`flow-plan-up-${i}`}>
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                        <path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </button>
                    <button type="button" className="sh-icon-btn" disabled={i === flowPlan.steps.length - 1} onClick={() => movePlanStep(i, 1)} aria-label={`Move step ${i + 1} down`} title="Move down" data-testid={`flow-plan-down-${i}`}>
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </button>
                    <button type="button" className="sh-icon-btn bs-danger" onClick={() => removePlanStep(i)} aria-label={`Remove step ${i + 1}`} title="Remove" data-testid={`flow-plan-remove-${i}`}>
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </button>
                  </>
                ) : (
                  <button type="button" className="sh-btn" disabled={flowBuild.running || buildBusy} onClick={() => void driveStep(i, flowBuild.flowId, flowBuild.stepIds, flowPlan)} data-testid={`flow-build-step-${i}`}>
                    Build this step
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="bs-plan__foot">
          {flowBuild === null && (
            <button type="button" className="sh-btn sh-btn--quiet" onClick={addPlanStep} data-testid="flow-plan-add">
              Add a step
            </button>
          )}
          <span className="bs-spacer" />
          <span className="bs-note" data-testid="flow-drive-status">
            {flowBuild === null
              ? `${flowPlan.steps.length} step${flowPlan.steps.length === 1 ? "" : "s"}, built one at a time${stepSpacingMs(activeModel) > 0 ? " with a pause between them" : ""}.`
              : flowBuild.running
                ? `Building step ${(flowBuild.at ?? 0) + 1} of ${flowBuild.stepIds.length}…`
                : "The steps ran. Keep each result below; each already goes into its step."}
          </span>
          {flowBuild === null && (
            <button type="button" className="sh-btn sh-btn--primary" disabled={flowPlan.steps.length === 0 || planBusy || buildBusy} onClick={() => void acceptPlan()} data-testid="flow-plan-accept">
              Create the journey and build its steps
            </button>
          )}
        </div>
      </section>
    ) : null;

  const starterGrid = (
    <ul className="bs-grid" data-testid="build-starters">
      {drawable.map(({ starter: s, emitted }) => (
        <li key={s.exampleId} className="bs-card" data-starter={s.exampleId}>
          <StarterThumb starter={s} emitted={emitted!} />
          <div className="bs-card__body">
            <h3 className="bs-card__name">
              <button type="button" className="bs-card__go" onClick={() => startScreen(s)} disabled={buildBusy} aria-label={`Start from ${s.name}`} data-testid={`starter-${s.exampleId}`}>
                {s.name}
              </button>
            </h3>
            <p className="bs-card__meta">{s.subtitle}</p>
          </div>
        </li>
      ))}
    </ul>
  );
  const starterNote = (
    <p className="bs-sub">
      {activeModel === "scripted"
        ? `Each one replays the worked example pictured, through ${system}’s checks, so you can see a result straight away.`
        : "Each one gives the model the example’s brief. The result is new, so it may differ from the picture."}
    </p>
  );
  const unavailableNote =
    undrawable.length > 0 ? (
      <p className="bs-sub bs-unavailable" data-testid="build-starters-unavailable">
        Not offered here: {undrawable.map((p) => p.starter.name).join(", ")}.{" "}
        {undrawable.some((p) => p.casualties.length > 0)
          ? `${undrawable.length === 1 ? "It uses" : "They use"} components Composer can’t draw yet (${[...new Set(undrawable.flatMap((p) => p.casualties))].join(", ")}).`
          : `Composer can’t draw ${undrawable.length === 1 ? "it" : "them"} yet.`}
      </p>
    ) : null;
  const journeyGrid =
    journeys.length > 0 ? (
      <ul className="bs-grid bs-grid--journeys" data-testid="journey-starters">
        {journeys.map((j) => (
          <li key={j.id} className="bs-card bs-card--journey" data-journey={j.id}>
            <div className="bs-card__body">
              <h3 className="bs-card__name">
                <button type="button" className="bs-card__go" onClick={() => startJourney(j)} disabled={planBusy || flowBuild?.running === true} aria-label={`Outline the journey: ${j.name}`} data-testid={`journey-${j.id}`}>
                  {j.name}
                </button>
              </h3>
              <p className="bs-card__meta">{j.summary}</p>
              <ol className="bs-trail" aria-label="Steps">
                {j.steps.map((s) => (
                  <li key={s.title}>{s.title}</li>
                ))}
              </ol>
            </div>
          </li>
        ))}
      </ul>
    ) : null;

  const statusText = buildBusy
    ? "Building: working out what you need, then building and checking it."
    : buildTurns.length
      ? `${buildTurns.length} result${buildTurns.length === 1 ? "" : "s"}. Latest: ${
          buildTurns.at(-1)?.kind === "vocab-gap"
            ? "needs a component the design system does not have."
            : buildTurns.at(-1)?.progress.outcome === "passed"
              ? "passed every check."
              : buildTurns.at(-1)?.progress.outcome
                ? "stopped at a check."
                : (buildTurns.at(-1)?.progress.status ?? "")
        }`
      : "";

  const examples = (
    <section className={`bs-section${replayOnly ? " bs-section--lead" : ""}`} aria-labelledby={`${ids}-ex`}>
      <h2 className="bs-h2" id={`${ids}-ex`}>
        Start from an example
      </h2>
      {starterNote}
      {starterGrid}
      {unavailableNote}
    </section>
  );
  const journeysSection = journeyGrid && (
    <section className="bs-section" aria-labelledby={`${ids}-jr`}>
      <h2 className="bs-h2" id={`${ids}-jr`}>
        Or outline a whole journey
      </h2>
      <p className="bs-sub">An outline of several screens, written in advance for {system}. You edit it before anything is built.</p>
      {journeyGrid}
    </section>
  );
  const intro = (
    <>
      {introHidden === false && (
        <section className="bs-intro" data-testid="build-intro" aria-labelledby={`${ids}-intro`}>
          <div className="bs-intro__head">
            <h2 className="bs-h2" id={`${ids}-intro`}>
              How Build works
            </h2>
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => hideIntro(true)} data-testid="build-intro-dismiss">
              Hide
            </button>
          </div>
          <ol className="bs-intro__steps">
            <li>
              <span className="bs-intro__n" aria-hidden="true">
                1
              </span>
              <p className="bs-intro__title">Describe it</p>
              <p className="bs-intro__text">Say what the screen is for, in your own words, or start from an example.</p>
            </li>
            <li>
              <span className="bs-intro__n" aria-hidden="true">
                2
              </span>
              <p className="bs-intro__title">Built from {system}, then checked</p>
              <p className="bs-intro__text">Only the design system&rsquo;s own components are used, and every result is checked against its rules.</p>
            </li>
            <li>
              <span className="bs-intro__n" aria-hidden="true">
                3
              </span>
              <p className="bs-intro__title">Keep what&rsquo;s right</p>
              <p className="bs-intro__text">Keep a result to add it to the project&rsquo;s screens. Nothing is kept until you do.</p>
            </li>
          </ol>
          {tourStarter && !tour && (
            <button type="button" className="sh-btn" onClick={startTour} data-testid="build-tour-start">
              Walk me through a first build
            </button>
          )}
        </section>
      )}
      {introHidden === true && (
        <p className="bs-sub">
          <button type="button" className="bs-link" onClick={() => hideIntro(false)} data-testid="build-intro-show">
            How Build works
          </button>
        </p>
      )}
    </>
  );
  const composing = (
    <>
      {!tourBesideResult && tourPart}
      {composerBox}
      {availability}
    </>
  );

  return (
    <section className={`bs${started ? " bs--working" : ""}`} data-testid={started ? "build-workspace" : "build-home"} aria-labelledby={`${ids}-h1`}>
      <style>{SHELL_CSS + STUDIO_CSS}</style>
      {started ? (
        <header className="bs-head">
          <h1 className="bs-h1" id={`${ids}-h1`}>
            Create
          </h1>
          <p className="bs-sub">Results are newest first. Nothing is added to the project until you keep it.</p>
          <button type="button" className="sh-btn sh-btn--quiet bs-head__more" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)} data-testid="build-show-starters">
            Starting points
          </button>
          {/* V4.1 (K4): how exploring here relates to reusable work, and the way there. The walkthrough's last step says
              the same, so the two are never shown together. */}
          {!tour && (
          <p className="bs-bridge" data-testid="build-bridge">
            Build is for exploring. When a screen is worth reusing, start a composition for it: an agent fills it with different data, and each version is
            approved before agents use it.{" "}
            <button type="button" className="bs-link" onClick={() => onNavigate("compositions")}>
              Open Compositions
            </button>
          </p>
          )}
        </header>
      ) : (
        <header className="bs-hero">
          <h1 className="bs-title" id={`${ids}-h1`}>
            What would you like to make?
          </h1>
          {replayOnly ? (
            <p className="bs-lead">
              Start from one of {system}&rsquo;s worked examples. Composer builds it from the system&rsquo;s own components and checks it against its rules as you
              watch. Nothing is added to the project until you keep it.
            </p>
          ) : (
            <p className="bs-lead">
              Describe a screen, or a journey across several, in your own words. Composer builds it from {system}&rsquo;s own components and checks it against the
              system&rsquo;s rules before you keep anything.
            </p>
          )}
        </header>
      )}
      {/* One live region, in one place in every state, so the change from the first visit to the working view does not
          remount it and lose an announcement. */}
      <p role="status" aria-live="polite" className="bs-status" data-testid="build-status">
        {statusText}
      </p>

      {/* V5 (criterion 16): the request box keeps one place in the tree whatever the model list says, so a late answer
          does not take focus or the selection from someone typing; the sections before and after it reorder. Without a
          model the starting points come first (V4.1, K3); with one, or once there are results, the request does. */}
      <div className="bs-around">
        {!started && replayOnly && (
          <>
            {examples}
            {journeysSection}
          </>
        )}
      </div>
      <section className={!started && replayOnly ? "bs-section" : "bs-own"} aria-labelledby={`${ids}-own`}>
        <h2 className={!started && replayOnly ? "bs-h2" : "bs-sr"} id={`${ids}-own`}>
          {!started && replayOnly ? "Or describe your own" : "Describe what to make"}
        </h2>
        {composing}
      </section>
      <div className="bs-around">
        {started ? (
          <>
            {moreOpen && (
              <div className="bs-more" data-testid="build-more">
                <h2 className="bs-h2">Start from an example</h2>
                {starterNote}
                {starterGrid}
                {unavailableNote}
                {journeyGrid && (
                  <>
                    <h2 className="bs-h2">Or outline a journey</h2>
                    {journeyGrid}
                  </>
                )}
              </div>
            )}
            {planEditor}
            <div className="bs-turns">
              {[...buildTurns].reverse().filter((turn) => !hiddenTurn?.(turn)).map((turn) => (
                <Fragment key={turn.id}>
                  {tourBesideResult && turn.id === tourTurn!.id && tourPart}
                  <TurnBlock turn={turn} intoFlowStep={intoFlowStep} />
                </Fragment>
              ))}
            </div>
          </>
        ) : replayOnly ? (
          intro
        ) : (
          <>
            {intro}
            {examples}
            {journeysSection}
          </>
        )}
      </div>
    </section>
  );
}

/**
 * A starter's picture: the worked example a replay plays, emitted and drawn by the same path as a build's result
 * (TurnCanvas: `browserEmit`, the project's preview registry, its canvas scope), scaled down. Inert and hidden from
 * assistive technology: the card's button names it, and nothing inside can be pressed, typed in or focused.
 */
type Emitted = { messages: unknown[]; catalog: unknown };

/** A starter's example, emitted as a build's result is (TurnCanvas); or, when it cannot be, the components that stop it. */
function pictureOf(contract: Record<string, unknown> | null | undefined, profile: Record<string, unknown> | null | undefined, starter: ScreenStarter): { emitted: Emitted | null; casualties: string[] } {
  if (!contract || !profile) return { emitted: null, casualties: [] };
  try {
    const result = browserEmit(contract, profile, [{ name: `starter-${starter.exampleId}`, surface: starter.surface }]);
    const surface = result.surfaces[0];
    if (surface?.messages && surface.messages.length) return { emitted: { messages: surface.messages, catalog: result.catalog }, casualties: [] };
    const casualties = [...(surface?.error ?? "").matchAll(/component '([\w-]+)' is a declared casualty/g)].map((m) => m[1]!);
    return { emitted: null, casualties };
  } catch {
    return { emitted: null, casualties: [] };
  }
}

function StarterThumb({ starter, emitted }: { starter: ScreenStarter; emitted: Emitted }) {
  const { manifest } = useComposer();
  const registryId = manifest?.previewRegistry;
  // V6a: the shared Thumbnail. A starting point says on its picture when part of it is a wireframe: its card does not.
  return (
    <Thumbnail
      content={{
        kind: "picture",
        picture: { catalog: emitted.catalog, registry: registryFor(registryId, emitted.catalog), messages: emitted.messages, drawingKey: drawingKeyOf(emitted) },
        tag: drawnAs({ ok: true, emitted }, registryId),
      }}
      className="bs-thumb"
      scaleClassName="bs-thumb__scale"
      canvas="starter"
      scope={canvasScopeFor(registryId)}
      testId={`starter-thumb-${starter.exampleId}`}
    />
  );
}

const STUDIO_CSS = `
.bs { max-width: 1120px; font-family: var(--sans); color: var(--fg-body); }
.bs-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.bs-mono { font-family: var(--mono); font-size: 12px; color: var(--fg-dim); }
.bs-link { padding: 0; font: inherit; color: var(--green-bright); background: none; border: 0; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.bs-link:hover { color: var(--fg); }
.bs-link:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; border-radius: 2px; }
.bs-spacer { flex: 1 1 auto; }
.bs-hero { margin: 4px 0 22px; }
.bs-title { margin: 0 0 10px; font-family: var(--sans); font-size: clamp(28px, 3.6vw, 40px); font-weight: 600; line-height: 1.12; letter-spacing: -0.015em; color: var(--fg); text-transform: none; text-wrap: balance; }
.bs-lead { margin: 0; max-width: 62ch; font-size: 16px; line-height: 1.55; color: var(--fg-body); }
.bs-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 0 0 14px; }
.bs-h1 { margin: 0; font-family: var(--sans); font-size: 22px; font-weight: 600; letter-spacing: -0.01em; color: var(--fg); text-transform: none; }
.bs-head .bs-sub { margin: 0; }
.bs-head__more { margin-left: auto; }
.bs-h2 { margin: 0 0 4px; font-family: var(--sans); font-size: 17px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; }
.bs-h2:focus { outline: none; }
.bs-h2:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.bs-sub { margin: 0 0 14px; font-size: 14px; line-height: 1.5; color: var(--fg-dim); max-width: 70ch; }
.bs-note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); }
.bs-note strong { color: var(--fg); font-weight: 600; }

.bs-compose { position: relative; background: var(--bg-1); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px 10px; transition: border-color .12s, box-shadow .12s; }
.bs-compose:focus-within { border-color: var(--green); box-shadow: 0 0 0 3px var(--green-glow, rgba(126,150,82,.25)); }
.bs-compose__top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.bs-compose__hint { font-size: 13px; color: var(--fg-dim); }
.bs-kind { display: inline-flex; gap: 2px; padding: 2px; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; }
.bs-kind [role="radio"] { min-height: 32px; padding: 0 12px; font: inherit; font-family: var(--sans); font-size: 13px; color: var(--fg-dim); background: transparent; border: 0; border-radius: 6px; cursor: pointer; }
.bs-kind [role="radio"][aria-checked="true"] { color: var(--fg); background: var(--bg-2); font-weight: 600; box-shadow: inset 0 0 0 1px var(--line); }
.bs-kind [role="radio"]:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 1px; }
.bs-prompt { display: block; width: 100%; min-height: 76px; margin: 6px 0 4px; padding: 10px 2px; font-family: var(--sans); font-size: 17px; line-height: 1.45; color: var(--fg); background: transparent; border: 0; resize: vertical; }
.bs-prompt::placeholder { color: var(--fg-faint); }
.bs-prompt:focus { outline: none; }
.bs-compose__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 8px; border-top: 1px solid var(--line); }
.bs-select { min-height: 36px; max-width: 100%; padding: 0 8px; font: inherit; font-family: var(--sans); font-size: 13px; color: var(--fg-body); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
.bs-select--quiet { background: transparent; }
.bs-select:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 1px; }
.bs-opt { min-height: 36px; padding: 0 10px; font-size: 13px; }
.bs-chev { transition: transform .12s; }
.bs-opt[aria-expanded="true"] .bs-chev { transform: rotate(180deg); }
.bs-options[hidden] { display: none; }
.bs-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 4px 20px; margin-top: 10px; padding-top: 12px; border-top: 1px solid var(--line); }
.bs-options .sh-field { margin: 0 0 8px; }
.bs-options__notes { display: grid; gap: 8px; grid-column: 1 / -1; }

.bs-avail { display: flex; gap: 12px; align-items: flex-start; margin: 12px 0 0; padding: 12px 14px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; }
.bs-avail__mark { flex: none; width: 8px; height: 8px; margin-top: 7px; border-radius: 50%; background: var(--fg-faint); box-shadow: 0 0 0 3px var(--bg-2); }
.bs-avail__title { margin: 0 0 2px; font-size: 14px; font-weight: 600; color: var(--fg); }
.bs-avail__text { margin: 0; font-size: 14px; line-height: 1.5; color: var(--fg-body); max-width: 78ch; }
.bs-avail--compact { padding: 8px 12px; }
.bs-avail--compact .bs-avail__title { display: inline; margin-right: 6px; }
.bs-avail--compact .bs-avail__text { display: inline; font-size: 13px; color: var(--fg-dim); }
.bs-status { min-height: 20px; margin: 8px 0 0; font-size: 13px; color: var(--fg-dim); }
.bs-status:empty { min-height: 0; margin: 0; }
.bs-avail__body { display: grid; gap: 6px; justify-items: start; min-width: 0; }
.bs-avail__go { margin: 2px 0 0 -10px; padding: 0 10px; color: var(--green-bright); }
.bs-bridge { flex: 1 1 100%; margin: 2px 0 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); max-width: 92ch; }

.bs-tour { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px 16px; margin: 0 0 12px; padding: 12px 14px; background: var(--bg-2); border: 1px solid var(--green); border-radius: 10px; }
.bs-tour__count { flex: none; margin: 2px 0 0; font-size: 12px; font-weight: 600; color: var(--green-bright); white-space: nowrap; }
.bs-tour__body { flex: 1 1 320px; display: grid; gap: 6px; justify-items: start; }
.bs-tour__title { margin: 0; font-size: 14px; font-weight: 600; color: var(--fg); }
.bs-tour__title:focus { outline: none; }
.bs-tour__title:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; border-radius: 2px; }
.bs-turns > .bs-tour { margin: 14px 0 0; scroll-margin-top: 16px; }
.bs-own { margin: 0; }
.bs-empty { margin: 6px 0 0; font-size: 13px; line-height: 1.45; color: var(--fg); text-align: end; }
.bs-empty:empty { margin: 0; }
.bs-tour__text { margin: 0; font-size: 14px; line-height: 1.5; color: var(--fg-body); max-width: 70ch; }
.bs-tour__actions { display: flex; flex-wrap: wrap; gap: 8px; }

.bs-intro { margin: 28px 0 0; padding: 18px 20px 20px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 12px; }
.bs-intro__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.bs-intro__head .bs-h2 { margin: 0; }
.bs-intro__steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px 24px; margin: 0 0 16px; padding: 0; list-style: none; }
.bs-intro__n { display: inline-grid; place-items: center; width: 24px; height: 24px; margin-bottom: 8px; font-size: 12px; font-weight: 600; color: var(--green-bright); border: 1px solid var(--green); border-radius: 50%; }
.bs-intro__title { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--fg); }
.bs-intro__text { margin: 0; font-size: 14px; line-height: 1.5; color: var(--fg-dim); }

.bs-section { margin: 36px 0 0; }
.bs-section--lead { margin-top: 4px; }
.bs-section > .bs-h2 + .bs-compose { margin-top: 10px; }
.bs-more { margin: 18px 0 8px; padding: 16px 0 4px; border-top: 1px solid var(--line); }
.bs-more .bs-h2 + .bs-sub { margin-bottom: 12px; }
.bs-more .bs-grid + .bs-h2 { margin-top: 24px; }
.bs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.bs-grid--journeys { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
.bs-card { position: relative; display: flex; flex-direction: column; min-width: 0; overflow: hidden; background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; transition: border-color .12s, transform .12s; }
.bs-card:hover { border-color: var(--fg-faint); }
.bs-card:focus-within { border-color: var(--green); }
.bs-card__body { padding: 10px 12px 12px; }
.bs-card__name { margin: 0; font-family: var(--sans); font-size: 14px; font-weight: 600; line-height: 1.35; color: var(--fg); text-transform: none; letter-spacing: 0; }
.bs-card__go { padding: 0; font: inherit; color: inherit; text-align: left; background: none; border: 0; cursor: pointer; }
.bs-card__go::after { content: ""; position: absolute; inset: 0; z-index: 2; border-radius: 10px; }
.bs-card__go:focus-visible { outline: none; }
.bs-card__go:focus-visible::after { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.bs-card__go[disabled] { cursor: progress; }
.bs-card__meta { margin: 2px 0 0; font-size: 13px; line-height: 1.45; color: var(--fg-dim); }
.bs-thumb { position: relative; height: 150px; overflow: hidden; border-bottom: 1px solid var(--line); }
.bs-thumb::after { content: ""; position: absolute; inset: auto 0 0 0; height: 28px; background: linear-gradient(to bottom, transparent, rgba(0,0,0,.06)); pointer-events: none; }
.bs-thumb__scale { width: 250%; padding: 24px; transform: scale(0.4); transform-origin: top left; pointer-events: none; }
.bs-unavailable { margin-top: 12px; }
.bs-card--journey .bs-card__body { padding: 14px 16px 16px; }
.bs-trail { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; counter-reset: step; }
.bs-trail li { counter-increment: step; display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px 3px 4px; font-size: 12px; color: var(--fg-body); background: var(--bg-2); border: 1px solid var(--line); border-radius: 999px; }
.bs-trail li::before { content: counter(step); display: inline-grid; place-items: center; width: 18px; height: 18px; font-size: 11px; font-weight: 600; color: var(--fg-dim); background: var(--bg); border-radius: 50%; }

.bs-plan { margin: 18px 0 8px; padding: 16px 18px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 12px; }
.bs-plan__head { display: grid; gap: 4px; margin-bottom: 12px; }
.bs-plan__name { max-width: 420px; }
.bs-steps { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.bs-step { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 0 0; border-top: 1px solid var(--line); }
.bs-step__n { display: inline-grid; place-items: center; width: 26px; height: 26px; margin-top: 7px; font-size: 12px; font-weight: 600; color: var(--fg-dim); border: 1px solid var(--line); border-radius: 50%; }
.bs-step__fields { display: grid; grid-template-columns: minmax(140px, 1fr) minmax(200px, 2fr) minmax(150px, 1fr); gap: 8px; min-width: 0; }
.bs-step__title { font-weight: 600; }
.bs-step__actions { display: flex; gap: 2px; align-items: center; margin-top: 2px; }
.bs-danger:hover { color: var(--err); }
.bs-plan__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); }

/* A wireframe part inside a native canvas draws with the canvas's own ink, not the shell's dark-theme tokens: the
   composition stage's rule (library.tsx, .cl-frame), applied to Build's results and pictures. */
.bs [data-project-canvas][data-design-system] > *, .bs [data-project-canvas][data-astryx-canvas] > * { --fg: currentColor; --line: color-mix(in srgb, currentColor 32%, transparent); --bg-1: color-mix(in srgb, currentColor 5%, transparent); }
.bs-turns { margin-top: 8px; }
.bs-turns > article { padding: 18px 0 !important; scroll-margin-top: 120px; }
/* V4.1 (K5): the newest result is first; it is always tall enough to be scrolled to the top, so its picture comes into
   view with it even while it is the only one and is still drawing. */
.bs-turns > article:first-child { min-height: calc(100vh - 140px); }
.bs-turns > article:focus { outline: none; }
.bs-turns > article:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 4px; border-radius: 4px; }

@media (max-width: 760px) {
  .bs-step__fields { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 480px) {
  .bs-hero { margin-bottom: 16px; }
  .bs-title { font-size: 26px; }
  .bs-lead { font-size: 15px; }
  .bs-compose { padding: 8px 10px; }
  .bs-compose__hint { display: none; }
  .bs-prompt { min-height: 64px; font-size: 16px; }
  .bs-compose__bar .sh-btn--primary { flex: 1 1 auto; }
  .bs-kind [role="radio"], .bs-select, .bs-opt { min-height: 44px; }
  .bs-grid { grid-template-columns: minmax(0, 1fr); }
  .bs-step { grid-template-columns: auto minmax(0, 1fr); }
  .bs-step__actions { grid-column: 2; }
}
@media (prefers-reduced-motion: reduce) { .bs-compose, .bs-card, .bs-chev { transition: none; } }
@media (forced-colors: active) { .bs-kind [role="radio"][aria-checked="true"] { outline: 2px solid Highlight; } .bs-card__go:focus-visible::after { outline-color: Highlight; } }
`;
