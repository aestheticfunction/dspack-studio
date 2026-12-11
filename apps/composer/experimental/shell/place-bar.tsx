"use client";

/**
 * A place's page, in the shell. V4 gave Design system a segmented bar here (Catalog, Governance, Checks); V6c replaces
 * it: Design system is one destination with its own rail, stage and Inspector (../design-system/destination.tsx), and
 * its older pages (the catalog table, the rule editor, the mapper and, for an agent project, Repository) open from the
 * Technical details at the foot of its rail. On one of them a line says so and leads back to Design system, as on
 * Build's older pages (Preview and the surface editor, places.ts) a line leads back to Build.
 *
 * Experimental only: the shell swaps it in behind the literal flag, and a default build keeps its pages as they were.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GovernanceView } from "../../app/views/governance-view";
import { InventoryView } from "../../app/views/inventory-view";
import { DesignSystem } from "../design-system/destination";
import { DESIGN_SYSTEM_OLDER, DESIGN_SYSTEM_VIEWS, OLDER_PAGES, REPOSITORY_PAGE, placeOf, placeView, returnFromOlder, returnToDesignSystem } from "./places";

export interface PlacePageProps {
  view: string;
  agent: boolean;
  onNavigate: (view: string) => void;
  children: ReactNode;
}

export function PlacePage({ view, agent, onNavigate, children }: PlacePageProps) {
  const place = placeOf(view);
  const current = placeView(view);
  // V6c: Design system is one destination with its own rail (../design-system/destination.tsx); V4's segmented bar is
  // gone. Its older pages keep their routes and lead back to it.
  if (place === "design-system" && DESIGN_SYSTEM_VIEWS.has(view)) {
    return (
      <>
        <style>{PLACE_CSS}</style>
        <DesignSystem view={view} agent={agent} onNavigate={onNavigate} />
      </>
    );
  }
  const dsOlder = place === "design-system" ? ([...DESIGN_SYSTEM_OLDER, REPOSITORY_PAGE].find((p) => p.id === view) ?? null) : null;
  // One of Build's older pages, reached from its Technical details (or a route that links nowhere now, as Flows).
  const older = place === "build" && current !== "build" ? (OLDER_PAGES.find((p) => p.id === current) ?? { label: "Flows", holds: "" }) : dsOlder;
  const home = place === "design-system" ? "Design system" : "Build";
  return (
    <>
      <style>{PLACE_CSS}</style>
      {older && (
        <div className="pl" data-testid="place-older" data-place={place}>
          <div className="pl__in">
            <p className="pl__older">
              {older.label} is an older page of {home}
              {older.holds ? (
                <>
                  , kept for what {home} does not show yet: {older.holds}.
                </>
              ) : (
                "."
              )}
            </p>
            <button
              className="pl__back"
              onClick={() => {
                if (place === "design-system") {
                  returnToDesignSystem(view);
                  onNavigate("inventory");
                } else {
                  returnFromOlder(current);
                  onNavigate("build");
                }
              }}
              data-testid="place-older-back"
            >
              Back to {home}
            </button>
          </div>
        </div>
      )}
      {current === "build" ? (
        // V5: Build's workspace is a frame of its own, as wide as the window, like Compositions; the page's width and
        // spacing are its panels'.
        children
      ) : (
        <div className="af-page" style={{ paddingTop: older ? "clamp(16px,2.4vw,28px)" : "clamp(20px,3vw,32px)" }}>
          {/* The catalog table and the rule editor are older pages of Design system: no route of the default build. */}
          {dsOlder ? (
            <OlderBody label={dsOlder.label}>{view === "catalog-table" ? <InventoryView onOpen={() => onNavigate("component")} /> : view === "rule-editor" ? <GovernanceView /> : children}</OlderBody>
          ) : (
            children
          )}
        </div>
      )}
    </>
  );
}

