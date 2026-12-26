/**
 * Review probe D: one place pressed six times, just outside the canvas control's right edge, press by press: what each press reached, what
 * stood at the point before it, and whether the approval was restored.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id, standing, withdrawals } from "../confirmations";
import { nextFrames, note, rect } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x620").split(",");
const own = CONTROLS["Restore approval…"]!;
const CANVAS = id("refusal-restore");
const OUTS = (process.env.RV_OUT_PX ?? "10").split(",").map(Number);
const GAPS = (process.env.RV_GAPS ?? "70").split(",").map(Number);
const RADIUS = Number(process.env.RV_RADIUS ?? 12);
const HOW = (process.env.RV_HOW ?? "tap") as "tap" | "mouse";

for (const size of SIZES)
  for (const out of OUTS)
    for (const gap of GAPS)
      for (const down of [1, 0.7])
        test(`D ${size} ${out}px outside the right edge, ${HOW}, ${gap} ms, down ${down}`, async ({ page }, info) => {
          const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
          await own.ready(page, size);
          const cdp = await page.context().newCDPSession(page);
          const before = JSON.stringify(await withdrawals(page));
          await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
          await expect(page.getByTestId("inspector")).toBeHidden();
          await brought(page, CANVAS, down);
          const p = (await rect(page, CANVAS))!;
          const W = Number(size.split("x")[0]);
          const [x, y] = [Math.min(p.right + out, W - 2), (p.top + p.bottom) / 2];
          await page.evaluate(() => {
            const w = window as unknown as { trail: unknown[] };
            w.trail = [];
            const name = (e: Element | null) => { const c = e?.closest("button, a, input, select, textarea, summary, label, [role=tab], [role=option]"); return c ? (c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 30)) : e ? `(${e.tagName.toLowerCase()}.${String((e as HTMLElement).className).slice(0, 30)})` : "null"; };
            document.addEventListener("click", (e) => { const t = e.target as Element; const r = t.closest("button")?.getBoundingClientRect(); w.trail.push({ click: name(t), at: [Math.round(e.clientX), Math.round(e.clientY)], box: r ? [r.left, r.top, r.right, r.bottom].map((n) => Math.round(n * 10) / 10) : null, t: Math.round(performance.now()) }); }, true);
          });
          const steps: unknown[] = [];
          const look = () => page.evaluate(([px, py, a, s]) => {
            const e = document.elementFromPoint(px as number, py as number);
            const name = (el: Element | null) => { const c = el?.closest("button, a, input, select, textarea, summary, label, [role=tab], [role=option]"); return c ? (c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 30)) : el ? `(${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).slice(0, 30)})` : "null"; };
            const box = (q: string) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r ? [r.left, r.top, r.right, r.bottom].map((n) => Math.round(n * 10) / 10) : null; };
            return { atPoint: name(e), acting: box(a as string), safe: box(s as string), inspectorRestore: box('[data-testid="restore"]'), sheet: !!document.querySelector('[data-testid="inspector"]')?.getClientRects().length, standing: document.querySelector('[data-testid="version-status"]')?.getAttribute("data-standing") };
          }, [x, y, own.acting, own.safe] as const);
          for (let i = 0; i < 6; i++) {
            if (i) await page.waitForTimeout(gap);
            const beforePress = await look();
            if (HOW === "tap") {
              await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: RADIUS, radiusY: RADIUS, force: 1, id: 7 }] });
              await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            } else {
              await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
              await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
              await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
            }
            steps.push({ press: i + 1, before: beforePress });
          }
          await nextFrames(page, 10);
          await page.waitForTimeout(1500);
          const trail = await page.evaluate(() => (window as unknown as { trail: unknown[] }).trail);
          const after = await look();
          const restored = (await standing(page)) !== "withdrawn" || JSON.stringify(await withdrawals(page)) !== before;
          note({ p: "D", size, v, how: HOW, out, gap, down, radius: RADIUS, point: [x, y], pressed: [p.left, p.top, p.right, p.bottom], restored, trail, steps, after });
          expect(restored, "six presses at one place restored the approval").toBe(false);
        });
