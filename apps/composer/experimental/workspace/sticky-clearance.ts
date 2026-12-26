/**
 * A control reached in the inspector is not hidden by a sticky bar at its foot (I4; INTERACTION-READINESS.md I4-D1 to
 * I4-D3 and TR1-D1; WCAG 2.2 SC 2.4.11), nor, when it is reached by keyboard, by the sticky tabs at its top (IR-RL-5;
 * INSPECTOR-SAFETY.md IS-D4 to IS-D7).
 *
 * The inspector is a scrolling panel. On a phone or a narrow tablet it carries the toolbar's next step as a sticky bar
 * at its foot (`sheet-next`), and in every layout the approval section's confirmations (`withdraw-confirm`,
 * `restore-confirm`) are the same kind of bar while open. (The New composition dialog's `promote-confirm` is a sticky
 * `.cl-bar` too, but in the dialog's own scroller, not the inspector: this module does not watch it.) Nothing told the
 * browser that the bar covers the panel's last pixels, so its own scroll to a focused control stopped at the panel's
 * edge, under the bar.
 *
 * Three things, while such a bar is shown:
 *
 * - **The panel's scroll padding is the bar's height and 8 px** (I4-D1), as V6's Keep bar does for the stage and the app
 *   bar for the page (WCAG technique C43). The browser's own scroll to a focused control, by keyboard or by script, then
 *   stops clear of the bar. Measured when the bar (its border box) or the panel changes size, when bars come or go (one
 *   measure a frame), and when focus arrives in the panel. Chromium scrolls to a newly focused control before `focusin`
 *   is dispatched, so the padding is in place before focus moves, not set by it.
 * - **The guidance that follows a control is shown with it, and a bar in the panel's flow is kept off a control that
 *   stays put** (I4-D2). A control's guidance (what its `aria-describedby` names, below it, in the panel) can still end
 *   under the bar once the browser has scrolled the control itself into view. A frame after focus arrives, and again when
 *   that guidance changes size while the control keeps focus (its text changes), the panel is scrolled on just enough for
 *   the guidance to end above the bar, and never so far that the control passes under the panel's top or its sticky
 *   tabs. Guidance taller than that room is shown as far as the control allows (IR-RL-4). And a confirmation that stands
 *   in the panel's flow, above its foot (the panel scrolled with what precedes it), can be drawn over the panel's sticky
 *   tabs, wholly or in part: when a tab has focus, or a control in the confirmation itself (the browser's scroll to it,
 *   kept clear of the padding, lifts the confirmation with it), the panel is scrolled back just enough for the bar to
 *   clear the tabs, as far as the bar can go before it reaches the foot.
 * - **A control the browser leaves under a bar at the foot is scrolled clear** (TR1-D1). The padding does not clear
 *   every control: for a text area Chromium scrolls its caret into view, not its box, so a multi-line field can stay
 *   partly under the bar. A frame after focus arrives, the panel is scrolled on just enough for the control, and its
 *   guidance, to end above the bar, never so far that its top passes under the panel's top or its sticky tabs; a
 *   control taller than that room keeps its top in view.
 *
 * One more, whether or not a bar is shown:
 *
 * - **A control reached by keyboard is brought clear of the panel's sticky tabs** (IS-D4). The browser brings a control
 *   above what the panel shows to the panel's top edge, which the tabs cover, and leaves one that is already within the
 *   panel, under the tabs, where it is. A frame after focus arrives by keyboard, the panel is scrolled back just enough
 *   for the control to begin 8 px below the tabs, before the moves above, which then see where it stands. Not scroll
 *   padding at the top: the tabs would lie within it, and focus on a tab would scroll the panel. Never for focus that a
 *   pointer's press brought (IS-D6): the control was under the pointer, and stays there. A control the room below the tabs
 *   does not hold (a text area dragged taller) is moved only as far as its end stays in the room, or, if the browser
 *   scrolled the panel back to reach it, as far as the tabs cover, so the caret the browser showed stays shown (IS-D7).
 *
 * None of these moves is made while a pointer's press is under way (TR3-D1, TR3-D2): with a mouse, focus arrives when the
 * button goes down, and a panel moved before it comes up takes the control from under the pointer, so the browser
 * delivers the click elsewhere. A move due during a press waits until the press ends, and is made on the next frame,
 * after the click.
 *
 * No bar, layout, style or tab order changes; the bar's markup is not touched.
 */
