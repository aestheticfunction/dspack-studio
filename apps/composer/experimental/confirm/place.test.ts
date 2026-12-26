/** CSA-1 (F-6, F-7, N-13): where a question may stand once a control has been pressed (place.ts). Boxes only. */
import { describe, expect, it } from "vitest";
import { GAP, NARROWEST, aboveOrBelow, aside, beside, choose, chooseNear, clear, columns, outside, placeNear, placeOver, placeUnder, type Box, type Shape } from "./place";

const box = (left: number, top: number, width: number, height = 44): Box => ({ left, top, right: left + width, bottom: top + height });
const moved = (b: Box, by: number): Box => ({ ...b, top: b.top + by, bottom: b.bottom + by });

describe("clear of the pressed box", () => {
  it("only at the gap or beyond, on either side", () => {
    const pressed = box(100, 300, 250);
    expect(beside(box(350 + GAP, 300, 100), pressed)).toBe(true);
    expect(beside(box(350 + GAP - 1, 300, 100), pressed)).toBe(false);
    expect(beside(box(0, 300, 100 - GAP), pressed)).toBe(true);
    expect(aboveOrBelow(box(100, 344 + GAP, 100), pressed)).toBe(true);
    expect(aboveOrBelow(box(100, 344 + GAP - 1, 100), pressed)).toBe(false);
    expect(aboveOrBelow(box(100, 256 - GAP, 100), pressed)).toBe(true);
  });

  /**
   * A browser moves a tap by up to 16 px to a control near it (Chromium). One tap, repeated: the first may be moved to the pressed box, the
   * second to the acting button, so the two must be more than twice that apart on one axis.
   */
  it("further than one tap, repeated, can reach (F-6)", () => {
    const REACH = 16;
    const reached = (b: Box, x: number, y: number) => x >= b.left - REACH && x <= b.right + REACH && y >= b.top - REACH && y <= b.bottom + REACH;
    const pressed = box(100, 300, 100);
    for (const acting of [box(200 + GAP, 300, 80), box(100, 344 + GAP, 100), box(200 + GAP, 344 + GAP, 80)])
      for (let x = 60; x <= 320; x++) for (let y = 260; y <= 460; y++) expect(reached(pressed, x, y) && reached(acting, x, y), `${x},${y}`).toBe(false);
  });
});

describe("columns", () => {
  const row = { left: 16, right: 374 };
  it("the safe choice over the pressed box, the acting button beside it on the side with more room", () => {
    expect(columns({ left: 230, right: 374 }, row, 120)).toEqual({ safe: { left: 230, right: 374 }, acting: { side: "left", width: 230 - 16 - GAP } });
    expect(columns({ left: 16, right: 160 }, row, 120)).toEqual({ safe: { left: 16, right: 160 }, acting: { side: "right", width: 374 - 160 - GAP } });
  });
  it("a safe choice wider than the pressed box covers it, and grows away from the acting button first", () => {
    const { safe, acting } = columns({ left: 200, right: 244 }, row, 90);
    expect(safe).toEqual({ left: 200, right: 290 });
    expect(acting).toEqual({ side: "left", width: 200 - 16 - GAP });
    expect(columns({ left: 330, right: 374 }, row, 90).safe).toEqual({ left: 284, right: 374 });
  });
  it("for every width of row and place of the box: over the pressed columns, inside the row, and the acting button clear of both", () => {
    for (let width = 180; width <= 900; width += 37)
      for (let left = 0; left + 40 <= width; left += 13)
        for (const wide of [32, 44, 90, 150]) {
          const pressed = { left, right: Math.min(width, left + wide) };
          const { safe, acting } = columns(pressed, { left: 0, right: width }, 110, 60);
          expect(safe.left).toBeLessThanOrEqual(pressed.left);
          expect(safe.right).toBeGreaterThanOrEqual(pressed.right);
          expect(safe.left).toBeGreaterThanOrEqual(-0.001);
          expect(safe.right).toBeLessThanOrEqual(width + 0.001);
          if (acting.width) {
            const a = acting.side === "left" ? box(0, 0, acting.width) : box(width - acting.width, 0, acting.width);
            expect(aside(a, { left: safe.left, right: safe.right, top: 0, bottom: 44 })).toBeGreaterThanOrEqual(GAP - 0.001);
          }
        }
    expect(NARROWEST).toBeGreaterThan(44);
  });
});

