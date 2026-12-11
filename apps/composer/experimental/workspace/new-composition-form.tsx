"use client";

/**
 * New composition (D1.3a, AC51; V4: a dialog). A project's dialog has two ways in, as tabs:
 *
 * - Start blank: a name and a purpose from the project's own contract intents; the composition is made by
 *   `blankComposition` and stored by the caller, exactly as the inline form made it before V4.
 * - From a block: what the caller lists there (a project's blocks accepted in Build, each promoted through the same
 *   confirmation as before; the Sample's own blocks), or, when there is nothing, where blocks come from.
 *
 * The Sample never had a blank start (its compositions are the sample's own, and the blocks it can promote): its dialog
 * holds only From a block. The dialog is the shell's `Modal`: it keeps focus inside, Escape closes it, and focus returns
 * to the button that opened it.
 */
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Modal, SHELL_CSS } from "../shell/shell-ui";
import { purposeGuide } from "./new-composition";
import type { Binding } from "./runtime";

/** What a purpose that cannot be completed here is listed as: its name, and what it needs that cannot be added. */
const lacking = (p: { label: string; missing: string[] }) => `${p.label} — needs ${p.missing.length <= 1 ? p.missing.join("") : `${p.missing.slice(0, -1).join(", ")} and ${p.missing.at(-1)}`}`;

type Way = "blank" | "block";

