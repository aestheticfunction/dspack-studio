/**
 * A scroll region the keyboard can reach (V6 close, C1; WCAG 2.1.1, axe's `scrollable-region-focusable`).
 *
 * The stage scrolls when what it shows is taller than the window. When there is something inside to tab to (a field, a
 * button, the storyboard strip), the keyboard reaches the region through it, and arrow keys scroll it from there. A kept
 * screen is read, not operated (V5): its artboard is inert, so a tall one leaves nothing to tab to, and before C1 a
 * keyboard could not scroll to its end. Only then does the region become a tab stop of its own, named, so it is
 * announced as what it is; otherwise the tab order is unchanged.
 */
import { useEffect, useState, type RefObject } from "react";

const REACHABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Whether the keyboard can reach something inside `el` by Tab: not hidden, not inert. */
function reachable(el: HTMLElement): boolean {
  for (const c of Array.from(el.querySelectorAll<HTMLElement>(REACHABLE))) {
    if (c.closest("[inert]")) continue;
    if (c.getClientRects().length === 0) continue;
    return true;
  }
  return false;
}

function scrolls(el: HTMLElement): boolean {
  const style = getComputedStyle(el);
  const y = /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
  const x = /auto|scroll/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1;
  return y || x;
}

/**
 * Whether `ref`'s element needs a tab stop of its own: it scrolls, and nothing inside it can be reached by Tab. Measured
 * when its size, its content or the window changes. `key` is anything that changes what it shows.
 */
export function useKeyboardScroll(ref: RefObject<HTMLElement | null>, key?: unknown): boolean {
  const [needs, setNeeds] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let queued = 0;
    const measure = () => {
      queued = 0;
      setNeeds(scrolls(el) && !reachable(el));
    };
    const soon = () => {
      if (!queued) queued = requestAnimationFrame(measure);
    };
    measure();
    const sizes = new ResizeObserver(soon);
    sizes.observe(el);
    if (el.firstElementChild) sizes.observe(el.firstElementChild);
    const changes = new MutationObserver(soon);
    changes.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["inert", "hidden", "disabled", "tabindex", "open"] });
    window.addEventListener("resize", soon);
    return () => {
      if (queued) cancelAnimationFrame(queued);
      sizes.disconnect();
      changes.disconnect();
      window.removeEventListener("resize", soon);
    };
  }, [ref, key]);
  return needs;
}

/** The attributes that make a region a named tab stop, only while it needs one. */
export function regionProps(needs: boolean, label: string) {
  return needs ? { role: "region" as const, "aria-label": label, tabIndex: 0 } : {};
}
