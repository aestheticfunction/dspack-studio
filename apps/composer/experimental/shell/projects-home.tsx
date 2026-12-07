"use client";

/**
 * V4: Projects, the front door (docs/repositioning/d1-publication/v4/V4.md, section 2). It replaces, in the experimental
 * build only, the default hub's masthead, its always-open New project form and its row of buttons on every card:
 *
 * - The page is named "Projects" and says in one line what a project is. Its header holds the page's one primary,
 *   **New project**, and **Import…**.
 * - A first visit, with no project yet, is offered three starting points: the two packaged design systems and a
 *   repository. Each opens New project with that source already chosen. Nothing is created until the person names it.
 * - A project's card opens the project. Its menu holds Rename…, Duplicate, Export and Remove…; Remove asks first, in a
 *   dialog, and says how many of the project's compositions go with it.
 * - **Explore** holds what is not the person's own work, one step away: the Sample (synthetic, with its Playground) and
 *   the read-only examples.
 *
 * Every action is the hub's own (state.tsx): the same project records, the same import, export, duplicate and remove.
 * The default build keeps its hub unchanged (composer.tsx swaps this in behind the literal flag).
 */
import { useRef, useState, type RefObject } from "react";
import { useComposer } from "../../app/state";
import { relativeTime } from "../../app/ui";
import type { StoredProject } from "../../app/projects";
import { ActionMenu, Modal, SHELL_CSS } from "./shell-ui";

type Source = { kind: "reference"; id: string } | { kind: "connect" };

/** A design system's two-letter mark, for its tile and the cards drawn with it. */
const MARKS: Record<string, string> = { shadcn: "sh", astryx: "Ax" };

