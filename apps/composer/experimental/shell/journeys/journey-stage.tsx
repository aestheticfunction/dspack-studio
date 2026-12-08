"use client";

/**
 * V5: a journey on Build's stage (V5.0 sections 6 to 8). The line above the artboard says which step is selected and
 * what it is; the artboard draws its screen, readable and not operable in Edit. A step in one of the three states
 * (waiting, removed, refused) says so in plain words, with its ways out, and nothing is drawn.
 *
 * V5-1 draws the selected step. The strip, the focus stops and Outline are V5-2's; Walk through is V5-4's.
 */
import { useRef, useState } from "react";
import type { Flow } from "@dspack-studio/composer-core";
import { useComposer } from "../../../app/state";
import type { Layout } from "../../workspace/frame";
import { Artboard } from "./artboard";
import { patchStep, stepState, titleShown } from "./model";
import { ScreenPicker } from "./picker";
import type { Screens } from "./screens";
import type { Mode, Stop } from "./selection";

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
  onBuildForStep: (flowId: string, stepId: string, sentence: string) => void;
  onOpenScreen: (id: string) => void;
}

export function JourneyStage({ journey, at, screens, registryId, onBuildForStep, onOpenScreen }: JourneyStageProps) {
  const { flows, saveFlows } = useComposer();
  const [picking, setPicking] = useState(false);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const total = journey.steps.length;
  const index = Math.min(Math.max(at, 0), Math.max(total - 1, 0));
  const step = journey.steps[index];

  if (!step) {
    return (
      <div className="bw-journey" data-testid="bw-journey">
        <div className="bw-board bw-board--empty">
          <p className="bw-line" data-testid="bw-step-line">
            <span className="bw-line__what">No steps yet</span>
          </p>
          <p className="bw-dim">A journey puts screens in order, to walk through them. Add its first step to start.</p>
        </div>
      </div>
    );
  }

  const screen = step.surfaceId ? screens.byId.get(step.surfaceId) ?? null : null;
  const state = stepState(step, new Set(screens.byId.keys()), (id) => !(screens.byId.get(id)?.drawn.ok ?? false));
  const own = titleShown(step, screen?.name ?? null);
  const name = own || screen?.name || step.title;
  const sentence = step.description?.trim() || "";
  const save = (surfaceId: string) => void saveFlows(patchStep(flows, journey.id, step.id, { surfaceId }));
  const refocus = () => requestAnimationFrame(() => chooseButton.current?.focus());

  const chooser = (label: string) => (
    <button ref={chooseButton} type="button" className="sh-btn" onClick={() => setPicking(true)} data-testid="bw-stage-choose">
      {label}
    </button>
  );

  return (
    <div className="bw-journey" data-testid="bw-journey" data-state={state}>
      <div className="bw-board">
        <p className="bw-line" data-testid="bw-step-line">
          <span className="bw-line__what">
            Step {index + 1} of {total}
          </span>
          <span className="bw-line__name">{name}</span>
          {own && screen && <span className="bw-line__screen">{screen.name}</span>}
          {sentence && <span className="bw-line__sentence">{sentence}</span>}
        </p>
        {state === "ready" && screen && <Artboard drawn={screen.drawn} registryId={registryId} name={screen.name} width={560} />}
        {state === "refused" && screen && (
          <Artboard drawn={screen.drawn} registryId={registryId} name={screen.name} width={560}>
            <div className="bw-actions">
              <button type="button" className="sh-btn" onClick={() => onOpenScreen(screen.id)} data-testid="bw-stage-open">
                Open this screen
              </button>
              {chooser("Choose another screen…")}
            </div>
          </Artboard>
        )}
        {state === "waiting" && (
          <div className="bw-artboard bw-artboard--state" data-testid="bw-stage-waiting">
            <p className="bw-artboard__lead">Waiting for its screen</p>
            {sentence && <p>{sentence}</p>}
            <div className="bw-actions">
              <button type="button" className="sh-btn sh-btn--primary" onClick={() => onBuildForStep(journey.id, step.id, sentence || step.title)} data-testid="bw-stage-build">
                Build this screen
              </button>
              {chooser("Choose a screen…")}
            </div>
          </div>
        )}
        {state === "removed" && (
          <div className="bw-artboard bw-artboard--state" data-testid="bw-stage-removed">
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
      </div>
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
