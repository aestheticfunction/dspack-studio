/** IS-RL-6: where an approval confirmation's buttons may stand once a control elsewhere has been pressed (confirm-place.ts). */
import { describe, expect, it } from "vitest";
import { GAP, aboveOrBelow, beside, spaces, type Box } from "./confirm-place";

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
});
