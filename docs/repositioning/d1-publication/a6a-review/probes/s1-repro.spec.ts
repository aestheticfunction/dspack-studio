/**
 * A6a independent review, finding S1: at a phone's width, in the default build, a populated file imported while the
 * disclosure for a same-named import is still the page's notice leaves the disclosure above the screen.
 *
 * Recorded, not asserted, so the probe runs on any build; `wouldPass` is what the candidate's own phone assertion
 * (`toBeInViewport({ ratio: 1 })`) would say. Screenshots at deviceScaleFactor 2 go to A6A_OUT.
 */
import { expect, test, type Page } from "@playwright/test";
import { BUILD, ITEM, OUT, importByChooser, look, projectFile, record, section, toProjects, upload } from "./zz-a6a-review-lib";

const settle = (page: Page) => page.waitForTimeout(350);
const imported = async (page: Page, name: string) => {
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
  await settle(page);
};
/** Count what changes inside the notice's live region from now on (text, nodes), so "said again" can be read off the DOM. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { rvMutations: number; rvObserver?: MutationObserver };
    w.rvObserver?.disconnect();
    w.rvMutations = 0;
    const el = document.querySelector('[data-testid="notice"]');
    if (!el) return false;
    w.rvObserver = new MutationObserver((records) => (w.rvMutations += records.length));
    w.rvObserver.observe(el.parentElement!, { childList: true, subtree: true, characterData: true });
    return true;
  });
const mutations = (page: Page) => page.evaluate(() => (window as unknown as { rvMutations: number }).rvMutations);

for (const [w, h] of [[320, 640], [390, 844]] as const) {
  test(`S1 ${w}x${h}: a second populated import under the same project name`, async ({ browser }) => {
    test.setTimeout(120_000);
    const out: Record<string, unknown> = { build: BUILD, viewport: [w, h] };
    const fresh = async () => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto("/");
      await toProjects(page);
      return { context, page };
    };
    const step = async (page: Page, label: string, body: Record<string, unknown>) => {
      await watch(page);
      const at = await importByChooser(page, upload(label, body));
      await imported(page, body.name as string);
      const l = await look(page);
      return { clickedAt: at.scrollY, scrollY: l.scrollY, text: l.notice?.text?.slice(0, 90), box: l.notice?.box, wouldPass: l.notice?.box?.ratio === 1, liveRegionMutations: await mutations(page), focus: l.focus?.testid ?? l.focus?.tag };
    };
    const back = async (page: Page) => { await page.getByTestId("nav-projects").click(); await expect(page.getByTestId("import-project")).toBeVisible(); };
    const one = projectFile("Checkout copy", { compositions: section([ITEM]) });
    const newerSave = projectFile("Checkout copy", { compositions: section([ITEM, { ...ITEM, definition: { ...ITEM.definition, id: "rv-refund" } }]) });

    // a. The same file twice.
    {
      const { context, page } = await fresh();
      out.first = await step(page, "Checkout copy", one);
      await page.screenshot({ path: `${OUT}/s1-${BUILD}-${w}-1-first-import.png` });
      await back(page);
      out.sameFileAgain = await step(page, "Checkout copy", one);
      await page.screenshot({ path: `${OUT}/s1-${BUILD}-${w}-2-same-name-again.png` });
      await context.close();
    }
    // b. A different file (a newer save, more compositions) under the same project name.
    {
      const { context, page } = await fresh();
      await step(page, "Checkout copy", one);
      await back(page);
      out.newerSaveSameName = await step(page, "Checkout copy v2", newerSave);
      await context.close();
    }
    // c. A populated file under another name: the words change, so the page moves.
    {
      const { context, page } = await fresh();
      await step(page, "Checkout copy", one);
      await back(page);
      out.otherName = await step(page, "Refund copy", projectFile("Refund copy", { compositions: section([ITEM]) }));
      await context.close();
    }
    // d. The same file again after another notice came between (an ordinary import), so the words changed in between.
    {
      const { context, page } = await fresh();
      await step(page, "Checkout copy", one);
      await back(page);
      await step(page, "Plain", projectFile("Plain file"));
      await back(page);
      out.sameFileAfterAnotherNotice = await step(page, "Checkout copy", one);
      await context.close();
    }
    record(`s1-${BUILD}-${w}`, out);
  });
}
