/**
 * CSA-2 evidence, not part of any suite: how far the acting button is from the control pressed, NOT ROUNDED, each dialog opened from many places down its page.
 * CLEAR_OUT: a file, one JSON line a case. Copy to e2e/ to run.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { DIALOGS, keep } from "./confirm-dialogs";
import { boxOf, brought, frames } from "./confirmations";

test.describe.configure({ mode: "parallel" });
for (const size of ["390x844", "844x390", "320x568"])
  for (const [name, d] of Object.entries(DIALOGS))
    if (d.scrolls && !d.show)
      test(`${name} ${size}`, async ({ page }) => {
        test.setTimeout(180_000);
        await d.ready(page, size);
        const all: number[] = [];
        for (let down = 0.06; down < 0.95; down += 0.0225) {
          await brought(page, d.opener, down);
          const p = await boxOf(page, d.opener);
          if (!p?.pressable) continue;
          await page.locator(d.opener).first().click();
          await expect(page.locator(d.acting)).toBeVisible();
          await frames(page, 2);
          const [a, o] = [(await boxOf(page, d.acting))!, (await boxOf(page, d.opener))!];
          all.push(Math.max(o.left - a.right, a.left - o.right, o.top - a.bottom, a.top - o.bottom));
          await keep(page, d);
          await frames(page, 2);
        }
        appendFileSync(process.env.CLEAR_OUT!, JSON.stringify({ name, size, openings: all.length, least: Math.min(...all), under36: all.filter((n) => n < 36).length }) + "\n");
        expect(all.length).toBeGreaterThan(3);
      });
