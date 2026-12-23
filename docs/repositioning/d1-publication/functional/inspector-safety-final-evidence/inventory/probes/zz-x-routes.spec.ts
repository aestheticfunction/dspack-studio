// Evidence only (no suite runs it): every control that opens the approval confirmations of IS-RL-6, IS-RL-7 and IS-RL-8, pressed
// for real at every place it can stand, and where the confirmation's acting button then is. Routes:
//  tab      Restore approval… in the inspector          canvas   Restore approval… on the canvas's refusal
//  toolbar  the toolbar's one next step (primary-restore) menu   the version menu's withdrawal and restoration items
//  playground  the Playground's withdrawal, from every scroll position of its page or popover
// Each in the Sample; the menu also in a project whose composition has one version (its items stand higher).
import { expect, frames, newProject, note, r2, start, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, openVersionMenu, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
const SIZES = (process.env.IS_SIZES ?? "320x568,360x640,375x548,390x664,390x844,640x360,768x1024,844x390,880x450,1024x480,1024x768,1280x480,1440x900").split(",");
type B = { l: number; t: number; r: number; b: number; hit: boolean };
const q = (t: string) => `[data-testid="${t}"]`;
const box = (page: Page, s: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; const m = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!m && (m === e || e.contains(m)) }; }, s);
const dx = (o: B, d: B) => r2(Math.max(d.l - o.r, o.l - d.r));
const dy = (o: B, d: B) => r2(Math.max(d.t - o.b, o.t - d.b));
const round = (b: B) => [b.l, b.r, b.t, b.b].map(Math.round);
type Seen = { at: number; o: B; d: B };
/** apart: the larger of the sideways and the vertical distance; negative where the two share a place. */
const said = (a: Seen[]) => { const by = a.map((x) => ({ at: x.at, dx: dx(x.o, x.d), dy: dy(x.o, x.d), o: round(x.o), d: round(x.d) })).sort((x, y) => Math.max(x.dx, x.dy) - Math.max(y.dx, y.dy)); return { places: a.length, share: by.filter((x) => x.dx < 0 && x.dy < 0).length, dx: [Math.min(...by.map((x) => x.dx)), Math.max(...by.map((x) => x.dx))], closest: by[0] ?? null }; };
const scroller = (page: Page, s: string, at: number) => page.evaluate(([s, at]) => { (document.activeElement as HTMLElement | null)?.blur(); let e: HTMLElement | null = document.querySelector(s as string); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement; const x = e ?? (document.scrollingElement as HTMLElement); x.scrollTop = at as number; return x.scrollHeight - x.clientHeight; }, [s, at] as const);
async function press(page: Page, opener: string, confirm: string, acting: string, close: string, at: number, out: Seen[]) {
  const o = await box(page, opener); if (!o?.hit) return;
  await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2);
  await expect(page.locator(confirm)).toHaveCount(1); await frames(page, 8);
  const d = await box(page, acting); if (d) out.push({ at, o, d });
  await page.locator(`${confirm} button:${close}-child`).evaluate((e) => (e as HTMLElement).click()); await expect(page.locator(confirm)).toHaveCount(0);
}
async function every(page: Page, opener: string, confirm: string, acting: string, close = "last", prepare?: () => Promise<void>) {
  const out: Seen[] = []; await prepare?.(); const max = await scroller(page, opener, 0);
  for (let at = 0; at <= Math.min(max, 2400); at += 12) { await prepare?.(); await scroller(page, opener, at); await press(page, opener, confirm, acting, close, at, out); }
  return said(out);
}
const closePg = async (page: Page) => { const c = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true }); if (await c.isVisible()) { await c.click(); await frames(page); } };
const closeSheet = async (page: Page) => { if ((await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow" && (await page.getByTestId("composition-library").getAttribute("data-inspector")) === "open") { await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await frames(page); } };
async function menu(page: Page, item: string, confirm: string, acting: string) {
  const out: Seen[] = [];
  for (const at of [0, 60, 120, 200]) {
    await closeSheet(page); await page.evaluate((y) => scrollTo(0, y), at);
    if (!(await page.getByTestId("version-select").isVisible())) continue;
    await openVersionMenu(page); await frames(page, 1);
    if (!(await box(page, q(item)))?.hit) await page.getByTestId(item).scrollIntoViewIfNeeded();
    await press(page, q(item), confirm, acting, "last", at, out);
    if (await page.getByTestId("version-menu").count()) await page.keyboard.press("Escape");
  }
  return said(out);
}
const W = [q("withdraw-confirm"), q("withdraw-confirm-button")] as const, R = [q("restore-confirm"), q("restore-confirm-button")] as const;
const size = (s: string) => { const [width, height] = s.split("x").map(Number) as [number, number]; return { width, height }; };
async function sample(page: Page, s: string) {
  await page.setViewportSize(size(s));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
  await page.goto("/"); await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}
const FINAL = { id: "notification-settings", version: 1, status: "approved", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
async function project(page: Page, s: string) {
  await page.setViewportSize(size(s)); await start(page);
  const id = await newProject(page, `IS-RL-6 ${s}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload(); await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click(); await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await showInspector(page); await page.getByTestId("tab-checks").click(); await page.getByTestId("approve-protocol").click(); await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
}
for (const s of SIZES) {
  test(`approval ${s}`, async ({ page }, info) => {
    test.setTimeout(400_000); const v = versionOf(info); await sample(page, s);
    note({ size: s, v, route: "menu", what: "withdraw", ...(await menu(page, "version-withdraw", ...W)) });
    await showInspector(page); await page.getByTestId("tab-publish").click();
    await page.getByTestId("withdraw").click(); await page.getByTestId("withdraw-confirm-button").click(); await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    note({ size: s, v, route: "tab", what: "restore", ...(await every(page, q("restore"), ...R)) });
    note({ size: s, v, route: "menu", what: "restore", ...(await menu(page, "version-restore", ...R)) });
    note({ size: s, v, route: "canvas", what: "restore", ...(await every(page, q("refusal-restore"), ...R, "last", () => closeSheet(page))) });
    note({ size: s, v, route: "toolbar", what: "restore", ...(await every(page, q("primary-restore"), ...R, "last", () => closeSheet(page))) });
  });
  test(`project ${s}`, async ({ page }, info) => {
    test.setTimeout(200_000); const v = versionOf(info); await project(page, s);
    note({ size: s, v, route: "menu in a project", what: "withdraw", ...(await menu(page, "version-withdraw", ...W)) });
    await showInspector(page); await page.getByTestId("withdraw").click(); await page.getByTestId("withdraw-confirm-button").click(); await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    note({ size: s, v, route: "menu in a project", what: "restore", ...(await menu(page, "version-restore", ...R)) });
  });
  test(`playground ${s}`, async ({ page }, info) => {
    test.setTimeout(200_000); await sample(page, s);
    await page.getByTestId("seg-playground").click(); await expect(page.getByTestId("pg-canvas")).toBeVisible();
    await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click(); await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
    await page.getByTestId("pg-mode-inspect").click(); await closePg(page); await page.getByTestId("pg-conditions-toggle").click(); await frames(page, 4); await page.getByTestId("pg-withdraw").scrollIntoViewIfNeeded();
    note({ size: s, v: versionOf(info), route: "playground", what: "withdraw", ...(await every(page, q("pg-withdraw"), q("pg-withdraw-confirm"), q("pg-withdraw-confirm-button"), "first")) });
  });
}