/**
 * An older page of Design system, held so the page never scrolls sideways (V6.0 criterion 12; at 390 px the catalog
 * table's tables were 216 px too wide and the rule editor 334 px). What is still wider than the window, a table, scrolls
 * inside this body instead; only then is the body a named region in the tab order, so the keyboard can scroll it. The
 * views themselves are the default build's, unchanged.
 */
function OlderBody({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    const changes = new MutationObserver(measure);
    changes.observe(el, { childList: true, subtree: true });
    return () => {
      sizes.disconnect();
      changes.disconnect();
    };
  }, []);
  return (
    <div
      ref={ref}
      className="pl-body"
      data-testid="place-older-body"
      role={scrolls ? "region" : undefined}
      aria-label={scrolls ? `${label}, scrolls sideways` : undefined}
      tabIndex={scrolls ? 0 : undefined}
    >
      {children}
    </div>
  );
}

/** Composer's own tokens (globals.css), in the bar's measures: 44 px targets, the same rule, the same focus ring. */
const PLACE_CSS = `
.pl { border-bottom: 1px solid var(--line); background: var(--bg); font-family: var(--sans); font-size: 14px; line-height: 1.3; }
.pl__in { max-width: var(--maxw, 1180px); margin: 0 auto; padding: 8px var(--gut, 24px); display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
.pl__export, .pl__back { margin-left: auto; display: inline-flex; align-items: center; min-height: 38px; padding: 0 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: inherit; color: var(--fg); white-space: nowrap; cursor: pointer; }
.pl__export:hover, .pl__back:hover { background: var(--bg-1); }
.pl__older { margin: 0; flex: 1 1 260px; min-width: 0; color: var(--fg-dim); }
.pl__export[aria-disabled="true"] { color: var(--fg-dim); cursor: default; }
.pl__export:focus-visible, .pl__back:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.pl__seg { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg-1); min-width: 0; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.pl__seg::-webkit-scrollbar { display: none; }
.pl__opt { flex: none; display: inline-flex; align-items: center; min-height: 38px; padding: 0 14px; border: 0; border-radius: 6px; background: none; font: inherit; color: var(--fg-dim); white-space: nowrap; cursor: pointer; }
.pl__opt:hover { color: var(--fg); }
.pl__opt[aria-current="page"] { background: var(--bg-2); color: var(--fg); font-weight: 600; box-shadow: inset 0 0 0 1px var(--line); }
.pl__opt:focus-visible { outline: 2px solid var(--green-bright); outline-offset: -2px; }
@media (max-width: 480px) { .pl__seg { width: 100%; } .pl__opt { flex: 1 1 auto; justify-content: center; min-height: 44px; padding: 0 10px; } .pl__export, .pl__back { min-height: 44px; } }
@media (forced-colors: active) { .pl__opt[aria-current="page"] { outline: 2px solid CanvasText; outline-offset: -2px; } }
.pl-body { min-width: 0; overflow-x: auto; padding-inline: 4px; margin-inline: -4px; }
.pl-body:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
/* The rule editor's two columns (intents, then Governance impact) need 704 px; narrower, they stack. Its layout is the
   default build's inline style, so it is matched by its own first column, the only grid there that sets one. */
@media (max-width: 800px) { .pl-body section[style*="minmax(420px"] { grid-template-columns: minmax(0, 1fr) !important; } }
/* Repository's two columns (the repository, then who owns which part of it) need 584 px; narrower, they stack rather than
   the page scrolling sideways (V6 close, C2: at 390 px it scrolled 230 px). Matched the same way, by its own grid. */
@media (max-width: 680px) { .pl-body section[style*="minmax(280px"] { grid-template-columns: minmax(0, 1fr) !important; } }
/* Its form rows (two or three fields side by side) shrink with the window, and on a phone the fields stack. */
.pl-body input, .pl-body select, .pl-body textarea { max-width: 100%; min-width: 0; box-sizing: border-box; }
.pl-body [style*="grid-template-columns"] > * { min-width: 0; }
@media (max-width: 520px) { .pl-body div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: minmax(0, 1fr) !important; } }
`;
