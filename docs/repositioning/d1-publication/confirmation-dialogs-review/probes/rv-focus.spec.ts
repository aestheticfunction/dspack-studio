/**
 * Independent acceptance review of CSA-2: three observations of the first run, looked at again on the candidate and on main (RV_BUILD), to tell what is
 * new from what is inherited. F1: three Enters on a project menu's "Remove…" leave the focus on the page body. F2: in the Checks tab, with the control
 * brought under the panel's top, Escape leaves it 11 to 26 px from where it stood. F3: after "Remove project" at 844 x 390 the page is 204 px from where it was.
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { DIALOGS } from "./confirm-dialogs";
const OUT = process.env.RV_OUT ?? "/tmp/rv-focus.jsonl";
const BUILD = process.env.RV_BUILD ?? "candidate";
const note = (o: Record<string, unknown>) => appendFileSync(OUT, JSON.stringify({ build: BUILD, ...o }) + "\n");
const frames = (page: any, n = 3) => page.evaluate((k: number) => new Promise<void>((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
const focus = (page: any) => page.evaluate(() => { const e = document.activeElement!; return e.getAttribute("data-testid") ?? e.tagName; });
test.use({ contextOptions: { reducedMotion: "no-preference" } });

test("F1 keys repeated on a project menu's Remove…", async ({ page }) => {
  const d = DIALOGS["Remove…, a project's menu"]!;
  await d.ready(page, "390x844");
  const out: Record<string, unknown> = {};
  for (const [label, n, gap] of [["Enter x2", 2, 0], ["Enter x3 at once", 3, 0], ["Enter x3, 60 ms apart", 3, 60], ["Enter x4, 150 ms apart", 4, 150]] as const) {
    await d.show!(page);
    await page.locator(d.opener).first().focus();
    if (gap) for (let i = 0; i < n; i++) { await page.keyboard.press("Enter"); await page.waitForTimeout(gap); }
    else await Promise.all(Array.from({ length: n }, () => page.keyboard.press("Enter")));
    await page.waitForTimeout(700);
    out[label] = { focus: await focus(page), dialog: await page.locator(d.dialog).count(), menuOpen: await page.locator('[role="menu"]').count(), projects: await page.evaluate(() => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").length) };
    if (await page.locator(d.dialog).count()) await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await frames(page, 3);
  }
  note({ p: "F1", out });
});

for (const size of ["320x568", "844x390"])
  test(`F2 Escape and the safe choice, the Checks tab ${size}`, async ({ page }) => {
    const d = DIALOGS["Approve, the Checks tab"]!;
    await d.ready(page, size);
    const out: Record<string, unknown> = {};
    for (const by of ["Escape", "the safe choice, clicked", "Escape again"]) {
      // The control brought to a tenth of the way down what scrolls it: under the panel's own top.
      const before = await page.evaluate((s) => {
        (document.activeElement as HTMLElement | null)?.blur();
        const e = document.querySelector(s)!;
        let p = e.parentElement;
        while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
        const b = p!.getBoundingClientRect();
        p!.scrollTop += e.getBoundingClientRect().top - (Math.max(0, b.top) + 0.1 * (Math.min(innerHeight, b.bottom) - Math.max(0, b.top) - e.getBoundingClientRect().height));
        const r = e.getBoundingClientRect();
        const covered = [r.top + 1, r.top + r.height / 2, r.bottom - 1].map((y) => !document.elementFromPoint((r.left + r.right) / 2, y)?.closest(s));
        const over = document.elementFromPoint((r.left + r.right) / 2, r.top + 1);
        return { top: Math.round(r.top), covered, by: over && !over.closest(s) ? `${over.tagName}.${(over.getAttribute("class") ?? "").split(" ")[0]} (${getComputedStyle(over.closest("[class]")!).position})` : null };
      }, d.opener);
      await frames(page, 2);
      await page.locator(d.opener).evaluate((e) => (e as HTMLElement).click());
      await expect(page.locator(d.acting)).toBeVisible();
      if (by.startsWith("Escape")) await page.keyboard.press("Escape");
      else await page.locator(d.safe).click();
      await expect(page.locator(d.dialog)).toHaveCount(0);
      await page.waitForTimeout(300);
      const after = await page.evaluate((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().top), d.opener);
      out[by] = { before, after, moved: after - before.top, focus: await focus(page), focusVisible: await page.evaluate(() => document.activeElement?.matches(":focus-visible") ?? false) };
    }
    note({ p: "F2", size, out });
  });

test("F3 after Remove project at 844x390", async ({ page }) => {
  test.use({});
  const d = DIALOGS["Remove…, a project's menu"]!;
  await d.ready(page, "844x390");
  await d.show!(page);
  const m = () => page.evaluate(() => ({ scrollY: Math.round(scrollY), pageHeight: document.documentElement.scrollHeight, innerHeight }));
  await page.locator(d.opener).first().click();
  await expect(page.locator(d.acting)).toBeVisible();
  const before = await m();
  await page.locator(d.acting).click();
  await expect(page.locator(d.dialog)).toHaveCount(0);
  await page.waitForTimeout(500);
  const after = await m();
  note({ p: "F3", before, after, most: after.pageHeight - after.innerHeight, over: await page.evaluate(() => document.querySelector('[data-testid="confirm-answer-over"]')?.textContent ?? null), focus: await focus(page) });
});
