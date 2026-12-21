/**
 * A control reached in the inspector is not hidden by a sticky bar at its foot (I4; INTERACTION-READINESS.md I4-D1 to
 * I4-D3; WCAG 2.2 SC 2.4.11).
 *
 * The inspector is a scrolling panel. On a phone or a narrow tablet it carries the toolbar's next step as a sticky bar
 * at its foot (`sheet-next`), and in every layout an approval confirmation (`withdraw-confirm`, `restore-confirm`,
 * `promote-confirm`) is the same kind of bar while it is open. Nothing told the browser that the bar covers the panel's
 * last pixels, so its own scroll to a focused control stopped at the panel's edge, under the bar.
 *
 * Two things, while such a bar is shown, and nothing when none is:
 *
 * - **The panel's scroll padding is the bar's height and 8 px** (I4-D1), as V6's Keep bar does for the stage and the app
 *   bar for the page (WCAG technique C43). The browser's own scroll to a focused control, by keyboard or by script, then
 *   stops clear of the bar. A bar at the foot covers only what comes before it, so while focus is in the bar, or on what
 *   follows a confirmation in the panel's flow, there is none: the browser's scroll there is its own, as before, and does
 *   not lift the confirmation over the panel's tabs. Measured when the bar (border box included) or the panel changes
 *   size, when bars come or go (one measure a frame), and at once when focus arrives in the panel, before the browser
 *   scrolls to it.
 * - **The guidance that follows a control is shown with it, and a bar in the panel's flow is kept off a control that
 *   stays put** (I4-D2). A control's guidance (what its `aria-describedby` names, below it, in the panel) can still end
 *   under the bar once the browser has scrolled the control itself into view. A frame after focus arrives, and again when
 *   that guidance changes size while the control keeps focus (its text changes), the panel is scrolled on just enough for
 *   the guidance to end above the bar, and never so far that the control passes under the panel's top or its sticky
 *   tabs. Guidance taller than that room is shown as far as the control allows (IR-RL-4). And a confirmation that stands
 *   in the panel's flow, above its foot (the panel scrolled with what precedes it), can be drawn over a control that does
 *   not scroll, a sticky tab, wholly or in part: the panel is then scrolled back just enough for the bar to clear it, as
 *   far as the bar can go before it reaches the foot.
 *
 * No bar, layout, style or tab order changes; the bar's markup is not touched.
 */
import { useEffect, useRef } from "react";

/** The space kept between a focused control (or its guidance) and the bar, as V6's Keep bar keeps. */
const GAP = 8;

const shown = (el: Element) => el.getClientRects().length > 0;
const sticky = (el: Element) => getComputedStyle(el).position === "sticky";

