// Evidence only: the inventory's connected dialogs (INSPECTOR-SAFETY.md section 36), in the local-only artifact with the local
// demonstration runner. Each control that opens one, pressed at every place it can stand; then twice where the two meet.
import { appendFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { chooseVersion, openSample } from "/home/user/dspack-studio/e2e/workspace";
const H = "http://127.0.0.1:4518";
const harness = async (r: APIRequestContext, p: string) => expect((await r.post(`${H}/harness/v1/${p}`, { headers: { "X-Composer-Harness": "1", Origin: H }, data: {} })).status()).toBe(200);
const settle = (page: Page) => page.waitForFunction(() => { const s = document.querySelector('[data-testid="version-status"]'); if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false; return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])'); }, null, { timeout: 60_000 });
const frames = (page: Page, n = 4) => page.evaluate((n) => new Promise<void>((d) => { const s = (i: number) => (i ? requestAnimationFrame(() => s(i - 1)) : d()); s(n); }), n);
const box = (page: Page, s: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const m = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!m && (m === e || e.contains(m)) }; }, s);
const scroll = (page: Page, s: string, at: number) => page.evaluate(([s, at]) => { (document.activeElement as HTMLElement | null)?.blur(); let e: HTMLElement | null = document.querySelector(s as string); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement; const x = e ?? (document.scrollingElement as HTMLElement); x.scrollTop = at as number; return x.scrollHeight - x.clientHeight; }, [s, at] as const);
async function open(page: Page, size: string) {
  const [width, height] = size.split("x").map(Number) as [number, number]; await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/"); await openSample(page); await settle(page);
  const lib = page.getByTestId("composition-library"), item = page.getByTestId("library-item-hotel-results");
  if ((await lib.getAttribute("data-library")) !== "open" || !(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click(); await settle(page); await chooseVersion(page, 4); await settle(page); await page.setViewportSize({ width, height }); await frames(page);
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
  await expect(page.getByTestId("connected-panel")).toBeVisible();
}
const D = '[data-testid="connected-confirm"]';
for (const size of (process.env.IS_SIZES ?? "390x844,844x390,1440x900").split(","))
  test(`connected dialogs ${size}`, async ({ page, request }) => {
    test.setTimeout(170_000); await harness(request, "reset"); await open(page, size);
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="connected-panel"] button')).map((b) => b.getAttribute("data-testid") ?? "").filter((t) => /^(authority-|stop-|restore-)/.test(t) && !(document.querySelector(`[data-testid="${t}"]`) as HTMLButtonElement).disabled));
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      const o = `[data-testid="${id}"]`, seen: any[] = []; const max = await scroll(page, o, 0);
      for (let at = 0; at <= Math.min(max, 2400); at += 32) { await scroll(page, o, at); const b = await box(page, o); if (!b?.hit) continue; await page.mouse.click((b.l + b.r) / 2, (b.t + b.b) / 2); await expect(page.locator(D)).toBeVisible(); await frames(page); const d = (await box(page, D))!; seen.push({ at, b, d, off: await page.locator(D).isDisabled(), x: Math.min(b.r, d.r) - Math.max(b.l, d.l), y: Math.min(b.b, d.b) - Math.max(b.t, d.t) }); await page.getByTestId("connected-cancel").click(); await expect(page.locator(D)).toHaveCount(0); }
      const met = seen.filter((p) => p.x > 1 && p.y > 1).sort((a, b) => b.x * b.y - a.x * a.y); let twice: unknown = "not pressed: they never meet";
      if (met[0]) { const m = met[0]; await scroll(page, o, m.at); const b = (await box(page, o))!; const before = await page.getByTestId("connected-panel").innerText(); const x = (Math.max(b.l, m.d.l) + Math.min(b.r, m.d.r)) / 2, y = (Math.max(b.t, m.d.t) + Math.min(b.b, m.d.b)) / 2;
        await page.mouse.click(x, y, { delay: 80 }); await page.waitForTimeout(100); await page.mouse.click(x, y, { delay: 80 }); await page.waitForTimeout(2500);
        if (await page.locator(D).count()) { twice = `did not act${(await page.locator(D).isDisabled()) ? " (the button is disabled)" : ""}`; await page.getByTestId("connected-cancel").click(); } else { await settle(page); twice = (await page.getByTestId("connected-panel").innerText()) === before ? "the dialog closed, nothing changed" : "acted"; await harness(request, "reset"); await open(page, size); } }
      const best = met[0] ?? seen.sort((a, b) => Math.min(b.x, 0) + Math.min(b.y, 0) - Math.min(a.x, 0) - Math.min(a.y, 0))[0];
      appendFileSync(process.env.IS_OBS!, JSON.stringify({ case: `${id} > dialog`, size, places: seen.length, share: met.length, disabledAtFirst: seen.every((s) => s.off), columns: best && Math.round(best.x), rows: best && Math.round(best.y), at100ms: twice }) + "\n");
    }
  });
