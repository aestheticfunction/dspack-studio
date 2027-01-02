"use client";

/**
 * V6a (docs/repositioning/d1-publication/v6/V6.0.md, section 9; criterion 18): the project chip holds the project's
 * details and its Export. The facts the old "Opened …" notice repeated on every visit (where the work is kept, what it
 * draws with, how to connect the local agent) are here, one press away, and the bar keeps its room.
 *
 * The chip is a button with `aria-haspopup="dialog"` and `aria-expanded`; its name says it holds the details and Save a copy (Export, for a project an agent made).
 * The popover is a non-modal dialog placed under the chip, inside the window. It opens on a press, from the keyboard, or
 * from a toast's Project details (notices.tsx). Focus moves into it; Escape closes it and returns focus to the chip; a
 * press outside closes it where the press lands. Every control in it is at least 44 px tall.
 *
 * A6.3b (A6.3-ARCHITECTURE.md 11.1 and 11.3): a project kept in this browser has **Save a copy…** where Export was (the
 * same test id), and a project made by a restore has **What arrived…**, which opens its report. The report also opens
 * once, by itself, when the restore completes. Both dialogs return focus to the chip, since the popover that opened them
 * has closed. A repository (agent) project keeps Export unchanged (RD-9).
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useComposer } from "../../app/state";
import { exampleReceipts } from "../workspace/example-receipts";
import type { RestoreRecord } from "../workspace/storage";
import { restoreDate, restoreRecordOf, takeReport } from "../portability/report";
import { ARRIVED } from "../portability/words";
import { PROJECT_DETAILS_EVENT } from "./notices";
import { focusLater } from "./focus-later";
import { SaveCopyDialog } from "./save-copy-dialog";
import { WhatArrivedDialog } from "./what-arrived";

/** A6.3b: the Save a copy hint, which replaces Export's (A6.3-ARCHITECTURE.md 11.3's table of rewritten sentences). */
export const SAVE_HINT = "A file with this project’s screens, journeys and compositions. Approvals stay on this device";

export interface ProjectChipProps {
  name: string;
  /** The chip's tooltip: the description when there is one. */
  title: string;
  kept: { scope: "project" | "example"; text: string };
  system: string;
  /** An agent project is connected to a repository on this machine. */
  agent: boolean;
  exportable: boolean;
  onExport: () => void;
  onConnect: () => void;
  onProjects: () => void;
}

/** The sentence the old notice said on every opening, now said once, here. */
export const LOCAL_AGENT_SENTENCE = "This project works in your browser; connect the local agent to work on real files.";

