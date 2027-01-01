"use client";

/**
 * V6b: a journey's outline on the stage (docs/repositioning/d1-publication/v6/V6.0.md, sections 3.5 and 4; criterion
 * 5). An outline is several steps in order, each a title, a sentence and a purpose, written by the planner or in
 * advance for the design system. The designer edits it here before anything is created.
 *
 * - **With no model,** each step is shown the design system's example closest to its words, when one is close enough
 *   (suggest.ts): "Suggested example · shadcn/ui", with **Change…** beside it. A step that no example is close to waits,
 *   and says so: an unrelated example is never put in a step to make the journey look complete. A step's screen can
 *   also be chosen by hand, or a suggestion declined.
 * - **With a model,** steps without a chosen screen are drafted one at a time once the journey is created; each draft
 *   joins Not kept and goes into its step when kept.
 * - **Create the journey** saves it through the project's one flow funnel (`saveFlows`). Suggested examples are put in
 *   their steps as the examples themselves, never copied; their cards say "Suggested example" for the session.
 * - **Where pressing it drafts with a model that is sent words** (H3), what is sent stands above the button and is said
 *   with it, as in New…, and on the pilot what is kept stands under it. The Build page opens this editor without New….
 *
 * Nothing here makes a draft without a model: a no-model outline creates a journey of examples and waiting steps.
 */
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { describeCalls, flowPlanSourceNote, intentLabel, type FlowPlan } from "@dspack-studio/composer-core";
import { composerCopy, ollamaSaved, pilotKeeps } from "../../../app/disclosure";
import { mintStepId, nextFlowId } from "../../../app/flows";
import { useHostedAccess } from "../../../app/hosted-access";
import { useComposer } from "../../../app/state";
import { providerCopy, stepSpacingMs } from "../../../app/views/build-view";
import { LazyThumb } from "./canvas";
import { ScreenPicker } from "./picker";
import type { Screens } from "./screens";
import { markSuggested } from "./session";
import { closeExample, type Candidate } from "./suggest";
import { focusLater } from "../focus-later";
import { focusAfter } from "../../confirm/put";
import { Ask, useQuestion } from "../../confirm/question";
import { Receipt, backSaid, pressedIn, type Pressed } from "../../confirm/receipt";
import { arrange, placeOf, take, type Receipt as Kept } from "../../confirm/receipts";

/** An outline step, with the screen the designer chose for it: an id, `null` to leave it waiting, or none chosen. */
type OutlineStep = FlowPlan["steps"][number] & { chosen?: string | null };

/** A removed step, kept whole (CSA-3): its title, sentence, purpose and its screen as chosen, suggested or left waiting. */
interface GoneStep extends Kept<OutlineStep> {
  /** What it was called when it was removed. */
  name: string;
  /** Its Remove, and where its row stood, as it was pressed. */
  pressed: Pressed | null;
}
/** What stands beside an outline: a key for each of its steps, in their order, and the receipts of the steps removed from it. */
interface Beside {
  keys: readonly string[];
  gone: readonly GoneStep[];
}
/**
 * CSA-3 (CONFIRMATION-RECEIPTS.md, RR-D3 and RR-D4): a step has no id. Its key is made here, in memory, and held **beside** the outline, never on
 * a step, so no key can reach the created journey or a file. The receipts are held with it. An outline this editor's own edits did not make from one
 * that has them (a new outline, a replaced one, another project's) has none; nor has any after a reload.
 */
