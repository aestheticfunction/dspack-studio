"use client";

/**
 * D1.3a: New composition, in a project (docs/repositioning/d1-publication/d13a/DESIGN.md, section 7, AC51). A name and
 * a purpose from the project's own contract intents; the composition is made by `blankComposition` and stored by the
 * caller. Inline, in the Compositions list, like the block promotion's confirmation: no dialog, no new navigation.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { purposesFor } from "./new-composition";
import type { Binding } from "./runtime";

/** An intent's description is written for agents and can run long; the form shows its first sentence. */
const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

export function NewComposition({ binding, create, prominent }: { binding: Binding; create: (input: { name: string; purpose: string }) => Promise<string | null>; prominent: boolean }) {
  const purposes = purposesFor(binding);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState(purposes[0]?.id ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const id = useId();

  useEffect(() => {
    if (open) nameRef.current?.focus();
    else if (restore.current) {
      restore.current = false;
      openRef.current?.focus();
    }
  }, [open]);

  const close = () => {
    restore.current = true;
    setOpen(false);
    setProblem(null);
    setName("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setProblem("Give the composition a name.");
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    const p = await create({ name, purpose });
    setBusy(false);
    setProblem(p);
    if (!p) {
      setOpen(false);
      setName("");
    }
  };

  const chosen = purposes.find((p) => p.id === purpose);
  if (purposes.length === 0) return null;
  return (
    <section className="cl-new" aria-labelledby={`${id}-title`} data-testid="new-composition">
      {!open ? (
        <button ref={openRef} className={prominent ? "st-btn" : "cl-tool"} onClick={() => setOpen(true)} aria-expanded={false} data-testid="new-composition-open">
          New composition…
        </button>
      ) : (
        <form className="cl-bar cl-bar--confirm" onSubmit={submit} aria-labelledby={`${id}-title`} data-testid="new-composition-form">
          <p className="cl-bar__title" id={`${id}-title`}>
            New composition in {binding.label}
          </p>
          <label className="cl-label" htmlFor={`${id}-name`}>
            Name
          </label>
          <input
            ref={nameRef}
            id={`${id}-name`}
            className="af-input"
            value={name}
            maxLength={80}
            onChange={(e) => {
              setName(e.target.value);
              if (problem) setProblem(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            placeholder="Notification settings"
            aria-describedby={problem ? `${id}-problem` : undefined}
            aria-invalid={problem ? true : undefined}
            data-testid="new-composition-name"
          />
          <label className="cl-label" htmlFor={`${id}-purpose`}>
            What its first screen is for
          </label>
          <select id={`${id}-purpose`} className="af-input" value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-describedby={`${id}-purpose-hint`} data-testid="new-composition-purpose">
            {purposes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="cl-dim" id={`${id}-purpose-hint`}>
            {chosen?.description ? `${firstSentence(chosen.description)} ` : ""}A draft starts with a card, a heading and one example. Its checks say what it still needs; nothing is approved.
          </p>
          {problem && (
            <p className="cl-notice cl-notice--bad" role="alert" id={`${id}-problem`} data-testid="new-composition-problem">
              {problem}
            </p>
          )}
          <div className="cl-bar__actions">
            <button type="submit" className="st-btn" disabled={busy} data-testid="new-composition-create">
              Create draft
            </button>
            <button type="button" className="cl-tool" onClick={close} data-testid="new-composition-cancel">
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
