/**
 * A6a independent review: the kept screenshots, at deviceScaleFactor 2, each from a fresh browser context opened at
 * the width it shows (never resized after the import). The first populated import in each build, through the page's
 * Import button and the browser's file chooser. A6A_BUILD names the build being served (candidate or baseline);
 * the baseline's experimental build has no warning to show, so only its default build is photographed.
 */
import { expect, test, type Page } from "@playwright/test";
import { BUILD, ITEM, OUT, importByChooser, look, projectFile, record, section, toProjects, upload } from "./zz-a6a-review-lib";

const D = Number(process.env.A6A_DEFAULT_PORT ?? 4313);
const E = Number(process.env.A6A_EXPERIMENTAL_PORT ?? 4315);
const SIZES = [[320, 640], [390, 844], [768, 1024], [1440, 900]] as const;
const file = () => upload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) }));
const open = async (browser: import("@playwright/test").Browser, w: number, h: number, url: string) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(url);
  await toProjects(page);
  return { context, page };
};
const where = async (page: Page) => { const l = await look(page); return { scrollY: l.scrollY, notice: l.notice?.box ?? null, warning: l.warning?.box ?? null, dismiss: l.warning?.dismiss?.box ?? null }; };

for (const [w, h] of SIZES) {
  test(`shot default ${w}x${h}`, async ({ browser }) => {
    const { context, page } = await open(browser, w, h, `http://localhost:${D}/`);
    await importByChooser(page, file());
    await expect(page.getByTestId("build-prompt")).toBeVisible();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/default-${BUILD}-${w}x${h}-first-populated-import.png` });
    record(`shot-default-${BUILD}-${w}`, await where(page));
    await context.close();
  });

  test(`shot experimental ${w}x${h}`, async ({ browser }) => {
    test.skip(BUILD !== "candidate", "the baseline's experimental build raises no warning");
    const { context, page } = await open(browser, w, h, `http://localhost:${E}/`);
    await importByChooser(page, file());
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/experimental-${BUILD}-${w}x${h}-first-populated-import.png` });
    record(`shot-experimental-${BUILD}-${w}`, await where(page));
    await context.close();
  });
}
