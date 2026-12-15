"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ComposerProvider, useComposer } from "./state";
import { BuildView } from "./views/build-view";
import { ProjectsView } from "./views/projects-view";
import { ProjectView } from "./views/project-view";
import { RepositoryView } from "./views/repository-view";
import { SettingsView } from "./views/settings-view";
import { InventoryView } from "./views/inventory-view";
import { ComponentView } from "./views/component-view";
import { MapperView } from "./views/mapper-view";
import { GovernanceView } from "./views/governance-view";
import { ScenarioView } from "./views/scenario-view";
import { PreviewView } from "./views/preview-view";
import { ValidateView } from "./views/validate-view";
import { AfMark } from "./ui";
import { getStoredTheme, applyTheme } from "./appearance";

/**
 * The Composition Library (M1, experimental): the canvas-first workspace. Only an experimental build has it:
 * the import sits behind the literal flag check, which a default build folds away, and the experimental
 * directory is aliased to nothing there besides (next.config.mjs).
 */
const LibraryWorkspace =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
    ? dynamic<{ start?: "library" | "playground" }>(() => import("../experimental/workspace/library").then((m) => m.ProtocolWorkspace), { ssr: false })
    : null;

/**
 * D1.3a: a project's Compositions, the same workspace in that project's own context (experimental only, behind the same
 * literal flag). The sample stays the Library's.
 */
type CompositionsProject = { id: string; name: string; source: { kind: string; referenceId?: string; [field: string]: unknown } };
const ProjectCompositions =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
    ? dynamic<{ project: CompositionsProject; example: boolean; onDuplicate: () => void; onBuild: () => void }>(() => import("../experimental/workspace/project-compositions").then((m) => m.ProjectCompositions), { ssr: false })
    : null;

/**
 * V1: one application bar (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 4). Experimental only, behind the
 * same literal flag: a default build keeps the header below and folds it away.
 */
const AppBar =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? dynamic<import("../experimental/shell/app-bar").AppBarProps>(() => import("../experimental/shell/app-bar").then((m) => m.AppBar)) : null;
/**
 * V4: Projects, the front door, and a place's own toolbar above Build's and Design system's views (experimental only,
 * behind the same literal flag). Both come through one import (experimental/shell/shell-part.tsx). A default build keeps
 * its hub and its page.
 */
const ShellPart =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? dynamic<import("../experimental/shell/shell-part").ShellPartProps>(() => import("../experimental/shell/shell-part").then((m) => m.ShellPart), { ssr: false }) : null;
/**
 * V6a: the experimental build presents a notice by its kind (experimental/shell/notices.tsx): a fact or a confirmation is
 * a toast that leaves, a refusal or a failure stays. Behind the same literal flag; a default build keeps its notice box.
 */
const Notices =
  process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? dynamic<import("../experimental/shell/notices").NoticesProps>(() => import("../experimental/shell/notices").then((m) => m.Notices), { ssr: false }) : null;

export type View =
  | "projects"
  | "build"
  | "preview"
  | "inventory"
  | "component"
  | "mapper"
  | "governance"
  | "surfaces"
  | "flows"
  | "validate"
  | "settings"
  | "connect"
  | "repository"
  | "library"
  | "compositions";

/** The working views, shown in the nav only when a project is open. Their order
 *  is the product's, not the pipeline's: make something, look at it, compose it
 *  into a workflow — then the vocabulary and rules behind it. Catalog is the
 *  inventory; Components/Mapper drill in from it; Checks hangs off Governance
 *  and Build. Flows opens Preview on flow mode: one canvas, one implementation,
 *  one click from anywhere. */
const WORK_NAV: Array<{ id: View; label: string; divider?: true }> = [
  { id: "build", label: "Build" },
  // D1.3a: a project's compositions sit beside Build, among the making destinations (experimental only).
  ...(process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? [{ id: "compositions" as View, label: "Compositions" }] : []),
  { id: "preview", label: "Preview" },
  { id: "surfaces", label: "Surfaces" },
  { id: "flows", label: "Flows" },
  // D1.3a: a quiet divider before the design-system destinations, in the experimental build. No menu, no new row.
  { id: "inventory", label: "Catalog", ...(process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? { divider: true as const } : {}) },
  { id: "governance", label: "Governance" },
  { id: "validate", label: "Checks" },
];

