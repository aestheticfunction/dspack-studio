/**
 * Review probe M: does an open question move by itself? The canvas's Restore approval… is pressed once (at its centre, or outside its right edge);
 * the acting button's box is then read on every frame, with no further press (RV_SECOND=none), or with one press on the question's words after
 * RV_WAIT ms (RV_SECOND=words), and every change is recorded with its time and what the panel's scroll and the question's styles were.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id, standing } from "../confirmations";
import { note, rect } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x620").split(",");
const own = CONTROLS["Restore approval…"]!;
const CANVAS = id("refusal-restore");
const SECOND = process.env.RV_SECOND ?? "none";
const DOWNS = (process.env.RV_DOWNS ?? "1,0.9,0.8,0.7").split(",").map(Number);

for (const size of SIZES)
  for (const down of DOWNS)
    test(`M ${size} down ${down} second=${SECOND}`, async ({ page }, info) => {
      const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
      await own.ready(page, size);
      const cdp = await page.context().newCDPSession(page);
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("inspector")).toBeHidden();
      await brought(page, CANVAS, down);
      const p = (await rect(page, CANVAS))!;
      const [x, y] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
      await page.evaluate(([a]) => {
        const w = window as unknown as { moves: unknown[] };
        w.moves = [];
        const t0 = performance.now();
        let last = "";
        const events: string[] = [];
        for (const k of ["focusin", "focusout", "scroll", "click", "pointerdown", "resize"]) document.addEventListener(k, (e) => events.push(`${k}:${(e.target as Element)?.nodeName?.toLowerCase?.() ?? "?"}.${((e.target as HTMLElement)?.getAttribute?.("data-testid") ?? (e.target as HTMLElement)?.className ?? "").toString().slice(0, 24)}`), true);
        const frame = () => {
          const A = document.querySelector<HTMLElement>(a!);
          if (A) {
            const q = A.parentElement!;
            const r = A.getBoundingClientRect();
            let s: HTMLElement | null = q.parentElement;
            while (s && !/(auto|scroll)/.test(getComputedStyle(s).overflowY)) s = s.parentElement;
            const now = JSON.stringify({ acting: [r.left, r.top, r.right, r.bottom].map((n) => Math.round(n * 10) / 10), qTop: Math.round(q.getBoundingClientRect().top * 10) / 10, qStyle: q.getAttribute("style"), qPos: getComputedStyle(q).position, scrollTop: s?.scrollTop, scrollH: s?.scrollHeight, clientH: s?.clientHeight });
            if (now !== last) { w.moves.push({ t: Math.round(performance.now() - t0), ...JSON.parse(now), events: events.splice(0) }); last = now; }
          }
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }, [own.acting]);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 12, radiusY: 12, force: 1, id: 7 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect(page.locator(own.acting)).toBeVisible();
      if (SECOND === "words") {
        await page.waitForTimeout(Number(process.env.RV_WAIT ?? 100));
        const [wx, wy] = [Math.min(p.right + 10, Number(size.split("x")[0]) - 2), y];
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: wx, y: wy, radiusX: 12, radiusY: 12, force: 1, id: 7 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      }
      await page.waitForTimeout(2500);
      const moves = await page.evaluate(() => (window as unknown as { moves: Array<Record<string, any>> }).moves);
      const first = moves[0], lastM = moves.at(-1);
      const moved = first && lastM ? lastM.acting[1] - first.acting[1] : null;
      const away = (m: Record<string, any>) => Math.max(p.top - m.acting[3], m.acting[1] - p.bottom);
      const side = (m: Record<string, any>) => Math.max(p.left - m.acting[2], m.acting[0] - p.right);
      note({ p: "M", size, v, down, second: SECOND, pressed: [p.left, p.top, p.right, p.bottom].map((n) => Math.round(n * 10) / 10), changes: moves.length, movedBy: moved, clearAtFirst: first ? Math.max(away(first), side(first)) : null, clearAtLast: lastM ? Math.max(away(lastM), side(lastM)) : null, sideAtLast: lastM ? side(lastM) : null, awayAtLast: lastM ? away(lastM) : null, moves, standing: await standing(page) });
    });
