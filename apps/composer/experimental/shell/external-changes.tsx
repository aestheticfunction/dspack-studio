"use client";

/**
 * F-1 (docs/repositioning/d1-publication/functional/EXTERNAL-CHANGES.md): what the page says, under the application bar, when another tab or
 * window changed the project it has open. What is known is app/external-changes.ts's; the words are external-words.ts's.
 *
 * - **It stays for as long as it is so**, across every place of the application and whatever other notice comes and goes. Only
 *   what is no longer so can be put away: a loss this page has read past, or another tab's change that this page replaced.
 * - **It takes nothing and does nothing.** No focus, no reload, no write. What is typed or drafted stays as it is.
 * - **It is announced** by one of two live regions that are in the page from the start: a status for a change, an alert when the
 *   designer's own work is concerned. What to do is part of it, folded on a small window behind one button.
 * - **It is in the page's flow and stays in view under the bar** while it is short beside the window; the bar counts its height
 *   (app-bar.tsx), so a control reached by keyboard is never behind it (WCAG 2.2, 2.4.11), and what is sticky starts below it.
 */
import { useEffect, useId, useState, useSyncExternalStore, type RefObject } from "react";
import { externalChange, onExternalChange, putAway, SAMPLE } from "../../app/external-changes";
// For what it does as it loads: it says where compositions are kept, so that a change of them is noticed wherever the designer is.
import "../workspace/context";
import { externalWords } from "./external-words";

/** On a window this small what to do is folded until it is asked for. */
const ROOMY = "(min-width: 700px) and (min-height: 700px)";

/** `project`: what is open here; null for the Sample, and undefined when nothing is. */
export function ExternalChanges({ project, strip }: { project: { id: string; name: string } | null | undefined; strip: RefObject<HTMLDivElement | null> }) {
  const id = project === undefined ? null : project === null ? SAMPLE : project.id;
  const change = useSyncExternalStore(onExternalChange, () => externalChange(id), () => null);
  const guideId = useId();
  const words = change ? externalWords(change, project ? project.name : null) : null;
  // Folded or not until the designer says otherwise; asked again when something else is said.
  const [asked, setAsked] = useState<{ for: string; open: boolean } | null>(null);
  const [roomy, setRoomy] = useState(true);
  useEffect(() => {
    const q = window.matchMedia(ROOMY);
    const update = () => setRoomy(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  const open = words ? (asked?.for === words.state ? asked.open : roomy) : false;
  const body = words && (
    <div className={`xc xc--${words.state}`} data-testid="external-change" data-state={words.state}>
      <div className="xc__text">
        <p className="xc__said">{words.said}</p>
        {open && (
          <ul className="xc__guide" id={guideId} data-testid="external-change-guide">
            {words.guide.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="xc__acts">
        <button type="button" className="xc__btn" aria-expanded={open} aria-controls={open ? guideId : undefined} onClick={() => setAsked({ for: words.state, open: !open })} data-testid="external-change-what">
          What to do
        </button>
        {words.dismissible && (
          <button
            type="button"
            className="xc__btn"
            onClick={() => {
              putAway(id!);
              document.getElementById("main-content")?.focus();
            }}
            aria-label="Dismiss: what another tab or window changed"
            data-testid="external-change-dismiss"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
  const urgent = words !== null && words.state !== "changed";
  return (
    <div className="xc-wrap" ref={strip} data-on={words ? "true" : undefined} role={words ? "region" : undefined} aria-label={words ? "Changes in another tab" : undefined}>
      <style>{XC_CSS}</style>
      <div role="status" aria-live="polite" data-testid="external-change-status">
        {urgent ? null : body}
      </div>
      <div role="alert" data-testid="external-change-alert">
        {urgent ? body : null}
      </div>
    </div>
  );
}

const XC_CSS = `
.xc-wrap[data-sticky="on"] { position: sticky; top: var(--ab-bar, 0px); z-index: 39; }
.xc { display: flex; align-items: flex-start; gap: 12px; box-sizing: border-box; padding: 6px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px)); font-family: var(--sans); font-size: 13px; line-height: 1.45; color: var(--fg-body); background: var(--bg-1); border-bottom: 1px solid color-mix(in srgb, var(--warn) 55%, var(--line)); border-left: 4px solid var(--warn); }
.xc__text { flex: 1 1 auto; min-width: 0; max-width: 110ch; }
.xc__said { margin: 6px 0; color: var(--fg); font-weight: 600; overflow-wrap: anywhere; }
.xc__guide { margin: 0 0 6px; padding-left: 18px; list-style: disc; }
.xc__guide li { margin: 2px 0; }
.xc__acts { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.xc__btn { min-height: 32px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--fg-body); font: inherit; cursor: pointer; white-space: nowrap; }
.xc__btn:hover { color: var(--fg); border-color: var(--fg-faint); }
.xc__btn:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
@media (max-width: 480px) { .xc { flex-direction: column; gap: 0; } .xc__acts { align-self: stretch; justify-content: flex-start; padding-bottom: 4px; } .xc__btn { min-height: 44px; } }
@media (forced-colors: active) { .xc { border-color: CanvasText; } }
`;
