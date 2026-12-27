/** CSA-3: where Put back stands in a receipt (receipt-place.ts). Boxes only. */
import { describe, expect, it } from "vitest";
import { GAP, type Box } from "./place";
import { backBox, standBack } from "./receipt-place";

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, right: left + width, bottom: top + height });
/** How far apart two boxes are: sideways or up and down, whichever is more. */
const apart = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
const sideways = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right);

describe("where Put back stands", () => {
  it("beside the words, on the far side, when the control pressed was at the right", () => {
    const s = standBack(360, box(290, 10, 60, 28), { width: 76, height: 28 }, 10);
    expect(s).toMatchObject({ form: "beside", side: "left" });
    expect(sideways(backBox(360, s, { width: 76, height: 28 }, 10), box(290, 10, 60, 28))).toBeGreaterThanOrEqual(GAP);
  });
  it("on the right when the control pressed was at the left", () => {
    const s = standBack(334, box(84, 190, 44, 44), { width: 90, height: 44 }, 12);
    expect(s).toMatchObject({ form: "beside", side: "right" });
  });
  it("below, 36 px under the control pressed, when neither side has the room", () => {
    const pressed = box(97, 56, 73, 38);
    const s = standBack(250, pressed, { width: 76, height: 44 }, 10);
    expect(s.form).toBe("below");
    const b = backBox(250, s, { width: 76, height: 44 }, 10);
    expect(b.top - pressed.bottom).toBe(GAP);
    expect(s.least).toBeGreaterThanOrEqual(b.bottom + 10);
  });
  it("the words start level with the control pressed, and the receipt reaches 36 px below it", () => {
    const s = standBack(334, box(84, 190, 44, 44), { width: 90, height: 44 }, 12);
    expect(s.drop).toBe(178);
    expect(s.least).toBeGreaterThanOrEqual(190 + 44 + GAP);
  });
  it("a control pressed at the very top: no drop, and never a negative one", () => {
    expect(standBack(300, box(250, 2, 40, 30), { width: 70, height: 30 }, 10).drop).toBe(0);
  });

  it("the receipt's border and side padding count: what is 36 px with the top's measure alone, and 35 as drawn, goes below", () => {
    const [pressed, back] = [box(124, 10, 60, 28), { width: 76, height: 28 }];
    expect(standBack(260, pressed, back, 11, 11).form, "measured by the top's 11 px, there is room beside").toBe("beside");
    const s = standBack(260, pressed, back, 11, 13);
    expect(s.form, "by the side's own 13 px there is not").toBe("below");
    const b = backBox(260, s, back, 11, 13);
    expect(b.top - pressed.bottom).toBeGreaterThanOrEqual(GAP);
    const further = box(125, 10, 60, 28);
    const beside = standBack(260, further, back, 11, 13);
    expect(beside.form, "one px further, there is").toBe("beside");
    expect(further.left - backBox(260, beside, back, 11, 13).right, "36 px as drawn").toBeGreaterThanOrEqual(GAP);
  });
  it("across widths, controls and letter widths: Put back is 36 px or more from the control pressed, and inside the receipt", () => {
    let n = 0;
    const wrong: string[] = [];
    for (let width = 180; width <= 900; width += 20)
      for (const bw of [60, 76, 92, 120])
        for (const bh of [28, 44])
          for (const pw of [28, 44, 73])
            for (const ph of [28, 44])
              for (let px = 0; px + pw <= width; px += 13)
                for (const py of [0, 6, 56, 190]) {
                  const pressed = box(px, py, pw, ph);
                  const s = standBack(width, pressed, { width: bw, height: bh }, 10);
                  const b = backBox(width, s, { width: bw, height: bh }, 10);
                  const ok =
                    apart(b, pressed) >= GAP &&
                    (s.form !== "beside" || sideways(b, pressed) >= GAP) &&
                    b.left >= 10 &&
                    b.right <= Math.max(width - 10, 10 + bw) &&
                    // To 36 px below the control, and around the button.
                    s.least >= Math.max(pressed.bottom + GAP, b.bottom + 10);
                  if (!ok && wrong.length < 5) wrong.push(JSON.stringify({ width, pressed, back: [bw, bh], s, b }));
                  n++;
                }
    expect(wrong).toEqual([]);
    expect(n).toBeGreaterThan(20_000);
  });
});
