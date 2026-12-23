/**
 * An approval confirmation opened from somewhere else (the version menu, or the canvas) does not put its acting button
 * where the pointer has just pressed, so a second press there never confirms (IS-RL-6; INSPECTOR-SAFETY.md IX-D3 to
 * IX-D5). The inspector's own controls need none of this: they and their confirmations keep to separate columns.
 *
 * Those controls stand in columns that the composition's name, the menu and the page decide, and on a narrow screen the
 * inspector's sheet is drawn over them, so no one layout clears them all. The row of buttons is placed against the box
 * that was pressed, by the first of these that serves:
 *
 * 1. As it is, if the acting button's columns are clear of the box.
 * 2. With its two buttons changed over, if that clears the columns. Nothing that scrolls can then bring them together.
 * 3. In the order whose columns are at least not shared, if there is one, else as it is: if the acting button is clear of
 *    the box above or below it.
 * 4. Moved up or down within the confirmation, by space added under or over the row: the least that clears it, or, where
 *    the confirmation's own place takes up part of that, the whole height of both and the gaps. The row can then stand at
 *    either end of a span that long, and the box cannot reach both ends.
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
/** The frames over which the browser, and sticky-clearance.ts, bring the focused button into view. */
const SETTLES = 6;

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

/** Place `row`, whose first button acts, clear of `pressed`. Measured and set at once, before anything is painted. */
export function placeClear(row: HTMLElement, pressed: Box) {
  const acting = row.querySelector("button");
  if (!acting) return;
  const at = () => acting.getBoundingClientRect();
  const set = (swapped: boolean, over = 0, under = 0) => {
    row.toggleAttribute("data-swapped", swapped);
    row.style.paddingTop = over ? `${Math.ceil(over)}px` : "";
    row.style.paddingBottom = under ? `${Math.ceil(under)}px` : "";
  };
  set(false);
  if (beside(at(), pressed)) return;
  const asIs = aside(at(), pressed);
  set(true);
  if (beside(at(), pressed)) return;
  const swapped = asIs < 0 && aside(at(), pressed) >= 0;
  set(swapped);
  if (aboveOrBelow(at(), pressed)) return;
  for (const { over, under } of spaces(at(), pressed)) {
    set(swapped, over, under);
    if (aboveOrBelow(at(), pressed)) return;
  }
}

/** Keep `row` clear of `pressed` from its first frame until it has settled; nothing where no pointer pressed. */
export function usePlacedClear(row: RefObject<HTMLElement | null>, pressed: Box | null) {
  useLayoutEffect(() => {
    if (!pressed) return;
    let left = SETTLES;
    let frame = 0;
    const place = () => {
      if (row.current) placeClear(row.current, pressed);
      if (left-- > 0) frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [row, pressed]);
}
