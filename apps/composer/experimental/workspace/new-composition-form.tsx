"use client";

/**
 * D1.3a: New composition, in a project (docs/repositioning/d1-publication/d13a/DESIGN.md, section 7, AC51). A name and
 * a purpose from the project's own contract intents; the composition is made by `blankComposition` and stored by the
 * caller. Inline, in the Compositions list, like the block promotion's confirmation: no dialog, no new navigation.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { purposeGuide } from "./new-composition";
import type { Binding } from "./runtime";

/** What a purpose that cannot be completed here is listed as: its name, and what it needs that cannot be added. */
const lacking = (p: { label: string; missing: string[] }) => `${p.label} — needs ${p.missing.length <= 1 ? p.missing.join("") : `${p.missing.slice(0, -1).join(", ")} and ${p.missing.at(-1)}`}`;

export function NewComposition({ binding, create, prominent }: { binding: Binding; create: (input: { name: string; purpose: string }) => Promise<string | null>; prominent: boolean }) {
  const purposes = purposeGuide(binding);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  // No purpose is chosen for the designer (condition 1): it decides which rule judges the draft.
  const [purpose, setPurpose] = useState("");
  const [problem, setProblem] = useState<{ text: string; at: "name" | "purpose" | "create" } | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const purposeRef = useRef<HTMLSelectElement>(null);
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
    setPurpose("");
  };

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
    setProblem(p ? { text: p, at: "create" } : null);
    if (!p) {
      setOpen(false);
      setName("");
      setPurpose("");
    }
  };

  const chosen = purposes.find((p) => p.id === purpose);
  const available = purposes.filter((p) => !p.unavailable);
  const unavailable = purposes.filter((p) => p.unavailable);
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
              if (problem?.at === "name") setProblem(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            placeholder="Notification settings"
            aria-describedby={problem?.at === "name" ? `${id}-problem` : undefined}
            aria-invalid={problem?.at === "name" ? true : undefined}
            data-testid="new-composition-name"
          />
          <label className="cl-label" htmlFor={`${id}-purpose`}>
            What its first screen is for
          </label>
          <select
            ref={purposeRef}
            id={`${id}-purpose`}
            className="af-input"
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
          <p className="cl-dim" id={`${id}-purpose-hint`} data-testid="new-composition-purpose-hint">
            {chosen ? [chosen.about, chosen.needs].filter(Boolean).join(" ") : "It decides which design rules check the screen."}
          </p>
          {problem && (
            <p className="cl-notice cl-notice--bad" role="alert" id={`${id}-problem`} data-testid="new-composition-problem">
              {problem.text}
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