/** A question 200 px tall whose words stand over its row of buttons (`over`) or under it, the acting button at the left. */
const over: Shape = { form: "over", height: 200, acting: box(16, 150, 140), safe: box(230, 150, 144) };
const under: Shape = { form: "under", height: 200, acting: box(16, 6, 140), safe: box(230, 6, 144) };
/** The buttons in one column: the acting one 36 px below the safe one. */
const apart: Shape = { form: "apart", height: 260, acting: box(16, 6 + 44 + GAP, 300), safe: box(16, 6, 300) };
const room = { top: 100, foot: 700 };

describe("placeOver: the safe choice where the control was pressed", () => {
  it("the first shape that is wholly in view", () => {
    for (const at of [110, 300, 480]) expect(placeOver([under, over], box(230, at, 144), room)).toMatchObject({ form: "under", top: at - 6 });
    for (const at of [560, 640]) expect(placeOver([under, over], box(230, at, 144), room)).toMatchObject({ form: "over", top: at - 150 });
  });
  it("where none is, the one of which most is seen", () => {
    const low = { top: 100, foot: 260 };
    expect(placeOver([under, over], box(230, 110, 144), low).form).toBe("under");
    expect(placeOver([under, over], box(230, 210, 144), low).form).toBe("over");
  });
  it("the safe choice's top is the pressed box's, further in by what was covered of that, and the acting button is clear, wherever that is", () => {
    for (let at = 0; at <= 800; at += 7) {
      const pressed = box(230, at, 144);
      const { form, top } = placeOver([under, over], pressed, room);
      const s = form === "under" ? under : over;
      const stands = top + s.safe.top;
      expect(stands).toBe(at < room.top ? room.top : Math.min(at, room.foot - 44));
      // What of the pressed box could be pressed is still under it.
      const [from, to] = [Math.max(pressed.top, room.top), Math.min(pressed.bottom, room.foot)];
      if (from < to) expect(stands <= from && stands + 44 >= to).toBe(true);
      expect(clear(moved(s.acting, top), pressed)).toBe(true);
    }
  });
  it("a shape whose acting button is not clear is taken only when none is", () => {
    const pressed = box(100, 300, 200);
    const close: Shape = { form: "close", height: 120, acting: box(16, 6, 140), safe: box(100, 6, 200) };
    expect(placeOver([close, { ...apart, safe: box(100, 6, 200) }], pressed, room).form).toBe("apart");
    expect(placeOver([close], pressed, room).form).toBe("close");
  });
});

describe("placeUnder: the question under a control that stays", () => {
  const pressed = (at: number) => box(230, at, 90);
  it("nothing moves when all of it is in view", () => {
    expect(placeUnder([over, apart], pressed(300), room, 352)).toMatchObject({ form: "over", top: 352 });
  });
  it("else it is brought over the pressed place, a tap's reach around it included, as far as it is seen: no other control comes there", () => {
    for (let at = 100; at <= 656; at += 3) {
      const natural = at + 52;
      const p = pressed(at);
      const { form, top } = placeUnder([over, apart], p, room, natural);
      const s = form === "over" ? over : apart;
      expect(clear(moved(s.acting, top), p), `${at}`).toBe(true);
      if (top !== natural) {
        expect(top, `${at}`).toBeLessThanOrEqual(p.top - 15.5);
        expect(top + s.height, `${at}`).toBeGreaterThanOrEqual(Math.min(p.bottom + 16, room.foot) - 0.5);
      } else expect(top + s.height).toBeLessThanOrEqual(room.foot + 0.5);
    }
  });
  it("a room too low for all of it: over the place still, with a safe choice in view", () => {
    const low = { top: 100, foot: 260 };
    const p = pressed(200);
    const { form, top } = placeUnder([over, apart], p, low, 252);
    const s = form === "over" ? over : apart;
    expect(top).toBeLessThanOrEqual(184.5);
    expect(top + s.safe.top).toBeGreaterThanOrEqual(low.top - 0.5);
    expect(top + s.safe.bottom).toBeLessThanOrEqual(low.foot + 0.5);
    expect(clear(moved(s.acting, top), p)).toBe(true);
  });
  it("in a bar that would stop at the pressed place with another of its controls there, nothing moves; and what can be said is", () => {
    const low = { top: 0, foot: 281 };
    const p = pressed(66); // the bar's second line stops at 56 to 100
    expect(placeUnder([over, apart], p, low, 175, 100).top).toBe(175);
    expect(placeUnder([over, apart], p, low, 175).top).not.toBe(175);
    expect(placeUnder([over, apart], pressed(122), low, 231, 100).top, "it stops clear of the place").toBeLessThanOrEqual(106.5);
  });
});

