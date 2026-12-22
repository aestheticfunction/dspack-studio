// The increment's baseline probe (evidence only; not part of any suite). Parts:
//  G  F-5 as geometry: Remove… for a state, pressed once at every place it can stand in the inspector's room (every
//     IS_STEP px of panel scroll), for a state nothing depends on and one other declarations depend on; the removing
//     button's box against the pressed one, once the panel has settled.
//  O  The inspector's other confirmations, the same way: a data field's Remove, Withdraw approval…
//  A  IR-RL-5's alternative: with a scroll-padding-top injected, what Shift+Tab onto the active tab and a section reached
//     from elsewhere then do.
import { addState, converted, expect, frames, note, r2, selectState, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
const STEP = Number(process.env.IS_STEP ?? 6);
const SIZES = (process.env.IS_SIZES ?? "320x568,640x360,844x390,880x450,375x548,360x640,390x664,375x667,390x844,768x1024,1024x480,1024x768,1440x900").split(",");
const part = (p: string) => !process.env.IS_PART || process.env.IS_PART.split(",").includes(p);
type B = { l: number; t: number; r: number; b: number };
const read = (page: Page, opener: string, danger: string) =>
  page.getByTestId("inspector").evaluate((p, { opener, danger }) => {
    const tabs = p.querySelector(".cl-tabs")!.getBoundingClientRect();
    const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0 && !x.querySelector(danger));
    const lo = Math.max(tabs.bottom, p.getBoundingClientRect().top), hi = bar ? bar.getBoundingClientRect().top : p.getBoundingClientRect().bottom;
    const box = (q: string) => { const e = p.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: Math.max(r.top, lo), r: r.right, b: Math.min(r.bottom, hi) }; };
    return { opener: box(opener), danger: box(danger), text: p.querySelector(danger)?.textContent ?? null, top: p.scrollTop, max: p.scrollHeight - p.clientHeight, lo, hi };
  }, { opener, danger });
const share = (a: B, b: B) => { const l = Math.max(a.l, b.l), r = Math.min(a.r, b.r), t = Math.max(a.t, b.t), m = Math.min(a.b, b.b); return r - l > 1 && m - t > 1 ? { l, t, r, b: m } : null; };
async function sweep(page: Page, opener: string, danger: string, close: string) {
  const panel = page.getByTestId("inspector");
  const settle = () => frames(page, 3);
  const y0 = await panel.evaluate((p, q) => { p.scrollTop = 0; return p.querySelector(q)!.getBoundingClientRect().top; }, opener);
  const { lo, hi, max } = await read(page, opener, danger);
  const rows: { at: number; pressed: B; danger: B | null; shares: B | null; dx: number | null; moved: number }[] = [];
  for (let at = Math.max(0, Math.ceil(y0 - hi + 6)); at <= Math.min(max, y0 - lo + 38); at += STEP) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await panel.evaluate((p, t) => void (p.scrollTop = t), at);
    const o = (await read(page, opener, danger)).opener!;
    if (o.b - o.t < 2) continue;
    await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2);
    await expect(page.locator(danger)).toBeVisible();
    await settle();
    const a = await read(page, opener, danger);
    const d = a.danger && a.danger.b - a.danger.t > 1 ? a.danger : null;
    rows.push({ at, pressed: o, danger: d, shares: d ? share(o, d) : null, dx: a.danger ? r2(Math.max(a.danger.l - o.r, o.l - a.danger.r)) : null, moved: r2(a.top - at) });
    await page.locator(close).evaluate((e) => (e as HTMLElement).click());
    await expect(page.locator(danger)).toHaveCount(0);
  }
  return { text: null as string | null, places: rows.length, shared: rows.filter((r) => r.shares).length, widest: rows.reduce((w, r) => Math.max(w, r.shares ? r2(r.shares.r - r.shares.l) : 0), 0), dx: [...new Set(rows.map((r) => r.dx))], first: rows.find((r) => r.shares) ?? null, at: rows.filter((r) => r.shares).map((r) => r.at) };
}
for (const s of SIZES) {
  const [width, height] = s.split("x").map(Number) as [number, number];
  test(`G/O ${s}`, async ({ page }, info) => {
    test.skip(!part("G"));
    test.setTimeout(400_000);
    await page.setViewportSize({ width, height });
    await converted(page, `G ${s}`);
    await addState(page, "second");
    const ids = await page.locator('[data-testid^="state-row-"]').evaluateAll((a) => a.map((e) => e.getAttribute("data-testid")!.slice(10)));
    const out: Record<string, unknown> = {};
    for (const id of ids) {
      await selectState(page, id); await frames(page);
      out[id] = await sweep(page, '[data-testid="state-remove"]', '[data-testid="state-remove-confirm"]', '[data-testid="state-remove-panel"] button:not([data-testid="state-remove-confirm"])');
    }
    const add = page.getByTestId("add-data-field"); await add.click();
    await page.getByTestId("new-field-name").fill("Caption"); await page.getByTestId("new-field-example").fill("A caption"); await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-caption")).toBeVisible();
    out["data field Caption"] = await sweep(page, '[data-testid="data-field-caption-remove"]', '[data-testid="data-field-caption-remove-confirm"]', '[data-testid="data-field-caption-keep"]');
    note({ p: "G", size: s, v: versionOf(info), out });
  });
  test(`W ${s}`, async ({ page }, info) => {
    test.skip(!part("W"));
    test.setTimeout(400_000);
    await page.setViewportSize({ width, height });
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
    await page.addInitScript(() => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
    await page.goto("/"); await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await showInspector(page); await page.getByTestId("tab-publish").click();
    note({ p: "W", size: s, v: versionOf(info), out: { "Withdraw approval…": await sweep(page, '[data-testid="withdraw"]', '[data-testid="withdraw-confirm-button"]', '[data-testid="withdraw-confirm"] button:last-child') } });
  });
}
for (const s of ["390x844", "844x390"])
  test(`A ${s}: scroll-padding-top injected`, async ({ page }, info) => {
    test.skip(!part("A"));
    test.setTimeout(200_000);
    const [width, height] = s.split("x").map(Number) as [number, number];
    await page.setViewportSize({ width, height });
    await converted(page, `A ${s}`);
    const panel = page.getByTestId("inspector");
    for (const pad of ["", "52px"]) {
      await panel.evaluate((p, v) => void (p.style.scrollPaddingTop = v), pad);
      const tab: number[] = [];
      for (const at of [300, 700]) {
        await panel.evaluate((p, t) => void (p.scrollTop = t), at);
        // From the first control of the tab panel, without scrolling, back to the active tab.
        await page.getByTestId("tabpanel-design").evaluate((e) => (e.querySelector("button, input, select, textarea, summary") as HTMLElement).focus({ preventScroll: true }));
        await frames(page); await panel.evaluate((p, t) => void (p.scrollTop = t), at);
        await page.keyboard.press("Shift+Tab"); await frames(page);
        expect(await page.evaluate(() => document.activeElement!.getAttribute("role"))).toBe("tab");
        tab.push(r2((await panel.evaluate((p) => p.scrollTop)) - at));
      }
      const section = await panel.evaluate((p) => { p.querySelector("#cl-states-section")!.scrollIntoView({ block: "start" }); return p.querySelector("#cl-states-section")!.getBoundingClientRect().top - p.querySelector(".cl-tabs")!.getBoundingClientRect().bottom; });
      note({ p: "A", size: s, v: versionOf(info), pad: pad || "none", tabFocusMovesPanelBy: tab, statesSectionBelowTabsBy: r2(section) });
    }
  });
