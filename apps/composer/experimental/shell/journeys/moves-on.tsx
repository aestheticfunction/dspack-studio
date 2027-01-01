"use client";

/**
 * V5-3 (V5.0 section 3, D2 and D3): what moves a step on, drawn in the step's Inspector.
 *
 * - One row per action name, labelled with the quoted words of every control that sends it; ticking adds the name to
 *   `advanceOn` once, unticking removes it whole.
 * - The label carries the honesty: after a ticked row, "· goes to step N", or "· ends the journey" on the last step
 *   or on one an existing `terminal` marks. No control writes `terminal`.
 * - Controls that send nothing are named as unable to move on; a screen with nothing to press says only Next moves on.
 * - A stale name (lint `unknown-action`) is shown with Remove, the only way one leaves `advanceOn`.
 * - The V5 review, condition V3: a control drawn as a wireframe can't be pressed, so it is named as such and is never a
 *   row; a name ticked earlier stays, with Remove, and is a row again wherever the design system draws its control.
 * - Action names themselves are shown only under Technical details (inspector.tsx).
 */
import { useRef } from "react";
import type { FlowStep } from "@dspack-studio/composer-core";
import { nameInWords, quoted, removeStaleName, toggleMovesOn, unableSentence, wireframedSentence, type MovesOn } from "./model";
import { focusLater } from "../focus-later";

export function MovesOnField({ step, number, total, moves, titleId, onSave }: { step: FlowStep; number: number; total: number; moves: MovesOn | null; titleId: string; onSave: (patch: Partial<FlowStep>) => Promise<unknown> }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // A step whose screen cannot be drawn keeps its names untouched; there is nothing to choose from until it can.
  if (!moves) return null;
  const where = step.terminal || number === total ? "ends the journey" : `goes to step ${number + 1}`;
  const save = (next: string[]) => onSave({ advanceOn: next.length > 0 ? next : undefined });
  const headId = `${titleId}-moves`;
  return (
    <section className="bw-field-group bw-moves" role="group" aria-labelledby={headId} data-testid="bw-moves-on">
      <h3 className="bw-label" id={headId} ref={heading} tabIndex={-1}>
        Moves on when someone presses
      </h3>
      {moves.rows.length > 0 && (
        <ul className="bw-moves__rows">
          {moves.rows.map((row) => (
            <li key={row.name}>
              <label className="bw-check">
                <input type="checkbox" checked={row.checked} onChange={(e) => void save(toggleMovesOn(step.advanceOn, row.name, e.target.checked))} />
                <span>
                  {quoted(row.words)}
                  {row.checked && <span className="bw-moves__where"> · {where}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {moves.none && <p className="bw-dim">Nothing on this screen sends anything, so only Next moves on.</p>}
      {moves.wireframed.length > 0 && (
        <p className="bw-dim" data-testid="bw-moves-on-wireframed">
          {wireframedSentence(
            moves.wireframed.flatMap((r) => r.words),
            moves.rows.length === 0,
          )}
        </p>
      )}
      {moves.unable.length > 0 && <p className="bw-dim">{unableSentence(moves.unable)}</p>}
      {moves.wireframed
        .filter((row) => row.checked)
        .map((row) => (
          <div className="bw-stale" key={row.name} data-testid="bw-moves-on-wireframed-ticked">
            <p>{quoted(row.words)} was chosen to move this step on, but it can’t be pressed here.</p>
            <button
              type="button"
              className="sh-btn sh-btn--quiet"
              aria-label={`Remove ${quoted(row.words)}`}
              onClick={async () => {
                await save(removeStaleName(step.advanceOn, row.name));
                focusLater(() => heading.current, { frames: 1 });
              }}
            >
              Remove
            </button>
          </div>
        ))}
      {moves.stale.map((name) => {
        const words = nameInWords(name);
        return (
          <div className="bw-stale" key={name} data-testid="bw-moves-on-stale">
            <p>“{words}” is no longer on this screen.</p>
            <button
              type="button"
              className="sh-btn sh-btn--quiet"
              aria-label={`Remove “${words}”`}
              onClick={async () => {
                await save(removeStaleName(step.advanceOn, name));
                focusLater(() => heading.current, { frames: 1 });
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
    </section>
  );
}