describe("placeNear: the question elsewhere than the control", () => {
  it("stays where it stands when that serves", () => {
    expect(placeNear([over], box(230, 200, 144), room, 260)).toMatchObject({ form: "over", top: 260 });
    expect(placeNear([over], null, room, 260)).toMatchObject({ form: "over", top: 260 });
  });
  it("moves by the least that shows it", () => {
    expect(placeNear([over], box(230, 560, 144), room, 612).top).toBe(500);
    expect(placeNear([over], null, room, 40).top).toBe(100);
  });
  it("a menu's item as wide as the panel: never under it, both buttons in view, for every place of the item and the question", () => {
    for (let item = 60; item <= 640; item += 11)
      for (let natural = -400; natural <= 1200; natural += 53) {
        const pressed = box(20, item, 340);
        const { top } = placeNear([over, { ...over, form: "swapped", acting: over.safe, safe: over.acting }], pressed, room, natural, true);
        expect(clear(moved(over.acting, top), pressed), `item ${item}, natural ${natural}`).toBe(true);
        expect(top).toBeGreaterThanOrEqual(room.top - 0.5);
        expect(top + over.height).toBeLessThanOrEqual(room.foot + 0.5);
      }
  });
  it("and on the question itself where that can be had: a repeated press meets it, not what the panel holds there", () => {
    const pressed = box(20, 330, 340);
    const { top } = placeNear([over], pressed, room, 120, true);
    expect(top).toBeLessThanOrEqual(352);
    expect(top + over.height).toBeGreaterThanOrEqual(352);
    expect(clear(moved(over.acting, top), pressed)).toBe(true);
  });
  it("taller than the room: both buttons in view, and clear", () => {
    const tall: Shape = { form: "tall", height: 500, acting: box(16, 450, 140), safe: box(230, 450, 144) };
    const pressed = box(20, 120, 340);
    const { top } = placeNear([tall], pressed, { top: 100, foot: 360 }, 100);
    expect(top + 450).toBeGreaterThanOrEqual(100);
    expect(top + 494).toBeLessThanOrEqual(360);
    expect(clear(moved(tall.acting, top), pressed)).toBe(true);
  });
  it("nowhere clear in view: clear comes first, outside what is seen, and which way can be said", () => {
    const pressed = box(0, 100, 390, 160);
    const small = { top: 100, foot: 280 };
    const { top } = placeNear([over], pressed, small, 90);
    const acting = moved(over.acting, top);
    expect(clear(acting, pressed)).toBe(true);
    expect(outside(acting, { left: 0, right: 390, top: small.top, bottom: small.foot })).toMatch(/above|below/);
  });
});

describe("outside", () => {
  const seen = box(100, 100, 200, 200);
  it("says which way, or nothing when all of it is seen", () => {
    expect(outside(box(120, 120, 100), seen)).toBe("");
    expect(outside(box(120, 280, 100), seen)).toBe("below");
    expect(outside(box(0, 60, 120), seen)).toBe("above, to the left");
    expect(outside(box(250, 120, 100), seen)).toBe("to the right");
  });
});

