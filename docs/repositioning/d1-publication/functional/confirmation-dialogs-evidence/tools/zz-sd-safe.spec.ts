/**
 * CSA-2 evidence, not part of any suite: the safe choice pressed on and on. The first press cancels; the page is there again, and the others reach whatever of it is
 * at that place (CSA-1's CF-RL-6). Measured at main and here: which controls, and whether anything stored changed. SAFE_OUT: a file, one JSON line a case. Copy to e2e/ to run.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { DIALOGS, ask, stored } from "./confirm-dialogs";
import { boxOf, brought, frames, hits, pressed, watched } from "./confirmations";

test.describe.configure({ mode: "parallel" });
test.use({ contextOptions: { reducedMotion: "no-preference" } });
for (const [size, how] of [["390x844", "tap"], ["1440x900", "mouse"]] as const)
  test.describe(how, () => {
    test.use({ hasTouch: how === "tap" });
    for (const [name, d] of Object.entries(DIALOGS))
      test(`${name} ${size}`, async ({ page }) => {
        test.setTimeout(120_000);
        await d.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        const before = await stored(page);
        const reached: string[] = [];
        const asked = d.show ? '[data-testid="version-select"], [data-testid^="project-menu-"]' : d.opener;
        let on = "";
        for (const down of d.scrolls && !d.show ? [0.3, 0.6] : [0]) {
          if (!(await page.locator(asked).count())) break;
          if (down) await brought(page, d.opener, down);
          for (const [n, gap] of [[2, 0], [3, 40], [6, 90]] as const) {
            if (await page.locator("dialog[open], [role=menu]").count()) await page.keyboard.press("Escape");
            await ask(page, d);
            const s = (await boxOf(page, d.safe))!;
            await hits(page);
            await pressed(page, cdp, how, (s.left + s.right) / 2, (s.top + s.bottom) / 2, n, gap, 0);
            await frames(page, 4);
            const now = (await hits(page)).filter((h) => h !== "-");
            reached.push(...now);
            on ||= now.length > 1 ? `${n} presses, ${gap} ms apart` : "";
            await page.waitForTimeout(400);
            if (!(await page.locator(asked).count())) break; // what they reached took the page elsewhere
          }
        }
        await page.waitForTimeout(400);
        const changed = (await stored(page)) !== before;
        appendFileSync(process.env.SAFE_OUT!, JSON.stringify({ name, size, how, reached: [...new Set(reached.map((r) => r.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, "<id>")))], changed, first: on }) + "\n");
        expect(reached.some((h) => d.acting.includes(`"${h}"`) || h.startsWith("project-delete-confirm-")), "the acting button").toBe(false);
      });
  });