export function NewCompositionDialog({
  binding,
  sample,
  create,
  fromBlock,
  onClose,
  initialWay,
  initialFill,
}: {
  binding: Binding;
  /** V6b: where the dialog opens when Build's Reuse started it: from the screen's block, or blank. */
  initialWay?: Way;
  /** B6: Build's Reuse started it from a screen: its name, its purpose, and the screen's name to say so. */
  initialFill?: { name: string; purpose: string; screen: string };
  /** The Sample: no blank start, only its blocks. */
  sample: boolean;
  create: (input: { name: string; purpose: string }) => Promise<string | null>;
  /** The From a block tab's content: the caller's block list, or its empty state. */
  fromBlock: ReactNode;
  onClose: () => void;
}) {
  const purposes = sample ? [] : purposeGuide(binding);
  const [way, setWay] = useState<Way>(sample ? "block" : (initialWay ?? "blank"));
  const [name, setName] = useState(initialFill?.name ?? "");
  // No purpose is chosen for the designer (condition 1): it decides which rule judges the draft. Started from a screen
  // (B6), it is the purpose the designer's screen already has, where it can be chosen here; otherwise none.
  const [purpose, setPurpose] = useState(() => (initialFill && purposes.some((p) => p.id === initialFill.purpose && !p.unavailable) ? initialFill.purpose : ""));
  const [problem, setProblem] = useState<{ text: string; at: "name" | "purpose" | "create" } | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const purposeRef = useRef<HTMLSelectElement>(null);
  const tabs = useRef<Record<Way, HTMLButtonElement | null>>({ blank: null, block: null });
  const id = useId();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setProblem({ text: "Give the composition a name.", at: "name" });
      nameRef.current?.focus();
      return;
    }
    if (!purposes.some((p) => p.id === purpose && !p.unavailable)) {
      setProblem({ text: "Choose what its first screen is for.", at: "purpose" });
      purposeRef.current?.focus();
      return;
    }
    setBusy(true);
    const p = await create({ name, purpose });
    setBusy(false);
    // On success the caller closes the dialog and opens the new draft.
    if (p) setProblem({ text: p, at: "create" });
  };

  // WAI-ARIA tabs: Left and Right move between the two, Home and End to either end; activation follows focus.
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const order: Way[] = ["blank", "block"];
    const at = order.indexOf(way);
    const next = e.key === "ArrowRight" ? order[(at + 1) % 2] : e.key === "ArrowLeft" ? order[(at + 1) % 2] : e.key === "Home" ? "blank" : e.key === "End" ? "block" : null;
    if (!next) return;
    e.preventDefault();
    setWay(next);
    tabs.current[next]?.focus();
  };

  const chosen = purposes.find((p) => p.id === purpose);
  const available = purposes.filter((p) => !p.unavailable);
  const unavailable = purposes.filter((p) => p.unavailable);
  const blank = (
    <form className="nc-form" onSubmit={submit} data-testid="new-composition-form" noValidate>
      <div className="sh-field">
        <label className="sh-field__label" htmlFor={`${id}-name`}>
          Name
        </label>
        <input
          ref={nameRef}
          id={`${id}-name`}
          className="sh-input"
          value={name}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => {
            setName(e.target.value);
            if (problem?.at === "name") setProblem(null);
          }}
          placeholder="Notification settings"
          aria-describedby={problem?.at === "name" ? `${id}-problem` : undefined}
          aria-invalid={problem?.at === "name" ? true : undefined}
          data-testid="new-composition-name"
        />
      </div>
      <div className="sh-field">
        <label className="sh-field__label" htmlFor={`${id}-purpose`}>
          What its first screen is for
        </label>
        <select
          ref={purposeRef}
          id={`${id}-purpose`}
          className="sh-input"
          value={purpose}
          aria-required="true"
          onChange={(e) => {
            setPurpose(e.target.value);
            if (problem?.at === "purpose") setProblem(null);
          }}
          aria-describedby={`${id}-purpose-hint${problem?.at === "purpose" ? ` ${id}-problem` : ""}`}
          aria-invalid={problem?.at === "purpose" ? true : undefined}
          data-testid="new-composition-purpose"
        >
          <option value="" disabled>
            Choose a purpose
          </option>
          {available.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
          {unavailable.length > 0 && (
            <optgroup label="Can’t be completed here yet">
              {unavailable.map((p) => (
                <option key={p.id} value={p.id} disabled>
                  {lacking(p)}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <p className="sh-field__hint" id={`${id}-purpose-hint`} data-testid="new-composition-purpose-hint">
          {chosen ? [chosen.about, chosen.needs].filter(Boolean).join(" ") : "It decides which design rules check the screen."}
        </p>
      </div>
      {initialFill && (
        <p className="nc-note" data-testid="new-composition-from">
          Named after “{initialFill.screen}”{purpose === initialFill.purpose && purpose ? ", for the same purpose" : ""}. Its layout, actions and approval are not carried over.
        </p>
      )}
      {problem && (
        <p className="nc-problem" role="alert" id={`${id}-problem`} data-testid="new-composition-problem">
          {problem.text}
        </p>
      )}
      <p className="nc-note">It starts as a draft, kept on this device for this project. Nothing is approved until you approve it.</p>
      <div className="sh-dialog__actions">
        <button type="button" className="sh-btn" onClick={onClose} data-testid="new-composition-cancel">
          Cancel
        </button>
        <button type="submit" className="sh-btn sh-btn--primary" disabled={busy} data-testid="new-composition-create">
          Create draft
        </button>
      </div>
    </form>
  );

  return (
    <Modal
      title="New composition"
      description={sample ? `In the Sample, a new composition starts from one of the ${binding.label} blocks. The block itself does not change.` : `A reusable screen, checked and drawn with ${binding.label}.`}
      initial={sample ? undefined : nameRef}
      onClose={onClose}
      testId="new-composition-dialog"
      wide
    >
      <style>{SHELL_CSS + DIALOG_CSS}</style>
      {sample ? (
        <div className="nc-blocks">{fromBlock}</div>
      ) : (
        <>
          <div className="nc-tabs" role="tablist" aria-label="How to start">
            {(["blank", "block"] as Way[]).map((w) => (
              <button
                key={w}
                ref={(el) => void (tabs.current[w] = el)}
                role="tab"
                id={`${id}-tab-${w}`}
                aria-selected={way === w}
                aria-controls={`${id}-panel-${w}`}
                tabIndex={way === w ? 0 : -1}
                className="nc-tab"
                onClick={() => setWay(w)}
                onKeyDown={onTabKey}
                data-testid={`new-composition-tab-${w}`}
              >
                {w === "blank" ? "Start blank" : "From a block"}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`${id}-panel-blank`} aria-labelledby={`${id}-tab-blank`} hidden={way !== "blank"} className="nc-panel">
            {blank}
          </div>
          <div role="tabpanel" id={`${id}-panel-block`} aria-labelledby={`${id}-tab-block`} hidden={way !== "block"} className="nc-panel nc-blocks" tabIndex={0}>
            {fromBlock}
            <div className="sh-dialog__actions">
              <button type="button" className="sh-btn" onClick={onClose}>
                Cancel
              </button>
            </div>
          </div>
        </>
      )}
      {sample && (
        <div className="sh-dialog__actions">
          <button type="button" className="sh-btn" onClick={onClose} data-testid="new-composition-cancel">
            Cancel
          </button>
        </div>
      )}
    </Modal>
  );
}

/** A project's From a block, before anything was accepted from a block in Build: where blocks come from. */
export function FromBlockEmpty({ label }: { label: string }) {
  return (
    <div className="nc-empty" data-testid="from-block-empty">
      <p className="nc-empty__title">No blocks to start from yet</p>
      <p className="nc-empty__text">
        Blocks are ready-made patterns in {label}, such as a record manager or a step-by-step guide. Build makes screens from them while the interface
        blocks beta is on in Settings, in a project made from a packaged design system. A screen you keep from one appears here, ready to become a
        composition. Until then, start blank.
      </p>
    </div>
  );
}

const DIALOG_CSS = `
.nc-tabs { display: flex; gap: 2px; margin: 4px 0 18px; padding: 2px; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; width: max-content; max-width: 100%; }
.nc-tab { min-height: 34px; padding: 0 14px; font: inherit; font-family: var(--sans); font-size: 14px; color: var(--fg-dim); background: transparent; border: 0; border-radius: 6px; cursor: pointer; }
.nc-tab:hover { color: var(--fg); }
.nc-tab[aria-selected="true"] { color: var(--fg); background: var(--bg-2); box-shadow: inset 0 0 0 1px var(--line); font-weight: 500; }
.nc-tab:focus-visible, .nc-panel:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.nc-panel[hidden] { display: none; }
.nc-problem { margin: 0 0 12px; padding: 8px 12px; font-size: 13px; color: var(--err); background: var(--err-soft); border: 1px solid var(--err-line); border-radius: 6px; }
.nc-note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); }
.nc-blocks { max-height: min(56dvh, 520px); overflow: auto; }
.nc-blocks .cl-blocks { margin: 0; padding: 0; border: 0; }
.nc-blocks .cl-blocks > .cl-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.nc-empty { padding: 18px; border: 1px dashed var(--line); border-radius: 8px; }
.nc-empty__title { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--fg); }
.nc-empty__text { margin: 0; font-size: 13px; line-height: 1.55; color: var(--fg-dim); max-width: 60ch; }
@media (max-width: 480px) { .nc-tabs { width: 100%; } .nc-tab { flex: 1 1 0; min-height: 44px; } }
`;