describe("choose: which of the ways it can be drawn", () => {
  /** The acting button above the safe choice, across the row. */
  const above: Shape = { form: "above", height: 230, acting: box(16, 100, 300), safe: box(230, 180, 144) };
  it("the acting button to the side, wherever both buttons are then seen, though another way shows more", () => {
    for (const at of [110, 300, 500, 656]) expect(choose("instead", [above, over], box(230, at, 144), room, 0).form).toBe("over");
    expect(choose("under", [{ ...apart, safe: box(230, 6, 144) }, over], box(230, 300, 90), room, 352).form).toBe("over");
  });
  it("another way when only that shows both: clear and in view comes before outside what is seen (section 5)", () => {
    const tall: Shape = { ...over, height: 280, acting: box(16, 150, 140, 120) };
    expect(choose("instead", [tall, above], box(230, 300, 144), room, 0).form).toBe("over");
    expect(choose("instead", [tall, above], box(230, 640, 144), room, 0).form).toBe("above");
  });
  it("from elsewhere, to the side only if that serves as well", () => {
    const pressed = box(20, 300, 200);
    const side: Shape = { form: "side", height: 580, acting: box(260, 520, 100), safe: box(16, 520, 100) };
    const low: Shape = { form: "low", height: 640, acting: box(260, 580, 100), safe: box(16, 580, 100) };
    const plain: Shape = { form: "plain", height: 580, acting: box(16, 520, 180), safe: box(230, 520, 144) };
    expect(choose("elsewhere", [plain, side], pressed, room, 110).form).toBe("side");
    expect(choose("elsewhere", [plain, low], pressed, room, 110).form).toBe("plain");
  });
  it("whatever is pressed and however it is asked, the acting button is clear", () => {
    for (const stand of ["instead", "over", "under", "elsewhere"] as const)
      for (let at = 60; at <= 720; at += 11) {
        const pressed = box(230, at, 144);
        const ways = [over, under, above, { ...apart, safe: box(230, 6, 144) }];
        const { form, top } = choose(stand, ways, pressed, room, at + 52);
        expect(clear(moved(ways.find((w) => w.form === form)!.acting, top), pressed), `${stand} ${at}`).toBe(true);
      }
  });
  it("asked by a key, it is only brought into view", () => {
    expect(choose("instead", [over], null, room, 600)).toMatchObject({ form: "over", top: 500 });
  });
});

describe("chooseNear: from the canvas or the version menu", () => {
  /** Restore approval… on a canvas 280 px wide, as CI draws it: "wide" shares its columns, "narrow" does not and takes two lines more. */
  const wide: Shape = { form: "wide", height: 265, acting: { left: 16, right: 122, top: 192, bottom: 253 }, safe: { left: 158, right: 264, top: 209, bottom: 253 } };
  const narrow: Shape = { form: "narrow", height: 304, acting: { left: 178, right: 264, top: 192, bottom: 292 }, safe: { left: 16, right: 122, top: 248, bottom: 292 } };
  const control = (top: number): Box => ({ left: 34, right: 176, top, bottom: top + 44 });
  it("in no column of the control, wherever it stands, though only a way that shares one is on it, or whole: the panel's tabs stopped or not", () => {
    for (const top of [118, 157])
      for (let at = 440; at <= 600; at += 3) {
        const put = chooseNear([wide, narrow], control(at), { top, foot: 653 }, 555, true);
        expect(put.form, `room from ${top}, at ${at}`).toBe("narrow");
        expect(clear(moved(narrow.acting, put.top), control(at))).toBe(true);
        for (const b of [narrow.acting, narrow.safe]) {
          expect(put.top + b.top).toBeGreaterThanOrEqual(top - 0.5);
          expect(put.top + b.bottom).toBeLessThanOrEqual(653.5);
        }
      }
  });
  it("where both buttons can only be seen in a way that shares one: that way, clear above or below", () => {
    const high: Shape = { ...narrow, acting: { ...narrow.acting, top: 0, bottom: 292 } };
    const put = chooseNear([wide, high], control(300), { top: 118, foot: 400 }, 118, true);
    expect(put.form).toBe("wide");
    expect(clear(moved(wide.acting, put.top), control(300))).toBe(true);
  });
  it("asked by a key, or with none beside it, as choose does", () => {
    expect(chooseNear([wide, narrow], null, { top: 118, foot: 653 }, 555)).toEqual(choose("elsewhere", [wide, narrow], null, { top: 118, foot: 653 }, 555));
    expect(chooseNear([wide], control(500), { top: 118, foot: 653 }, 555, true)).toEqual(choose("elsewhere", [wide], control(500), { top: 118, foot: 653 }, 555, true));
  });
});
