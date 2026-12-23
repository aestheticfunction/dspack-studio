/** IS-RL-6, F-6: where an approval confirmation's buttons may stand once a control elsewhere has been pressed (confirm-place.ts). */
import { describe, expect, it } from "vitest";
import { GAP, aboveOrBelow, aside, beside, placeClear, spaces, type Box } from "./confirm-place";

const box = (left: number, top: number, width: number, height = 44): Box => ({ left, top, right: left + width, bottom: top + height });
const moved = (b: Box, by: number): Box => ({ ...b, top: b.top + by, bottom: b.bottom + by });

describe("confirm-place", () => {
  it("is clear only at the gap or beyond, on either side", () => {
    const pressed = box(100, 300, 250);
    expect(beside(box(350 + GAP, 300, 100), pressed)).toBe(true);
    expect(beside(box(350 + GAP - 1, 300, 100), pressed)).toBe(false);
    expect(beside(box(0, 300, 100 - GAP), pressed)).toBe(true);
    expect(aboveOrBelow(box(100, 344 + GAP, 100), pressed)).toBe(true);
    expect(aboveOrBelow(box(100, 344 + GAP - 1, 100), pressed)).toBe(false);
    expect(aboveOrBelow(box(100, 256 - GAP, 100), pressed)).toBe(true);
  });

  /**
   * Space under the row lifts it by between none of it (the confirmation stands in the panel's flow) and all of it (it is
   * held at the panel's foot); space over the row then lowers it from there. Wherever the button met the pressed box, for
   * buttons of one to four lines, one of the four spaces clears it.
   */
  it("always has a space that clears the pressed box, however much of it the confirmation's own place takes up", () => {
    for (const height of [32, 44, 60, 78, 96])
      for (let top = 200; top <= 400; top += 3)
        for (const taken of [0, 0.25, 0.5, 0.8, 1]) {
          const pressed = box(100, 300, 250);
          const acting = box(16, top, 160, height);
          if (aboveOrBelow(acting, pressed)) continue;
          const stands = spaces(acting, pressed).map(({ over, under }) => moved(acting, over - taken * (over + under)));
          expect(stands.some((b) => aboveOrBelow(b, pressed)), `top ${top}, height ${height}, ${taken} taken up`).toBe(true);
        }
  });

  it("tries the least space first: above the pressed box when held at the foot, below it when in the flow", () => {
    const pressed = box(100, 300, 250);
    const acting = box(16, 310, 160);
    const [up, down] = spaces(acting, pressed);
    expect(aboveOrBelow(moved(acting, -up!.under), pressed)).toBe(true);
    expect(up!.under).toBe(354 - 300 + GAP);
    expect(aboveOrBelow(moved(acting, down!.over), pressed)).toBe(true);
    expect(down!.over).toBe(344 - 310 + GAP);
  });

  /**
   * A browser moves a tap by up to 16 px to a control near it (Chromium). One tap, repeated: the first may be moved to the
   * pressed box, the second to the acting button, so the two must be more than twice that apart on one axis.
   */
  it("keeps the two further apart than one tap, repeated, can reach (F-6)", () => {
    const REACH = 16;
    const reached = (b: Box, x: number, y: number) => x >= b.left - REACH && x <= b.right + REACH && y >= b.top - REACH && y <= b.bottom + REACH;
    const pressed = box(100, 300, 100);
    for (const acting of [box(200 + GAP, 300, 80), box(100, 344 + GAP, 100), box(200 + GAP, 344 + GAP, 80)])
      for (let x = 60; x <= 320; x++) for (let y = 260; y <= 460; y++) expect(reached(pressed, x, y) && reached(acting, x, y), `${x},${y}`).toBe(false);
  });

  /** A row 288 px wide at the panel's left edge: its first button at one end, or at the other when changed over. */
  const row = (first: Box, over: Box) => {
    const state = { swapped: false, style: { paddingTop: "", paddingBottom: "" } };
    const at = () => moved(state.swapped ? over : first, (parseInt(state.style.paddingTop) || 0) - (parseInt(state.style.paddingBottom) || 0));
    const button = { getBoundingClientRect: at };
    const el = { style: state.style, querySelector: () => button, toggleAttribute: (_: string, on: boolean) => (state.swapped = on) };
    return { el: el as unknown as HTMLElement, state, at };
  };
  it("leaves the row as it is, or changes it over, where that is clear to the side", () => {
    const pressed = box(150, 300, 100);
    const asIs = row(box(0, 300, 100), box(400, 300, 100));
    placeClear(asIs.el, pressed);
    expect(asIs.state).toEqual({ swapped: false, style: { paddingTop: "", paddingBottom: "" } });
    const over = row(box(120, 300, 100), box(300, 300, 100));
    placeClear(over.el, pressed);
    expect(over.state).toEqual({ swapped: true, style: { paddingTop: "", paddingBottom: "" } });
  });
  it("where neither is far enough to the side, keeps the order whose columns are not shared, and moves the row for the rest", () => {
    const pressed = box(150, 300, 100);
    const over = row(box(120, 300, 100), box(262, 300, 100));
    placeClear(over.el, pressed);
    expect(over.state.swapped).toBe(true);
    expect(aside(over.at(), pressed)).toBe(12);
    expect(aboveOrBelow(over.at(), pressed)).toBe(true);
    const asIs = row(box(38, 300, 100), box(240, 300, 100));
    placeClear(asIs.el, pressed);
    expect(asIs.state.swapped).toBe(false);
    expect(aboveOrBelow(asIs.at(), pressed)).toBe(true);
  });
  it("where both share a column, moves the row as it is", () => {
    const pressed = box(20, 300, 250);
    const shared = row(box(16, 310, 120), box(180, 310, 120));
    placeClear(shared.el, pressed);
    expect(shared.state.swapped).toBe(false);
    expect(aboveOrBelow(shared.at(), pressed)).toBe(true);
  });
});
