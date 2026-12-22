// Evidence only (no suite runs it): where each control that opens an approval confirmation stands when pressed, and where the
// confirmation's acting button then is, at 5d15c3f, before the IS-RL-1 correction. Routes:
//  tab      the Publish tab's own Withdraw approval… (and, once withdrawn, Restore approval…), at every place it can stand
//  menu     the version menu's "Withdraw approval of vN…" (and "Restore approval of vN…"), from several inspector positions
//  playground  the Playground's "Withdraw approval of <name>…", at every place it can stand in its popover
import { expect, frames, note, r2, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, openVersionMenu, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
const SIZES = (process.env.IS_SIZES ?? "320x568,360x640,375x548,390x664,390x844,640x360,768x1024,844x390,880x450,1024x480,1024x768,1280x480,1440x900").split(",");
type B = { l: number; t: number; r: number; b: number; hit: boolean };
const box = (page: Page, q: string) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); const m = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!m && (m === e || e.contains(m)) }; }, q);
const dx = (o: B, d: B) => r2(Math.max(d.l - o.r, o.l - d.r));
const rows = (o: B, d: B) => r2(Math.min(o.b, d.b) - Math.max(o.t, d.t));
const said = (a: { at: number; o: B; d: B }[]) => ({ places: a.length, dx: [...new Set(a.map((x) => dx(x.o, x.d)))], shared: a.filter((x) => dx(x.o, x.d) < -1 && rows(x.o, x.d) > 1 && x.d.hit).length, best: a.filter((x) => dx(x.o, x.d) < -1).sort((x, y) => rows(y.o, y.d) - rows(x.o, x.d)).slice(0, 1).map((x) => ({ at: x.at, o: x.o, d: x.d, rows: rows(x.o, x.d) })) });
const scroll = (page: Page, at: number) => page.getByTestId("inspector").evaluate((p, at) => { (document.activeElement as HTMLElement | null)?.blur(); const s = (p.scrollHeight - p.clientHeight > 20 ? p : document.scrollingElement!) as HTMLElement; s.scrollTop = at; return s.scrollHeight - s.clientHeight; }, at);
async function sample(page: Page, s: string) {
  const [width, height] = s.split("x").map(Number) as [number, number];
  await page.setViewportSize({ width, height });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
  await page.goto("/"); await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}
const close = (page: Page, confirm: string) => page.locator(`${confirm} button:last-child`).evaluate((e) => (e as HTMLElement).click());
async function tab(page: Page, opener: string, confirm: string, acting: string) {
  const out: { at: number; o: B; d: B }[] = [];
  const max = await scroll(page, 0);
  for (let at = 0; at <= max; at += 12) {
    await scroll(page, at);
    const o = await box(page, opener); if (!o?.hit) continue;
    await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2);
    await expect(page.locator(confirm)).toHaveCount(1); await frames(page, 3);
    out.push({ at, o, d: (await box(page, acting))! });
    await close(page, confirm); await expect(page.locator(confirm)).toHaveCount(0);
  }
  return said(out);
}
async function menu(page: Page, item: string, confirm: string, acting: string) {
  const out: { at: number; o: B; d: B }[] = [];
  for (const shown of [true, false]) for (const at of [0, 200, 400, 800]) {
    if (shown) { await showInspector(page); await page.getByTestId("tab-publish").click(); await scroll(page, at); }
    else if (at) continue;
    else if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) === "open") { const c = page.getByTestId("toggle-inspector"); if (await c.isVisible()) await c.click({ timeout: 3000 }).catch(() => page.keyboard.press("Escape")); }
    if (!(await page.getByTestId("version-select").isVisible())) continue;
    const ok = await openVersionMenu(page).then(() => true).catch(() => false);
    if (!ok) { await page.keyboard.press("Escape"); continue; }
    await page.getByTestId(item).scrollIntoViewIfNeeded();
    const o = (await box(page, `[data-testid="${item}"]`))!;
    await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2);
    await expect(page.locator(confirm)).toHaveCount(1); await frames(page, 4);
    out.push({ at: shown ? at : -1, o, d: (await box(page, acting))! });
    await close(page, confirm); await expect(page.locator(confirm)).toHaveCount(0);
  }
  return said(out);
}
for (const s of SIZES) {
  test(`routes ${s}`, async ({ page }, info) => {
    test.setTimeout(400_000);
    await sample(page, s);
    const W = ['[data-testid="withdraw-confirm"]', '[data-testid="withdraw-confirm-button"]'] as const, R = ['[data-testid="restore-confirm"]', '[data-testid="restore-confirm-button"]'] as const;
    note({ size: s, v: versionOf(info), route: "menu", what: "withdraw", ...(await menu(page, "version-withdraw", ...W)) });
    await showInspector(page); await page.getByTestId("tab-publish").click();
    note({ size: s, v: versionOf(info), route: "tab", what: "withdraw", ...(await tab(page, '[data-testid="withdraw"]', ...W)) });
    await page.getByTestId("withdraw").click(); await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    note({ size: s, v: versionOf(info), route: "tab", what: "restore", ...(await tab(page, '[data-testid="restore"]', ...R)) });
    note({ size: s, v: versionOf(info), route: "menu", what: "restore", ...(await menu(page, "version-restore", ...R)) });
  });
}
