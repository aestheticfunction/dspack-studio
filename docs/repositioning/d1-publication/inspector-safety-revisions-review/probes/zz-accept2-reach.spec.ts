/**
 * Inspector Interaction Safety, targeted revisions review only (not part of any suite): how far this browser moves a tap.
 *
 * The correction's distance (36 px) is derived from one number: the furthest a tap that lands on nothing pressable is
 * given to a control near it, said to be 16 px in each direction in Chromium, however wide the contact. This probe
 * measures it on a page with one button and nothing of the application: a tap at 1 to 40 px outside each edge of the
 * button, and outside its corner on the diagonal, with contacts of radius 1, 8, 16, 24, 32 and 48 px; at device scale
 * factors 1, 2 and 3 (the last two are phones'). The furthest distance at which the tap's click lands on the button.
 * Every value is synthetic.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const note = (o: Record<string, unknown>) => {
  if (process.env.ACCEPT_OBS) appendFileSync(process.env.ACCEPT_OBS, JSON.stringify(o) + "\n");
};
for (const dsf of [1, 2, 3])
  test.describe(`R: device scale factor ${dsf}`, () => {
    test.use({ hasTouch: true, isMobile: dsf > 1, deviceScaleFactor: dsf, viewport: { width: 390, height: 664 } });
    test(`R ${dsf}: the furthest a tap is given to a button near it`, async ({ page }) => {
      test.setTimeout(600_000);
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;height:2000px"><button id="b" style="position:absolute;left:140px;top:300px;width:110px;height:44px">Press</button><script>window.hits=0;document.getElementById("b").addEventListener("click",()=>{window.hits++})</script>`);
      const cdp = await page.context().newCDPSession(page);
      const tap = async (x: number, y: number, radius: number) => {
        await page.evaluate(() => ((window as unknown as { hits: number }).hits = 0));
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
        await page.waitForTimeout(40);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await page.waitForTimeout(60);
        return (await page.evaluate(() => (window as unknown as { hits: number }).hits)) > 0;
      };
      const b = { left: 140, top: 300, right: 250, bottom: 344 };
      const dirs: Record<string, (d: number) => [number, number]> = {
        right: (d) => [b.right + d, 322],
        left: (d) => [b.left - d, 322],
        below: (d) => [195, b.bottom + d],
        above: (d) => [195, b.top - d],
        "corner, on the diagonal": (d) => [b.right + d, b.bottom + d],
      };
      const out: Record<string, Record<string, number>> = {};
      for (const radius of [1, 8, 16, 24, 32, 48]) {
        out[radius] = {};
        for (const [name, at] of Object.entries(dirs)) {
          let far = 0;
          for (let d = 1; d <= 40; d += 1) if (await tap(...at(d), radius)) far = d;
          // Half pixels around the furthest.
          let farHalf = far;
          for (const d of [far + 0.5, far + 0.9]) if (await tap(...at(d), radius)) farHalf = d;
          out[radius]![name] = farHalf;
        }
      }
      // Playwright's own tap.
      const own: Record<string, number> = {};
      for (const [name, at] of Object.entries(dirs)) {
        let far = 0;
        for (let d = 1; d <= 40; d += 1) {
          await page.evaluate(() => ((window as unknown as { hits: number }).hits = 0));
          await page.touchscreen.tap(...at(d));
          await page.waitForTimeout(60);
          if ((await page.evaluate(() => (window as unknown as { hits: number }).hits)) > 0) far = d;
        }
        own[name] = far;
      }
      const scale = await page.evaluate(() => ({ dpr: window.devicePixelRatio, vv: window.visualViewport?.scale ?? null, width: window.innerWidth }));
      note({ p: "R", dsf, scale, furthestByRadius: out, playwrightsOwnTap: own });
      expect(Object.keys(out).length).toBe(6);
    });
  });