function Shell() {
  const state = useComposer();
  const [view, setView] = useState<View>("projects");
  // Experimental only (V3): the notice on screen when the person last chose a destination from the bar. Behind the
  // literal flag, a build-time constant, so a build calls this hook on every render or on none; the default folds it away.
  const leftNotice = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? useRef<{ notice: string | null; departures: number }>({ notice: null, departures: 0 }) : null;
  // Experimental only: which destination the Library workspace opens on (its Projects entry opens the Playground).
  const [libraryStart, setLibraryStart] = useState<"library" | "playground">("library");
  const hasProject = !!state.activeProject;

  // Apply the persisted appearance once on mount. An experimental build then applies the workspace appearance
  // (T4) from its own validated record, compiled by the shared theme compiler; a default build folds this away.
  useEffect(() => {
    applyTheme(getStoredTheme());
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      void import("../experimental/workspace/appearance").then(({ applyStoredAppearance }) => applyStoredAppearance());
    }
  }, []);

  // Keep keyboard focus clear of the sticky header (WCAG 2.2 SC 2.4.11): the
  // browser scrolls a focused control into view below the root's
  // scroll-padding. The header's height changes with the viewport and with
  // how its nav wraps, so it is measured. A narrow or short window lets the
  // header scroll away (af-ui.css), and then there is nothing to clear; that
  // follows a media query, so a resize re-checks it too.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const pad = () => {
      root.style.scrollPaddingTop = getComputedStyle(header).position === "sticky" ? `${header.offsetHeight + 8}px` : "";
    };
    pad();
    const observer = new ResizeObserver(pad);
    observer.observe(header);
    window.addEventListener("resize", pad);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", pad);
      root.style.scrollPaddingTop = "";
    };
  }, []);

  // A6a, default build: the notice that an imported file's compositions were not kept is a disclosure of loss. On a
  // phone the Import button sits below the fold and Build opens where the page was scrolled to, which would leave the
  // notice above the screen; so it is brought into view, with the room its wrapper keeps above it (if it is in view
  // already, nothing moves). Focus stays where it was: the notice is a status. Every other notice, and every other
  // import, is left as it was.
  // Review finding S1: the step follows the import, not the notice's words. Each import whose compositions were not
  // kept raises `importDisclosure`, and the step runs once for each new value, so a second such import says it again
  // on screen even when its words are the first one's, and an ordinary notice that happens to contain the sentence
  // (a project's name) moves nothing. The value this view starts with was raised before it: it is never acted on.
  const noticeRef = useRef<HTMLDivElement>(null);
  const disclosureInView = useRef(state.importDisclosure);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") return;
    if (state.importDisclosure === disclosureInView.current) return;
    disclosureInView.current = state.importDisclosure;
    noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.importDisclosure]);

  // Follow the project lifecycle: opening a project lands on Build; closing (or
  // first run with none) lands on the hub. Fires only when the identity changes,
  // so navigation within a project is never yanked away.
  const prevProjectId = useRef<string | null | undefined>(undefined);
  // Experimental only (D1.3a): the project whose Compositions were on screen before a reload, read from the context record.
  const restoreCompositions = useRef<string | null>(null);
  // The open project as of the latest render, for the restore below, which resolves after an import and must not read
  // the project from the render that started it.
  const openProject = useRef<{ id: string | null; example: boolean }>({ id: null, example: false });
  if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") openProject.current = { id: state.activeProject?.id ?? null, example: !!state.isExample };
  useEffect(() => {
    const id = state.activeProject?.id ?? null;
    if (prevProjectId.current !== undefined && prevProjectId.current === id) return;
    prevProjectId.current = id;
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && id && restoreCompositions.current === id && !state.isExample) {
      restoreCompositions.current = null;
      setView("compositions");
      return;
    }
    setView(id ? "build" : "projects");
  }, [state.activeProject?.id]);

  // Experimental only: the Library stays on screen across a reload (D0.1), through the experimental workspace's
  // own storage namespace. The first pass restores; every later view change is remembered. A default build
  // folds all of this away.
  const viewRestored = useRef(false);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      void import("../experimental/workspace/storage").then(({ readRecord, writeRecord }) => {
        if (!viewRestored.current) {
          viewRestored.current = true;
          if (readRecord("view").value.library) {
            // D1.3a: which workspace was on screen, the sample's or a project's Compositions (the context record). A
            // project's is restored only once that same project is open again; never another project's.
            const last = readRecord("context").value;
            if (last.kind === "project") {
              // The lifecycle above has already handled this project (and sent it to Build): back to its
              // Compositions. Otherwise it restores them when it handles the project, even if the project is already
              // on screen: this can run after that render commits and before its effect, whose Build would win.
              if (prevProjectId.current === last.id && !openProject.current.example) setView("compositions");
              else restoreCompositions.current = last.id;
              return;
            }
            setView("library");
            return;
          }
        }
        const workspace = view === "library" || view === "compositions";
        writeRecord("view", { library: workspace });
        if (view === "library") writeRecord("context", { kind: "sample" });
        else if (view === "compositions" && state.activeProject && !state.isExample) writeRecord("context", { kind: "project", id: state.activeProject.id });
      })
        // V1: the bar says once the reload's restore has run, so nothing waits on a context it is about to leave.
        .then(() => import("../experimental/shell/app-bar"))
        .then((m) => m.markSettled());
    }
  }, [view]);

  const buildBlocked = state.mode === "agent" && !state.readiness.ready ? state.readiness.reason : undefined;
  const isAgentProject = state.activeProject?.source.kind === "agent" || state.mode === "agent";
  // The chip answers "what am I looking at" — the project's SOURCE, in the
  // same words the hub uses (execution mode is Settings' concern, not
  // identity), and EXAMPLE when this is the reference's own workspace.
  const source = state.activeProject?.source;
  const sourceKind = state.isExample
    ? "Example"
    : source?.kind === "agent"
      ? "Local repository"
      : source?.kind === "imported"
        ? "Imported"
        : source?.kind === "reference"
          ? state.references.find((r) => r.id === source.referenceId)?.label ?? source.referenceId
          : "";

  // In the experimental Library, the workspace has one navigation of its own and one scope label (D1.1a, M2): the
  // project's navigation, its chip, Export and its banners belong to the project views, not to the Library.
  const inLibrary = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && view === "library";
  return (
    <div>
      <a className="af-skip" href="#main-content" data-testid="skip-link">
        Skip to content
      </a>
      {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && AppBar ? (
        <AppBar
          input={{
            view,
            project: state.activeProject ? { name: state.activeProject.name, description: state.activeProject.description } : null,
            example: state.isExample,
            // An example's chip says it is not kept, and what it draws with.
            system: state.isExample && source?.kind === "reference" ? (state.references.find((r) => r.id === source.referenceId)?.label ?? source.referenceId ?? "") : sourceKind,
            agent: isAgentProject,
            buildBlocked,
            nav: WORK_NAV,
          }}
          // V3, experimental only: choosing a destination from the bar leaves the notice then on screen behind. Each
          // handler is the flag's choice between two whole functions, so the default build keeps its own unchanged.
          onProjects={
            leftNotice
              ? () => {
                  leftNotice.current = { notice: state.notice, departures: leftNotice.current.departures + 1 };
                  setView("projects");
                }
              : () => setView("projects")
          }
          onNavigate={
            leftNotice
              ? (id) => {
                  leftNotice.current = { notice: state.notice, departures: leftNotice.current.departures + 1 };
                  setView(id as View);
                }
              : (id) => setView(id as View)
          }
          onSettings={
            leftNotice
              ? () => {
                  leftNotice.current = { notice: state.notice, departures: leftNotice.current.departures + 1 };
                  setView("settings");
                }
              : () => setView("settings")
          }
          onExport={() => state.activeProject && state.exportProject(state.activeProject.id)}
        />
      ) : (
      <header className="af-top" ref={headerRef}>
        <div className="af-top__in">
          {/* Quiet ecosystem identity: the canonical Aesthetic Function mark
              beside the app name. [ AF ] COMPOSER, not "Aesthetic Function Composer". */}
          <button
            className="af-brand"
            onClick={() => setView("projects")}
            data-testid="brand-home"
            aria-label="Aesthetic Function Composer — projects home"
            title="Projects"
          >
            <AfMark decorative />
            <span className="af-brand__name">Composer</span>
          </button>

          <nav className="af-nav" aria-label="Primary">
            <button
              className={`af-nav__link${view === "projects" ? " af-nav__link--active" : ""}`}
              aria-current={view === "projects" ? "page" : undefined}
              onClick={() => setView("projects")}
              data-testid="nav-projects"
            >
              Projects
            </button>
            {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && (
              <button
                className={`af-nav__link${view === "library" ? " af-nav__link--active" : ""}`}
                aria-current={view === "library" ? "page" : undefined}
                onClick={() => {
                  setLibraryStart("library");
                  setView("library");
                }}
                data-testid="nav-library"
              >
                {/* D1.3a: the synthetic Astryx sample, beside a project's own Compositions; the test id is unchanged. */}
                Sample
              </button>
            )}
            {hasProject &&
              !inLibrary &&
              WORK_NAV.map((v) => (
                <button
                  key={v.id}
                  className={`af-nav__link${view === v.id ? " af-nav__link--active" : ""}${v.divider ? " af-nav__link--group" : ""}`}
                  aria-current={view === v.id ? "page" : undefined}
                  onClick={() => setView(v.id)}
                  disabled={v.id === "build" && !!buildBlocked}
                  title={v.id === "build" && buildBlocked ? `Not ready to build: ${buildBlocked}` : undefined}
                  aria-label={v.id === "build" && buildBlocked ? `Build — not ready: ${buildBlocked}` : undefined}
                  data-testid={`nav-${v.id}`}
                >
                  {v.label}
                </button>
              ))}
            {hasProject && isAgentProject && !inLibrary && (
              <button
                className={`af-nav__link${view === "repository" ? " af-nav__link--active" : ""}`}
                aria-current={view === "repository" ? "page" : undefined}
                onClick={() => setView("repository")}
                data-testid="nav-repository"
              >
                Repository
              </button>
            )}
          </nav>

          {/* The Library's scope and what comes next sit here, in the one header row (D0). The experimental build draws
              the application bar instead (V1), so this place is never shown; it stays so a default build is unchanged. */}
          {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && (view === "library" || view === "compositions") && <div id="cl-header-slot" className="cl-header-slot" />}
          <div className="af-spacer" />

          {state.activeProject && !inLibrary && (
            <span className="af-ctx" data-testid="project-context" title={state.activeProject.description || state.activeProject.name}>
              <span className="af-ctx__name">{state.activeProject.name}</span>
              <span className="af-ctx__src">{sourceKind}</span>
            </span>
          )}
          {state.activeProject && !state.isExample && !inLibrary && (
            /* Build → Preview → Export, without a trip back to Projects. The
               same portable file as the hub card's Export. An example is not
               the user's portable work — duplicate it first. */
            <button
              className="af-nav__link"
              onClick={() => state.exportProject(state.activeProject!.id)}
              title={process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? "Download this project as a portable file. Its compositions and their approvals stay on this device" : "Download this project as a portable file"}
              data-testid="project-export"
            >
              Export
            </button>
          )}
          <button
            className={`af-nav__link${view === "settings" ? " af-nav__link--active" : ""}`}
            aria-current={view === "settings" ? "page" : undefined}
            onClick={() => setView("settings")}
            data-testid="nav-settings"
          >
            Settings
          </button>
        </div>
      </header>
      )}

      <main id="main-content" tabIndex={-1}>
        {state.isExample && !inLibrary && (
          <div style={{ maxWidth: "var(--maxw,1180px)", margin: "0 auto", padding: "12px var(--gut,24px) 0" }}>
            <p
              data-testid="example-banner"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 10,
                fontSize: 13,
                color: "var(--fg-body)",
                border: "1px solid var(--line)",
                borderLeft: "3px solid var(--green, #7e9652)",
                borderRadius: 3,
                padding: "8px 12px",
                margin: 0,
              }}
            >
              <span>
                <strong style={{ color: "var(--fg)" }}>{state.activeProject?.name}</strong> — a read-only reference.
                Explore and edit freely; changes are not kept.
              </span>
              <button className="st-btn" style={{ marginLeft: "auto" }} onClick={() => state.duplicateExample()} data-testid="example-duplicate">
                Duplicate into your projects
              </button>
            </p>
          </div>
        )}
        {/* V3, experimental only: a notice belongs where it was raised. Once the person chooses another destination
            from the bar, the notice on screen then is not shown again (it was said when it appeared); a new one is.
            The default build takes the second branch, the condition it always had, and keeps every notice until the next. */}
        {/* V4.1, experimental only: the project's "Opened …" notice belongs to opening it, in Build. It is not repeated
            above the Compositions gallery, where a reload restores the project and the notice came back each time. */}
        {/* V6a, experimental only: the notice by its kind (experimental/shell/notices.tsx), which keeps both rules above. */}
        {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && Notices && !inLibrary && <Notices left={leftNotice?.current.notice ?? null} departures={leftNotice?.current.departures ?? 0} view={view} />}
        {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL !== "1" && state.notice && !inLibrary && (
          <div ref={noticeRef} style={{ maxWidth: "var(--maxw,1180px)", margin: "0 auto", padding: "12px var(--gut,24px) 0" }}>
            <p
              data-testid="notice"
              role="status"
              aria-live="polite"
              style={{ fontSize: 13, color: "var(--fg-dim)", border: "1px solid var(--line)", borderRadius: 3, padding: "8px 12px", margin: 0 }}
            >
              {state.notice}
            </p>
          </div>
        )}
        {state.unconfirmedSave && (
          // Shown wherever the person is: every save is paused until the project is read back.
          <div style={{ maxWidth: "var(--maxw,1180px)", margin: "0 auto", padding: "8px var(--gut,24px) 0" }}>
            <div
              data-testid="decision-unconfirmed"
              style={{ fontSize: 13, color: "var(--fg-body)", border: "1px solid color-mix(in srgb, var(--warn) 50%, var(--line))", borderRadius: 3, padding: "8px 12px" }}
            >
              <p style={{ margin: "0 0 8px" }}>
                Composer could not confirm whether {state.unconfirmedSave} was saved. Saves are paused, so nothing is written
                on top of a project that may have changed. Checking reads the project back; it writes nothing.
              </p>
              <button className="st-btn" disabled={state.busy !== null} onClick={() => void state.checkSavedState()}>
                Check what was saved
              </button>
            </div>
          </div>
        )}

        {/* V4: Projects, the front door, wherever the Projects page is shown (experimental only). The Sample's entry is
            its Explore section's. */}
        {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && ShellPart && (view === "projects" || (!hasProject && view !== "connect" && view !== "settings" && view !== "library")) && (
          <ShellPart
            part="projects"
            onOpen={() => setView("build")}
            onConnect={() => setView("connect")}
            onSample={() => {
              setLibraryStart("library");
              setView("library");
            }}
            onPlayground={() => {
              // The Sample opens on its Playground destination (T13).
              setLibraryStart("playground");
              setView("library");
            }}
          />
        )}
        {/* The default build's hub; the experimental build draws Projects above. */}
        {(process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? false : view === "projects") && <ProjectsView onOpen={() => setView("build")} onConnect={() => setView("connect")} />}
        {view === "connect" && <ProjectView onNavigate={(v) => setView(v as View)} />}
        {view === "settings" && <SettingsView />}
        {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && view === "library" && LibraryWorkspace && <LibraryWorkspace start={libraryStart} />}
        {process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && view === "compositions" && state.activeProject && ProjectCompositions && (
          <ProjectCompositions project={state.activeProject} example={state.isExample} onDuplicate={() => state.duplicateExample()} onBuild={() => setView("build")} />
        )}

        {/* Working views require a project; EVERY working route falls back to
            the hub otherwise — never a blank page. */}
        {(process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? false : !hasProject && view !== "projects" && view !== "connect" && view !== "settings" && view !== "library") && (
          <ProjectsView onOpen={() => setView("build")} onConnect={() => setView("connect")} />
        )}
        {hasProject && view !== "library" && view !== "compositions" && (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && ShellPart ? (
          // V4: Build's and Design system's views are reached from the place's own toolbar, above the same views.
          <ShellPart part="place" view={view} agent={isAgentProject} onNavigate={(v) => setView(v as View)}>
            {view === "build" && <ShellPart part="build" onNavigate={(v) => setView(v as View)} />}
            {view === "preview" && <PreviewView />}
            {view === "flows" && <PreviewView focus="flows" />}
            {view === "inventory" && <InventoryView onOpen={() => setView("component")} />}
            {view === "component" && <ComponentView />}
            {view === "mapper" && <MapperView />}
            {view === "governance" && <GovernanceView />}
            {view === "surfaces" && <ScenarioView />}
            {view === "validate" && <ValidateView />}
            {view === "repository" && <RepositoryView onNavigate={(v) => setView(v as View)} />}
          </ShellPart>
        ) : (
          <div className="af-page" style={{ paddingTop: "clamp(20px,3vw,32px)" }}>
            {view === "build" && <BuildView onNavigate={(v) => setView(v)} />}
            {view === "preview" && <PreviewView />}
            {view === "flows" && <PreviewView focus="flows" />}
            {view === "inventory" && <InventoryView onOpen={() => setView("component")} />}
            {view === "component" && <ComponentView />}
            {view === "mapper" && <MapperView />}
            {view === "governance" && <GovernanceView />}
            {view === "surfaces" && <ScenarioView />}
            {view === "validate" && <ValidateView />}
            {view === "repository" && <RepositoryView onNavigate={(v) => setView(v as View)} />}
          </div>
        ))}
      </main>
    </div>
  );
}

export function Composer() {
  return (
    <ComposerProvider>
      <Shell />
    </ComposerProvider>
  );
}
