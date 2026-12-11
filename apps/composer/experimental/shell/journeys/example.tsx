"use client";

/**
 * V6b: an example on the stage (docs/repositioning/d1-publication/v6/V6.0.md, section 4; criterion 5). One of the
 * design system's own worked examples, read-only and never a draft. A band above its artboard says what it is and
 * offers its two ways on:
 *
 * - **Use in a journey…** puts the example itself into a journey at a chosen place. Nothing is copied: the step shows
 *   the design system's example, and says so.
 * - **Make it my screen…** keeps a distinct copy among the project's screens, under a unique name the designer can
 *   change, with the example it came from recorded as its source. The example itself is unchanged.
 *
 * A1: the copy records its source in an `x-source` record (`exampleCopyEntry`; STRUCTURED-PROVENANCE.md): the kind
 * "example-copy", the example's id and name as they are now, and the design system's name and version. It survives a
 * reload, and the screen's Inspector reads it back (`provenance.ts`). The description is left for the designer: no
 * sentence is written into it. The record says where the screen came from, never that it is still the same.
 *
 * A request made with no model opens its closest example here, with a sentence that says it was not made from the
 * request (section 4): an example is never presented as a screen made for the designer's words.
 */
import { useEffect, useId, useRef, useState } from "react";
import { exampleCopyEntry, sourceSystemOf } from "@dspack-studio/composer-core";
import { mintStepId, nextFlowId } from "../../../app/flows";
import { nextChatExampleId } from "../../../app/projects";
import { useComposer } from "../../../app/state";
import { lintOneSurface } from "../../../app/validation";
import { Artboard } from "./artboard";
import { uniqueJourneyName } from "./model";
import { uniqueScreenName } from "./names";
import type { Screen } from "./screens";
import { focusLater } from "../focus-later";

export interface ExampleStageProps {
  screen: Screen;
  system: string;
  registryId: string | undefined;
  /** The no-model request this example answers, when it was opened for one. */
  askedFor: string | null;
  /** The kept copy is selected on the stage. */
  onMine: (id: string) => void;
  /** The journey it went into is opened on its step. */
  onUsed: (flowId: string, at: number) => void;
}

type Open = null | "mine" | "use";

