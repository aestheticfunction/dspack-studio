"use client";

/**
 * The Projects hub — the entry point, replacing the always-on demo.
 *
 * A person creates a named project from a governed source (a packaged design
 * system, or their own repository), returns to recent work, and manages
 * projects as first-class objects. First run is a welcome, not an empty error.
 * Written in the Aesthetic Function language: editorial masthead, the identity
 * marks, cards that lift and corner-check, sage green only where something has
 * aligned.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useComposer } from "../state";
import { Marks, Eyebrow, relativeTime } from "../ui";
import { GenerationAvailability } from "./availability";
import type { StoredProject } from "../projects";

type SourceChoice = { kind: "reference"; id: string } | { kind: "connect" } | null;

function sourceLabel(p: StoredProject, referenceLabel: (id: string) => string): string {
  if (p.source.kind === "reference") return referenceLabel(p.source.referenceId);
  if (p.source.kind === "imported") return "Imported";
  return "Local repository";
}

/**
 * What Remove asks, in the place of the card's buttons (IS-RL-10; docs/repositioning/d1-publication/functional/
 * PROJECT-DELETION-SAFETY.md, PDS-D1 to D7). Removing a project is final, so a repeated press, tap or key on Remove must
 * never be the answer. By placement, with no delay and no press ignored:
 * - Remove stands at the end of its row, and "Keep it" over that place and 36 px beyond it: more than twice the 16 px by
 *   which a browser moves a tap to a button near it, so a tap that Remove caught from outside its edge meets "Keep it" too.
 * - "Remove it" is in the other column, and asking moves the page up or down only: at every window size, and however long
 *   the wait, it is to the side of the place that was pressed.
 * - The focus goes to "Keep it", so a repeated or held key cancels.
 * - A cancel puts the page back where it was when Remove was pressed (PDS-D9 to D11, ProjectsView below): were it left where
 *   asking moved it, the third press at one place would reach what had come there, Duplicate or Export.
 * - The card does not lift under the pointer as other cards do (PDS-D13): it was lifted for one tap and at rest for the next,
 *   and 2 px decide which button the browser gives a tap between Remove and the row above it.
 */
const REMOVE_AND_REACH = "calc(4em + 62px)"; // Remove's six letters, its padding and border (26 px), and 36 px

/**
 * Brought into view, no further than it takes, clear of the application bar (the root's scroll-padding, composer.tsx).
 * Not by scrollIntoView, nor by a focus that scrolls: on a page pinched larger those also move what is seen sideways,
 * "Remove it" to the finger.
 */
function bringIntoView(e: HTMLElement) {
  const box = e.getBoundingClientRect();
  const seen = window.visualViewport ?? { offsetTop: 0, height: window.innerHeight };
  const bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const above = box.top - Math.max(seen.offsetTop, bar);
  const below = box.bottom + 12 - (seen.offsetTop + seen.height);
  const by = above < 0 ? Math.min(0, Math.max(above, below)) : Math.max(0, Math.min(above, below));
  if (by) window.scrollBy({ top: by, behavior: "instant" });
}

/** How far down what is seen an element stands, on a page pinched larger too; without the 2 px by which a card lifts under the pointer. */
function standsAt(e: HTMLElement) {
  let top = -(window.visualViewport?.pageTop ?? window.scrollY);
  for (let n: HTMLElement | null = e; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
  return top;
}

function RemoveQuestion({ id, name, alsoGone, compositions, onKeep, onLeave, onRemove }: {
  id: string;
  name: string;
  alsoGone: string;
  compositions: string | undefined;
  onKeep: () => void;
  /** `bare`: by a press that was aimed at no control. */
  onLeave: (bare: boolean) => void;
  onRemove: () => void;
}) {
  const question = useRef<HTMLDivElement>(null);
  const keep = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    keep.current?.focus({ preventScroll: true });
    bringIntoView(question.current!);
  }, []);

  // Leaving cancels: a press anywhere else, or a key that has taken the focus there. Once it is finished, not when it
  // starts: the card can become shorter, and the control being pressed would move from under the press. And not by this
  // losing the focus: Safari does not focus a pressed button, and "Remove it" would be gone before its own click.
  useEffect(() => {
    const elsewhere = (e: Event) => {
      const at = e.target as Element;
      if (!question.current?.contains(at)) onLeave(e.type === "click" && !at.closest?.("a, button, input, label, select, textarea"));
    };
    document.addEventListener("click", elsewhere, true);
    document.addEventListener("keyup", elsewhere, true);
    return () => {
      document.removeEventListener("click", elsewhere, true);
      document.removeEventListener("keyup", elsewhere, true);
    };
  });

  return (
    <div
      ref={question}
      role="group"
      aria-label={`Remove “${name}”?`}
      aria-describedby={`project-remove-${id}`}
      onKeyDown={(e) => e.key === "Escape" && onKeep()}
      style={{ gridArea: "1 / 1", alignSelf: "end" }}
    >
      <p id={`project-remove-${id}`} style={{ margin: "0 0 8px", fontSize: 13, lineHeight: 1.5, color: "var(--fg-body)" }}>
        <strong style={{ color: "var(--fg)" }}>Remove this project?</strong> Its screens and journeys go with it.{alsoGone} This cannot be undone.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 8 }}>
        <button
          className="st-btn"
          style={{ borderColor: "var(--err-line)", color: "var(--err)", justifySelf: "start", maxWidth: "100%", overflowWrap: "anywhere" }}
          onClick={onRemove}
          data-testid={`project-delete-confirm-${id}`}
          data-compositions={compositions}
        >
          Remove it
        </button>
        <button ref={keep} className="st-btn" style={{ minWidth: REMOVE_AND_REACH }} onClick={onKeep}>
          Keep it
        </button>
      </div>
    </div>
  );
}