import { focusIsStill } from "../confirm/put";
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
/** The panel's sticky tabs, if any. */
function tabsOf(panel: HTMLElement): HTMLElement | null {
  for (const el of Array.from(panel.querySelectorAll<HTMLElement>(".cl-tabs"))) if (shown(el) && sticky(el)) return el;
  return null;
}
/** Where the panel's room begins: below its sticky tabs, or its content's top edge. */
const roomTop = (panel: HTMLElement) => tabsOf(panel)?.getBoundingClientRect().bottom ?? panel.getBoundingClientRect().top + panel.clientTop;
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
  /** TR3-D1: a primary press that began in the panel and has not ended. */
  let pressing = false;
  /** IS-D6: the last input was not a pointer's press; and whether the focus now watched arrived so, its step not yet made. */
  let keyed = true;
  let arrived = false;
  /** IS-D7: where the panel was at the last key press, and whether the browser then scrolled it back to what took focus. */
  let scrolled = panel.scrollTop;
  let lifted = false;

  const sizes = new ResizeObserver((entries) => {
    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;
    soon();
  });
  sizes.observe(panel);

  /** I4-D1: the scroll padding, from the bar shown now. */
  const measure = () => {
    const next = barOf(panel);
    if (next !== bar) {
      if (bar) sizes.unobserve(bar);
      bar = next;
      if (bar) sizes.observe(bar, { box: "border-box" });
    }
    const value = bar ? `${Math.ceil(bar.getBoundingClientRect().height) + GAP}px` : "";
    if (panel.style.scrollPaddingBottom !== value) panel.style.scrollPaddingBottom = value;
  };

  /** IS-D4: a control under the panel's sticky tabs, or closer below them than the gap, brought to the gap below them. */
  const clearTabs = (el: Element) => {
    const tabs = tabsOf(panel);
    if (!tabs || tabs.contains(el) || el.contains(tabs)) return;
    const over = tabs.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (box.top >= over.bottom + GAP - 0.5 || box.bottom <= over.top) return;
    const edge = bar?.getBoundingClientRect();
    const foot = edge && edge.top > over.bottom ? Math.min(edge.top, footOf(panel)) : footOf(panel);
    const by = Math.ceil(over.bottom + GAP - box.top);
    // IS-D7: a control the room does not hold moves only as far as its end stays in the room. But if the browser scrolled the
    // panel back to it, what it showed (a text area's caret) is at the panel's top, under the tabs: that far, then.
    const room = Math.floor(foot - box.bottom);
    const move = by <= room ? by : Math.max(room, lifted ? Math.min(by, Math.ceil(over.height) + GAP) : 0);
    if (move > 0) panel.scrollTop -= move;
  };

  /**
   * I4-D2: the focused control clear of a bar standing in the flow, its guidance shown above the bar without moving the
   * control under the tabs, and a confirmation with focus in it kept off the tabs. TR1-D1: a control left under a bar at
   * the foot scrolled clear, with its guidance, the same way.
   */
  const reveal = () => {
    const el = panel.ownerDocument.activeElement;
    const arriving = arrived;
    arrived = false;
    if (!el || el !== watched || !panel.contains(el)) return;
    if (arriving && !bar?.contains(el)) clearTabs(el);
    // What holds the bar is not a control under it: the panel itself, which has the focus after a press on its words. Moving it moved an open
    // question under the next press at that place (CFR-1).
    if (!bar || el.contains(bar)) return;
    const edge = bar.getBoundingClientRect();
    const barTop = edge.top;
    // How far the bar can move down before it reaches the foot: scrolling the panel back moves a bar in the flow down by
    // as much; a bar at the foot has no way to go.
    const travel = Math.floor(footOf(panel) - edge.bottom);
    const top = roomTop(panel);
    if (bar.contains(el)) {
      // Focus in the confirmation: the browser's scroll to the control, kept clear of the padding, can lift a confirmation
      // in the flow over the panel's tabs. Scrolled back until it clears them; the control moves down with it, still shown.
      if (barTop < top - 0.5) {
        const by = Math.min(Math.ceil(top + GAP - barTop), travel);
        if (by > 0) panel.scrollTop -= by;
      }
      return;
    }
    const box = el.getBoundingClientRect();
    const overlaps = barTop < box.bottom - 0.5 && edge.bottom > box.top + 0.5;
    if (overlaps && travel > 0) {
      // They overlap, and the bar stands in the panel's flow above the foot. A control in the flow cannot overlap a bar in
      // the flow, so this is a control that stays put while the panel scrolls (a sticky tab) under it. Scrolled back until
      // the bar clears it, as far as the bar can go before it reaches the foot.
      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), travel);
      if (by > 0) panel.scrollTop -= by;
      return;
    }
    // The bar stands wholly above the control (the panel is scrolled past where it stands): nothing below the control is
    // under it. A control that ends inside the bar by no more than the overlap's half pixel is not one of these (TR4-D1).
    if (!overlaps && edge.bottom <= box.top + 0.5) return;
    if (box.top < top) return;
    // What is to end above the bar: the guidance below the control; and, if the control overlaps the bar at the foot (the
    // scroll padding did not clear it: the browser scrolled a text area's caret into view, not its box), the control.
    const ends = guidanceOf(panel, el)
      .map((h) => h.getBoundingClientRect())
      .filter((r) => r.height > 0 && r.top >= box.top)
      .map((r) => r.bottom);
    if (overlaps) ends.push(box.bottom);
    if (!ends.length) return;
    const by = Math.min(Math.ceil(Math.max(...ends) - (barTop - GAP)), Math.floor(box.top - top));
    if (by > 0) panel.scrollTop += by;
  };

  const frame = () => {
    queued = 0;
    measure();
    // TR3-D1: not while a press is under way; the reveal stays due, and is made on the frame after the press ends.
    if (revealDue && !pressing) {
      revealDue = false;
      reveal();
    }
  };
  const soon = () => {
    if (!queued) queued = view.requestAnimationFrame(frame);
  };

  /** Focus arrives in the panel: the padding is made current, and the control's guidance is watched. */
  const onFocusIn = (event: FocusEvent) => {
    measure();
    // A question that gives the focus has put itself where it is to stand, clear of what was pressed (CSA-1, F-7).
    const el = event.target instanceof Element && !focusIsStill() ? event.target : null;
    for (const h of watchedGuidance) sizes.unobserve(h);
    watched = el;
    watchedGuidance = el ? guidanceOf(panel, el) : [];
    for (const h of watchedGuidance) sizes.observe(h);
    revealDue = el !== null;
    arrived = keyed && revealDue;
    // Chromium has already scrolled the panel to the control when `focusin` is dispatched.
    lifted = panel.scrollTop < scrolled;
    soon();
  };
  panel.addEventListener("focusin", onFocusIn, true);

  /**
   * TR3-D1: a press of a pointer's primary button (a mouse's, a pen's, a touch contact's) in the panel holds every move
   * until it ends; then a frame is asked for, which comes after the click the release completes. TR3-D2: a press whose
   * end the page does not see (the window lost, a context menu) is also over at the window's blur and at a key press
   * other than a modifier alone, so the keyboard never waits on it.
   */
  const onPress = (event: PointerEvent) => {
    if (event.button === 0 && event.isPrimary) pressing = true;
  };
  const onPressEnd = () => {
    if (!pressing) return;
    pressing = false;
    soon();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Shift" || event.key === "Control" || event.key === "Alt" || event.key === "Meta") return;
    keyed = true;
    scrolled = panel.scrollTop;
    onPressEnd();
  };
  /** IS-D6: any pointer's press, wherever it lands: focus it brings, itself or through a script it runs, is not the keyboard's. */
  const onPointer = () => {
    keyed = false;
  };
  panel.addEventListener("pointerdown", onPress, true);
  view.addEventListener("pointerup", onPressEnd, true);
  view.addEventListener("pointercancel", onPressEnd, true);
  view.addEventListener("blur", onPressEnd);
  view.addEventListener("keydown", onKey, true);
  view.addEventListener("pointerdown", onPointer, true);
  const changes = new MutationObserver(soon);
  changes.observe(panel, { childList: true, subtree: true });
  measure();

  return () => {
    if (queued) view.cancelAnimationFrame(queued);
    sizes.disconnect();
    changes.disconnect();
    panel.removeEventListener("focusin", onFocusIn, true);
    panel.removeEventListener("pointerdown", onPress, true);
    view.removeEventListener("pointerup", onPressEnd, true);
    view.removeEventListener("pointercancel", onPressEnd, true);
    view.removeEventListener("blur", onPressEnd);
    view.removeEventListener("keydown", onKey, true);
    view.removeEventListener("pointerdown", onPointer, true);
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
