/**
 * Review probe V (F-7): asked from the version menu, is the acting button ever drawn under the item that was pressed, from the first frame it
 * exists? Read on every frame and every change (lib `watch`), for 20 frames after one press; then six presses at the same point.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, approval, id, standing } from "../confirmations";
import { openVersionMenu } from "../workspace";
import { least, nextFrames, note, press, rect, watch, watched } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x653,320x568,360x640,375x548,390x844").split(",");
for (const size of SIZES)
  for (const which of ["withdraw", "restore"] as const)
    test(`V ${which} from the menu ${size}`, async ({ page }, info) => {
      const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
      const [W, H] = size.split("x").map(Number);
      await page.setViewportSize({ width: W!, height: H! });
      const c = which === "withdraw" ? { ...CONTROLS["Withdraw approval…"]!, ready: approval } : CONTROLS["Restore approval…"]!;
      await c.ready(page, size);
      const cdp = await page.context().newCDPSession(page);
      const was = await standing(page);
      const item = id(`version-${which}`);
      const rows: unknown[] = [];
      for (const how of ["mouse", "tap"] as const)
        for (const [fx, fy] of [[0.5, 0.5], [0.02, 0.08], [0.98, 0.92], [0.5, 0.95]] as const) {
          if (await page.locator(c.acting).count()) await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.click(), c.safe);
          await expect(page.locator(c.acting)).toHaveCount(0);
          const sheet = page.getByTestId("inspector");
          if ((await page.getByTestId("composition-library").getAttribute("data-layout").catch(() => null)) === "narrow" && (await sheet.isVisible())) await sheet.getByRole("button", { name: "Close", exact: true }).click();
          await openVersionMenu(page);
          await nextFrames(page, 2);
          const p = (await rect(page, item))!;
          const [x, y] = [p.left + fx * (p.right - p.left), p.top + fy * (p.bottom - p.top)];
          await watch(page, c.acting, p, [x, y], 20);
          await press(page, cdp, how, x, y, 1, 0, 0, 8);
          await nextFrames(page, 20);
          const first = least((await watched(page)).rec);
          const opened = await page.locator(c.acting).count();
          await watch(page, c.acting, p, [x, y], 30);
          await press(page, cdp, how, x, y, 6, 60, 0, how === "tap" ? 16 : 8);
          await nextFrames(page, 8);
          const more = await watched(page);
          rows.push({ how, at: [fx, fy], opened, overlappedFrames: first.overlapped, atPointFrames: first.atPoint, records: first.n, clear: first.clear, clicksAfter: more.clicks, standing: await standing(page) });
          expect.soft(first.atPoint, `${which} ${size} ${how} ${fx},${fy}: the acting button is never what a press at the pressed point reaches`).toBe(0);
          expect.soft(more.clicks.includes(c.acting.match(/data-testid="([^"]+)"/)![1]!), `${which} ${size} ${how} ${fx},${fy}: six presses more never reach the acting button`).toBe(false);
          expect.soft(await standing(page)).toBe(was);
        }
      note({ p: "V", which, size, v, rows });
    });
