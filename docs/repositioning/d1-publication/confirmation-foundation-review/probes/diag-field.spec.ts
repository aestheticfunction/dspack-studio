import { test, expect } from "../a2ui-version";
import { CONTROLS } from "../confirmations";
import { note, rect, nextFrames, press } from "./lib";
for (const size of ["390x844", "320x568"]) test(`DF ${size}`, async ({ page }) => {
  const [W, H] = size.split("x").map(Number);
  await page.setViewportSize({ width: W!, height: H! });
  const c = CONTROLS["A data field's Remove"]!;
  await c.ready(page, size);
  const cdp = await page.context().newCDPSession(page);
  const o = page.locator(c.opener);
  const out: Record<string, unknown> = { probe: "DF", size };
  const look = async (tag: string) => {
    const p = (await rect(page, c.opener))!;
    out[tag] = await page.evaluate(([sel, x, y]) => {
      const own = document.querySelector(sel as string)!;
      const hit = document.elementFromPoint(x as number, y as number);
      const d = (e: Element | null) => e ? `${e.tagName.toLowerCase()}.${(e as HTMLElement).className}#${e.getAttribute("data-testid") ?? ""}` : "none";
      const cs = getComputedStyle(own);
      return { hit: d(hit), own: d(own), inOwn: !!hit && own.contains(hit), pe: cs.pointerEvents, disabled: (own as HTMLButtonElement).disabled, box: (() => { const r = own.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })(), vv: [innerWidth, innerHeight], chain: (() => { const a: string[] = []; let e: Element | null = hit; while (e && a.length < 6) { a.push(d(e)); e = e.parentElement; } return a; })() };
    }, [c.opener, (p.left + p.right) / 2, (p.top + p.bottom) / 2] as const);
    return p;
  };
  await look("before");
  await o.scrollIntoViewIfNeeded(); await nextFrames(page, 2);
  const p = await look("afterScroll");
  await press(page, cdp, "tap", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0, 8);
  await nextFrames(page, 3);
  out.afterTap = await page.locator(c.acting).count();
  if (!out.afterTap) { await press(page, cdp, "mouse", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0, 8); await nextFrames(page, 3); out.afterMouse = await page.locator(c.acting).count(); }
  if (!(await page.locator(c.acting).count())) { await o.click(); out.afterPwClick = await page.locator(c.acting).count(); }
  note(out);
});
