"use client";

/**
 * V4 (docs/repositioning/d1-publication/v4/ROADMAP.md, section 2): a place's own toolbar, in the page. Design system's
 * views (Catalog, Governance, Checks and, for an agent project, Repository) are reached from here, not from the
 * application bar: a single segmented control where the Compositions toolbar sits in Compositions. It scrolls with the
 * page and is not a second global row.
 *
 * Build has no such toolbar (the V5 review, condition V1): its list, stage and Inspector replace Create, Surfaces,
 * Preview and Flows. Those stay routes; Preview and the surface editor open from the Technical details at the foot of
 * Build's list (places.ts, OLDER_PAGES), and on one of them a line says so and leads back to Build.
 *
 * Design system's toolbar also holds Export catalog (V5, criterion 6; export-catalog.tsx).
 *
 * It holds the page below it as well, so the view keeps the page's own width and spacing. Experimental only: the shell
 * swaps it in behind the literal flag, and a default build keeps its page as it was.
 */
import type { ReactNode } from "react";
import { ExportCatalog } from "./export-catalog";
import { OLDER_PAGES, designSystemViews, placeOf, placeView, returnFromOlder } from "./places";

export interface PlacePageProps {
  view: string;
  agent: boolean;
  onNavigate: (view: string) => void;
  children: ReactNode;
}

export function PlacePage({ view, agent, onNavigate, children }: PlacePageProps) {
  const place = placeOf(view);
  const views = place === "design-system" ? designSystemViews(agent) : null;
  const current = placeView(view);
  // One of Build's older pages, reached from its Technical details (or a route that links nowhere now, as Flows).
  const older = place === "build" && current !== "build" ? (OLDER_PAGES.find((p) => p.id === current) ?? { label: "Flows", holds: "" }) : null;
  return (
    <>
      <style>{PLACE_CSS}</style>
      {views && (
        <div className="pl" data-testid="place-bar" data-place={place}>
          <div className="pl__in">
            <nav className="pl__seg" aria-label="Design system views">
              {views.map((v) => (
                <button key={v.id} className="pl__opt" aria-current={current === v.id ? "page" : undefined} onClick={() => onNavigate(v.id)} data-testid={v.testId}>
                  {v.label}
                </button>
              ))}
            </nav>
            {/* V5 (criterion 6): the catalog is the design system's, so its export is here, on every one of its views. */}
            {place === "design-system" && <ExportCatalog />}
          </div>
        </div>
      )}
      {older && (
        <div className="pl" data-testid="place-older" data-place={place}>
          <div className="pl__in">
            <p className="pl__older">
              {older.label} is an older page of Build{older.holds ? <>, kept for what Build does not show yet: {older.holds}.</> : "."}
            </p>
            <button
              className="pl__back"
              onClick={() => {
                returnFromOlder(current);
                onNavigate("build");
              }}
              data-testid="place-older-back"
            >
              Back to Build
            </button>
          </div>
        </div>
      )}
      {current === "build" ? (
        // V5: Build's workspace is a frame of its own, as wide as the window, like Compositions; the page's width and
        // spacing are its panels'.
        children
      ) : (
        <div className="af-page" style={{ paddingTop: views || older ? "clamp(16px,2.4vw,28px)" : "clamp(20px,3vw,32px)" }}>
          {children}
        </div>
      )}
    </>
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
`;
