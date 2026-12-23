// Evidence only: the double press made for real at the baseline. For each case: the scroll position whose shared area is
// largest is found, then on that page Remove… (or Withdraw approval…) is pressed twice at the middle of that area.
import { addState, converted, expect, frames, note, r2, selectState, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
/** Which element scrolls the inspector's content at this size (the panel, or the page). */
const scroller = (page: Page) => page.getByTestId("inspector").evaluate((p) => (p.scrollHeight - p.clientHeight > 20 ? "panel" : "page"));
async function twice(page: Page, opener: string, danger: string, close: string, how: "mouse" | "tap", gap: number) {
  const panel = page.getByTestId("inspector");
  const kind = await scroller(page);
  const setTop = (t: number) => panel.evaluate((p, [t, k]) => { ((k === "panel" ? p : document.scrollingElement!) as HTMLElement).scrollTop = t as number; }, [t, kind] as const);
  const box = (q: string) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); const mid = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!mid && (mid === e || e.contains(mid)) }; }, q);
  let best: { at: number; l: number; t: number; r: number; b: number } | null = null, places = 0, shared = 0;
  const max = await panel.evaluate((p, k) => { const s = (k === "panel" ? p : document.scrollingElement!) as HTMLElement; return s.scrollHeight - s.clientHeight; }, kind);
  for (let at = 0; at <= max; at += 12) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await setTop(at);
    const o = await box(opener); if (!o?.hit) continue;
    places++;
    await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2);
    await expect(page.locator(danger)).toHaveCount(1); await frames(page, 3);
    const d = await box(danger);
    if (d?.hit) { const s = { at, l: Math.max(o.l, d.l), t: Math.max(o.t, d.t), r: Math.min(o.r, d.r), b: Math.min(o.b, d.b) }; if (s.r - s.l > 1 && s.b - s.t > 1) { shared++; if (!best || (s.r - s.l) * (s.b - s.t) > (best.r - best.l) * (best.b - best.t)) best = s; } }
    await page.locator(close).evaluate((e) => (e as HTMLElement).click()); await expect(page.locator(danger)).toHaveCount(0);
  }
  if (!best) return { scroller: kind, places, shared, pressed: false };
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await setTop(best.at); await frames(page);
  const x = (best.l + best.r) / 2, y = (best.t + best.b) / 2;
  const press = () => (how === "tap" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y, { delay: 80 }));
  await press(); await page.waitForTimeout(gap); await press(); await page.waitForTimeout(700);
  return { scroller: kind, places, shared, pressed: true, area: [r2(best.r - best.l), r2(best.b - best.t)] };
}
test.use({ hasTouch: true });
for (const s of (process.env.IS_SIZES ?? "320x568,360x640,844x390,1024x480").split(",")) {
  const [width, height] = s.split("x").map(Number) as [number, number];
  for (const [how, gap] of [["mouse", 100], ["tap", 1000]] as const) {
    for (const dep of [true, false])
      test(`F-5 ${s} ${how} ${gap} ${dep ? "with dependents" : "without"}`, async ({ page }, info) => {
        test.setTimeout(200_000);
        await page.setViewportSize({ width, height }); await converted(page, "real"); await addState(page, "second");
        const ids = () => page.locator('[data-testid^="state-row-"]').evaluateAll((a) => a.map((e) => e.getAttribute("data-testid")!.slice(10)));
        await selectState(page, dep ? (await ids()).find((i) => i !== "second")! : "second"); await frames(page);
        const before = await ids();
        const r = await twice(page, '[data-testid="state-remove"]', '[data-testid="state-remove-confirm"]', '[data-testid="state-remove-panel"] button:not([data-testid="state-remove-confirm"])', how, gap);
        note({ case: `Remove… for a state ${dep ? "others depend on" : "nothing depends on"}`, size: s, v: versionOf(info), how, gap, ...r, result: r.pressed ? ((await ids()).length < before.length ? "REMOVED" : "kept") : "no shared place" });
      });
    test(`withdraw ${s} ${how} ${gap}`, async ({ page }, info) => {
      test.setTimeout(200_000);
      await page.setViewportSize({ width, height });
      await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
      await page.addInitScript(() => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
      await page.goto("/"); await openSample(page);
      await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      await showInspector(page); await page.getByTestId("tab-publish").click();
      const r = await twice(page, '[data-testid="withdraw"]', '[data-testid="withdraw-confirm-button"]', '[data-testid="withdraw-confirm"] button:last-child', how, gap);
      note({ case: "Withdraw approval…", size: s, v: versionOf(info), how, gap, ...r, result: r.pressed ? ((await page.getByTestId("approval-withdrawn").count()) ? "WITHDRAWN" : "kept") : "no shared place" });
    });
  }
}