/** The sticky bar shown at the panel's foot, if any. */
function barOf(panel: HTMLElement): HTMLElement | null {
  for (const el of Array.from(panel.querySelectorAll<HTMLElement>(".cl-bar"))) if (shown(el) && sticky(el)) return el;
  return null;
}
/** The panel's foot: the bottom of what it shows. */
const footOf = (panel: HTMLElement) => panel.getBoundingClientRect().top + panel.clientTop + panel.clientHeight;
/** Where the panel's room begins: below its sticky tabs, or its content's top edge. */
function roomTop(panel: HTMLElement): number {
  for (const el of Array.from(panel.querySelectorAll<HTMLElement>(".cl-tabs"))) if (shown(el) && sticky(el)) return el.getBoundingClientRect().bottom;
  return panel.getBoundingClientRect().top + panel.clientTop;
}
/** Whether `el` is in `bar` or follows it in the document: nothing a bar at the foot covers. */
const atOrAfter = (bar: Element, el: Element) => bar.contains(el) || (bar.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
/** A control's guidance in the panel: what its `aria-describedby` names, shown. */
function guidanceOf(panel: HTMLElement, el: Element): HTMLElement[] {
  const ids = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  return ids.map((id) => el.ownerDocument.getElementById(id)).filter((h): h is HTMLElement => !!h && panel.contains(h) && shown(h));
}

/**
 * Keep `panel`'s focused controls clear of its sticky bar, until the returned function is called. Exported for the
 * hook below; the application uses the hook.
 */
export function keepClearOfStickyBar(panel: HTMLElement): () => void {
  const view = panel.ownerDocument.defaultView;
  if (!view || typeof ResizeObserver === "undefined" || typeof MutationObserver === "undefined") return () => {};
  let bar: HTMLElement | null = null;
  let watched: Element | null = null;
  let watchedGuidance: HTMLElement[] = [];
  let revealDue = false;
  let queued = 0;

  const sizes = new ResizeObserver((entries) => {
    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;
    soon();
  });
  sizes.observe(panel);

  /** I4-D1: the scroll padding, from the bar shown now and where focus is (`focus`, or the document's). */
  const measure = (focus: Element | null = panel.ownerDocument.activeElement) => {
    const next = barOf(panel);
    if (next !== bar) {
      if (bar) sizes.unobserve(bar);
      bar = next;
      if (bar) sizes.observe(bar, { box: "border-box" });
    }
    const past = !!bar && !!focus && panel.contains(focus) && atOrAfter(bar, focus);
    const value = bar && !past ? `${Math.ceil(bar.getBoundingClientRect().height) + GAP}px` : "";
    if (panel.style.scrollPaddingBottom !== value) panel.style.scrollPaddingBottom = value;
  };

  /**
   * I4-D2: the focused control clear of a bar standing in the flow, and its guidance shown above the bar, without moving
   * the control under the tabs.
   */
  const reveal = () => {
    const el = panel.ownerDocument.activeElement;
    if (!bar || !el || el !== watched || !panel.contains(el) || bar.contains(el)) return;
    const box = el.getBoundingClientRect();
    const edge = bar.getBoundingClientRect();
    const barTop = edge.top;
    if (barTop < box.bottom - 0.5 && edge.bottom > box.top + 0.5) {
      // They overlap. A control in the panel's flow is kept clear of a bar at the foot by the scroll padding, and a bar in
      // the flow cannot overlap one, so this is a control that stays put while the panel scrolls (a sticky tab) under a
      // bar in the flow above the foot. Scrolling back moves the bar down, clear of it, as far as the bar can go before it
      // reaches the foot (a bar at the foot has no way to go: nothing is done).
      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), Math.floor(footOf(panel) - edge.bottom));
      if (by > 0) panel.scrollTop -= by;
      return;
    }
    // The bar stands above the control (the panel is scrolled past where it stands): nothing below the control is under it.
    if (barTop < box.bottom) return;
    const top = roomTop(panel);
    if (box.top < top) return;
    const ends = guidanceOf(panel, el)
      .map((h) => h.getBoundingClientRect())
      .filter((r) => r.height > 0 && r.top >= box.top)
      .map((r) => r.bottom);
    if (!ends.length) return;
    const by = Math.min(Math.ceil(Math.max(...ends) - (barTop - GAP)), Math.floor(box.top - top));
    if (by > 0) panel.scrollTop += by;
  };

  const frame = () => {
    queued = 0;
    measure();
    if (revealDue) {
      revealDue = false;
      reveal();
    }
  };
  const soon = () => {
    if (!queued) queued = view.requestAnimationFrame(frame);
  };

  /** Focus arrives in the panel: the padding is made current before the browser scrolls to it; its guidance is watched. */
  const onFocusIn = (event: FocusEvent) => {
    const el = event.target instanceof Element ? event.target : null;
    measure(el);
    for (const h of watchedGuidance) sizes.unobserve(h);
    watched = el;
    watchedGuidance = el ? guidanceOf(panel, el) : [];
    for (const h of watchedGuidance) sizes.observe(h);
    revealDue = true;
    soon();
  };
  panel.addEventListener("focusin", onFocusIn, true);
  const changes = new MutationObserver(soon);
  changes.observe(panel, { childList: true, subtree: true });
  measure();

  return () => {
    if (queued) view.cancelAnimationFrame(queued);
    sizes.disconnect();
    changes.disconnect();
    panel.removeEventListener("focusin", onFocusIn, true);
    panel.style.scrollPaddingBottom = "";
  };
}

/**
 * The inspector's clearance, kept on whichever element `panel()` names after each render (the panel is drawn again in
 * each layout); stopped when it names another, or none, and when the component goes.
 */
export function useStickyClearance(panel: () => HTMLElement | null | undefined) {
  const kept = useRef<{ el: HTMLElement; stop: () => void } | null>(null);
  useEffect(() => {
    const el = panel() ?? null;
    if (kept.current?.el === el) return;
    kept.current?.stop();
    kept.current = el ? { el, stop: keepClearOfStickyBar(el) } : null;
  });
  useEffect(
    () => () => {
      kept.current?.stop();
      kept.current = null;
    },
    [],
  );
}
