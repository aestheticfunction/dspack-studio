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
 * V4.1 (K2, docs/repositioning/d1-publication/v4.1/V4.1.md): a first visit opens on what Composer is for, why a designer
 * would use it, and a live, inert picture of a journey made with it (sample-showcase.tsx), then how exploring becomes
 * reusable, approved work. Once there are projects, the page leads with them and the Sample's card shows one screen.
 * Explore is the Sample and one card for both read-only examples. Each design system's description says what is true
 * of it here.
 *
 * Every action is the hub's own (state.tsx): the same project records, the same import, export, duplicate and remove.
 * The default build keeps its hub unchanged (composer.tsx swaps this in behind the literal flag).
 *
 * A6.3b (A6.3-ARCHITECTURE.md 11.1, 11.2; A6.3b.md RD-8, RD-9, RD-11): **Restore a copy…** replaces Import… (the same
 * test ids) and restores through restore.ts, never through the application's import, so A6a's warning is not raised
 * here. The restored project opens and What arrived opens once. A restore that did not finish is a row under the header,
 * derived from the journals and the project list whenever Projects is shown. A card's menu has **Save a copy…** where
 * Export was; a repository project keeps Export. A project made by a restore is labelled "Restored copy".
 */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useComposer } from "../../app/state";
import { relativeTime } from "../../app/ui";
import { listProjects, type StoredProject } from "../../app/projects";
import { browserDeps, finishRestoring, REGISTRY_LOCK, removeCopied, restoreCopy, sweepRestores, type RecoveryRow, type RestoreDeps } from "../portability/restore";
import { confirmCss } from "../confirm/confirm-css";
import { AskDialog } from "../confirm/dialog";
import type { Box } from "../confirm/place";
import { AnsweredOver } from "../confirm/question";
import { whileHolding } from "../../app/project-list";
import { compositionCount } from "../workspace/project-records";
import { reportOnOpen, restoreRecordOf } from "../portability/report";
import { ARRIVED, finishSentence, removeSentence, RESTORE, restoreSentence } from "../portability/words";
import { ActionMenu, Modal, SHELL_CSS } from "./shell-ui";
import { focusLater } from "./focus-later";
import { RestoreRows, ROWS_CSS, type RowAction } from "./restore-rows";
import { SaveCopyDialog } from "./save-copy-dialog";

// V4.1 (K2): the pictures of what Composer makes are drawn by the compositions pipeline, loaded on its own so the page's
// words and actions arrive first.
const ShowcaseJourney = lazy(() => import("./sample-showcase").then((m) => ({ default: m.ShowcaseJourney })));
const ShowcaseScreen = lazy(() => import("./sample-showcase").then((m) => ({ default: m.ShowcaseScreen })));

/**
 * V4.1: what each packaged design system is, as it is drawn here. The default hub's catalog line ("27 components, native
 * React visuals") overstated shadcn/ui: many of its components are drawn as labelled wireframes in this workspace.
 */
const BLURBS: Record<string, string> = {
  shadcn: "shadcn/ui v3’s components and rules. Its common controls are drawn natively here; the rest are drawn as labelled wireframes for now.",
  astryx: "Astryx’s components, themes and rules, each component drawn natively.",
};
const blurbFor = (r: { id: string; blurb: string }) => BLURBS[r.id] ?? r.blurb;

type Source = { kind: "reference"; id: string } | { kind: "connect" };

/** A design system's two-letter mark, for its tile and the cards drawn with it. */
const MARKS: Record<string, string> = { shadcn: "sh", astryx: "Ax" };

/** Whether the project list reads as a list; the application's reader answers an empty list when it does not. */
function registryReadable(): boolean {
  try {
    const raw = window.localStorage.getItem("composer.projects.v1");
    return raw === null || Array.isArray(JSON.parse(raw));
  } catch {
    return false;
  }
}

