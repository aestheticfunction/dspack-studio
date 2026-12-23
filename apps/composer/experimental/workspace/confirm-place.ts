/**
 * Where an approval confirmation's buttons stand when a control elsewhere opened it (IS-RL-6; INSPECTOR-SAFETY.md IX-D3 to
 * IX-D5, TR-D1 and TR-D3).
 *
 * The version menu's items and Restore approval… on the canvas open a confirmation in the inspector, which on a phone is
 * drawn over the place just pressed. A second press there must not reach the button that acts. The place moves with the
 * composition's name and the page, so no one layout clears it: the row of buttons is placed against the box of the control
 * that was pressed, by the first of these that serves:
 *
 * 1. As it is, or with its two buttons changed over, if the acting button's columns are then clear of the box. Nothing that
 *    scrolls can bring them together.
 * 2. The same, with the acting button made narrower, so that its words take two or three lines, if they still read well.
 * 3. In the order whose columns are at least not shared, if there is one, else as it is: if the acting button is clear of
 *    the box above or below it.
 * 4. Moved up or down within the confirmation, by space added under or over the row: the least that clears it, or, where
 *    the confirmation's own place takes up part of that, the whole height of both and the gaps. The row can then stand at
 *    either end of a span that long, and the box cannot reach both ends.
 * 5. Raised, by scrolling the panel.
 *
 * Of 3 to 5, the first that leaves both buttons in view and the question below the panel's sticky tabs; where the question
 * is too tall for that, both buttons in view, with as much of the question as they leave.
 *
 * Clear means further than one tap, repeated, can reach (F-6; TR-D1). A browser gives a tap that lands on nothing
 * pressable to a control near it, so a tap just outside the box can press it, and the same tap again can press a button
 * as far away on its other side.
 *
 * No press is ignored or delayed, and the order in the document does not change.
 */
import { useLayoutEffect, type RefObject } from "react";

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The furthest a tap is moved to a control near it, in each direction, however wide the contact (Chromium: 16 px). */
const TAP_REACH = 16;
/** The space kept between the pressed box and the acting button: more than that, twice. */
export const GAP = 2 * TAP_REACH + 4;
/** The narrowest the acting button is made: its words in three lines at most. */
const NARROWEST = 96;
/** The space left under the tabs, or above the panel's foot, where the panel is scrolled: sticky-clearance.ts's. */
const REST = 8;
/** The frames over which the browser, and sticky-clearance.ts, bring the focused button into view; and how many more it is placed for. */
const SETTLES = 3;
const PLACED = 3;

/** How far apart sideways; negative where they share a column. */
export const aside = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right);
/** Clear sideways: no column within the gap of the box's. */
export const beside = (a: Box, b: Box) => aside(a, b) >= GAP;
/** Clear above or below. */
export const aboveOrBelow = (a: Box, b: Box) => a.top >= b.bottom + GAP || a.bottom <= b.top - GAP;

/** The spaces to try over and under the row, in order, for an acting button at `acting` that meets `pressed`. */
export function spaces(acting: Box, pressed: Box): Array<{ over: number; under: number }> {
  const up = acting.bottom - pressed.top + GAP;
  const down = pressed.bottom - acting.top + GAP;
  const whole = acting.bottom - acting.top + (pressed.bottom - pressed.top) + 2 * GAP;
  return [
    { over: 0, under: up },
    { over: down, under: 0 },
    { over: 0, under: whole },
    { over: whole, under: 0 },
  ];
}

/** What scrolls the confirmation, and as much of it as is seen: below its sticky tabs, within the window. */
function roomOf(row: HTMLElement) {
  let panel = row.parentElement;
  while (panel && !(/(auto|scroll)/.test(getComputedStyle(panel).overflowY) && panel.scrollHeight > panel.clientHeight)) panel = panel.parentElement;
  const box = panel?.getBoundingClientRect();
  const tabs = panel?.querySelector(".cl-tabs")?.getBoundingClientRect();
  return { panel, top: Math.max(0, box?.top ?? 0, tabs?.bottom ?? 0), foot: Math.min(window.innerHeight, box?.bottom ?? window.innerHeight) };
}

