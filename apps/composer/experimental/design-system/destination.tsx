"use client";

/**
 * V6c: Design system, one destination (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criteria 8 to 12).
 *
 * It is the workspace's frame, as Build's is (../shell/journeys/workspace-css.ts): a toolbar naming what the stage
 * shows, a rail, the stage and, on a component's page, the Inspector, with the same three layouts and the same sheets on
 * a phone. The rail replaces V4's segmented Catalog, Governance and Checks: Find a component, Components and the
 * catalog's own categories, Rules, Checks, Export catalog, and the older pages under Technical details.
 *
 * Every count, category and state is the project's (model.ts): its contract, its emit report and the names the
 * workspace's registry draws as a wireframe. Every picture is a specimen drawn by the project's renderer through the
 * shared Thumbnail (../workspace/thumbnail.tsx), through every gate a screen goes through (specimen.ts).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useComposer } from "../../app/state";
import { useScreens } from "../shell/journeys/screens";
import { keepSelection } from "../shell/journeys/selection";
import { SHELL_CSS } from "../shell/shell-ui";
import { WORKSPACE_CSS } from "../shell/journeys/workspace-css";
import { ExportCatalog } from "../shell/export-catalog";
import { DESIGN_SYSTEM_OLDER, REPOSITORY_PAGE, openCompositionFrom, takeDesignSystemReturn } from "../shell/places";
import { projectContext, scopedStore } from "../workspace/context";
import { useLayout, useModalSheet, usePageTop, useSheetEscape, useTallEnough } from "../workspace/frame";
import { canvasScopeFor, wireframedNames } from "../workspace/registries";
import { browserStore, readRecord } from "../workspace/storage";
import { Thumbnail } from "../workspace/thumbnail";
import { ComponentInspector, Treatments, specimenContent, type InUse } from "./component-page";
import { DS_CSS } from "./ds-css";
import { categoriesOf, componentEntries, compositionUses, countsOf, surfaceUses, OTHER, type ComponentEntry, type ComponentState } from "./model";
import { ChecksView, RulesView, checksStatus, showRule } from "./rules-checks";
import { specimenKey, specimensOf, type Specimen } from "./specimen";
import { focusLater } from "../shell/focus-later";
import { regionProps, useKeyboardScroll } from "../shell/keyboard-scroll";

type Panel = "rail" | "inspector";
type Filter = "all" | "drawn" | "wireframe" | "gap";

const STATE_WORDS: Record<ComponentState, string> = { drawn: "Drawn", contents: "Drawn through its contents", wireframe: "Wireframe", gap: "Gap", unverified: "Not verified" };
const inFilter = (f: Filter, s: ComponentState) => f === "all" || (f === "drawn" ? s === "drawn" || s === "contents" : s === f);

/** The destination's view memory for the session: the category, filter and search a designer left. */
const memory: { category: string | null; filter: Filter; find: string } = { category: null, filter: "all", find: "" };

