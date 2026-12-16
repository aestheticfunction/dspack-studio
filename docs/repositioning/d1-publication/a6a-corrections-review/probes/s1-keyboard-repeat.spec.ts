/**
 * A6a, S1 targeted review: the keyboard import, repeated. Written after one run of s1-accept-default.spec.ts (390 x 844,
 * the revised build) waited for a file chooser that never opened after Enter was pressed on the focused Import button.
 * This asks how often that happens, on each build, with the sequence that run used: Projects, focus Import, Enter.
 *
 * Twelve fresh contexts at each phone width; in each, two populated imports by keyboard. Recorded for each press: what
 * held focus when Enter was pressed, whether a chooser opened within 10 s, and where the disclosure was afterwards.
 *
 * With A6A_LISTEN=1 the page is given a file-chooser listener as soon as it exists, as the candidate's own keyboard test
 * does (e2e/composer-a6a-default.spec.ts, "by keyboard alone"). Playwright intercepts a chooser only while a listener
 * is registered, and registering one takes a round trip to the browser; without this, the probe registers its listener
 * in the same instant as it presses the key. The record's name then ends in "-listening".
 */
import { expect, test } from "@playwright/test";
import { BUILD, ITEM, look, projectFile, record, section, toProjects, upload } from "./zz-a6a-review-lib";

const LISTEN = process.env.A6A_LISTEN === "1";

for (const [w, h] of [[390, 844], [320, 640]] as const) {
  test(`S1-K ${w}x${h}: twelve contexts, two keyboard imports each`, async ({ browser }) => {
    test.setTimeout(600_000);
    const presses: unknown[] = [];
    for (let run = 0; run < 12; run++) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      const page = await context.newPage();
      if (LISTEN) page.on("filechooser", () => undefined);
      await page.goto("/");
      for (const nth of [1, 2]) {
        await toProjects(page);
        await page.getByTestId("import-project").focus();
        const focusAtPress = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null);
        const waiting = page.waitForEvent("filechooser", { timeout: 10_000 }).catch(() => null);
        await page.keyboard.press("Enter");
        const chooser = await waiting;
        if (!chooser) {
          presses.push({ run, nth, chooser: false, focusAtPress, focusAfter: await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null) });
          break;
        }
        await chooser.setFiles(upload("Keyboard copy", projectFile("Keyboard copy", { compositions: section([ITEM]) })));
        await expect(page.getByTestId("build-prompt")).toBeVisible();
        await page.waitForTimeout(350);
        const l = await look(page);
        presses.push({ run, nth, chooser: true, focusAtPress, ratioOnScreen: l.notice?.box?.ratio, focusAfter: l.focus?.testid ?? l.focus?.tag, focusInNotice: l.focus?.insideNotice });
      }
      await context.close();
    }
    const all = presses as Array<{ chooser: boolean; nth: number; ratioOnScreen?: number; focusInNotice?: boolean }>;
    record(`s1-keyboard-repeat-${BUILD}-${w}${LISTEN ? "-listening" : ""}`, {
      listenerRegisteredBeforeThePress: LISTEN,
      build: BUILD,
      viewport: [w, h],
      presses: all.length,
      chooserOpened: all.filter((p) => p.chooser).length,
      noChooser: all.filter((p) => !p.chooser),
      firstImportsOnScreen: all.filter((p) => p.chooser && p.nth === 1 && p.ratioOnScreen === 1).length,
      secondImportsOnScreen: all.filter((p) => p.chooser && p.nth === 2 && p.ratioOnScreen === 1).length,
      secondImports: all.filter((p) => p.chooser && p.nth === 2).length,
      focusEverInNotice: all.some((p) => p.focusInNotice),
      list: presses,
    });
  });
}