/**
 * Place `row`, whose first button acts, clear of `pressed`. Measured and set at once, before anything is painted. The panel is scrolled
 * only once the page has `settled`: until then the browser is still bringing the focused button into view.
 */
export function placeClear(row: HTMLElement, pressed: Box, settled = true) {
  const buttons = [...row.querySelectorAll("button")];
  const acting = buttons[0];
  if (!acting) return;
  const px = (n: number) => (n ? `${Math.ceil(n)}px` : "");
  const at = () => acting.getBoundingClientRect();
  const set = (swapped: boolean, { over = 0, under = 0, width = 0 } = {}) => {
    row.toggleAttribute("data-swapped", swapped);
    row.style.paddingTop = px(over);
    row.style.paddingBottom = px(under);
    acting.style.maxWidth = px(width);
  };
  const scroll = (by: number) => {
    const { panel } = roomOf(row);
    if (panel && settled) panel.scrollTop += Math.ceil(by);
  };
  /** How far the buttons reach below what is seen of the panel; negative where they end above its foot. */
  const beyond = () => Math.max(...buttons.map((b) => b.getBoundingClientRect().bottom)) - roomOf(row).foot;
  const show = () => scroll(beyond() > 0 ? beyond() + REST : 0);
  for (const swapped of [false, true]) {
    set(swapped);
    if (beside(at(), pressed)) return show();
  }
  for (const swapped of [false, true]) {
    set(swapped);
    const width = Math.floor(at().width - GAP + aside(at(), pressed));
    if (width < NARROWEST) continue;
    set(swapped, { width });
    if (beside(at(), pressed) && acting.scrollWidth <= acting.clientWidth) return show();
  }
  set(false);
  const shared = aside(at(), pressed) < 0;
  set(true);
  const order = shared && aside(at(), pressed) >= 0;
  set(order);
  const clear = () => aboveOrBelow(at(), pressed);
  const inView = () => {
    const { top, foot } = roomOf(row);
    return buttons.every((b) => b.getBoundingClientRect().top >= top && b.getBoundingClientRect().bottom <= foot);
  };
  /** Of the question, how much lies under the tabs; negative where it stands below them. */
  const under = () => roomOf(row).top - row.parentElement!.getBoundingClientRect().top;
  const was = roomOf(row).panel?.scrollTop ?? 0;
  const tried = spaces(at(), pressed);
  const moved = [() => {}, ...tried.map((space) => () => set(order, space))];
  const raised = [0, tried[0]!.under].map((space) => () => {
    set(order, { under: space });
    scroll(at().bottom - pressed.top + GAP);
  });
  const serves = (ways: Array<() => void>, enough: () => boolean) =>
    ways.some((way) => {
      set(order);
      const { panel } = roomOf(row);
      if (panel && settled) panel.scrollTop = was;
      way();
      return enough();
    });
  if (settled) {
    // Clear, both buttons in view, and all of the question: as it stands, moved, back below the tabs, or raised.
    if (serves([...moved, () => scroll(-under() - REST), show, ...raised], () => clear() && inView() && under() <= 0)) return;
    // The question is taller than the room, or must go under the tabs in part: with as much of it as the buttons leave.
    if (serves([() => scroll(Math.min(0, beyond() + REST)), () => {}, show, ...raised, ...moved], () => clear() && inView())) return;
  }
  // Not settled, or nowhere both clear and in view: clear comes first.
  serves(moved, clear);
}

/** Keep `row` clear of `pressed` from its first frame until it has settled; nothing where no pointer pressed. */
export function usePlacedClear(row: RefObject<HTMLElement | null>, pressed: Box | null) {
  useLayoutEffect(() => {
    if (!pressed) return;
    let left = SETTLES + PLACED;
    let frame = 0;
    const place = () => {
      if (row.current) placeClear(row.current, pressed, left <= PLACED);
      if (left-- > 0) frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [row, pressed]);
}
