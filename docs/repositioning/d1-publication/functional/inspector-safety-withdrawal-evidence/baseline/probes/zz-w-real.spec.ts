// Evidence only: the double press made for real on the routes zz-w-routes measured where they shared a place, at 5d15c3f.
import { expect, frames, note, r2, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, openVersionMenu, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, hasTouch: true });
const box = (page: Page, q: string) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); const m = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!m && (m === e || e.contains(m)) }; }, q);
const scroll = (page: Page, at: number) => page.getByTestId("inspector").evaluate((p, at) => { (document.activeElement as HTMLElement | null)?.blur(); const s = (p.scrollHeight - p.clientHeight > 20 ? p : document.scrollingElement!) as HTMLElement; s.scrollTop = at; return s.scrollHeight - s.clientHeight; }, at);
const id = (t: string) => `[data-testid="${t}"]`;
async function sample(page: Page, s: string) {
  const [width, height] = s.split("x").map(Number) as [number, number];
  await page.setViewportSize({ width, height });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
  await page.goto("/"); await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}
/** Press `opener`, measure where `acting` is, close; then, where they shared a place, press that place twice. */
async function twice(page: Page, how: string, gap: number, places: number[], put: (at: number) => Promise<void>, opener: string, acting: string, close: () => Promise<void>) {
  let best: { at: number; l: number; r: number; t: number; b: number } | null = null;
  for (const at of places) {
    await put(at); const o = await box(page, opener); if (!o?.hit) continue;
    await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2); await expect(page.locator(acting)).toHaveCount(1); await frames(page, 4);
    const d = (await box(page, acting))!;
    const s = { at, l: Math.max(o.l, d.l), r: Math.min(o.r, d.r), t: Math.max(o.t, d.t), b: Math.min(o.b, d.b) };
    if (s.r - s.l > 1 && s.b - s.t > 1 && (!best || s.b - s.t > best.b - best.t)) best = s;
    await close();
  }
  if (!best) return { shared: null, second: "no shared place" };
  await put(best.at); await frames(page);
  const x = (best.l + best.r) / 2, y = (best.t + best.b) / 2;
  const press = () => (how === "tap" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y, { delay: 80 }));
  await press(); await page.waitForTimeout(gap); await press(); await page.waitForTimeout(900);
  return { shared: [r2(best.r - best.l), r2(best.b - best.t)] };
}
const range = (n: number, step = 12) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step);
const last = (page: Page, c: string) => async () => { await page.locator(`${id(c)} button:last-child`).evaluate((e) => (e as HTMLElement).click()); await expect(page.locator(id(c))).toHaveCount(0); };
for (const [how, gap] of [["mouse", 100], ["tap", 1000]] as const) {
  for (const s of ["640x360", "844x390"]) test(`menu withdraw ${s} ${how}`, async ({ page }, info) => {
    test.setTimeout(100_000); await sample(page, s);
    const r = await twice(page, how, gap, [0], async () => { if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) === "open") { await page.keyboard.press("Escape"); await frames(page); } await openVersionMenu(page); await page.getByTestId("version-withdraw").scrollIntoViewIfNeeded(); }, id("version-withdraw"), id("withdraw-confirm-button"), last(page, "withdraw-confirm"));
    note({ case: "version menu: Withdraw approval of vN…", size: s, v: versionOf(info), how, gap, ...r, standing: await page.getByTestId("version-status").getAttribute("data-standing") });
  });
  for (const s of ["320x568", "844x390"]) test(`restore ${s} ${how}`, async ({ page }, info) => {
    test.setTimeout(100_000); await sample(page, s); await showInspector(page); await page.getByTestId("tab-publish").click();
    await page.getByTestId("withdraw").click(); await page.getByTestId("withdraw-confirm-button").click(); await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    const max = await scroll(page, 0);
    const r = await twice(page, how, gap, range(max), async (at) => void (await scroll(page, at)), id("restore"), id("restore-confirm-button"), last(page, "restore-confirm"));
    await page.waitForTimeout(1500);
    note({ case: "Restore approval…", size: s, v: versionOf(info), how, gap, ...r, standing: await page.getByTestId("version-status").getAttribute("data-standing") });
  });
  for (const s of ["390x844", "1440x900"]) test(`playground ${s} ${how}`, async ({ page }, info) => {
    test.setTimeout(100_000); await sample(page, s);
    await page.getByTestId("seg-playground").click(); await expect(page.getByTestId("pg-canvas")).toBeVisible();
    await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click(); await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
    await page.getByTestId("pg-mode-inspect").click(); await page.getByTestId("pg-conditions-toggle").click();
    await page.getByTestId("pg-withdraw").scrollIntoViewIfNeeded();
    const r = await twice(page, how, gap, [0], async () => void (await page.getByTestId("pg-withdraw").scrollIntoViewIfNeeded()), id("pg-withdraw"), id("pg-withdraw-confirm-button"), async () => { await page.locator(`${id("pg-withdraw-confirm")} button`).first().click(); });
    note({ case: "Playground: Withdraw approval of <name>…", size: s, v: versionOf(info), how, gap, ...r, withdrawn: await page.getByTestId("pg-withdrawn").count() });
  });
}
