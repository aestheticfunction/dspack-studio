/** CSA-2 (IS-RL-11, IS-RL-12, IS-RL-14): where a modal confirmation stands once a control has been pressed (dialog-place.ts). Boxes only. */
import { describe, expect, it } from "vitest";
import { MARGIN, placeDialog, type Drawn } from "./dialog-place";
import { GAP, clear, type Box } from "./place";

const box = (left: number, top: number, width: number, height = 44): Box => ({ left, top, right: left + width, bottom: top + height });
/** `by`: what rounding to whole pixels can take. */
const inside = (b: Box, r: Box, by = 0) => b.left >= r.left - by && b.right <= r.right + by && b.top >= r.top - by && b.bottom <= r.bottom + by;

/** The four ways, as the page measures them: 16 px around, two buttons `safe` and `acting` wide, `words` high above them. `lines`: the acting button's, stacked. */
function ways(width: number, words: number, safe: number, acting: number, told = false, lines = 1): Drawn[] {
  const row = width - 32;
  const line = told ? 34 : 0;
  const out: Drawn[] = [];
  /** What says where the acting button is stands by the safe choice: above the buttons, or under them where the safe choice is the last. */
  const one = (form: string, a: Box, s: Box, answers: number) => {
    const around = 16 + 14 + line + answers + 16;
    const last = form === "stack-swapped";
    const up = (b: Box): Box => (last ? { ...b, top: b.top - line, bottom: b.bottom - line } : b);
    out.push({ form, width, tall: words + around, least: Math.min(words, 48) + around, acting: up(a), safe: up(s), where: told ? box(16, last ? -36 : -16 - answers - line, Math.min(row, 100), 20) : undefined });
  };
  if (safe + GAP + acting <= row) {
    one("row", box(width - 16 - acting, -60, acting), box(16, -60, safe), 44);
    one("row-swapped", box(16, -60, acting), box(width - 16 - safe, -60, safe), 44);
  }
  const high = Math.max(44, 14 + 21 * lines);
  one("stack", box(16, -16 - high, row, high), box(16, -72 - high, row), 56 + high);
  one("stack-swapped", box(16, -72 - high, row, high), box(16, -60, row), 56 + high);
  return out;
}

const WINDOWS = [[280, 653], [320, 568], [390, 844], [640, 320], [740, 360], [844, 390], [1440, 900]] as const;
const DIALOGS = [["a removal", 70, 70, 130], ["an approval", 330, 72, 250], ["a publication", 520, 72, 160]] as const;

describe("a modal confirmation's place", () => {
  for (const [w, h] of WINDOWS)
    for (const [what, words, safe, acting] of DIALOGS)
      it(`${what} at ${w}x${h}: wherever a control was pressed, the acting button is clear of it, and both buttons and some words are seen`, () => {
        const seen = box(0, 0, w, h);
        for (let left = 4; left < w - 40; left += 29)
          for (let top = 0; top < h - 24; top += 23)
            for (const wide of [44, 140, 320]) {
              const pressed = { ...box(left, top, wide), right: Math.min(left + wide, w - 4) };
              const all = ways(Math.min(460, w - 32), words, safe, acting);
              const at = placeDialog(all, pressed, seen, seen);
              const s = all.find((x) => x.form === at.form)!;
              const where = `${what} ${left},${top} ${wide}`;
              expect(clear(at.acting, pressed), where).toBe(true);
              expect(at.shown, where).toBe(true);
              expect(inside(box(at.left, at.top, at.width, at.height), { left: MARGIN, top: MARGIN, right: w - MARGIN, bottom: h - MARGIN }), where).toBe(true);
              expect(at.height, where).toBeGreaterThanOrEqual(s.least);
            }
      });

  it("asked by a key, it is in the middle, drawn the first way, with all of its words", () => {
    const seen = box(0, 0, 1440, 900);
    const at = placeDialog(ways(460, 330, 72, 250), null, seen, seen);
    expect(at).toMatchObject({ form: "row", left: 490, width: 460, height: 420, top: 240, shown: true });
  });

  it("pressed far from it, it is in the middle too: nothing is moved that need not be", () => {
    const seen = box(0, 0, 1440, 900);
    expect(placeDialog(ways(460, 330, 72, 250), box(1300, 20, 120), seen, seen)).toMatchObject({ form: "row", left: 490, top: 240 });
  });

  it("the pressed place is not on the safe choice either, where it need not be", () => {
    const seen = box(0, 0, 390, 844);
    for (let top = 60; top < 780; top += 9) {
      const pressed = box(20, top, 160);
      const all = ways(358, 70, 70, 130);
      const at = placeDialog(all, pressed, seen, seen);
      const s = all.find((x) => x.form === at.form)!.safe;
      const safe = { left: s.left + at.left, right: s.right + at.left, top: s.top + at.top + at.height, bottom: s.bottom + at.top + at.height };
      expect(pressed.right <= safe.left - 16 || pressed.left >= safe.right + 16 || pressed.bottom <= safe.top - 16 || pressed.top >= safe.bottom + 16, `${top}`).toBe(true);
    }
  });

  it("on a page pinched larger, wherever it was pressed: clear, inside the window, the safe choice seen, and the acting button seen or said where it is", () => {
    const all = box(0, 0, 390, 844);
    for (const scale of [1.5, 2, 3])
      for (const x of [0, 0.5, 1])
        for (const y of [0, 0.4, 1]) {
          const [w, h] = [390 / scale, 844 / scale];
          const seen = box(x * (390 - w), y * (844 - h), w, h);
          for (const lines of [1, 4]) for (let top = seen.top + 2; top < seen.bottom - 30; top += 13) {
            const pressed = box(seen.left + 10, top, Math.min(160, w));
            const of = (told: boolean) => [...ways(358, 330, 72, 250, told), ...ways(Math.floor(Math.min(358, w - 2 * MARGIN)), Math.min(900, 330 * 358 / w), 72, Math.min(250, w - 60), told, lines)];
            let at = placeDialog(of(false), pressed, seen, all);
            if (!at.shown) at = placeDialog(of(true), pressed, seen, all);
            const where = `x${scale} ${x},${y} ${top} ${lines}`;
            expect(clear(at.acting, pressed), where).toBe(true);
            expect(inside(box(at.left, at.top, at.width, at.height), all), where).toBe(true);
            const way = of(!at.shown).find((x) => x.form === at.form && x.width === at.width)!;
            const here = (b: Box) => ({ left: b.left + at.left, right: b.right + at.left, top: b.top + at.top + at.height, bottom: b.bottom + at.top + at.height });
            expect(inside(here(way.safe), seen, 0.5), `the safe choice, ${where}`).toBe(true);
            expect(at.shown ? inside(at.acting, seen, 0.5) : inside(here(way.where!), seen, 0.5), `the acting button, or where it is, ${where}`).toBe(true);
          }
        }
  });
});