const beside = new WeakMap<FlowPlan, Beside>();
let made = 0;
function besideOf(plan: FlowPlan): Beside {
  let b = beside.get(plan);
  if (!b || b.keys.length !== plan.steps.length) beside.set(plan, (b = { keys: plan.steps.map(() => `step ${++made}`), gone: [] }));
  return b;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface OutlineStageProps {
  system: string;
  screens: Screens;
  registryId: string | undefined;
  makesDrafts: boolean;
  /** A journey's name made unique among the project's (V5.0 D5). */
  uniqueName: (name: string) => string;
  onCreated: (flowId: string) => void;
  onDiscard: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

export function OutlineStage({ system, screens, registryId, makesDrafts, uniqueName, onCreated, onDiscard, headingRef }: OutlineStageProps) {
  const { contract, flows, saveFlows, runBuild, activeModel, buildBusy, flowComposition, setFlowComposition, activeProject, notify, mode, configuredProviders } = useComposer();
  const hosted = useHostedAccess();
  const ids = useId();
  const [creating, setCreating] = useState(false);
  const [picking, setPicking] = useState<number | null>(null);
  const question = useQuestion();
  const pickButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const plan = flowComposition.plan;
  const steps = (plan?.steps ?? []) as OutlineStep[];
  const intents = useMemo(() => ((contract?.intents ?? []) as Array<{ id: string }>).map((i) => i.id), [contract]);
  const purpose = (id: string) => intentLabel((contract ?? {}) as Record<string, unknown>, id);
  const candidates = useMemo<Candidate[]>(
    () => screens.examples.map((s) => ({ id: s.id, name: s.name, intent: s.intent, ...(s.prompt ? { prompt: s.prompt } : {}), drawable: s.drawn.ok })),
    [screens.examples],
  );

  /** One edit of the outline. What stands beside it goes with it, as the edit leaves it: the keys in the steps' order, and the receipts. */
  const setPlan = (next: (p: FlowPlan, b: Beside) => FlowPlan | { plan: FlowPlan; beside: Beside }) =>
    setFlowComposition((c) => {
      if (!c.plan) return c;
      const was = besideOf(c.plan);
      const made = next(c.plan, was);
      const [plan, now] = "plan" in made ? [made.plan, made.beside] : [made, was];
      if (plan !== c.plan) beside.set(plan, now);
      return { ...c, plan };
    });
  const patch = (at: number, change: Partial<OutlineStep>) => setPlan((p) => ({ ...p, steps: p.steps.map((s, i) => (i === at ? { ...s, ...change } : s)) }));
  const move = (at: number, delta: -1 | 1) =>
    setPlan((p, b) => {
      const to = at + delta;
      if (to < 0 || to >= p.steps.length) return p;
      const [next, keys] = [p.steps.slice(), b.keys.slice()];
      [next[at], next[to]] = [next[to]!, next[at]!];
      [keys[at], keys[to]] = [keys[to]!, keys[at]!];
      return { plan: { ...p, steps: next }, beside: { ...b, keys } };
    });
  /**
   * CSA-3: remove the step that has `key`, never the one at a position: a press that arrives before the list is drawn again finds it gone. The
   * whole step is kept, with where it stood, and a receipt takes its place (confirm/receipt.tsx).
   */
  const remove = (key: string, pressed: Pressed | null) =>
    setPlan((p, b) => {
      const at = b.keys.indexOf(key);
      if (at < 0) return p;
      const shown = arrange(b.keys, b.gone);
      const step = p.steps[at] as OutlineStep;
      const mine = take<OutlineStep>(shown, shown.findIndex((x) => !x.receipt && x.key === key), structuredClone(step));
      if (!mine) return p;
      return { plan: { ...p, steps: p.steps.filter((_, i) => i !== at) }, beside: { keys: b.keys.filter((k) => k !== key), gone: [...b.gone, { ...mine, name: step.title.trim() || `Step ${at + 1}`, pressed }] } };
    });
  /** Put a removed step back, whole: after the nearest step that stood before it and is still there, else before the nearest after it, else last. */
  const back = (n: number) =>
    setPlan((p, b) => {
      const r = b.gone.find((x) => x.n === n);
      if (!r?.item || b.keys.includes(r.key)) return p;
      const at = placeOf(b.keys, r);
      const [next, keys] = [p.steps.slice(), b.keys.slice()];
      next.splice(at, 0, r.item);
      keys.splice(at, 0, r.key);
      return { plan: { ...p, steps: next }, beside: { keys, gone: b.gone.filter((x) => x !== r) } };
    });
  const add = () =>
    setPlan((p, b) => ({ plan: { ...p, steps: [...p.steps, { title: `Step ${p.steps.length + 1}`, goal: "", intent: intents[0] ?? "" }] }, beside: { ...b, keys: [...b.keys, `step ${++made}`] } }));
  /** The step the focus goes to once it is drawn again: the one put back. */
  const toFocus = useRef<{ key: string; byKey: boolean } | null>(null);
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const to = toFocus.current;
    const at = to && plan ? besideOf(plan).keys.indexOf(to.key) : -1;
    // The step itself, not its title: a key repeated on Put back would be typed into a field, and a tap would raise a phone's keyboard.
    const el = at < 0 ? null : list.current?.querySelector<HTMLElement>(`[data-testid="flow-plan-step-${at}"]`);
    if (!to || !el) return;
    toFocus.current = null;
    focusAfter(el, to.byKey);
  });

  /** What a step gets: the screen chosen for it, else (with no model) the closest example, else nothing. */
  const pickFor = (s: OutlineStep): { id: string; suggested: boolean } | null => {
    if (s.chosen !== undefined) return s.chosen ? { id: s.chosen, suggested: false } : null;
    if (makesDrafts) return null;
    const close = closeExample(`${s.title} ${s.goal}`, candidates);
    return close ? { id: close.id, suggested: true } : null;
  };

  if (!plan) return null;
  const busy = creating || buildBusy;
  /** Whether pressing Create drafts steps, and whether the model that would is sent their words (H3). */
  const drafts = makesDrafts && steps.some((s) => !pickFor(s));
  const sendsWords = drafts && activeModel !== "" && activeModel !== "scripted";
  const pilotsWords = sendsWords && activeModel === "hosted-ai" && !!hosted;
  const { keys, gone } = besideOf(plan);
  const shown = arrange(keys, gone);

  const create = async () => {
    if (busy || steps.length === 0) return;
    setCreating(true);
    try {
      const flowId = nextFlowId(flows.map((f) => f.id));
      const taken = new Set<string>();
      const picks = steps.map(pickFor);
      const flowSteps = steps.map((s, i) => {
        const id = mintStepId(s.title, taken);
        taken.add(id);
        // V5.0 D4: the outline's sentence for a step is kept while it waits for its screen and after.
        const description = s.goal.trim().slice(0, 240);
        return { id, title: s.title, surfaceId: picks[i]?.id ?? "", ...(description ? { description } : {}) };
      });
      const name = uniqueName(plan.name.trim() || "Untitled journey");
      const created = await saveFlows([...flows, { id: flowId, name, description: flowComposition.goal.trim().slice(0, 240), steps: flowSteps }]);
      if (!created.saved) return;
      markSuggested(
        activeProject?.id,
        flowId,
        flowSteps.filter((_, i) => picks[i]?.suggested).map((s) => s.id),
      );
      const toDraft = makesDrafts ? steps.map((s, i) => ({ s, i })).filter(({ i }) => !picks[i]) : [];
      const stepIds = flowSteps.map((s) => s.id);
      setFlowComposition((c) => ({ ...c, plan: null, build: toDraft.length ? { flowId, stepIds, running: true, at: 0 } : null }));
      onCreated(flowId);
      const subject = `outline:${flowId}`;
      for (let n = 0; n < toDraft.length; n++) {
        const { s, i } = toDraft[n]!;
        if (n > 0 && stepSpacingMs(activeModel) > 0) await sleep(stepSpacingMs(activeModel));
        notify(`Drafting step ${i + 1} of “${name}”…`, "progress", subject);
        setFlowComposition((c) => (c.build ? { ...c, build: { ...c.build, at: i } } : c));
        const outcome = await runBuild({ goal: s.goal.trim() || s.title, modelRef: activeModel, intentOverride: s.intent, flowStepHint: { flowId, stepId: stepIds[i]!, title: s.title } });
        if (outcome !== "passed") {
          notify(`Step ${i + 1} of “${name}” was not drafted, so the rest wait. Each waiting step can be drafted from the journey.`, "failure", subject);
          break;
        }
        if (n === toDraft.length - 1) notify(`The steps of “${name}” are drafted. Keep each draft from the list; it goes into its step.`, "fact", subject);
      }
      setFlowComposition((c) => (c.build ? { ...c, build: { ...c.build, running: false, at: null } } : c));
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="bw-plan" data-testid="flow-plan-editor" aria-labelledby={`${ids}-h`}>
      <div className="bw-plan__head">
        <h2 className="bw-plan__h" id={`${ids}-h`} tabIndex={-1} ref={headingRef}>
          The journey’s outline
        </h2>
        <p className="bw-hint" data-testid="flow-plan-source">
          {flowPlanSourceNote(plan, flowComposition.planCalls)}
        </p>
        {flowComposition.planCalls && flowComposition.planCalls.length > 0 && (
          <p className="bw-hint bw-mono" data-testid="flow-plan-receipt">
            {describeCalls(flowComposition.planCalls)}
          </p>
        )}
      </div>
      <label className="bw-field bw-plan__name">
        <span className="bw-label">Journey name</span>
        <input className="bw-input" value={plan.name} onChange={(e) => setPlan((p) => ({ ...p, name: e.target.value }))} disabled={busy} data-testid="flow-plan-name" />
      </label>
      <ol className="bw-plan__steps" ref={list}>
        {shown.map((it, place) => {
          if (it.receipt) {
            const r = it.receipt;
            const lost = !!r.item?.chosen && !screens.byId.get(r.item.chosen);
            return (
              <li key={`receipt ${r.n}`} className="bw-ostep-gone">
                <Receipt
                  n={r.n}
                  words={`Removed “${r.name}”.`}
                  notes={lost ? ["The screen chosen for it is gone. It comes back with that choice, and waits for a screen like any step."] : undefined}
                  pressed={r.pressed}
                  back={
                    busy
                      ? undefined
                      : (button, byKey) => {
                          backSaid(button, `“${r.name}” is back.${lost ? " The screen chosen for it is gone." : ""}`);
                          toFocus.current = { key: r.key, byKey };
                          back(r.n);
                        }
                  }
                  backName={`Put back ${r.name}`}
                  backClass="sh-btn sh-btn--quiet"
                  testId={`flow-plan-gone-${shown.slice(0, place).filter((x) => x.receipt).length}`}
                />
              </li>
            );
          }
          const i = keys.indexOf(it.key);
          const step = steps[i]!;
          const pick = pickFor(step);
          const screen = pick ? screens.byId.get(pick.id) ?? null : null;
          return (
            <li key={i} className="bw-ostep" tabIndex={-1} data-testid={`flow-plan-step-${i}`}>
              <span className="bw-ostep__n" aria-hidden="true">
                {i + 1}
              </span>
              <div className="bw-ostep__fields">
                <input className="bw-input bw-ostep__title" value={step.title} onChange={(e) => patch(i, { title: e.target.value })} disabled={busy} aria-label={`Step ${i + 1} title`} data-testid={`flow-plan-title-${i}`} />
                <input className="bw-input" value={step.goal} onChange={(e) => patch(i, { goal: e.target.value })} disabled={busy} placeholder="What this step is for, in your words" aria-label={`Step ${i + 1} sentence`} data-testid={`flow-plan-goal-${i}`} />
                <select className="bw-input" value={step.intent} onChange={(e) => patch(i, { intent: e.target.value })} disabled={busy} aria-label={`Step ${i + 1} purpose`} data-testid={`flow-plan-intent-${i}`}>
                  {intents.map((id) => (
                    <option key={id} value={id}>
                      {purpose(id)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bw-ostep__actions">
                <button type="button" className="bw-tool bw-tool--icon" aria-disabled={i === 0 || busy || undefined} onClick={() => i > 0 && !busy && move(i, -1)} aria-label={`Move step ${i + 1} earlier`} title="Move earlier" data-testid={`flow-plan-up-${i}`}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                    <path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <button type="button" className="bw-tool bw-tool--icon" aria-disabled={i === steps.length - 1 || busy || undefined} onClick={() => i < steps.length - 1 && !busy && move(i, 1)} aria-label={`Move step ${i + 1} later`} title="Move later" data-testid={`flow-plan-down-${i}`}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <button type="button" className="bw-tool bw-tool--icon bw-danger" aria-disabled={busy || undefined} onClick={(e) => !busy && remove(it.key, pressedIn(e.currentTarget, e.currentTarget.closest("li")))} aria-label={`Remove step ${i + 1}`} title="Remove" data-testid={`flow-plan-remove-${i}`}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              </div>
              <div className="bw-ostep__screen">
                {screen ? (
                  <>
                    <div className="bw-ostep__pick" data-testid={pick!.suggested ? `flow-plan-suggested-${i}` : `flow-plan-chosen-${i}`}>
                      <span className="bw-ostep__thumb">
                        <LazyThumb drawn={screen.drawn} registryId={registryId} />
                      </span>
                      <span className="bw-item__text">
                        <span className="bw-item__name">{screen.name}</span>
                        <span className="bw-item__meta">{pick!.suggested ? `Suggested example · ${system}` : screen.reference ? `Example · ${system}` : "Screen"}</span>
                      </span>
                    </div>
                    <button
                      ref={(el) => {
                        pickButtons.current[i] = el;
                      }}
                      type="button"
                      className="sh-btn sh-btn--quiet"
                      aria-label={`Change the screen for step ${i + 1}`}
                      onClick={() => setPicking(i)}
                      disabled={busy}
                      data-testid={`flow-plan-change-${i}`}
                    >
                      Change…
                    </button>
                    <button type="button" className="sh-btn sh-btn--quiet" aria-label={`Leave step ${i + 1} waiting`} onClick={() => {
                        patch(i, { chosen: null });
                        // The button leaves with the pick; focus goes to the step's Choose a screen… (V6 close, A5).
                        focusLater(() => pickButtons.current[i], { frames: 1 });
                      }} disabled={busy} data-testid={`flow-plan-wait-${i}`}>
                      Leave it waiting
                    </button>
                  </>
                ) : (
                  <>
                    <div className="bw-ostep__wait">
                      {makesDrafts && step.chosen === undefined ? (
                        <p className="bw-ostep__words" data-testid={`flow-plan-drafted-${i}`}>
                          Drafted when the journey is created
                        </p>
                      ) : step.chosen === null ? (
                        <p className="bw-ostep__words" data-testid={`flow-plan-waiting-${i}`}>
                          Waits for its screen
                        </p>
                      ) : (
                        <>
                          <p className="bw-ostep__words" data-testid={`flow-plan-waiting-${i}`}>
                            No example is close to “{step.title}”
                          </p>
                          <p className="bw-hint">It waits for its screen. Choose one now, or later from the journey.</p>
                        </>
                      )}
                    </div>
                    <button
                      ref={(el) => {
                        pickButtons.current[i] = el;
                      }}
                      type="button"
                      className="sh-btn sh-btn--quiet"
                      aria-label={`Choose a screen for step ${i + 1}`}
                      onClick={() => setPicking(i)}
                      disabled={busy}
                      data-testid={`flow-plan-choose-${i}`}
                    >
                      Choose a screen…
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {question.asked === "outline" ? (
        <Ask
          q={question}
          title="Discard the outline?"
          act={{ label: "Discard it", run: () => (onDiscard(), "The outline is discarded."), doing: "Discarding the outline…", focusElsewhere: true, leaves: true, className: "sh-btn sh-btn--danger", testId: "flow-plan-discard-confirm" }}
          keep={{ label: "Don’t discard", className: "sh-btn", testId: "flow-plan-discard-keep" }}
          className="bw-confirm"
          testId="flow-plan-discard-question"
        >
          Its {steps.length === 1 ? "one step" : `${steps.length} steps`} and what you typed in {steps.length === 1 ? "it" : "them"} are lost: an outline is not kept, and this can’t be undone. Your screens and journeys stay as they are.
        </Ask>
      ) : (
        <>
        {sendsWords && (
          <p className="bw-plan__sends" id={`${ids}-sends`} data-testid="outline-sends">
            {composerCopy(activeModel, ollamaSaved(configuredProviders), providerCopy(activeModel))}
          </p>
        )}
        <div className="bw-plan__foot">
          <button type="button" className="sh-btn sh-btn--quiet" onClick={add} disabled={busy} data-testid="flow-plan-add">
            Add a step
          </button>
          <span className="bw-spacer" />
          <button type="button" className="sh-btn sh-btn--quiet cf-asks" {...question.asks("outline", "instead")} disabled={busy} data-testid="flow-plan-discard">
            Discard the outline
          </button>
          <button
            type="button"
            className="sh-btn sh-btn--primary"
            aria-disabled={steps.length === 0 || busy || undefined}
            aria-describedby={sendsWords ? `${ids}-sends${pilotsWords ? ` ${ids}-kept` : ""}` : undefined}
            onClick={() => void create()}
            data-testid="flow-plan-accept"
          >
            {busy ? "Creating…" : drafts ? "Create the journey and draft its steps" : "Create the journey"}
          </button>
        </div>
        {pilotsWords && (
          <p className="bw-plan__kept" id={`${ids}-kept`} data-testid="pilot-kept">
            {pilotKeeps(mode === "agent")}
          </p>
        )}
        </>
      )}
      {picking !== null && (
        <ScreenPicker
          title={`Choose a screen for step ${picking + 1}`}
          screens={screens}
          registryId={registryId}
          currentId={pickFor(steps[picking]!)?.id}
          onPick={(id) => {
            const at = picking;
            setPicking(null);
            patch(at, { chosen: id });
            focusLater(() => pickButtons.current[at], { frames: 1 });
          }}
          onCancel={() => {
            const at = picking;
            setPicking(null);
            focusLater(() => pickButtons.current[at], { frames: 1 });
          }}
        />
      )}
    </section>
  );
}