export function ProjectChip({ name, title, kept, system, agent, exportable, onExport, onConnect, onProjects }: ProjectChipProps) {
  const { activeProject, renameProject, projectPath, references } = useComposer();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<RestoreRecord | null>(null);
  const [record, setRecord] = useState<RestoreRecord | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const projectId = activeProject?.id ?? null;
  // CSA-3: another project is opened: what was removed from a draft of the last one can no longer be put back (workspace/example-receipts.ts).
  useEffect(() => {
    if (projectId) exampleReceipts.within(`project:${projectId}`);
  }, [projectId]);
  const saveable = exportable && !agent;
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(name);
  const [place, setPlace] = useState<{ top: number; left: number; width: number } | null>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const example = kept.scope === "example";

  const close = (returnFocus: boolean) => {
    setOpen(false);
    setRenaming(false);
    if (returnFocus) focusLater(() => chip.current, { frames: 1 });
  };
  const show = () => {
    setDraft(name);
    setRenaming(false);
    // The report is the restore record as stored now, read when the details open.
    setRecord(projectId && !example ? restoreRecordOf(projectId) : null);
    setOpen(true);
  };
  const labelOf = (r: RestoreRecord) => (r.reference ? (references.find((x) => x.id === r.reference)?.label ?? r.reference) : null);

  // A6.3-D11: What arrived opens once, by itself, when the restore that made this project completes.
  useEffect(() => {
    if (!projectId || !takeReport(projectId)) return;
    const r = restoreRecordOf(projectId);
    if (r) setReport(r);
  }, [projectId]);

  // The confirmation after a save leaves by itself.
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 6000);
    return () => clearTimeout(t);
  }, [said]);

  // Placed under the chip, inside the window, and kept there while the window changes.
  useLayoutEffect(() => {
    if (!open) return;
    const at = () => {
      const r = chip.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(340, window.innerWidth - 32);
      const left = Math.max(16, Math.min(r.left, window.innerWidth - width - 16));
      setPlace({ top: Math.round(r.bottom + 6), left: Math.round(left), width });
    };
    at();
    window.addEventListener("resize", at);
    window.addEventListener("scroll", at, true);
    return () => {
      window.removeEventListener("resize", at);
      window.removeEventListener("scroll", at, true);
    };
  }, [open]);

  // Focus moves into the dialog when it opens, so it is announced and Tab continues inside it.
  useEffect(() => {
    if (open) pop.current?.focus();
  }, [open]);
  useEffect(() => {
    if (renaming) field.current?.select();
  }, [renaming]);

  // A press outside closes it where the press lands.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (pop.current?.contains(t) || chip.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [open]);

  // A toast's Project details opens it.
  useEffect(() => {
    const fromToast = () => show();
    document.addEventListener(PROJECT_DETAILS_EVENT, fromToast);
    return () => document.removeEventListener(PROJECT_DETAILS_EVENT, fromToast);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const rename = () => {
    const next = draft.trim();
    // SW-1: with the name this page shows, so another tab's rename since is not replaced. Not renamed, a notice says why.
    if (activeProject && next && next !== name) void renameProject(activeProject.id, next, name);
    setRenaming(false);
    requestAnimationFrame(() => pop.current?.querySelector<HTMLElement>('[data-testid="project-rename"]')?.focus());
  };

  return (
    <>
      <button
        ref={chip}
        type="button"
        className="ab-chip ab-chip--button"
        title={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "ab-details" : undefined}
        aria-label={`${name}, ${kept.text} · ${system}: project details${saveable ? " and Save a copy" : exportable ? " and Export" : ""}`}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.preventDefault();
            close(true);
          }
        }}
        data-testid="project-context"
        data-bar-item=""
      >
        <span className="ab-chip__in">
          <span className="ab-chip__name">{name}</span>
          <span className="ab-chip__meta">
            <span className="ab-chip__kept" data-testid="scope-label" data-scope={kept.scope}>
              {kept.text}
            </span>
            <span className="ab-chip__system"> · {system}</span>
          </span>
        </span>
        <svg className="ab-chip__caret" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </button>
      {open && (
        <div
          ref={pop}
          id="ab-details"
          className="ab-pop"
          role="dialog"
          aria-label={`${name}: project details`}
          tabIndex={-1}
          data-testid="project-details"
          style={place ? { top: place.top, left: place.left, width: place.width } : { visibility: "hidden" }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              if (renaming) {
                setRenaming(false);
                requestAnimationFrame(() => pop.current?.querySelector<HTMLElement>('[data-testid="project-rename"]')?.focus());
              } else close(true);
            }
          }}
        >
          {renaming ? (
            <form
              className="ab-pop__rename"
              onSubmit={(e) => {
                e.preventDefault();
                rename();
              }}
            >
              <label className="ab-pop__label" htmlFor="ab-details-name">
                Project name
              </label>
              <input ref={field} id="ab-details-name" className="ab-pop__field" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
              <div className="ab-pop__row">
                <button type="submit" className="ab-pop__btn ab-pop__btn--primary">
                  Save name
                </button>
                <button type="button" className="ab-pop__btn" onClick={() => setRenaming(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <p className="ab-pop__name">{name}</p>
          )}
          <dl className="ab-pop__facts">
            <div>
              <dt>Design system</dt>
              <dd>{system}</dd>
            </div>
            <div>
              <dt>Kept</dt>
              <dd>{agent ? <>In the repository at <code>{projectPath}</code></> : example ? "Not kept: an example is a read-only reference" : "Kept on this device only"}</dd>
            </div>
          </dl>
          {!agent && !example && <p className="ab-pop__note">{LOCAL_AGENT_SENTENCE}</p>}
          <div className="ab-pop__items">
            {!agent && !example && (
              <button type="button" className="ab-pop__item" onClick={() => (close(false), onConnect())} data-testid="project-connect">
                Connect the local agent…
              </button>
            )}
            {!example && !renaming && (
              <button type="button" className="ab-pop__item" onClick={() => setRenaming(true)} data-testid="project-rename">
                Rename…
              </button>
            )}
            {saveable && (
              <button
                type="button"
                className="ab-pop__item"
                aria-label="Save a copy…"
                aria-describedby="ab-details-save-hint"
                onClick={() => {
                  close(false);
                  setSaving(true);
                }}
                data-testid="project-export"
              >
                Save a copy…
                <span className="ab-pop__hint" id="ab-details-save-hint">
                  {SAVE_HINT}
                </span>
              </button>
            )}
            {exportable && agent && (
              <button
                type="button"
                className="ab-pop__item"
                title="Download this project as a portable file. Its compositions and their approvals stay on this device"
                onClick={() => {
                  onExport();
                  close(true);
                }}
                data-testid="project-export"
              >
                Export…
                <span className="ab-pop__hint">A portable file; compositions and approvals stay on this device</span>
              </button>
            )}
            {record && (
              <button
                type="button"
                className="ab-pop__item"
                aria-label={ARRIVED.chipItem}
                aria-describedby="ab-details-arrived-hint"
                onClick={() => {
                  close(false);
                  setReport(record);
                }}
                data-testid="project-what-arrived"
              >
                {ARRIVED.chipItem}
                <span className="ab-pop__hint" id="ab-details-arrived-hint">
                  {ARRIVED.chipHint(restoreDate(record.at))}
                </span>
              </button>
            )}
            <button type="button" className="ab-pop__item" onClick={() => (close(false), onProjects())} data-testid="project-all">
              All projects
            </button>
          </div>
        </div>
      )}
      {saving && projectId && (
        <SaveCopyDialog projectId={projectId} name={name} onClose={() => setSaving(false)} onSaved={setSaid} returnTo={() => chip.current} />
      )}
      {report && <WhatArrivedDialog record={report} label={labelOf(report)} onClose={() => setReport(null)} returnTo={() => chip.current} />}
      {said && (
        <p className="ab-saved" role="status" data-testid="save-confirmation">
          {said}
        </p>
      )}
    </>
  );
}

