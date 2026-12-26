/**
 * CSA-1 evidence (CSA-AC10, AC12), not part of any suite: each question asked once at each of three places in small windows, unpinched. Nothing is wider than
 * the window; no label is cut; the acting button is 36 px clear; and it is wholly seen, or words that are seen say where it is. Copy to e2e/ to run.
 * CSA_NARROW: a file, one JSON line a case. CSA_NARROW_SIZES: other sizes.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { CONTROLS, boxOf, brought, cancel, frames } from "./confirmations";

test.describe.configure({ mode: "parallel" });
test.use({ hasTouch: true, actionTimeout: 10_000 });
const SIZES = (process.env.CSA_NARROW_SIZES ?? "280x653,320x480,360x640,568x320,640x360,899x700").split(",");
for (const size of SIZES)
  for (const [name, c] of Object.entries(CONTROLS))
    test(`${name} ${size}`, async ({ page }) => {
      test.setTimeout(120_000);
      await c.ready(page, size);
      const wrong: unknown[] = [];
      let [asked, outside, least] = [0, 0, 1e9];
      for (const down of [0.1, 0.5, 0.95]) {
        await brought(page, c.opener, down);
        const p = (await boxOf(page, c.opener))!;
        await page.touchscreen.tap((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        await frames(page, 3);
        if (!(await page.locator(c.acting).count())) continue;
        asked++;
        const [a, s] = [(await boxOf(page, c.acting))!, (await boxOf(page, c.safe))!];
        const clear = Math.max(p.left - a.right, a.left - p.right, p.top - a.bottom, a.top - p.bottom);
        least = Math.min(least, clear);
        const seen = await page.evaluate(([acting, safe]) => {
          const cut = (e: Element) => e.scrollWidth > e.clientWidth + 1;
          const at = (e: Element, dy: number) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint((r.left + r.right) / 2, dy < 0 ? r.top + 3 : r.bottom - 3); return !!t && (t === e || e.contains(t)); };
          const [x, y] = [document.querySelector(acting!)!, document.querySelector(safe!)!];
          const where = document.querySelector<HTMLElement>(".cf__where:not([hidden])");
          return { wide: document.documentElement.scrollWidth > innerWidth, cut: cut(x) || cut(y), acting: at(x, -1) && at(x, 1), safe: at(y, -1) && at(y, 1), says: where && at(where, -1) && at(where, 1) ? where.textContent : null };
        }, [c.acting, c.safe]);
        if (!seen.acting) outside++;
        if (seen.wide || seen.cut || !seen.safe || clear < 35.4 || (!seen.acting && !seen.says)) wrong.push({ down, clear, a, s, p, ...seen });
        await cancel(page, c);
        await frames(page, 2);
      }
      if (process.env.CSA_NARROW) appendFileSync(process.env.CSA_NARROW, JSON.stringify({ name, size, asked, outside, least: Math.round(least * 10) / 10, wrong }) + "\n");
      expect(wrong).toEqual([]);
      expect(asked).toBeGreaterThan(0);
    });