export function ProjectsHome({ onOpen, onConnect, onSample, onPlayground }: { onOpen: () => void; onConnect: () => void; onSample: () => void; onPlayground: () => void }) {
  const { projects, references, newProject, openProject, openExample, duplicateProject, deleteProject, renameProject, importProject, exportProject } = useComposer();
  const referenceLabel = (id: string) => references.find((r) => r.id === id)?.label ?? id;
  const sourceLabel = (p: StoredProject) => (p.source.kind === "reference" ? referenceLabel(p.source.referenceId) : p.source.kind === "imported" ? "Imported" : "Local repository");

  const [creating, setCreating] = useState<Source | null | false>(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [removing, setRemoving] = useState<{ project: StoredProject; count: number | null } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menus = useRef(new Map<string, HTMLButtonElement | null>());
  const keepRef = useRef<HTMLButtonElement>(null);
  const newRef = useRef<HTMLButtonElement>(null);
  // Keeping the project closes the confirmation and returns focus to the card's menu, where Remove was chosen.
  const keepIt = () => {
    const id = removing?.project.id;
    setRemoving(null);
    if (id) requestAnimationFrame(() => menus.current.get(id)?.focus());
  };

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
    onOpen();
  };

  const open = (id: string) => {
    openProject(id);
    onOpen();
  };
  const commitRename = (id: string, keep: boolean) => {
    if (keep && renameValue.trim()) renameProject(id, renameValue.trim());
    setRenaming(null);
    // Focus goes back to the card's menu, where Rename was chosen.
    requestAnimationFrame(() => menus.current.get(id)?.focus());
  };
  const askRemove = (p: StoredProject) => {
    void import("../workspace/project-records").then((m) => setRemoving({ project: p, count: m.compositionCount(undefined, p.id) })).catch(() => setRemoving({ project: p, count: null }));
  };

  const first = projects.length === 0;
  return (
    <div className="af-page ph" data-testid="projects-home">
      <style>{SHELL_CSS + PROJECTS_CSS}</style>
      <header className="ph__head">
        <div className="ph__title">
          <h1 className="ph__h1">Projects</h1>
          <p className="ph__lead">A project is a set of screens and journeys made from one design system&rsquo;s own components, checked against its rules as you build.</p>
        </div>
        <div className="ph__actions">
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            data-testid="import-project-input"
            onChange={(e) => {
              void onImportFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          <button className="sh-btn" onClick={() => fileRef.current?.click()} data-testid="import-project">
            Import…
          </button>
          <button ref={newRef} className="sh-btn sh-btn--primary" onClick={() => setCreating(null)} data-testid="new-project-open">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            New project
          </button>
        </div>
      </header>
      {importError && (
        <p className="ph__error" role="alert" data-testid="import-error">
          {importError}
        </p>
      )}

      {first ? (
        <section className="ph__section" aria-labelledby="ph-start" data-testid="projects-start">
          <h2 className="ph__h2" id="ph-start">
            Start a project
          </h2>
          <p className="ph__sub">Choose the design system it draws with. You can name it next; nothing is made until you do.</p>
          <ul className="ph__starts">
            {references.map((r) => (
              <li key={r.id}>
                <button className="ph-start" onClick={() => setCreating({ kind: "reference", id: r.id })} data-testid={`start-${r.id}`}>
                  <span className="ph-start__mark" aria-hidden="true">
                    {MARKS[r.id] ?? r.label.slice(0, 2)}
                  </span>
                  <span className="ph-start__name">{r.label}</span>
                  <span className="ph-start__desc">{r.blurb}</span>
                  <span className="ph-start__go">Start with {r.label}</span>
                </button>
              </li>
            ))}
            <li>
              <button className="ph-start ph-start--quiet" onClick={() => setCreating({ kind: "connect" })} data-testid="start-connect">
                <span className="ph-start__mark ph-start__mark--line" aria-hidden="true">
                  <RepoGlyph size={18} />
                </span>
                <span className="ph-start__name">Your own repository</span>
                <span className="ph-start__desc">Build against your component library&rsquo;s real files, through the local agent on your computer.</span>
                <span className="ph-start__go">Connect a repository</span>
              </button>
            </li>
          </ul>
        </section>
      ) : (
        <section className="ph__section" aria-labelledby="your-projects-h">
          <h2 className="ph__h2" id="your-projects-h">
            Your projects <span className="ph__count">{projects.length}</span>
          </h2>
          <ul className="ph__grid" data-testid="projects-grid">
            {projects.map((p) => (
              <li key={p.id} className="ph-card" data-testid={`project-${p.id}`}>
                <div className="ph-card__cover" aria-hidden="true">
                  <span className="ph-card__mark">{p.source.kind === "reference" ? (MARKS[p.source.referenceId] ?? "") : ""}</span>
                </div>
                <div className="ph-card__body">
                  {renaming === p.id ? (
                    <input
                      className="sh-input ph-card__rename"
                      autoFocus
                      aria-label={`Rename ${p.name}`}
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => commitRename(p.id, true)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(p.id, true);
                        if (e.key === "Escape") commitRename(p.id, false);
                      }}
                      data-testid={`project-rename-input-${p.id}`}
                    />
                  ) : (
                    <h3 className="ph-card__name">
                      <button className="ph-card__open" onClick={() => open(p.id)} data-testid={`project-open-${p.id}`}>
                        {p.name}
                      </button>
                    </h3>
                  )}
                  <p className="ph-card__meta">
                    <span>{sourceLabel(p)}</span>
                    <span aria-hidden="true"> · </span>
                    <span title={new Date(p.lastOpenedAt).toLocaleString()}>Opened {relativeTime(p.lastOpenedAt)}</span>
                  </p>
                  {p.description && <p className="ph-card__desc">{p.description}</p>}
                </div>
                <div className="ph-card__menu">
                  <ActionMenu
                    label={`${p.name}: project actions`}
                    testId={`project-menu-${p.id}`}
                    buttonRef={(el) => {
                      menus.current.set(p.id, el);
                    }}
                    actions={[
                      {
                        id: `project-rename-${p.id}`,
                        label: "Rename…",
                        run: () => {
                          setRenaming(p.id);
                          setRenameValue(p.name);
                        },
                      },
                      { id: `project-duplicate-${p.id}`, label: "Duplicate", run: () => duplicateProject(p.id) },
                      { id: `project-export-${p.id}`, label: "Export", run: () => exportProject(p.id) },
                      { id: `project-delete-${p.id}`, label: "Remove…", run: () => askRemove(p), danger: true },
                    ]}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="ph__section" aria-labelledby="ph-explore" data-testid="explore-section">
        <h2 className="ph__h2" id="ph-explore">
          Explore
        </h2>
        <p className="ph__sub">Try Composer before, or beside, your own work. Nothing here is kept as one of your projects.</p>
        <ul className="ph__explore">
          <li className="ph-ex ph-ex--sample" data-testid="projects-library-entry">
            <p className="ph-ex__kind">Sample · this device only</p>
            <h3 className="ph-ex__name">Astryx sample</h3>
            <p className="ph-ex__desc">Screen designs to try with different data, a Playground to walk a journey with a simulated agent, and what agents could use.</p>
            <div className="ph-ex__actions">
              <button className="sh-btn" onClick={onSample} data-testid="nav-library">
                Open the Sample
              </button>
              <button className="sh-btn sh-btn--quiet" onClick={onPlayground} data-testid="projects-playground-entry">
                Try a journey in the Playground
              </button>
            </div>
          </li>
          {references.map((r) => (
            <li key={r.id} className="ph-ex" data-testid={`example-${r.id}`}>
              <p className="ph-ex__kind">Example · read-only</p>
              <h3 className="ph-ex__name">{r.label} example</h3>
              <p className="ph-ex__desc">{r.blurb}</p>
              <div className="ph-ex__actions">
                <button
                  className="sh-btn"
                  onClick={() => {
                    openExample(r.id);
                    onOpen();
                  }}
                  data-testid={`example-open-${r.id}`}
                >
                  Open the example
                </button>
              </div>
            </li>
          ))}
        </ul>
        <p className="ph__boundary" data-testid="hub-boundary">
          Composer composes and governs interface representations: real components, real rules, walkable end to end. Binding them to live data and running the workflow come later.
        </p>
      </section>

      {creating !== false && (
        <NewProjectDialog
          initial={creating}
          references={references.map((r) => ({ id: r.id, label: r.label, blurb: r.blurb }))}
          onClose={() => setCreating(false)}
          onCreate={(input) => {
            newProject(input);
            setCreating(false);
            onOpen();
          }}
          onConnect={() => {
            setCreating(false);
            onConnect();
          }}
        />
      )}
      {removing && (
        <Modal
          title={`Remove “${removing.project.name}”?`}
          description={
            <>
              Its surfaces, flows and settings are removed from this device.
              {removing.count === null ? " Its compositions on this device go too." : removing.count > 0 ? ` ${removing.count} composition${removing.count === 1 ? "" : "s"} on this device go too.` : ""} This cannot be undone here.
            </>
          }
          initial={keepRef}
          onClose={keepIt}
          testId="project-remove-dialog"
        >
          <RemoveActions
            id={removing.project.id}
            count={removing.count}
            keepRef={keepRef}
            keep={keepIt}
            remove={() => {
              deleteProject(removing.project.id);
              setRemoving(null);
              // The card is gone; focus goes to the page's primary.
              requestAnimationFrame(() => newRef.current?.focus());
            }}
          />
        </Modal>
      )}
    </div>
  );
}

/** A repository: a branch, drawn in the workspace's stroke. */
function RepoGlyph({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} focusable="false">
      <path d="M5 3.5v9M5 6.5c0 2 1.5 2.5 3.5 2.5H11M11 6v6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** The confirmation's two choices. The dialog puts focus on Keep it, the safe one, which comes first. */
function RemoveActions({ id, count, keep, remove, keepRef }: { id: string; count: number | null; keep: () => void; remove: () => void; keepRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <div className="sh-dialog__actions">
      <button className="sh-btn" ref={keepRef} onClick={keep}>
        Keep it
      </button>
      <button className="sh-btn sh-btn--danger" onClick={remove} data-testid={`project-delete-confirm-${id}`} data-compositions={String(count)}>
        Remove project
      </button>
    </div>
  );
}

/**
 * New project, a dialog. Its name first, then what it draws with: a packaged design system, or a repository through the
 * local agent (which leaves for Connect, as the hub's choice did). A description is optional.
 */
function NewProjectDialog({
  initial,
  references,
  onClose,
  onCreate,
  onConnect,
}: {
  initial: Source | null;
  references: Array<{ id: string; label: string; blurb: string }>;
  onClose: () => void;
  onCreate: (input: { name: string; description: string; source: { kind: "reference"; referenceId: string } }) => void;
  onConnect: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<Source | null>(initial);
  const nameRef = useRef<HTMLInputElement>(null);
  const ready = source?.kind === "reference" && name.trim().length > 0;
  const create = () => {
    if (source?.kind !== "reference" || !name.trim()) return;
    onCreate({ name: name.trim(), description, source: { kind: "reference", referenceId: source.id } });
  };
  return (
    <Modal title="New project" initial={nameRef} onClose={onClose} testId="new-project" wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <label className="sh-field">
          <span className="sh-field__label">Name</span>
          <input ref={nameRef} className="sh-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Billing settings" autoComplete="off" data-testid="new-project-name" />
        </label>
        <fieldset className="np__systems">
          <legend className="sh-field__label">Design system</legend>
          <div className="np__choices">
            {references.map((r) => (
              <button key={r.id} type="button" className="np-choice" aria-pressed={source?.kind === "reference" && source.id === r.id} onClick={() => setSource({ kind: "reference", id: r.id })} data-testid={`new-source-${r.id}`}>
                <span className="np-choice__mark" aria-hidden="true">
                  {MARKS[r.id] ?? r.label.slice(0, 2)}
                </span>
                <span className="np-choice__name">{r.label}</span>
                <span className="np-choice__desc">{r.blurb}</span>
              </button>
            ))}
            <button type="button" className="np-choice" aria-pressed={source?.kind === "connect"} onClick={() => setSource({ kind: "connect" })} data-testid="new-source-connect">
              <span className="np-choice__mark np-choice__mark--line" aria-hidden="true">
                <RepoGlyph size={14} />
              </span>
              <span className="np-choice__name">A repository</span>
              <span className="np-choice__desc">Your own component library, through the local agent.</span>
            </button>
          </div>
        </fieldset>
        <label className="sh-field">
          <span className="sh-field__label">
            Description <span className="sh-field__hint">optional</span>
          </span>
          <textarea className="sh-input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project for?" data-testid="new-project-description" />
        </label>
        <div className="sh-dialog__actions">
          <button type="button" className="sh-btn" onClick={onClose}>
            Cancel
          </button>
          {source?.kind === "connect" ? (
            <button type="button" className="sh-btn sh-btn--primary" onClick={onConnect} data-testid="new-project-connect">
              Connect a repository
            </button>
          ) : (
            <button type="submit" className="sh-btn sh-btn--primary" aria-disabled={!ready} onClick={(e) => !ready && e.preventDefault()} data-testid="new-project-create">
              Create project
            </button>
          )}
        </div>
        {!ready && source?.kind !== "connect" && (
          <p className="np__hint" data-testid="new-project-hint">
            {!source ? "Choose a design system, and name the project." : "Name the project to create it."}
          </p>
        )}
      </form>
    </Modal>
  );
}

const PROJECTS_CSS = `
.ph { font-family: var(--sans); padding-top: clamp(24px, 4vw, 48px); }
.ph__head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 24px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
.ph__title { min-width: 0; flex: 1 1 360px; }
.ph__h1 { margin: 0; font-family: var(--sans); font-size: clamp(26px, 3vw, 32px); font-weight: 600; line-height: 1.15; letter-spacing: -0.01em; color: var(--fg); text-transform: none; }
.ph__lead { margin: 8px 0 0; max-width: 62ch; font-size: 15px; line-height: 1.55; color: var(--fg-body); }
.ph__actions { display: flex; gap: 8px; flex: none; }
.ph__error { margin: 12px 0 0; font-size: 14px; color: var(--err); }
.ph__section { margin-top: clamp(28px, 4vw, 44px); }
.ph__h2 { margin: 0; font-family: var(--sans); font-size: 18px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; display: flex; align-items: baseline; gap: 8px; }
.ph__count { font-size: 14px; font-weight: 500; color: var(--fg-dim); font-variant-numeric: tabular-nums; }
.ph__sub { margin: 4px 0 0; max-width: 70ch; font-size: 14px; color: var(--fg-dim); }
.ph__starts, .ph__grid, .ph__explore { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); }
.ph-start { position: relative; display: grid; grid-template-rows: auto auto 1fr auto; gap: 6px; width: 100%; height: 100%; min-height: 200px; padding: 20px; text-align: left; font: inherit; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; cursor: pointer; transition: border-color .18s var(--ease), background .18s var(--ease); }
.ph-start:hover { border-color: var(--fg-faint); background: var(--bg-2); }
.ph-start:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.ph-start__mark { display: inline-grid; place-items: center; width: 40px; height: 40px; margin-bottom: 8px; border-radius: 8px; background: var(--green-glow); color: var(--green-bright); font-family: var(--sans); font-size: 15px; font-weight: 600; }
.ph-start__mark--line { background: transparent; border: 1px solid var(--line); color: var(--fg-dim); }
.ph-start__name { font-size: 16px; font-weight: 600; color: var(--fg); }
.ph-start__desc { font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.ph-start__go { margin-top: 10px; font-size: 14px; font-weight: 500; color: var(--green-bright); }
.ph-start--quiet .ph-start__go { color: var(--fg); }
.ph-card { position: relative; display: grid; grid-template-rows: auto 1fr; background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; transition: border-color .18s var(--ease); }
/* No overflow: hidden on the card: it would clip the card's menu (V4.md, section 10). The cover rounds its own corners. */
.ph-card:hover { border-color: var(--fg-faint); }
.ph-card__cover { height: 88px; border-radius: 9px 9px 0 0; border-bottom: 1px solid var(--line); background-color: var(--bg); background-image: radial-gradient(var(--line) 1px, transparent 1px); background-size: 14px 14px; display: flex; align-items: flex-end; padding: 12px 16px; }
.ph-card__mark { display: inline-grid; place-items: center; min-width: 32px; height: 32px; padding: 0 6px; border-radius: 6px; background: var(--bg-2); border: 1px solid var(--line); color: var(--fg-body); font-size: 13px; font-weight: 600; }
.ph-card__mark:empty { display: none; }
.ph-card__body { padding: 14px 16px 16px; min-width: 0; }
.ph-card__name { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.35; color: var(--fg); padding-right: 36px; }
.ph-card__open { padding: 0; font: inherit; color: inherit; text-align: left; background: none; border: 0; cursor: pointer; overflow-wrap: anywhere; }
.ph-card__open::after { content: ""; position: absolute; inset: 0; border-radius: 10px; }
.ph-card__open:focus-visible { outline: none; }
.ph-card__open:focus-visible::after { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.ph-card__rename { margin: -4px 0; position: relative; z-index: 2; }
.ph-card__meta { margin: 4px 0 0; font-size: 13px; color: var(--fg-dim); }
.ph-card__desc { margin: 8px 0 0; font-size: 14px; line-height: 1.5; color: var(--fg-body); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ph-card__menu { position: absolute; z-index: 2; right: 8px; top: 96px; }
.ph-ex { display: flex; flex-direction: column; gap: 6px; padding: 18px 20px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; }
.ph-ex--sample { border-color: color-mix(in srgb, var(--green) 45%, var(--line)); }
.ph-ex__kind { margin: 0; font-size: 12px; font-weight: 500; color: var(--fg-dim); }
.ph-ex__name { margin: 0; font-size: 16px; font-weight: 600; color: var(--fg); }
.ph-ex__desc { margin: 0; flex: 1; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.ph-ex__actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.ph__boundary { margin: 24px 0 0; max-width: 72ch; font-size: 13px; line-height: 1.55; color: var(--fg-dim); }
.np__systems { border: 0; margin: 0 0 16px; padding: 0; min-width: 0; }
.np__systems legend { padding: 0; margin-bottom: 6px; }
.np__choices { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); }
.np-choice { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto 1fr; column-gap: 10px; row-gap: 2px; align-items: start; padding: 12px; text-align: left; font: inherit; color: var(--fg-body); background: var(--bg); border: 1px solid var(--line); border-radius: 8px; cursor: pointer; }
.np-choice:hover { border-color: var(--fg-faint); }
.np-choice[aria-pressed="true"] { border-color: var(--green); box-shadow: inset 0 0 0 1px var(--green); background: color-mix(in srgb, var(--green) 8%, var(--bg)); }
.np-choice:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.np-choice__mark { grid-row: span 2; display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; background: var(--green-glow); color: var(--green-bright); font-size: 12px; font-weight: 600; }
.np-choice__mark--line { background: transparent; border: 1px solid var(--line); color: var(--fg-dim); }
.np-choice__name { font-size: 14px; font-weight: 600; color: var(--fg); }
.np-choice__desc { font-size: 12px; line-height: 1.45; color: var(--fg-dim); }
.np__hint { margin: 10px 0 0; font-size: 13px; color: var(--fg-dim); text-align: right; }
@media (max-width: 480px) { .ph__actions { width: 100%; } .ph__actions .sh-btn { flex: 1 1 auto; } .np__hint { text-align: left; } }
@media (forced-colors: active) { .np-choice[aria-pressed="true"] { outline: 2px solid Highlight; } }
`;
