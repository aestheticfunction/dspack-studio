/** CSA-1's closure: the automatic reviewer's six comments on #203, tried on a local build. Records; asserts nothing. */
import { appendFileSync } from "node:fs";
import { test } from "./a2ui-version";
import { CONTROLS, frames, standing } from "./confirmations";
import type { Page } from "@playwright/test";
const note = (o: object) => appendFileSync(process.env.PM_OUT!, `${JSON.stringify({ build: process.env.ART, ...o })}\n`);
const at = (page: Page) => page.evaluate(() => { const e = document.activeElement!; return e === document.body ? "body" : (e.getAttribute("data-testid") ?? `${e.tagName} ${(e.textContent ?? "").trim().slice(0, 40)}`); });
const C = (n: string) => CONTROLS[n]!;

for (const gap of [0, 50, 150, 400]) test(`1 restore again while restoring, ${gap} ms`, async ({ page }) => {
  const c = C("Restore approval…"); await c.ready(page, "1440x900");
  const slow = Number(process.env.PM_SLOW ?? 1); if (slow > 1) await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: slow });
  const r = await page.evaluate(async ([open, act, ms]) => {
    const w = (n: number) => new Promise((f) => setTimeout(f, n)); const q = (s: string) => document.querySelector<HTMLElement>(s);
    const said: string[] = []; const seen = new MutationObserver(() => { for (const e of document.querySelectorAll('[role=status],[role=alert],[aria-live]')) { const t = e.textContent!.trim(); if (/estor|tab/.test(t) && !said.includes(t)) said.push(t); } }); seen.observe(document.body, { subtree: true, childList: true, characterData: true });
    const canvas = '[data-testid="refusal-restore"]'; q(canvas)!.click(); await w(100); const t = performance.now(); q(act as string)!.click(); await w(ms as number);
    const there = !!q(canvas); q(canvas)?.click(); await w(16); const second = !!q(act as string); q(act as string)?.click();
    const until = performance.now() + 6000; while (performance.now() < until && q(canvas)) await w(5); const took = performance.now() - t; await w(1500);
    return { canvasControlStillThere: there, secondQuestionOpenedAndConfirmed: second, untilRestored: Math.round(took), said };
  }, [c.opener, c.acting, gap] as const);
  note({ comment: 1, slow, gap, ...r, standing: await standing(page) });
});
for (const size of ["390x844", "1440x900"]) for (const n of ["Restore approval…", "Remove step…"]) test(`2 Escape after a press on the words ${size} ${n}`, async ({ page }) => {
  const c = C(n); await c.ready(page, size); await page.locator(c.opener).click(); await frames(page, 4);
  const p = await page.locator(c.acting).evaluate((e) => { const r = e.parentElement!.querySelector("p")!.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; });
  await page.mouse.click(p[0]!, p[1]!); const focus = await at(page); await page.keyboard.press("Escape"); await frames(page, 6);
  note({ comment: 2, size, control: n, focusAfterTheWords: focus, questionAfterEscape: await page.locator(c.acting).count(), openerShown: await page.locator(c.opener).isVisible(), focusAfterEscape: await at(page) });
});
for (const n of ["Remove step…", "Remove this screen…", "A data field's Remove"]) test(`3-5 focus after a refused removal ${n}`, async ({ page }) => {
  const c = C(n); await c.ready(page, "1440x900"); const before = JSON.stringify(await c.items(page));
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await page.locator(c.opener).focus(); await page.keyboard.press("Enter"); await frames(page, 4); await page.locator(c.acting).focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(800);
  note({ comment: "3-5", control: n, unchangedInStorage: before === JSON.stringify(await c.items(page)), focus: await at(page), answer: await page.getByTestId("confirm-answer").or(page.getByTestId("data-fields-said")).allTextContents(), questionStillOpen: await page.locator(c.acting).count() });
});
test("6 an empty list item", async ({ page }) => {
  const c = C("A data field's Remove"); await c.ready(page, "1440x900");
  note({ comment: 6, items: await page.locator(".cl-df__list > li").evaluateAll((l) => l.map((e) => [e.textContent!.trim().length, Math.round(e.getBoundingClientRect().height)])) });
});