export function DesignSystem({ view, agent, onNavigate }: { view: string; agent: boolean; onNavigate: (view: string) => void }) {
  const { contract, profile, emit, validate, manifest, selected, setSelected, activeProject, isExample } = useComposer();
  const registryId = manifest?.previewRegistry as string | undefined;
  const layout = useLayout();
  const tall = useTallEnough();
  const narrow = layout === "narrow";
  const [frameRef, top] = usePageTop<HTMLDivElement>(120);
  const ids = useId();
  const screens = useScreens();

  const system = `${String(contract?.name ?? manifest?.name ?? "This design system")}`;
  const systemLine = contract?.version ? `${system} ${String(contract.version)}` : system;
  const wireframed = useMemo(() => new Set(emit?.catalog ? wireframedNames(registryId, emit.catalog) : []), [registryId, emit?.catalog]);
  const entries = useMemo(() => componentEntries(contract, emit?.report ?? null, wireframed), [contract, emit?.report, wireframed]);
  const categories = useMemo(() => categoriesOf(contract, entries), [contract, entries]);
  const counts = useMemo(() => countsOf(entries), [entries]);
  const page: "gallery" | "component" | "rules" | "checks" = view === "component" ? "component" : view === "governance" ? "rules" : view === "validate" ? "checks" : "gallery";
  const entry = page === "component" ? (entries.find((e) => e.id === selected) ?? null) : null;

  // The gallery's specimens, after the page is first drawn: emitting every component takes a moment.
  const [specimens, setSpecimens] = useState<Map<string, Specimen> | null>(null);
  useEffect(() => {
    if (!contract || !profile) return;
    const t = setTimeout(() => setSpecimens(specimensOf(contract, profile, entries.filter((e) => e.state !== "gap" && e.state !== "unverified").map((e) => ({ id: e.id })))), 0);
    return () => clearTimeout(t);
  }, [contract, profile, entries]);

  const [category, setCategoryState] = useState<string | null>(memory.category);
  const [filter, setFilterState] = useState<Filter>(memory.filter);
  const [find, setFindState] = useState(memory.find);
  const setCategory = (c: string | null) => setCategoryState((memory.category = c));
  const setFilter = (f: Filter) => setFilterState((memory.filter = f));
  const setFind = (f: string) => setFindState((memory.find = f));

  /* ------------------------------------------------ panels ------------------------------------------------ */

  const hasInspector = page === "component" && entry !== null;
  const initial = (l: typeof layout): Record<Panel, boolean> => ({ rail: l === "wide" || (l === "medium" && !hasInspector), inspector: l !== "narrow" && hasInspector });
  const [open, setOpen] = useState<Record<Panel, boolean>>(() => initial(layout));
  const shape = `${layout}:${hasInspector}`;
  const lastShape = useRef(shape);
  useEffect(() => {
    if (lastShape.current === shape) return;
    lastShape.current = shape;
    setOpen(initial(layout));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);
  const panels = useRef<Record<Panel, HTMLElement | null>>({ rail: null, inspector: null });
  const toggles = useRef<Record<Panel, HTMLButtonElement | null>>({ rail: null, inspector: null });
  const openPanel = (which: Panel) => {
    setOpen((o) => (layout === "wide" ? { ...o, [which]: true } : { rail: which === "rail", inspector: which === "inspector" }));
    if (narrow) focusLater(() => panels.current[which], { frames: 1 });
  };
  const closePanel = (which: Panel, returnFocus = true) => {
    setOpen((o) => ({ ...o, [which]: false }));
    if (returnFocus) focusLater(() => toggles.current[which], { frames: 1 });
  };
  const togglePanel = (which: Panel) => (open[which] ? closePanel(which, false) : openPanel(which));
  const sheet = narrow ? (open.rail ? "rail" : open.inspector ? "inspector" : null) : null;
  useModalSheet(narrow, sheet, (p) => panels.current[p as Panel] ?? null, "bw-scrim");
  useSheetEscape(narrow, sheet ? () => closePanel(sheet as Panel) : null);

  // Back from an older page: the rail and its Technical details are open, and focus is on the link that opened it.
  useEffect(() => {
    const from = takeDesignSystemReturn();
    if (!from) return;
    setOpen((o) => (layout === "wide" ? { ...o, rail: true } : { rail: true, inspector: false }));
    focusLater(() => document.querySelector<HTMLElement>(`[data-testid="${from.testId}"]`), {
      before: () => {
        const details = document.querySelector<HTMLDetailsElement>('[data-testid="ds-older-pages"]');
        if (details) details.open = true;
      },
    });
    // Once, when the destination opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------ moving ------------------------------------------------ */

  /**
   * Go somewhere in the destination: the rail's sheet closes on a phone, and focus moves to the new page's heading, but
   * only if it is still where the person left it (a later choice of theirs is never overridden).
   */
  const title = useRef<HTMLHeadingElement>(null);
  // A page whose stage scrolls and holds nothing to tab to (a component's treatments are drawn to be read, so they are
  // inert, and Button has six) is a tab stop of its own, named after the page, so the keyboard can scroll it (C1).
  const stageRef = useRef<HTMLDivElement>(null);
  const stageReach = useKeyboardScroll(stageRef, `${page}/${entry?.id ?? ""}`);
  const go = useCallback(
    (next: string, then?: () => void) => {
      // Asked for first, so focus as it is now is the focus a later choice must differ from (A1, focus-later.ts).
      focusLater(() => title.current);
      if (narrow) setOpen({ rail: false, inspector: false });
      onNavigate(next);
      then?.();
    },
    [narrow, onNavigate],
  );
  const openComponent = (id: string) => {
    setSelected(id);
    go("component");
  };
  const openOlder = (id: string) => {
    if (narrow) setOpen({ rail: false, inspector: false });
    onNavigate(id);
  };

  /* ------------------------------------------------ in use ------------------------------------------------ */

  const compositions = useMemo(() => {
    if (!activeProject) return [];
    const ctx = projectContext(activeProject as never, { example: isExample });
    if (!ctx.ok) return [];
    const store = scopedStore(browserStore() as never, ctx.context) as ReturnType<typeof browserStore>;
    const all = [...readRecord("versions", store).value.approved, ...readRecord("drafts", store).value.drafts] as Array<{ id: string; version: number; name: string }>;
    const latest = new Map<string, { id: string; version: number; name: string }>();
    for (const c of all) if (!latest.has(c.id) || latest.get(c.id)!.version < c.version) latest.set(c.id, c);
    return [...latest.values()].map((c) => ({ ...c, def: all.find((x) => x.id === c.id && x.version === c.version)! }));
    // Read when the component's page opens; the records change only in Compositions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject, isExample, entry?.id]);
  const inUse: InUse | null = entry
    ? {
        screens: screens.kept.filter((s) => surfaceUses(s.surface, entry.id)).map((s) => ({ id: s.id, name: s.name })),
        compositions: compositions.filter((c) => compositionUses(c.def, entry.id)).map(({ id, version, name }) => ({ id, version, name })),
        examples: ((contract?.examples ?? []) as Array<{ id?: string; surface?: unknown }>).filter((e) => !screens.kept.some((k) => k.id === e.id) && surfaceUses(e.surface, entry.id)).length,
      }
    : null;

  /* ------------------------------------------------ the stage ------------------------------------------------ */

  const scope = canvasScopeFor(registryId);
  const shownEntries = entries.filter((e) => (category ? e.categories.includes(category) : true) && inFilter(filter, e.state) && (!find.trim() || `${e.name} ${e.id}`.toLowerCase().includes(find.trim().toLowerCase())));
  const categoryName = category ? (categories.find((c) => c.id === category)?.name ?? null) : null;
  const filterCount = (f: Filter) => entries.filter((e) => (category ? e.categories.includes(category) : true) && inFilter(f, e.state)).length;
  const catNames = (e: ComponentEntry) => e.categories.map((c) => (c === OTHER.id ? null : categories.find((x) => x.id === c)?.name)).filter(Boolean).join(", ");
  const names = useMemo(() => new Map(((contract?.examples ?? []) as Array<{ id?: string; name?: string }>).map((e) => [String(e.id), String(e.name ?? e.id)])), [contract]);

  let heading: string;
  let meta: string | null = null;
  let body: ReactNode;
  if (page === "gallery") {
    heading = categoryName ?? "Components";
    // The summary under the title already names the system; a category's toolbar says how much of it this is.
    meta = categoryName ? `${filterCount("all")} of ${counts.all}` : null;
    const filters: Array<[Filter, string]> = [
      ["all", "All"],
      ["drawn", "Drawn"],
      ["wireframe", "Wireframe"],
      ["gap", "Gaps"],
    ];
    body = (
      <>
        {emit?.report && (
          <p className="ds-lead" data-testid="catalog-summary">
            {/* The components the project's contract declares, not the upstream library's (V6c-COVERAGE.md, section 1). */}
            {systemLine} · {counts.all} components in its contract · {counts.drawn + counts.contents} drawn · {counts.wireframe} wireframe · {counts.gap} {counts.gap === 1 ? "gap" : "gaps"}
            {counts.unverified > 0 && ` · ${counts.unverified} not verified`}
          </p>
        )}
        {/* Until the catalog is emitted, no component's state is known: no filter, and no count, claims one. */}
        <div className="ds-filters" role="group" aria-label="Show" hidden={!emit?.report}>
          {filters
            .filter(([f]) => f === "all" || filterCount(f) > 0 || filter === f)
            .map(([f, words]) => (
              <button key={f} type="button" className="bw-tool" aria-pressed={filter === f} onClick={() => setFilter(f)} data-testid={`ds-filter-${f}`}>
                {words} <span>{filterCount(f)}</span>
              </button>
            ))}
        </div>
        {!emit?.report ? (
          <p className="ds-empty">Emitting the catalog for this project…</p>
        ) : shownEntries.length === 0 ? (
          <p className="ds-empty" data-testid="ds-gallery-empty">
            {find.trim() ? <>No component matches “{find.trim()}”. </> : <>No component here is {filter === "gap" ? "a gap" : filter}. </>}
            <button
              type="button"
              className="bw-link"
              onClick={() => {
                setFind("");
                setFilter("all");
              }}
            >
              Show every component
            </button>
          </p>
        ) : null}
        <ul className="ds-gallery" data-testid="ds-gallery" aria-label={heading} hidden={!emit?.report}>
          {shownEntries.map((e) => {
            const s = specimens?.get(specimenKey({ id: e.id }));
            // Only what is particular to this card: a gap's declared reason, or why its specimen was not drawn. What
            // a wireframe is, the state says and the note under the gallery explains once.
            const why = e.state === "gap" || e.state === "unverified" ? e.reason : s && !s.ok ? s.why : null;
            return (
              <li key={e.id} className="ds-card" data-state={e.state} data-testid={`inventory-${e.id}`}>
                <Thumbnail content={specimenContent(s, registryId, e.state)} className="ds-spec" scaleClassName="ds-spec__scale" canvas="ds-specimen" scope={scope} fit="content" testId={`ds-specimen-${e.id}`} />
                <button type="button" className="ds-card__open" data-ds-card={e.id} data-state={e.state} onClick={() => openComponent(e.id)} aria-describedby={`${ids}-${e.id}-about`}>
                  {e.name}
                </button>
                <span id={`${ids}-${e.id}-about`} className="ds-card__meta">
                  <span className="ds-state" data-state={e.state} data-testid={`inventory-${e.id}-state`}>
                    {STATE_WORDS[e.state]}
                  </span>
                  {catNames(e) ? ` · ${catNames(e)}` : ""}
                  {why && (
                    <span className="ds-card__why">
                      <span className="ds-hide">. </span>
                      {why}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="ds-note" data-testid="ds-gallery-note">
          Each picture is a specimen: the component on its own, emitted through this project’s catalog and drawn by its renderer. A specimen is a reference, not a screen: a screen that
          uses the component is still checked as a whole. Drawn through its contents: it has no A2UI component of its own, and what it holds is drawn. A wireframe is a component the
          renderer has no drawing for yet. A gap is a component the A2UI catalog cannot represent yet; it is never drawn as if it could be.
        </p>
      </>
    );
  } else if (page === "component") {
    heading = entry?.name ?? "Component";
    meta = entry ? `${STATE_WORDS[entry.state]}${catNames(entry) ? ` · ${catNames(entry)}` : ""}` : null;
    body = !entry ? (
      <p className="ds-lead">
        Choose a component.{" "}
        <button type="button" className="bw-link" onClick={() => go("inventory")}>
          See every component
        </button>
      </p>
    ) : (
      <>
        {entry.description && <p className="ds-lead">{entry.description}</p>}
        {entry.state === "gap" && (
          <div className="ds-gap" data-testid="ds-gap-reason">
            <p>
              <strong>Not drawn.</strong> The A2UI catalog cannot represent {entry.name} yet, so Composer never draws it, and a screen that uses it is refused.
            </p>
            <p>{entry.reason}</p>
          </div>
        )}
        {entry.state === "unverified" && (
          <div className="ds-gap" data-testid="ds-unverified-reason">
            <p>
              <strong>Not verified.</strong> Composer does not say whether the catalog represents {entry.name}, or how it is drawn, until the emitter reports it.
            </p>
            <p>{entry.reason}</p>
          </div>
        )}
        {entry.state === "contents" && <p className="ds-note" style={{ marginTop: 0, marginBottom: 12 }}>{entry.name} has no A2UI component of its own: it dissolves when the screen is emitted, and what it holds is drawn, as here.</p>}
        {entry.state === "wireframe" && <p className="ds-note" style={{ marginTop: 0, marginBottom: 12 }}>This project’s renderer has no drawing for {entry.name}, so it is drawn as a wireframe: a sketch, not the design system’s own component.</p>}
        <Treatments
          entry={entry}
          system={system}
          registryId={registryId}
          onRule={(id) => {
            showRule(id);
            go("governance");
          }}
        />
      </>
    );
  } else if (page === "rules") {
    heading = "Rules";
    // The lead names the system and its rules; the toolbar does not repeat it.
    body = <RulesView system={systemLine} onEditor={() => openOlder("rule-editor")} />;
  } else {
    heading = "Checks";
    meta = systemLine;
    body = <ChecksView names={names} />;
  }

  const frameMode = tall ? "fixed" : "flow";
  const status = checksStatus(validate, emit);
  const navItem = (id: string, words: string, extra: ReactNode, current: boolean, onClick: () => void, testId: string, sub = false, cat?: string) => (
    <li key={testId}>
      <button type="button" className={`ds-nav__item${sub ? " ds-nav__item--sub" : ""}`} aria-current={current ? "page" : undefined} onClick={onClick} data-testid={testId} data-ds-category={cat}>
        <span>{words}</span>
        {extra}
      </button>
    </li>
  );

  const rail = (
    <aside
      ref={(el) => {
        panels.current.rail = el;
      }}
      id={`${ids}-rail`}
      className="bw-panel bw-panel--list ds-rail"
      hidden={!open.rail}
      tabIndex={-1}
      aria-label="Design system"
      role={narrow ? "dialog" : undefined}
      aria-modal={narrow ? true : undefined}
      data-testid="ds-rail"
    >
      <label className="ds-find">
        <span className="bw-label">Find a component</span>
        <input
          type="search"
          value={find}
          onChange={(e) => {
            setFind(e.target.value);
            if (page !== "gallery") onNavigate("inventory");
          }}
          data-testid="ds-find"
        />
      </label>
      <nav aria-label="Design system">
        <ul className="ds-nav">
          {navItem(
            "inventory",
            "Components",
            <span className="ds-nav__count" data-ds-count="" data-testid="ds-count-all">
              {counts.all}
            </span>,
            (page === "gallery" && !category) || page === "component",
            () => {
              setCategory(null);
              go("inventory");
            },
            "nav-inventory",
          )}
          {categories.map((c) =>
            navItem(
              c.id,
              c.name,
              <span className="ds-nav__count" data-ds-count="">
                {entries.filter((e) => e.categories.includes(c.id)).length}
              </span>,
              page === "gallery" && category === c.id,
              () => {
                setCategory(c.id);
                go("inventory");
              },
              `ds-category-${c.id}`,
              true,
              c.id,
            ),
          )}
          {navItem(
            "governance",
            "Rules",
            <span className="ds-nav__status">{((contract?.intents ?? []) as unknown[]).length} intents</span>,
            page === "rules",
            () => go("governance"),
            "nav-governance",
          )}
          {navItem(
            "validate",
            "Checks",
            <span className="ds-nav__status" data-tone={status.tone} data-testid="ds-checks-status">
              {status.words}
            </span>,
            page === "checks",
            () => go("validate"),
            "nav-validate",
          )}
        </ul>
      </nav>
      <ExportCatalog />
      <details className="ds-older" data-testid="ds-older-pages">
        <summary>Technical details</summary>
        <p>Older pages, kept for what this destination does not show yet.</p>
        <ul>
          {[...DESIGN_SYSTEM_OLDER, ...(agent ? [REPOSITORY_PAGE] : [])].map((p) => (
            <li key={p.id}>
              <button type="button" className="bw-link" onClick={() => openOlder(p.id)} data-testid={p.testId}>
                {p.action}
              </button>
              <p>{p.holds[0]!.toUpperCase() + p.holds.slice(1)}.</p>
            </li>
          ))}
        </ul>
      </details>
    </aside>
  );

  const inspector = hasInspector && entry && inUse && (
    <aside
      ref={(el) => {
        panels.current.inspector = el;
      }}
      id={`${ids}-inspector`}
      className="bw-panel bw-panel--inspector"
      hidden={!open.inspector}
      tabIndex={-1}
      aria-label={`${entry.name}, Inspector`}
      role={narrow ? "dialog" : undefined}
      aria-modal={narrow ? true : undefined}
      data-testid="ds-inspector"
      data-toast-avoid=""
    >
      <ComponentInspector
        entry={entry}
        catalog={emit?.catalog}
        registryId={registryId}
        inUse={inUse}
        onRule={(id) => {
          showRule(id);
          go("governance");
        }}
        onScreen={(id) => {
          keepSelection(activeProject?.id, { kind: "screen", id });
          onNavigate("build");
        }}
        onComposition={(id, version) => {
          openCompositionFrom(id, version);
          onNavigate("compositions");
        }}
      />
    </aside>
  );

  return (
    <div ref={frameRef} className="bw ds" data-testid="ds-frame" data-layout={layout} data-frame={frameMode} data-page={page} style={{ ["--bw-top" as string]: `${top}px` }}>
      <style>{SHELL_CSS + WORKSPACE_CSS + DS_CSS}</style>
      <div className="bw-toolbar" data-testid="ds-toolbar">
        <PanelToggle which="rail" open={open.rail} controls={`${ids}-rail`} onToggle={() => togglePanel("rail")} refFor={(el) => (toggles.current.rail = el)} />
        <div className="bw-toolbar__name">
          <h1 ref={title} className="bw-toolbar__title" data-testid="ds-title" tabIndex={-1}>
            {heading}
          </h1>
          {meta && <span className="bw-toolbar__meta">{meta}</span>}
        </div>
        {hasInspector && (
          <div className="bw-toolbar__panels">
            <PanelToggle which="inspector" open={open.inspector} controls={`${ids}-inspector`} onToggle={() => togglePanel("inspector")} refFor={(el) => (toggles.current.inspector = el)} />
          </div>
        )}
      </div>
      <div className="bw-body">
        {rail}
        <div ref={stageRef} className="bw-stage ds-stage" data-testid="ds-stage" {...regionProps(stageReach, heading)}>
          <div className="ds-stage__in">{body}</div>
        </div>
        {inspector}
        {sheet && <div className="bw-scrim" aria-hidden="true" onClick={() => closePanel(sheet as Panel)} />}
      </div>
    </div>
  );
}

function PanelToggle({ which, open, controls, onToggle, refFor }: { which: Panel; open: boolean; controls: string; onToggle: () => void; refFor: (el: HTMLButtonElement | null) => void }) {
  const word = which === "rail" ? "Design system list" : "Inspector";
  return (
    <button ref={refFor} type="button" className="bw-tool bw-tool--icon" aria-expanded={open} aria-controls={controls} onClick={onToggle} aria-label={word} title={`${open ? "Hide" : "Show"} the ${which === "rail" ? "list" : "Inspector"}`} data-testid={`ds-toggle-${which}`}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <rect x="2" y="2.5" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        {which === "rail" ? <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.3" /> : <path d="M10 2.5v11" stroke="currentColor" strokeWidth="1.3" />}
      </svg>
    </button>
  );
}
