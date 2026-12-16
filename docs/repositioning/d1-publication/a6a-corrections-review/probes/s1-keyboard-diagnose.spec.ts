/**
 * A6a, S1 targeted review: why a keyboard press on Import sometimes opens no chooser in this harness.
 *
 * s1-keyboard-repeat.spec.ts found that Enter on the focused Import button opened no file chooser in roughly a third of
 * presses on BOTH builds. This separates the page from the harness. The page is instrumented before it loads to record, for
 * each press: the key events that reached the document, the click the button received, whether the page then called
 * click() on the hidden file input, and whether the browser considered the user to be active at that moment (a chooser
 * opened from script needs that). Four ways of pressing are compared, ten fresh contexts each, at 390 x 844.
 */
import { expect, test } from "@playwright/test";
import { BUILD, record, toProjects } from "./zz-a6a-review-lib";

const WAYS = ["enter-at-once", "enter-after-500ms", "space-at-once", "tab-to-it-then-enter"] as const;

test("S1-KD 390x844: what happens inside the page when the chooser does not open", async ({ browser }) => {
  test.setTimeout(900_000);
  const rows: Array<Record<string, unknown>> = [];
  for (const way of WAYS) {
    for (let run = 0; run < 10; run++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        const w = window as unknown as { __kd: Array<Record<string, unknown>> };
        w.__kd = [];
        const ua = () => (navigator as unknown as { userActivation?: { isActive: boolean; hasBeenActive: boolean } }).userActivation;
        for (const type of ["keydown", "keyup", "click"]) {
          document.addEventListener(
            type,
            (e) => {
              const t = e.target as HTMLElement | null;
              w.__kd.push({ type, key: (e as KeyboardEvent).key, trusted: e.isTrusted, target: t?.getAttribute?.("data-testid") ?? t?.tagName, active: ua()?.isActive, t: Math.round(performance.now()) });
            },
            true,
          );
        }
        const click = HTMLInputElement.prototype.click;
        HTMLInputElement.prototype.click = function (this: HTMLInputElement) {
          w.__kd.push({ type: "input.click()", target: this.getAttribute("data-testid"), active: ua()?.isActive, t: Math.round(performance.now()) });
          return click.call(this);
        };
      });
      const page = await context.newPage();
      await page.goto("/");
      await toProjects(page);
      const button = page.getByTestId("import-project");
      if (way === "tab-to-it-then-enter") {
        await page.getByTestId("nav-projects").focus();
        for (let i = 0; i < 80; i++) {
          if (await button.evaluate((el) => el === document.activeElement)) break;
          await page.keyboard.press("Tab");
        }
      } else {
        await button.focus();
      }
      await expect(button).toBeFocused();
      if (way === "enter-after-500ms") await page.waitForTimeout(500);
      await page.evaluate(() => ((window as unknown as { __kd: unknown[] }).__kd.length = 0));
      const waiting = page.waitForEvent("filechooser", { timeout: 8_000 }).catch(() => null);
      await page.keyboard.press(way === "space-at-once" ? "Space" : "Enter");
      const chooser = await waiting;
      const events = await page.evaluate(() => (window as unknown as { __kd: Array<Record<string, unknown>> }).__kd);
      rows.push({
        way,
        run,
        chooser: !!chooser,
        keydown: events.some((e) => e.type === "keydown"),
        buttonClicked: events.some((e) => e.type === "click" && e.target === "import-project"),
        pageCalledInputClick: events.some((e) => e.type === "input.click()"),
        userActiveAtInputClick: events.find((e) => e.type === "input.click()")?.active ?? null,
        events,
      });
      await context.close();
    }
  }
  const tally = Object.fromEntries(
    WAYS.map((way) => {
      const r = rows.filter((x) => x.way === way);
      const miss = r.filter((x) => !x.chooser);
      return [
        way,
        {
          presses: r.length,
          chooserOpened: r.filter((x) => x.chooser).length,
          pageCalledInputClickEveryTime: r.every((x) => x.pageCalledInputClick),
          userActiveEveryTime: r.every((x) => x.userActiveAtInputClick === true),
          whenNoChooser: { count: miss.length, pageCalledInputClick: miss.filter((x) => x.pageCalledInputClick).length, userActive: miss.filter((x) => x.userActiveAtInputClick === true).length },
        },
      ];
    }),
  );
  record(`s1-keyboard-diagnose-${BUILD}`, { build: BUILD, viewport: [390, 844], tally, rows });
});