export function ProjectsView({ onOpen, onConnect }: { onOpen: () => void; onConnect: () => void }) {
  const {
    projects,
    references,
    newProject,
    openProject,
    openExample,
    duplicateProject,
    deleteProject,
    renameProject,
    importProject,
    exportProject,
  } = useComposer();
  const referenceLabel = (id: string) => references.find((r) => r.id === id)?.label ?? id;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<SourceChoice>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  /**
   * The Remove that was pressed, and its card: where that stood in what is seen, and where once it had asked. A cancel puts the
   * page back, so that a further press at the same place is again a press on Remove (PDS-D9). Not once the person has scrolled
   * (PDS-D10). The browser moves the page as well, for a card that grows or shrinks: so it is measured, not undone by a sum.
   */
  const asked = useRef<{ remove: HTMLButtonElement; card: HTMLElement; at: number; then: number } | null>(null);
  const cancelled = useRef<{ focus: boolean; scrolled: boolean } | null>(null);
  const cancel = (focus: boolean) => {
    const { card, then } = asked.current!;
    cancelled.current = { focus, scrolled: Math.abs(standsAt(card) - then) > 1 };
    setConfirmDelete(null);
  };
  useLayoutEffect(() => {
    const a = asked.current;
    const c = cancelled.current;
    cancelled.current = null;
    if (a && confirmDelete) a.then = standsAt(a.card);
    if (!a || !c) return;
    if (c.focus) a.remove.focus({ preventScroll: true }); // it is shown again, and can take the focus
    if (!c.scrolled) window.scrollBy({ top: standsAt(a.card) - a.at, behavior: "instant" });
    else if (c.focus) bringIntoView(a.remove);
  }, [confirmDelete]);
  // Experimental only (D1.3a): how many compositions on this device go with the project, read when Remove is pressed;
  // null when they could not be counted.
  const [deleteCount, setDeleteCount] = useState<{ id: string; count: number | null } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onImportFile = async (file: File | null) => {
    setImportError(null);
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setImportError("That file could not be read.");
      return;
    }
    const result = importProject(text);
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    onOpen(); // a valid import opens straight into Build
  };

  const readySource = source?.kind === "reference";
  const canCreate = readySource && name.trim().length > 0;

  const create = () => {
    if (source?.kind !== "reference") return;
    newProject({ name: name.trim() || "Untitled project", description, source: { kind: "reference", referenceId: source.id } });
    setName("");
    setDescription("");
    setSource(null);
    onOpen();
  };

  const commitRename = (id: string) => {
    if (renameValue.trim()) renameProject(id, renameValue.trim());
    setRenamingId(null);
  };

  return (
    <div className="af-page">
      <header style={{ marginBottom: "clamp(28px,4vw,44px)" }}>
        <Eyebrow>
          <Marks trueCount={3} /> Aesthetic Function · Composer
        </Eyebrow>
        <h1 className="af-display">
          Describe it. <span className="af-accent">Keep it aligned.</span>
        </h1>
        <p className="af-lead">
          Describe a screen in your own words. Composer builds it from your design system&rsquo;s approved components,
          checking every step in front of you — then composes those screens into a walkable workflow. Start from a design
          system below, or connect your own repository.
        </p>
        {/* The honest 1.0 boundary — a stated position, in the place a
            newcomer meets the product (C10b). */}
        <p className="af-hint" data-testid="hub-boundary" style={{ marginTop: 10, maxWidth: 620 }}>
          Composer composes and governs interface <em>representations</em>: real components, real rules, walkable end to
          end. Binding them to live data, running the workflow, and carrying state between steps is where this is going
          next.
        </p>
        <GenerationAvailability where="hub" />
      </header>

      {/* New project */}
      <section aria-labelledby="new-project-h" style={{ marginBottom: "clamp(32px,5vw,56px)" }} data-testid="new-project">
        <h2 id="new-project-h" className="af-h2" style={{ marginBottom: 14 }}>
          New project
        </h2>
        <div style={{ border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg-1)", padding: "clamp(18px,3vw,26px)" }}>
          <div style={{ display: "grid", gap: 18, gridTemplateColumns: "minmax(0,1fr)", maxWidth: 560 }}>
            <div className="af-field" style={{ margin: 0 }}>
              <label className="af-label" htmlFor="np-name">
                Project name
              </label>
              <input
                id="np-name"
                className="af-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && canCreate && create()}
                placeholder="e.g. Billing settings"
                data-testid="new-project-name"
              />
            </div>
            <div className="af-field" style={{ margin: 0 }}>
              <label className="af-label" htmlFor="np-desc">
                Description <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--fg-dim)" }}>· optional</span>
              </label>
              <textarea
                id="np-desc"
                className="af-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this project for?"
                data-testid="new-project-description"
                rows={2}
              />
            </div>
          </div>

          <p className="af-label" style={{ margin: "22px 0 10px" }}>
            Design system
          </p>
          <div className="af-grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
            {references.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`af-choice${source?.kind === "reference" && source.id === r.id ? " af-choice--active" : ""}`}
                onClick={() => setSource({ kind: "reference", id: r.id })}
                aria-pressed={source?.kind === "reference" && source.id === r.id}
                data-testid={`new-source-${r.id}`}
              >
                <span className="af-choice__title">{r.label}</span>
                <span className="af-choice__desc">{r.blurb}</span>
              </button>
            ))}
            <button
              type="button"
              className={`af-choice${source?.kind === "connect" ? " af-choice--active" : ""}`}
              onClick={() => setSource({ kind: "connect" })}
              aria-pressed={source?.kind === "connect"}
              data-testid="new-source-connect"
            >
              <span className="af-choice__title">Connect a repository</span>
              <span className="af-choice__desc">
                Import your own component library and build against real files, through the local agent.
              </span>
            </button>
          </div>

          <div className="af-btn-row" style={{ marginTop: 20, alignItems: "center" }}>
            {source?.kind === "connect" ? (
              <button className="st-btn st-btn--primary st-btn--lg" onClick={onConnect} data-testid="new-project-connect">
                Connect a repository &rarr;
              </button>
            ) : (
              <button className="st-btn st-btn--primary st-btn--lg" disabled={!canCreate} onClick={create} data-testid="new-project-create">
                Create &amp; build
              </button>
            )}
            <span className="af-hint" style={{ color: "var(--fg-dim)" }}>or</span>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              style={{ display: "none" }}
              data-testid="import-project-input"
              onChange={(e) => {
                void onImportFile(e.target.files?.[0] ?? null);
                e.target.value = ""; // allow re-importing the same file
              }}
            />
            <button className="st-btn st-btn--dashed st-btn--lg" onClick={() => fileRef.current?.click()} data-testid="import-project">
              Import a project&hellip;
            </button>
            {!readySource && source?.kind !== "connect" && (
              <span className="af-hint">Choose a design system to start, connect your repository, or import a project file.</span>
            )}
          </div>
          {importError && (
            <p className="af-hint" data-testid="import-error" style={{ color: "var(--err)", marginTop: 10 }}>
              {importError}
            </p>
          )}
        </div>
      </section>

      {/* Your projects */}
      <section aria-labelledby="your-projects-h">
        <h2 id="your-projects-h" className="af-h2" style={{ marginBottom: 14 }}>
          Your projects
        </h2>
        {projects.length === 0 ? (
          <div className="af-empty" data-testid="projects-empty">
            <Marks />
            <p className="af-empty__title">No projects yet</p>
            <p className="af-empty__body">
              Name a project above and pick a design system to begin. Everything you build is checked against that
              system&rsquo;s rules as you go — or open an example below to see how Composer works first.
            </p>
          </div>
        ) : (
          <div className="af-grid" data-testid="projects-grid">
            {projects.map((p) => (
              <div key={p.id} className="af-card" data-testid={`project-${p.id}`} style={{ cursor: "default", transform: "none" }}>
                <span className="af-card__k">{sourceLabel(p, referenceLabel)}</span>
                {renamingId === p.id ? (
                  <input
                    className="af-input"
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => commitRename(p.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename(p.id);
                      if (e.key === "Escape") setRenamingId(null);
                    }}
                    data-testid={`project-rename-input-${p.id}`}
                  />
                ) : (
                  <button
                    className="af-card__title"
                    style={{ background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left", color: "inherit", font: "inherit" }}
                    onClick={() => {
                      openProject(p.id);
                      onOpen();
                    }}
                    data-testid={`project-open-${p.id}`}
                  >
                    {p.name}
                  </button>
                )}
                {p.description && <span className="af-card__desc">{p.description}</span>}
                <div className="af-card__meta">
                  <span title={new Date(p.lastOpenedAt).toLocaleString()}>Opened {relativeTime(p.lastOpenedAt)}</span>
                </div>
                {/* The question stands over the buttons, which keep their space, unseen and unreachable: nothing moves unless
                    the question is the taller. */}
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", marginTop: 4 }}>
                  <div className="af-btn-row" style={{ gridArea: "1 / 1", visibility: confirmDelete === p.id ? "hidden" : undefined }}>
                    <button
                      className="st-btn"
                      onClick={() => {
                        openProject(p.id);
                        onOpen();
                      }}
                      data-testid={`project-build-${p.id}`}
                    >
                      Open
                    </button>
                    <button
                      className="st-btn st-btn--dashed"
                      onClick={() => {
                        setRenamingId(p.id);
                        setRenameValue(p.name);
                      }}
                      data-testid={`project-rename-${p.id}`}
                    >
                      Rename
                    </button>
                    <button className="st-btn st-btn--dashed" onClick={() => duplicateProject(p.id)} data-testid={`project-duplicate-${p.id}`}>
                      Duplicate
                    </button>
                    <button
                      className="st-btn st-btn--dashed"
                      onClick={() => exportProject(p.id)}
                      title="Download this project as a portable file"
                      data-testid={`project-export-${p.id}`}
                    >
                      Export
                    </button>
                    <button
                      className="st-btn st-btn--dashed"
                      style={{ marginInlineStart: "auto" }}
                      onClick={(e) => {
                        const card = e.currentTarget.closest<HTMLElement>(".af-card")!;
                        asked.current = { remove: e.currentTarget, card, at: standsAt(card), then: 0 };
                        setConfirmDelete(p.id);
                        if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1")
                          void import("../../experimental/workspace/project-records").then((m) => setDeleteCount({ id: p.id, count: m.compositionCount(undefined, p.id) }));
                      }}
                      data-testid={`project-delete-${p.id}`}
                    >
                      Remove
                    </button>
                  </div>
                  {confirmDelete === p.id && (
                    <RemoveQuestion
                      id={p.id}
                      name={p.name}
                      alsoGone={
                        process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && deleteCount?.id === p.id
                          ? deleteCount.count === null
                            ? " Its compositions on this device go too."
                            : deleteCount.count > 0
                              ? ` ${deleteCount.count} composition${deleteCount.count === 1 ? "" : "s"} on this device go too.`
                              : ""
                          : ""
                      }
                      compositions={process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && deleteCount?.id === p.id ? String(deleteCount.count) : undefined}
                      onKeep={() => cancel(true)}
                      onLeave={(bare) => (bare ? cancel(false) : setConfirmDelete((id) => (id === p.id ? null : id)))}
                      onRemove={() => {
                        deleteProject(p.id);
                        setConfirmDelete(null);
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Examples — teaching material, never mixed with the user's work. Each
          is the design system's own reference project: its surfaces and its
          governance, opened read-only or copied to start. "Example" means a
          reference PROJECT and nothing else (the ratified vocabulary). */}
      <section aria-labelledby="examples-h" style={{ marginTop: "clamp(32px,5vw,56px)" }} data-testid="examples-section">
        <h2 id="examples-h" className="af-h2" style={{ marginBottom: 6 }}>
          Examples
        </h2>
        <p className="af-lead" style={{ marginTop: 0, fontSize: 14 }}>
          Read-only reference projects that show how Composer works. Your projects are yours; these teach.
        </p>
        <div className="af-grid" style={{ marginTop: 14 }}>
          {references.map((r) => (
            <div key={r.id} className="af-card" data-testid={`example-${r.id}`} style={{ cursor: "default" }}>
              <span className="af-card__k">Example · read-only</span>
              <span className="af-card__title">{r.label} example</span>
              <span className="af-card__desc">{r.blurb}</span>
              <div className="af-btn-row" style={{ marginTop: 4 }}>
                <button
                  className="st-btn"
                  onClick={() => {
                    openExample(r.id);
                    onOpen();
                  }}
                  data-testid={`example-open-${r.id}`}
                >
                  Open example
                </button>
                <button
                  className="st-btn st-btn--dashed"
                  title="Start your own project on this design system"
                  onClick={() => {
                    newProject({ name: `My ${r.label} project`, source: { kind: "reference", referenceId: r.id } });
                    onOpen();
                  }}
                  data-testid={`example-copy-${r.id}`}
                >
                  Create copy
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
