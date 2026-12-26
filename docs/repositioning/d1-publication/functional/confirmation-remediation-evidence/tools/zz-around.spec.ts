/**
 * CFR-1, all round: the canvas's Restore approval… pressed six times at one place, at the centre, 1 px inside and 10 and 15 px outside every edge.
 * After every press: what was reached, what has the focus, and every scroll the application or the browser made while the question was open.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, cancel, id, standing } from "../confirmations";
import { showInspector } from "../workspace";
import { nextFrames, note, press, rect } from "./lib";
const own = CONTROLS["Restore approval…"]!;
const CANVAS = id("refusal-restore");
const E = process.env;
const N = Number(E.RV_N ?? 6);
for (const size of (E.RV_SIZES ?? "280x620,300x580,320x568").split(","))
  for (const wider of (E.RV_WIDER ?? "0,1").split(",").map(Number))
    for (const how of (E.RV_HOW ?? "tap,mouse").split(",") as ("tap" | "mouse")[])
      test(`A ${size} +${wider} ${how}`, async ({ page }, info) => {
        test.setTimeout(400_000);
        const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
        await own.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        const [W, H] = size.split("x").map(Number) as [number, number];
        await page.evaluate((n) => {
          document.head.appendChild(document.createElement("style")).textContent = n ? `body * { letter-spacing: ${n}px !important; }` : "";
          const w = window as unknown as { log: unknown[] };
          w.log = [];
          const name = (e: Element | null) => (e ? (e.getAttribute("data-testid") ?? `${e.tagName.toLowerCase()}.${String((e as HTMLElement).className).split(" ")[0]}`) : "null");
          const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop")!;
          Object.defineProperty(Element.prototype, "scrollTop", { get: d.get, set(x) { const was = d.get!.call(this); d.set!.call(this, x); const now = d.get!.call(this); if (now !== was) w.log.push(["scrolled by script", name(this as Element), now - was, name(document.activeElement)]); } });
          document.addEventListener("click", (e) => w.log.push(["click", name((e.target as Element).closest("button, [role=tab], a, input, select, textarea, summary, label") ?? (e.target as Element))]), true);
          document.addEventListener("focusin", (e) => w.log.push(["focus", name(e.target as Element)]), true);
        }, wider);
        const shut = async () => {
          if (await page.getByTestId("inspector").isVisible()) await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
          await expect(page.getByTestId("inspector")).toBeHidden();
        };
        const bad: unknown[] = [];
        let k = 0;
        for (const down of [1, 0.7])
          for (const where of (E.RV_WHERE ?? "centre,left-in-1,right-in-1,top-in-1,bottom-in-1,left-out-10,right-out-10,top-out-10,bottom-out-10,left-out-15,right-out-15,top-out-15,bottom-out-15").split(",")) {
            await shut();
            await brought(page, CANVAS, down);
            const p = (await rect(page, CANVAS))!;
            const [edge, io, px] = where.split("-") as [string, string, string];
            const o = io === "in" ? -Number(px) : Number(px);
            const [x, y] = [edge === "left" ? p.left - o : edge === "right" ? p.right + o : (p.left + p.right) / 2, edge === "top" ? p.top - o : edge === "bottom" ? p.bottom + o : (p.top + p.bottom) / 2];
            if (x < 1 || y < 1 || x > W - 1 || y > H - 1) { note({ p: "A", size, v, wider, how, down, where, skipped: "outside the window" }); continue; }
            const gap = [70, 140, 250][k++ % 3]!;
            await page.evaluate(() => void ((window as unknown as { log: unknown[] }).log = Object.assign((window as unknown as { log: unknown[] }).log, { length: 0 })));
            await press(page, cdp, how, x, y, 1, 0, 0, k % 2 ? 12 : 16);
            await nextFrames(page, 3);
            if (!(await page.locator(own.acting).count())) { note({ p: "A", size, v, wider, how, down, where, skipped: "it did not open the question" }); continue; }
            const at = async () => await page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.left, r.top, r.right, r.bottom] : null; }, own.acting);
            const first = (await at())!;
            const away = (r: number[]) => Math.max(p.left - r[2]!, r[0]! - p.right, p.top - r[3]!, r[1]! - p.bottom);
            await page.waitForTimeout(gap);
            await press(page, cdp, how, x, y, N - 1, gap, 0, k % 2 ? 12 : 16);
            await nextFrames(page, 6);
            const log = await page.evaluate(() => (window as unknown as { log: unknown[][] }).log.slice());
            const did = (await standing(page)) !== "withdrawn" || log.some((l) => l[0] === "click" && l[1] === "restore-confirm-button");
            const last = did ? null : await at();
            const still = did ? null : last ? last[1]! - first[1]! : "gone";
            note({ p: "A", size, v, wider, how, down, where, gap, clear: away(first), clearLast: last && away(last), did, moved: still, log });
            if (did) bad.push({ down, where, gap, log });
            if (did) {
              await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
              await showInspector(page);
              await page.locator(id("withdraw")).click();
              await page.locator(id("withdraw-confirm-button")).click();
              await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
            } else await cancel(page, own).catch(() => {});
          }
        expect(bad.length, "sequences of six presses at one place that restored the approval").toBe(0);
      });