export function ExampleStage({ screen, system, registryId, askedFor, onMine, onUsed }: ExampleStageProps) {
  const { contract, saveContract, flows, saveFlows, notify, busy, activeModel, selectableModels } = useComposer();
  // W2: Example replay chosen while a model is there is said as that, not as "no model".
  const replayChosen = activeModel === "scripted" && selectableModels.some((m) => m !== "scripted");
  const ids = useId();
  const [open, setOpen] = useState<Open>(null);
  const [error, setError] = useState<string | null>(null);
  const mineButton = useRef<HTMLButtonElement>(null);
  const useButton = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const journeyField = useRef<HTMLSelectElement>(null);
  const examples = ((contract?.examples ?? []) as Array<{ id: string; name?: string }>) ?? [];
  // B5: a copy's name is unique among every screen the project shows, the design system's examples included, so a copy
  // is never offered (or kept under) the name of the example it was made from.
  const screenNames = examples.map((e) => e.name ?? e.id);
  const [name, setName] = useState("");
  const [journey, setJourney] = useState("");
  const [position, setPosition] = useState("");
  useEffect(() => {
    setOpen(null);
    setError(null);
  }, [screen.id]);

  const close = (back: Open) => {
    setOpen(null);
    setError(null);
    focusLater(() => (back === "mine" ? mineButton : useButton).current, { frames: 1 });
  };
  const start = (which: Exclude<Open, null>) => {
    setError(null);
    if (which === "mine") setName(uniqueScreenName(screen.name, screenNames));
    else {
      const first = flows[0];
      setJourney(first?.id ?? "+");
      setPosition(String((first?.steps.length ?? 0) + 1));
    }
    setOpen(which);
    focusLater(() => (which === "mine" ? nameField : journeyField).current, { frames: 1 });
  };

  const makeMine = async () => {
    if (!contract || busy) return;
    const chosen = uniqueScreenName(name.trim() || screen.name, screenNames);
    const id = nextChatExampleId(examples.map((e) => e.id));
    // A1: the copy's source is recorded, or nothing is kept: a copy is never written without saying where it came from.
    const sourceSystem = sourceSystemOf(contract);
    let entry: ReturnType<typeof exampleCopyEntry>;
    try {
      if (!sourceSystem) throw new Error("no design system name");
      entry = exampleCopyEntry({
        id,
        intent: screen.intent,
        name: chosen,
        surface: screen.surface,
        example: { id: screen.id, name: screen.name, prompt: screen.prompt },
        system: sourceSystem,
      });
    } catch {
      setError(`Where “${screen.name}” came from can’t be recorded, so a copy isn’t kept.`);
      return;
    }
    // The copy goes through the same check every kept screen does; a copy the rules refuse is not kept.
    const errors = lintOneSurface(id, entry.surface, contract).filter((f) => f.severity === "error");
    if (errors.length > 0) {
      setError(`“${screen.name}” doesn’t pass ${system}’s rules now, so a copy can’t be kept.`);
      return;
    }
    const outcome = await saveContract({ ...contract, examples: [...examples, entry] }, { label: `Keep “${chosen}”` });
    if (!outcome.saved) {
      setError(outcome.reason === "refused" ? `It was not kept: ${outcome.messages.join("; ")}` : `It was not kept: ${outcome.message}`);
      return;
    }
    setOpen(null);
    notify(`Kept “${chosen}”. It is one of your screens now; ${system}’s example is unchanged.`, "confirmation", `mine:${screen.id}`);
    onMine(id);
  };

  const target = flows.find((f) => f.id === journey) ?? null;
  const useIt = async () => {
    if (busy) return;
    const at = Math.max(0, Math.min(Number(position) - 1, target?.steps.length ?? 0));
    const flowId = target?.id ?? null;
    const taken = new Set((target?.steps ?? []).map((s) => s.id));
    const step = { id: mintStepId(screen.name, taken), title: screen.name, surfaceId: screen.id };
    let next = flows;
    let name = target?.name ?? "";
    let id = flowId;
    if (!target) {
      // No journey yet: a new one, named for the example.
      id = nextFlowId(flows.map((f) => f.id));
      name = uniqueJourneyName(`Journey with ${screen.name}`, flows.map((f) => f.name));
      next = [...flows, { id, name, steps: [step] }];
    } else {
      next = flows.map((f) => (f.id === target.id ? { ...f, steps: [...f.steps.slice(0, at), step, ...f.steps.slice(at)] } : f));
    }
    const saved = await saveFlows(next);
    if (!saved.saved) {
      setError(saved.reason === "refused" ? `It was not added: ${saved.messages.join("; ")}` : `It was not added: ${saved.message}`);
      return;
    }
    setOpen(null);
    notify(`Added ${system}’s example “${screen.name}” to “${name}” as step ${target ? at + 1 : 1}.`, "confirmation", `use:${screen.id}`);
    onUsed(id!, target ? at : 0);
  };

  return (
    <div className="bw-board bw-board--example">
      <div className="bw-example-band" data-testid="bw-example-band">
        <p className="bw-example-band__text">
          An example from {system}. Use it in a journey as it is, or make your own copy to change.
        </p>
        <div className="bw-actions">
          <button ref={useButton} type="button" className="sh-btn" aria-expanded={open === "use"} aria-controls={`${ids}-use`} onClick={() => (open === "use" ? close("use") : start("use"))} data-testid="bw-use-in-journey">
            Use in a journey…
          </button>
          <button ref={mineButton} type="button" className="sh-btn sh-btn--primary" aria-expanded={open === "mine"} aria-controls={`${ids}-mine`} onClick={() => (open === "mine" ? close("mine") : start("mine"))} data-testid="bw-make-mine">
            Make it my screen…
          </button>
        </div>
      </div>
      {askedFor !== null && (
        <p className="bw-example-asked" role="status" data-testid="bw-example-asked">
          {replayChosen ? "Example replay is chosen" : "No model is connected"}, so this is {system}’s closest example, not a screen made from your words: “{askedFor}”.
        </p>
      )}

      {open === "mine" && (
        <form
          className="bw-inline-form"
          id={`${ids}-mine`}
          aria-labelledby={`${ids}-mine-title`}
          onSubmit={(e) => {
            e.preventDefault();
            void makeMine();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close("mine");
            }
          }}
          data-testid="bw-make-mine-form"
        >
          <p className="bw-inline-form__title" id={`${ids}-mine-title`}>
            Keep your own copy
          </p>
          <p className="bw-hint">It becomes one of the project’s screens, and you can change it. {system}’s example stays as it is.</p>
          <label className="bw-field">
            <span className="bw-label">Name</span>
            <input ref={nameField} className="bw-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} data-testid="bw-make-mine-name" />
          </label>
          {error && (
            <p className="bw-error" role="alert" data-testid="bw-make-mine-error">
              {error}
            </p>
          )}
          <div className="bw-actions">
            <button type="submit" className="sh-btn sh-btn--primary" aria-disabled={busy !== null || undefined} data-testid="bw-make-mine-confirm">
              Keep my copy
            </button>
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => close("mine")} data-testid="bw-make-mine-cancel">
              Cancel
            </button>
          </div>
        </form>
      )}

      {open === "use" && (
        <form
          className="bw-inline-form"
          id={`${ids}-use`}
          aria-labelledby={`${ids}-use-title`}
          onSubmit={(e) => {
            e.preventDefault();
            void useIt();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close("use");
            }
          }}
          data-testid="bw-use-form"
        >
          <p className="bw-inline-form__title" id={`${ids}-use-title`}>
            Use it in a journey
          </p>
          <p className="bw-hint">The step shows {system}’s example as it is. To change it, make it your screen first.</p>
          <div className="bw-inline-form__row">
            <label className="bw-field">
              <span className="bw-label">Journey</span>
              <select
                ref={journeyField}
                className="bw-input"
                value={journey}
                onChange={(e) => {
                  setJourney(e.target.value);
                  const f = flows.find((x) => x.id === e.target.value);
                  setPosition(String((f?.steps.length ?? 0) + 1));
                }}
                data-testid="bw-use-journey"
              >
                {flows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
                <option value="+">A new journey</option>
              </select>
            </label>
            {target && (
              <label className="bw-field">
                <span className="bw-label">As step</span>
                <select className="bw-input" value={position} onChange={(e) => setPosition(e.target.value)} data-testid="bw-use-position">
                  {target.steps.map((s, i) => (
                    <option key={s.id} value={String(i + 1)}>
                      {i + 1} · before “{s.title}”
                    </option>
                  ))}
                  <option value={String(target.steps.length + 1)}>{target.steps.length + 1} · at the end</option>
                </select>
              </label>
            )}
          </div>
          {error && (
            <p className="bw-error" role="alert" data-testid="bw-use-error">
              {error}
            </p>
          )}
          <div className="bw-actions">
            <button type="submit" className="sh-btn sh-btn--primary" aria-disabled={busy !== null || undefined} data-testid="bw-use-confirm">
              Add to the journey
            </button>
            <button type="button" className="sh-btn sh-btn--quiet" onClick={() => close("use")} data-testid="bw-use-cancel">
              Cancel
            </button>
          </div>
        </form>
      )}

      <Artboard drawn={screen.drawn} registryId={registryId} name={screen.name} system={system} />
    </div>
  );
}
