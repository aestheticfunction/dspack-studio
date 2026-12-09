"use client";

/**
 * V5: choosing a screen for a step (V5.0 sections 2 and 4). The shell's own dialog (`Modal`): focus stays inside, Escape
 * or Cancel closes it, and focus returns to what opened it. Kept screens come first; the design system's examples are
 * behind their disclosure, and the ones it refuses now are not offered.
 */
import { useRef, type Ref } from "react";
import { Modal } from "../shell-ui";
import { LazyThumb, drawnAs } from "./canvas";
import type { Screen, Screens } from "./screens";

export function ScreenPicker({
  title,
  screens,
  registryId,
  currentId,
  onPick,
  onCancel,
}: {
  title: string;
  screens: Screens;
  registryId: string | undefined;
  currentId: string | undefined;
  onPick: (id: string) => void;
  onCancel: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const kept = screens.kept.filter((s) => s.drawn.ok);
  const first = useRef<HTMLButtonElement>(null);
  return (
    <Modal title={title} onClose={onCancel} testId="bw-picker" wide initial={kept.length ? first : cancel}>
      {kept.length === 0 ? (
        <p className="sh-dialog__text">No screens are kept yet. Build one, or start from one of the design system’s examples.</p>
      ) : (
        <ul className="bw-pick" aria-label="Screens">
          {kept.map((s, i) => (
            <PickItem key={s.id} screen={s} registryId={registryId} current={s.id === currentId} onPick={onPick} buttonRef={i === 0 ? first : undefined} />
          ))}
        </ul>
      )}
      {screens.examples.length > 0 && (
        <details className="bw-examples bw-examples--pick" open={kept.length === 0}>
          <summary>The design system’s examples ({screens.examples.length})</summary>
          <ul className="bw-pick" aria-label="The design system’s examples">
            {screens.examples.map((s) => (
              <PickItem key={s.id} screen={s} registryId={registryId} current={s.id === currentId} onPick={onPick} example />
            ))}
          </ul>
        </details>
      )}
      <div className="sh-dialog__actions">
        <button ref={cancel} type="button" className="sh-btn" onClick={onCancel} data-testid="bw-picker-cancel">
          Cancel
        </button>
      </div>
    </Modal>
  );
}

function PickItem({ screen, registryId, current, onPick, example, buttonRef }: { screen: Screen; registryId: string | undefined; current: boolean; onPick: (id: string) => void; example?: boolean; buttonRef?: Ref<HTMLButtonElement> }) {
  // The picture is too small for its corner tag, so the card says it in words, as Build's list does.
  const wire = drawnAs(screen.drawn, registryId);
  return (
    <li>
      <button ref={buttonRef} type="button" className="bw-pick__item" aria-current={current || undefined} onClick={() => onPick(screen.id)} data-testid={`bw-pick-${screen.id}`}>
        <span className="bw-item__thumb">
          <LazyThumb drawn={screen.drawn} registryId={registryId} say />
        </span>
        <span className="bw-item__text">
          <span className="bw-item__name">{screen.name}</span>
          <span className="bw-item__meta">
            {example ? "Example" : "Screen"}
            {screen.purpose ? ` · ${screen.purpose}` : ""}
            {wire ? ` · ${wire}` : ""}
            {current ? " · chosen now" : ""}
          </span>
        </span>
      </button>
    </li>
  );
}
