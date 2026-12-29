/**
 * Review probe (A7 independent review, RO-2): what "Ask again" says and is, with times, from an Enter press; and when animation frames come.
 * Its set-up is the v6d spec's own (openTheSample, agents), copied. It asserts nothing about the application: it measures. Scratch only.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openSample } from "./workspace";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
async function openTheSample(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}
test("RV RO-2 probe: the checking state, timed", async ({ page }, info) => {
  await openTheSample(page);
  await page.getByTestId("seg-agents").click();
  await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible({ timeout: 20_000 });
  const ask = page.getByTestId("agents-toolbar").getByTestId("discovery-refresh");
  await expect(ask).toHaveText("Ask again");
  await ask.focus();
  await page.evaluate(() => {
    const w = window as unknown as { rv: { log: Array<[number, string]>; key: number | null; frames: number[] } };
    w.rv = { log: [], key: null, frames: [] };
    const b = document.querySelector<HTMLButtonElement>('[data-testid="agents-toolbar"] [data-testid="discovery-refresh"]')!;
    const says = () => `${b.textContent}${b.getAttribute("aria-disabled") === "true" ? " (unavailable)" : ""}${b.disabled ? " (disabled)" : ""}`;
    w.rv.log.push([performance.now(), says()]);
    new MutationObserver(() => w.rv.log.push([performance.now(), says()])).observe(b, { attributes: true, characterData: true, childList: true, subtree: true });
    document.addEventListener("keydown", () => (w.rv.key ??= performance.now()), true);
    const tick = (t: number) => { w.rv.frames.push(performance.now()); if (w.rv.frames.length < 400) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => { const w = window as unknown as { rv: { log: unknown[]; key: number | null; frames: number[] } }; w.rv.key = null; w.rv.log.length = 0; });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => (window as unknown as { rv: { log: Array<[number, string]>; key: number | null; frames: number[] } }).rv);
    const k = r.key ?? 0;
    const on = r.log.find(([, s]) => s.startsWith("Checking"));
    const off = on && r.log.find(([t, s]) => t > on[0] && s.startsWith("Ask again"));
    const during = on && off ? r.frames.filter((t) => t >= on[0] && t < off[0]).length : null;
    console.log(`RV RO-2 probe ${info.project.name} press ${i + 1}: ${JSON.stringify(r.log.map(([t, s]) => [Math.round((t - k) * 10) / 10, s]))} checking lasted ${on && off ? Math.round((off[0] - on[0]) * 10) / 10 : "?"} ms; animation frames inside it: ${during}`);
  }
});
