/**
 * Inspector Interaction Safety, targeted revisions review only (not part of any suite): the reach of a tap is the
 * screen's, not the page's.
 *
 * The reach probe finds a tap given to a button up to 15.9 px away at device scale factors 1, 2 and 3. This asks in
 * which pixels that is counted, by making the page's own lengths smaller or larger with the CSS `zoom` property on the
 * root element (0.67, 0.8, 1, 1.25, 1.5). That is NOT the browser's zoom, which this harness cannot set; it is the
 * nearest thing to it that can be made here: a length of 36 px in the style sheet is then 36 x zoom px on the screen.
 * Reported: the furthest tap, 16 px in radius, that is given to the button, in px of the screen and in px of the style
 * sheet. Every value is synthetic.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const note = (o: Record<string, unknown>) => {
  if (process.env.ACCEPT_OBS) appendFileSync(process.env.ACCEPT_OBS, JSON.stringify(o) + "\n");
};
test.use({ hasTouch: true, viewport: { width: 800, height: 664 } });
test("RZ: the furthest a tap is given to a button near it, with the page's lengths scaled", async ({ page }) => {
  test.setTimeout(600_000);
  const cdp = await page.context().newCDPSession(page);
  const out: Array<Record<string, unknown>> = [];
  for (const zoom of [0.67, 0.8, 1, 1.25, 1.5]) {
    await page.setContent(`<!doctype html><html style="zoom:${zoom}"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;height:2000px"><button id="b" style="position:absolute;left:140px;top:200px;width:110px;height:44px">Press</button><script>window.hits=0;document.getElementById("b").addEventListener("click",()=>{window.hits++})</script></html>`);
    const b = await page.evaluate(() => {
      const r = document.getElementById("b")!.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    });
    const tap = async (x: number, y: number) => {
      await page.evaluate(() => ((window as unknown as { hits: number }).hits = 0));
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 16, radiusY: 16, force: 1, id: 1 }] });
      await page.waitForTimeout(40);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(60);
      return (await page.evaluate(() => (window as unknown as { hits: number }).hits)) > 0;
    };
    // The button's box as the screen has it: found by tapping, not taken from the page's own figures.
    let edge = 0;
    for (let x = 60; x <= 500; x += 1) if (await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.id === "b", [x, (b.top + b.bottom) / 2] as const)) edge = x;
    let far = 0;
    for (let d = 1; d <= 40; d += 0.5) if (await tap(edge + d, (b.top + b.bottom) / 2)) far = d;
    out.push({ zoom, buttonsRightEdgeOnScreen: edge, widthOnScreen: Math.round((b.right - b.left) * 10) / 10, furthestOnScreen: far, furthestInStyleSheetPx: Math.round((far / zoom) * 10) / 10, a36pxGapOnScreen: Math.round(36 * zoom * 10) / 10 });
  }
  note({ p: "RZ", out });
  expect(out.length).toBe(5);
});
