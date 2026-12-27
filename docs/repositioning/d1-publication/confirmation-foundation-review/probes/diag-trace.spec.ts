/** Review probe T: who scrolls the panel when the question's words are pressed? Every write of scrollTop, scrollTo, scrollBy and scrollIntoView is recorded with its stack. */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id } from "../confirmations";
import { note, rect } from "./lib";
const own = CONTROLS["Restore approval…"]!;
const CANVAS = id("refusal-restore");
test("T 280x620: the scroll after a press on the words", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { scrolls: unknown[]; tracing: boolean };
    w.scrolls = [];
    const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop")!;
    Object.defineProperty(Element.prototype, "scrollTop", { get: d.get, set(v) { if (w.tracing) w.scrolls.push({ how: "scrollTop=", v, on: (this as Element).getAttribute("data-testid") ?? (this as Element).className, stack: new Error().stack!.split("\n").slice(2, 7).map((s) => s.trim().slice(0, 110)) }); d.set!.call(this, v); } });
    for (const k of ["scrollTo", "scrollBy", "scrollIntoView"] as const) {
      const o = (Element.prototype as any)[k];
      (Element.prototype as any)[k] = function (...a: unknown[]) { if (w.tracing) w.scrolls.push({ how: k, a: JSON.stringify(a), on: this.getAttribute("data-testid") ?? this.className, stack: new Error().stack!.split("\n").slice(2, 7).map((s) => s.trim().slice(0, 110)) }); return o.apply(this, a); };
    }
    const f = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function (...a: any[]) { if (w.tracing) w.scrolls.push({ how: "focus()", a: JSON.stringify(a), on: this.getAttribute("data-testid") ?? this.className }); return f.apply(this, a as []); };
  });
  await own.ready(page, "280x620");
  const cdp = await page.context().newCDPSession(page);
  await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByTestId("inspector")).toBeHidden();
  await brought(page, CANVAS, 1);
  const p = (await rect(page, CANVAS))!;
  const tap = async (x: number, y: number) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 12, radiusY: 12, force: 1, id: 7 }] }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  await tap((p.left + p.right) / 2, (p.top + p.bottom) / 2);
  await expect(page.locator(own.acting)).toBeVisible();
  await page.waitForTimeout(150);
  const top0 = await page.getByTestId("inspector").evaluate((e) => e.scrollTop);
  await page.evaluate(() => { (window as any).tracing = true; });
  await tap(p.right + 10, (p.top + p.bottom) / 2);
  await page.waitForTimeout(600);
  const out = await page.evaluate(() => ({ scrolls: (window as any).scrolls, top: document.querySelector('[data-testid="inspector"]')!.scrollTop, focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.nodeName, tabindex: document.querySelector('[data-testid="inspector"]')!.getAttribute("tabindex"), padding: getComputedStyle(document.querySelector('[data-testid="inspector"]')!).scrollPaddingBottom }));
  note({ p: "T", scrollTopBefore: top0, ...out });
});