/** Composer's own tokens (globals.css), added to the bar's rules (app-bar.tsx). */
export const CHIP_CSS = `
.ab-chip--button { align-items: center; gap: 8px; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.ab-chip--button:hover { border-color: var(--fg-faint); }
.ab-chip--button[aria-expanded="true"] { border-color: var(--green-bright); }
.ab-chip__caret { flex: none; width: 12px; height: 12px; fill: none; stroke: var(--fg-dim); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.ab-pop { position: fixed; z-index: 58; box-sizing: border-box; padding: 14px; background: var(--bg-1); color: var(--fg-body); border: 1px solid var(--line); border-radius: 8px; box-shadow: var(--shadow-menu, 0 16px 48px rgba(0,0,0,.45)); font-family: var(--sans); font-size: 14px; line-height: 1.45; }
.ab-pop:focus { outline: none; }
.ab-pop:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.ab-pop__name { margin: 0 0 8px; font-weight: 600; color: var(--fg); overflow-wrap: anywhere; }
.ab-pop__facts { margin: 0 0 8px; display: grid; gap: 4px; }
.ab-pop__facts div { display: grid; grid-template-columns: 7.5em minmax(0, 1fr); gap: 8px; }
.ab-pop__facts dt { color: var(--fg-dim); }
.ab-pop__facts dd { margin: 0; color: var(--fg); overflow-wrap: anywhere; }
.ab-pop__note { margin: 0 0 10px; color: var(--fg-dim); font-size: 13px; }
.ab-pop__items { display: grid; gap: 2px; border-top: 1px solid var(--line); padding-top: 8px; }
.ab-pop__item { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; min-height: 44px; padding: 4px 10px; background: none; border: 0; border-radius: 6px; color: var(--fg); font: inherit; text-align: left; cursor: pointer; }
.ab-pop__item:hover { background: var(--bg-2); }
.ab-pop__hint { font-size: 12px; color: var(--fg-dim); }
.ab-pop__rename { display: grid; gap: 6px; margin-bottom: 10px; }
.ab-pop__label { font-size: 13px; color: var(--fg-dim); }
.ab-pop__field { min-height: 44px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; }
.ab-pop__row { display: flex; flex-wrap: wrap; gap: 8px; }
.ab-pop__btn { min-height: 44px; padding: 0 14px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--fg-body); font: inherit; cursor: pointer; }
.ab-pop__btn--primary { background: var(--green); border-color: var(--green); color: var(--on-accent, #10120c); font-weight: 600; }
.ab-pop :focus-visible { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.ab-saved { position: fixed; z-index: 57; left: 50%; bottom: 16px; transform: translateX(-50%); max-width: calc(100vw - 32px); box-sizing: border-box; margin: 0; padding: 10px 14px; background: var(--bg-1); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; box-shadow: var(--shadow-menu, 0 8px 24px rgba(0,0,0,.35)); font-family: var(--sans); font-size: 14px; pointer-events: none; overflow-wrap: anywhere; }
@media (forced-colors: active) { .ab-pop, .ab-saved { border-color: CanvasText; } }
`;