export function ProjectsHome({ onOpen, onConnect, onSample, onPlayground }: { onOpen: () => void; onConnect: () => void; onSample: () => void; onPlayground: () => void }) {
  const { projects: held, references, newProject, openProject, openExample, duplicateProject, deleteProject, renameProject, exportProject } = useComposer();
  // A6.3b: after a restore that did not open a project, the list as stored now (a restore may have listed it); the
  // application's own list again as soon as it changes.
  const [listed, setListed] = useState<StoredProject[] | null>(null);
  useEffect(() => setListed(null), [held]);
  const projects = listed ?? held;
  const restored = useMemo(() => new Set(projects.filter((p) => p.source.kind === "imported" && restoreRecordOf(p.id)).map((p) => p.id)), [projects]);
  const referenceLabel = (id: string) => references.find((r) => r.id === id)?.label ?? id;
  const sourceLabel = (p: StoredProject) => (p.source.kind === "reference" ? referenceLabel(p.source.referenceId) : p.source.kind === "imported" ? (restored.has(p.id) ? ARRIVED.cardLabel : "Imported") : "Local repository");

  const [creating, setCreating] = useState<Source | null | false>(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [removing, setRemoving] = useState<{ project: StoredProject; count: number | null; pressed: Box | null } | null>(null);
  const [failure, setFailure] = useState<{ text: string; next: string | null } | null>(null);
  const [status, setStatus] = useState<{ text: string; busy: boolean; quiet?: boolean } | null>(null);
  const [rows, setRows] = useState<RecoveryRow[]>([]);
  const [restoring, setRestoring] = useState(false);
  const [saving, setSaving] = useState<StoredProject | null>(null);
  const [confirming, setConfirming] = useState<(Extract<RowAction, { kind: "remove" | "unlist" }> & { pressed: Box | null }) | null>(null);
  const deps = useRef<RestoreDeps | null | undefined>(undefined);
  const depsNow = () => (deps.current === undefined ? (deps.current = browserDeps()) : deps.current);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menus = useRef(new Map<string, HTMLButtonElement | null>());
  const newRef = useRef<HTMLButtonElement>(null);
  const making = useRef(false);
  // Keeping the project closes the confirmation and returns focus to the card's menu, where Remove was chosen.
  const keepIt = () => {
    const id = removing?.project.id;
    setRemoving(null);
    if (id) focusLater(() => menus.current.get(id), { frames: 1, preventScroll: true });
  };

  /**
   * The rows, derived again from the journals and the project list (RD-1, RD-2): on every showing and on Check again.
   * The cards follow the list as stored now, unless it cannot be read: then the cards already shown stay.
   */
  const sweep = async (relist = false): Promise<RecoveryRow[]> => {
    const d = depsNow();
    const found = d ? await sweepRestores(d) : [];
    setRows(found);
    if (relist && !found.some((r) => r.kind === "registry-unreadable") && registryReadable()) setListed(listProjects());
    return found;
  };
  useEffect(() => {
    // RU-RL-1 (RL1-D6): a check that stops on something no outcome names is said; what is shown may be out of date.
    sweep().catch(() => setFailure(RESTORE.checkStopped));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /**
   * Opens the project a restore, or Finish restoring, has just listed. Opening writes the project list (when the project
   * was last opened), so it is done holding the list's lock, as the adding was: it reads the list as it is then, and
   * cannot put back one that lacks what another tab's restore added meanwhile. SW-1: it is written in this same hold
   * (`whileHolding`); asked for again by its own holder, the lock would never be given. The restore has let go of its locks by
   * now. If the browser refuses the lock, nothing is written: false, and the caller says the outcome over the list, where
   * the project's card opens it, with What arrived.
   */
  const opened = async (id: string, sentence: string): Promise<boolean> => {
    reportOnOpen(id);
    try {
      await depsNow()!.locks!.exclusive(REGISTRY_LOCK, async () => {
        setStatus({ text: sentence, busy: false });
        whileHolding(() => openProject(id));
        onOpen();
      });
      return true;
    } catch {
      return false;
    }
  };
  /**
   * After an outcome that does not open a project: the rows again, and the list as stored now. When a row says the same
   * thing for this restore, the status line only announces it; otherwise it is shown.
   */
  const settle = async (sentence: string, id?: string) => {
    // RU-RL-1 (RL1-D3): if the check after the outcome stops, the outcome is still said, shown (no row is known to say
    // it), and the designer is told that what is shown may be out of date. Nothing else is done in its place.
    let found: RecoveryRow[] | null = null;
    try {
      found = await sweep(true);
    } catch {
      setFailure(RESTORE.checkStopped);
    }
    setStatus({ text: sentence, busy: false, quiet: !!found && !!id && found.some((r) => "id" in r && r.id === id) });
  };
  /**
   * Where focus was when the designer chose the recovery action that is running (RU-RL-1a, RL1a-D2): the control they
   * chose it with, and for a removal the confirmation's button too.
   */
  const chosenFrom = useRef<Element[]>([]);
  const chose = (...els: Array<Element | null | undefined>) => {
    chosenFrom.current = els.filter((el): el is Element => !!el);
  };
  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  /**
   * RU-RL-1a (RL1a-D1, D2): every focus move made when a recovery action settles. The controls are enabled again and
   * drawn at once, so the target is enabled in the page before the move is asked for (focus on a button still disabled
   * would be lost on the page body); the move waits two frames; and it is measured from where the designer chose the
   * action, so focus they, or their assistive technology, moved to another control while it ran stays there.
   */
  const settleFocus = (find: () => HTMLElement | null | undefined, preventScroll = false) => {
    flushSync(() => setRestoring(false));
    focusLater(find, { frames: 2, from: chosenFrom.current, preventScroll });
  };

  const onRestoreFile = async (file: File | null) => {
    if (!file || restoring) return;
    setFailure(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setFailure({ text: "That file could not be read. Nothing was added to your projects.", next: "Choose the file again." });
      return;
    }
    const d = depsNow();
    if (!d) {
      setFailure(restoreSentence({ kind: "not-restored", name: "", reason: "storage", leftover: false }));
      return;
    }
    setRestoring(true);
    setStatus({ text: RESTORE.reading, busy: true });
    try {
      let outcome: Awaited<ReturnType<typeof restoreCopy>>;
      try {
        outcome = await restoreCopy(text, d, (name) => setStatus({ text: RESTORE.progress(name), busy: true }));
      } catch {
        // Correction F-3: a restore that stopped on something no outcome names. Nothing is removed here and no recovery
        // action runs: the rows and the list are derived again by the sweep, under its own rules (A6.3-D3), as on any
        // showing, so what reached "staged" is kept and offered, and only what never did is removed, inside its lock.
        setStatus(null);
        setFailure(RESTORE.unexpected);
        await sweep(true).catch(() => []);
        return;
      }
      if (outcome.kind === "restored" && (await opened(outcome.id, RESTORE.restored(outcome.name)))) return;
      const said = restoreSentence(outcome);
      if (outcome.kind === "refused-file" || outcome.kind === "not-restored") {
        setStatus(null);
        setFailure(said);
        // RU-RL-1 (RL1-D5): these leave no row to show; a check that stops after them leaves their alert as it is.
        await sweep(true).catch(() => []);
      } else await settle(said.text, outcome.id);
    } finally {
      setRestoring(false);
    }
  };

  /**
   * R-1 (RECOVERY-UX.md RU-RD-2, RU-RD-3), F-3's steps for Finish restoring and Remove what was copied: the status line
   * stops being busy, the alert says what happened and what to do, the sweep derives the rows and the list again under its
   * own rules (it is the only thing here that may change storage), and focus goes to the row's own button for the action,
   * where the designer can press it again, or to Restore a copy if the row is gone, as every move when a recovery action
   * settles is made (`settleFocus`). The caller's `finally` clears `restoring` as before.
   */
  const unexpected = async (said: { text: string; next: string }, retry: string) => {
    setStatus(null);
    setFailure(said);
    await sweep(true).catch(() => []);
    settleFocus(() => byTestId(retry) ?? restoreRef.current);
  };
  const act = async (a: RowAction, pressed: Box | null) => {
    const d = depsNow();
    if (a.kind === "check") {
      // RU-RL-1 (RL1-D2), F-3's steps: a check that stops is said, never left busy. An earlier alert is cleared when it
      // starts (RU-RD-4), so one raised again is announced again. Check again is not disabled while its own check runs
      // (only while another recovery action does): focus stays on it.
      setFailure(null);
      setStatus({ text: "Checking…", busy: true });
      try {
        await sweep(true);
      } catch {
        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;
      }
      setStatus({ text: "Checked again.", busy: false, quiet: true });
      return;
    }
    if (a.kind === "remove" || a.kind === "unlist") return setConfirming({ ...a, pressed });
    if (!d) return;
    chose(document.activeElement, byTestId(`restore-finish-${a.id}`));
    setFailure(null);
    setRestoring(true);
    setStatus({ text: RESTORE.progress(a.name || "the copy"), busy: true });
    try {
      let o: Awaited<ReturnType<typeof finishRestoring>>;
      try {
        o = await finishRestoring(a.id, d);
      } catch {
        // R-1 (RECOVERY-UX.md), as F-3: Finish restoring stopped on something no outcome names. Nothing is removed here and
        // no recovery action runs: the rows and the list are derived again by the sweep, under its own rules (A6.3-D3). The
        // designer is told, and focus goes to the row's Finish restoring, to press again, or to Restore a copy.
        await unexpected(RESTORE.unexpectedFinish(a.name), `restore-finish-${a.id}`);
        return;
      }
      if (o.kind === "restored" && (await opened(a.id, finishSentence(o, a.name)))) return;
      await settle(finishSentence(o, a.name));
      settleFocus(() => byTestId(`restore-finish-${a.id}`) ?? restoreRef.current);
    } finally {
      setRestoring(false);
    }
  };
  /** The designer's confirmed removal (RD-8): what was copied, or an empty entry from the list (X15). */
  const confirmRemove = async (byKey: boolean) => {
    const a = confirming;
    if (a) chose(document.activeElement, byTestId(`restore-${a.kind}-${a.id}`));
    setConfirming(null);
    if (!a) return;
    let said: string;
    // RU-RL-1 (RL1-D4): an earlier alert is cleared when either removal starts, so one raised after it is announced anew.
    setFailure(null);
    if (a.kind === "unlist") {
      said = (await deleteProject(a.id)) === false ? `“${a.name}” was not removed from your projects.` : `Removed “${a.name}” from your projects.`;
      await settle(said);
    } else {
      const d = depsNow();
      if (!d) return;
      setRestoring(true);
      try {
        let o: Awaited<ReturnType<typeof removeCopied>>;
        try {
          o = await removeCopied(a.id, d);
        } catch {
          // R-1, as F-3: an exception is never a confirmation. Nothing is removed here; chosen again, Remove asks again.
          await unexpected(RESTORE.unexpectedRemove(a.name), `restore-remove-${a.id}`);
          return RESTORE.unexpectedRemove(a.name).text;
        }
        said = removeSentence(o, a.name || "this restore");
        await settle(said);
      } finally {
        setRestoring(false);
      }
    }
    settleFocus(() => restoreRef.current, !byKey);
    return said;
  };

  const open = (id: string) => {
    openProject(id);
    onOpen();
  };
  const commitRename = (id: string, keep: boolean) => {
    // SW-1: with the name this page shows, so another tab's rename since is not replaced.
    const shown = projects.find((p) => p.id === id)?.name;
    if (keep && renameValue.trim() && renameValue.trim() !== shown) void renameProject(id, renameValue.trim(), shown);
    setRenaming(null);
    // Focus goes back to the card's menu, where Rename was chosen.
    focusLater(() => menus.current.get(id), { frames: 1 });
  };
  const askRemove = (p: StoredProject, pressed: Box | null) => {
    let count: number | null = null;
    try {
      count = compositionCount(undefined, p.id);
    } catch {
      // Not to be read: the question says that its compositions go too, and not how many.
    }
    setRemoving({ project: p, count, pressed });
  };

  const first = projects.length === 0;
  const actions = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        data-testid="import-project-input"
        onChange={(e) => {
          void onRestoreFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <button ref={newRef} className="sh-btn sh-btn--primary" onClick={() => setCreating(null)} data-testid="new-project-open">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        New project
      </button>
      <button ref={restoreRef} className="sh-btn" aria-disabled={restoring ? "true" : undefined} onClick={() => !restoring && fileRef.current?.click()} data-testid="import-project">
        {RESTORE.action}
      </button>
    </>
  );
  return (
    <div className={`af-page ph${first ? " ph--first" : ""}`} data-testid="projects-home">
      <style>{SHELL_CSS + PROJECTS_CSS + ROWS_CSS + confirmCss}</style>
      <AnsweredOver />
      {first ? (
        // V4.1 (K2): a first visit opens on what Composer is for, and a picture of something made with it.
        <section className="ph-hero" data-testid="projects-intro" aria-labelledby="ph-hero-h">
          <div className="ph-hero__text">
            <p className="ph-hero__kicker">For design-system teams</p>
            <h1 className="ph-hero__h1" id="ph-hero-h">
              Design the screens your agents show people.
            </h1>
            <p className="ph-hero__lead" data-testid="projects-intro-lead">
              Compose each screen from your design system&rsquo;s real components, checked against its own rules as you work. Explore an idea, shape it into a
              reusable design, and decide which versions an agent may use.
            </p>
            <div className="ph-hero__actions">{actions}</div>
            <p className="ph-hero__note">Everything stays in this browser. No account, nothing to install.</p>
          </div>
          <div className="ph-hero__art">
            <Suspense fallback={<div className="ph-art-wait" aria-hidden="true" />}>
              <ShowcaseJourney onPlayground={onPlayground} />
            </Suspense>
          </div>
        </section>
      ) : (
        <header className="ph__head">
          <div className="ph__title">
            <h1 className="ph__h1">Projects</h1>
            <p className="ph__lead">Your screens and journeys, each made from one design system&rsquo;s own components and checked against its rules.</p>
          </div>
          <div className="ph__actions">{actions}</div>
        </header>
      )}
      {failure && (
        <div className="ph__alert">
          <div className="ph__alert-text">
            <p className="ph__error" role="alert" data-testid="import-error">
              {failure.text}
            </p>
            {failure.next && <p className="ph__next">{failure.next}</p>}
          </div>
          <button
            className="sh-btn sh-btn--quiet"
            onClick={() => {
              setFailure(null);
              // The button goes with the message: focus returns to Restore a copy…, where it came from.
              focusLater(() => restoreRef.current, { frames: 1 });
            }}
            data-testid="import-error-dismiss"
          >
            {RESTORE.dismiss}
          </button>
        </div>
      )}
      <p className={`ph__status${status?.quiet ? " ph__sr" : ""}`} role="status" aria-busy={status?.busy ? "true" : "false"} data-testid="restore-status">
        {status?.text ?? ""}
      </p>
      <RestoreRows rows={rows} lockable={!!depsNow()?.locks} busy={restoring} act={(a, pressed) => void act(a, pressed)} />

      {first && (
        <section className="ph__section ph-how" data-testid="projects-how" aria-labelledby="ph-how-h">
          <h2 className="ph__h2" id="ph-how-h">
            How Composer works
          </h2>
          <ol className="ph-how__steps">
            <li>
              <span className="ph-how__n" aria-hidden="true">
                1
              </span>
              <h3 className="ph-how__title">Explore in Build</h3>
              <p className="ph-how__text">Describe a screen or a whole journey, or start from an example. Each result is drawn with real components and checked before you keep it.</p>
            </li>
            <li>
              <span className="ph-how__n" aria-hidden="true">
                2
              </span>
              <h3 className="ph-how__title">Make it reusable in Compositions</h3>
              <p className="ph-how__text">Give a screen example data, and the inputs and actions it needs, so one design serves every case an agent fills it for.</p>
            </li>
            <li>
              <span className="ph-how__n" aria-hidden="true">
                3
              </span>
              <h3 className="ph-how__title">Approve it for agents</h3>
              <p className="ph-how__text">A person approves each version, and agents are only offered approved ones. Here, approvals stay on this device.</p>
            </li>
          </ol>
        </section>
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
                  <span className="ph-start__desc">{blurbFor(r)}</span>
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
                      p.source.kind === "agent" ? { id: `project-export-${p.id}`, label: "Export", run: () => exportProject(p.id) } : { id: `project-export-${p.id}`, label: "Save a copy…", run: () => setSaving(p) },
                      { id: `project-delete-${p.id}`, label: "Remove…", run: (pressed) => askRemove(p, pressed), danger: true },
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
            {!first && (
              <Suspense fallback={<div className="ph-thumb-wait" aria-hidden="true" />}>
                <ShowcaseScreen />
              </Suspense>
            )}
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
          {/* V4.1: the read-only examples, one card for both (they open the same first visit as a new project). */}
          <li className="ph-ex" data-testid="projects-examples">
            <p className="ph-ex__kind">Examples · read-only</p>
            <h3 className="ph-ex__name">Look around an example project</h3>
            <p className="ph-ex__desc">An example project for each design system, to open and explore. Duplicate one to keep it as your own.</p>
            <div className="ph-ex__actions">
              {references.map((r) => (
                <button
                  key={r.id}
                  className="sh-btn"
                  onClick={() => {
                    openExample(r.id);
                    onOpen();
                  }}
                  data-testid={`example-open-${r.id}`}
                  aria-label={`Open the ${r.label} example`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </li>
        </ul>
        <p className="ph__boundary" data-testid="hub-boundary">
          Composer designs and checks what people see; it does not run anything. Connecting screens to live data and real actions comes later.
        </p>
      </section>

      {creating !== false && (
        <NewProjectDialog
          initial={creating}
          references={references.map((r) => ({ id: r.id, label: r.label, blurb: blurbFor(r) }))}
          onClose={() => setCreating(false)}
          onCreate={async (input) => {
            // SW-1: made in its turn on the list. Pressed twice while it waits, it is made once. Not made, the page's
            // notice says why, over the list.
            if (making.current) return;
            making.current = true;
            try {
              const made = await newProject(input);
              setCreating(false);
              if (made) onOpen();
            } finally {
              making.current = false;
            }
          }}
          onConnect={() => {
            setCreating(false);
            onConnect();
          }}
        />
      )}
      {saving && (
        <SaveCopyDialog
          projectId={saving.id}
          name={saving.name}
          onClose={() => setSaving(null)}
          onSaved={(sentence) => setStatus({ text: sentence, busy: false })}
          returnTo={() => menus.current.get(saving.id) ?? null}
        />
      )}
      {confirming && (
        <AskDialog
          title={confirming.kind === "unlist" ? RESTORE.removeFromListConfirm(confirming.name) : confirming.name ? RESTORE.removeConfirm(confirming.name) : RESTORE.removeUnnamedConfirm}
          act={{ label: confirming.kind === "unlist" ? RESTORE.removeFromList : RESTORE.remove, doing: "Removing…", run: confirmRemove, className: "sh-btn sh-btn--danger", testId: "restore-remove-confirm" }}
          keep={{ label: RESTORE.keep, className: "sh-btn" }}
          cancel={() => {
            setConfirming(null);
            focusLater(() => restoreRef.current, { frames: 1 });
          }}
          pressed={confirming.pressed}
          testId="restore-remove-dialog"
        />
      )}
      {removing && (
        <AskDialog
          title={`Remove “${removing.project.name}”?`}
          act={{
            label: "Remove project",
            doing: "Removing…",
            run: async (byKey) => {
              const removed = (await deleteProject(removing.project.id)) !== false;
              // Drawn at once, as `settleFocus` does: a dialog still open a frame later would keep the focus from New project.
              flushSync(() => setRemoving(null));
              // The card is gone; focus goes to the page's primary. After a press the page is not brought to it: a press repeated there would meet what came.
              focusLater(() => newRef.current, { frames: 1, preventScroll: !byKey });
              return removed ? `Removed “${removing.project.name}”.` : `“${removing.project.name}” was not removed.`;
            },
            className: "sh-btn sh-btn--danger",
            testId: `project-delete-confirm-${removing.project.id}`,
            compositions: String(removing.count),
          }}
          keep={{ label: "Keep it", className: "sh-btn" }}
          cancel={keepIt}
          pressed={removing.pressed}
          testId="project-remove-dialog"
        >
          Its surfaces, flows and settings are removed from this device.
          {removing.count === null ? " Its compositions on this device go too." : removing.count > 0 ? ` ${removing.count} composition${removing.count === 1 ? "" : "s"} on this device go too.` : ""} This cannot be undone here.
        </AskDialog>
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
.ph__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.ph { font-family: var(--sans); padding-top: clamp(24px, 4vw, 48px); }
.ph--first { padding-top: clamp(20px, 3.4vw, 44px); }
.ph-hero { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 13fr); gap: clamp(24px, 4vw, 56px); align-items: center; padding-bottom: clamp(24px, 3vw, 36px); border-bottom: 1px solid var(--line); }
.ph-hero__text { min-width: 0; }
.ph-hero__kicker { margin: 0 0 12px; font-size: 13px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--green-bright); }
.ph-hero__h1 { margin: 0; font-family: var(--sans); font-size: clamp(32px, 3.5vw, 48px); font-weight: 650; line-height: 1.08; letter-spacing: -0.025em; color: var(--fg); text-transform: none; text-wrap: balance; }
.ph-hero__lead { margin: 16px 0 0; max-width: 46ch; font-size: clamp(16px, 1.25vw, 18px); line-height: 1.55; color: var(--fg-body); }
.ph-hero__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
.ph-hero__note { margin: 12px 0 0; font-size: 13px; color: var(--fg-dim); }
.ph-hero__art { min-width: 0; }
.ph-art-wait { height: 380px; border: 1px solid var(--line); border-radius: 16px; background: var(--bg-1); }
.ph-thumb-wait { height: 150px; margin: -18px -20px 6px; border-bottom: 1px solid var(--line); border-radius: 9px 9px 0 0; background: var(--bg-2); }
.ph-how__steps { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); }
.ph-how__steps > li { position: relative; padding: 18px 20px 20px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 12px; }
.ph-how__n { display: inline-grid; place-items: center; width: 28px; height: 28px; margin-bottom: 10px; font-size: 13px; font-weight: 600; color: var(--green-bright); border: 1px solid var(--green); border-radius: 50%; }
.ph-how__title { margin: 0 0 6px; font-family: var(--sans); font-size: 16px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; }
.ph-how__text { margin: 0; font-size: 14px; line-height: 1.55; color: var(--fg-body); }
@media (min-width: 900px) {
  .ph-how__steps { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
  .ph-how__steps > li:not(:last-child)::after { content: ""; position: absolute; top: 50%; right: -19px; width: 10px; height: 10px; border-top: 1.5px solid var(--fg-faint); border-right: 1.5px solid var(--fg-faint); transform: translateY(-50%) rotate(45deg); }
}
@media (max-width: 900px) { .ph-hero { grid-template-columns: minmax(0, 1fr); } .ph-art-wait { height: 280px; } }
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
