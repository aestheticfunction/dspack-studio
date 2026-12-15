/**
 * A6a independent review: the DEFAULT build, probed through ordinary browser controls. See lib.ts.
 * A6A_BUILD names the artifact served ("candidate" 3195e62, or "baseline" main 4e63493); records go to A6A_OUT.
 */
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { buildAndAccept, newProject } from "./support/composer-browser";
import { BUILD, ITEM, JOURNEY, KEPT, OUT, SENTENCE, TOKENS, diff, importByChooser, leaked, look, projectFile, projects, record, section, shape, snap, toProjects, upload } from "./zz-a6a-review-lib";

const settle = (page: Page) => page.waitForTimeout(350);
const imported = async (page: Page, name: string) => {
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
  await settle(page);
};

test("D-J: the import journey, storage and the disclosure's life, at 1440", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const log: Record<string, unknown> = { build: BUILD };
  await page.goto("/");

  // Existing records to protect: a reference project with a kept screen of its own, and an earlier imported project.
  await newProject(page, "shadcn", "Other work");
  await buildAndAccept(page, "destructive-action", "let people delete their account");
  await toProjects(page);
  await importByChooser(page, upload("Earlier import", projectFile("Earlier import")));
  await imported(page, "Earlier import");
  log.ordinaryImport = await look(page);
  await toProjects(page);

  // 1. A populated file.
  const before = await snap(page);
  log.beforeShape = shape(before);
  const file = projectFile("Checkout copy", { compositions: section([ITEM]) });
  const fileText = JSON.stringify(file, null, 2);
  await importByChooser(page, upload("Checkout copy", file));
  await imported(page, "Checkout copy");
  log.populatedImport = await look(page);
  const after = await snap(page);
  const d1 = diff(before, after);
  const id1 = d1.newProjects[0]?.id ?? "";
  log.populatedDiff = d1;
  log.populatedLeaks = leaked(after);
  log.populatedNewKeys = Object.fromEntries(d1.local.added.map((k) => [k.replace(id1, "<new>"), after.local[k]!.length]));
  const axe = await new AxeBuilder({ page }).include('[data-testid="notice"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  log.axeNotice = axe.violations.map((v) => v.id);
  const axePage = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  log.axePage = axePage.violations.map((v) => `${v.id} (${v.nodes.length})`);

  // 2. Navigation after importing: does the disclosure stay?
  const nav: Record<string, unknown> = {};
  for (const dest of ["nav-surfaces", "nav-preview", "nav-flows", "nav-inventory", "nav-create"]) {
    const el = page.getByTestId(dest);
    if (!(await el.count()) || !(await el.first().isVisible())) { nav[dest] = "not on screen"; continue; }
    await el.first().click();
    await settle(page);
    nav[dest] = (await look(page)).notice?.text ?? null;
  }
  log.afterNavigation = nav;

  // 3. Supported content arrived: the kept screen and the journey, as stored.
  const stored = await page.evaluate((i) => ({ vocab: localStorage.getItem(`composer.project.vocab.${i}`), flows: localStorage.getItem(`composer.project.flows.${i}`) }), id1);
  log.keptScreenStored = JSON.parse(stored.vocab!).contract.examples.some((e: { id: string }) => e.id === KEPT.id);
  log.journeyStored = JSON.stringify(JSON.parse(stored.flows!)) === JSON.stringify([JOURNEY]);

  // 4. Opening another project.
  await toProjects(page);
  const other = projects(after).find((p) => p.name === "Other work")!;
  await page.getByTestId(`project-open-${other.id}`).click();
  await settle(page);
  log.afterOpeningAnother = await look(page);

  // 5. The same file again: another project; every earlier one byte-identical.
  await toProjects(page);
  const b2 = await snap(page);
  await importByChooser(page, upload("Checkout copy", file));
  await imported(page, "Checkout copy");
  log.sameFileAgain = await look(page);
  const a2 = await snap(page);
  const d2 = diff(b2, a2);
  const id2 = d2.newProjects[0]?.id ?? "";
  log.sameFileAgainDiff = d2;
  log.twoIdentities = { first: id1, second: id2, distinct: !!id1 && !!id2 && id1 !== id2, sameNameTwice: projects(a2).filter((p) => p.name === "Checkout copy").length };
  // The two imports of one file stored the same supported content.
  log.twoImportsStoredTheSame = a2.local[`composer.project.vocab.${id1}`] === a2.local[`composer.project.vocab.${id2}`] && a2.local[`composer.project.flows.${id1}`] === a2.local[`composer.project.flows.${id2}`];

  // 6. An ordinary file with the SAME project name, while the earlier disclosure is still shown.
  await toProjects(page);
  log.beforePlainTwin = (await look(page)).notice?.text ?? null;
  const b3 = await snap(page);
  await importByChooser(page, upload("Checkout copy plain", projectFile("Checkout copy")));
  await imported(page, "Checkout copy");
  log.plainTwin = await look(page);
  const a3 = await snap(page);
  const d3 = diff(b3, a3);
  const id3 = d3.newProjects[0]?.id ?? "";
  log.plainTwinDiff = d3;
  // The same file with and without a section stores the same supported content: the section changes nothing kept.
  log.sectionChangesNothingStored = a3.local[`composer.project.vocab.${id3}`] === a3.local[`composer.project.vocab.${id1}`] && a3.local[`composer.project.flows.${id3}`] === a3.local[`composer.project.flows.${id1}`];

  // 7. Another populated file, under another name.
  await toProjects(page);
  await importByChooser(page, upload("Second copy", projectFile("Second copy", { compositions: section([ITEM, { ...ITEM, definition: { ...ITEM.definition, id: "rv-refund" } }]) })));
  await imported(page, "Second copy");
  log.secondPopulated = await look(page);

  // 8. Export the first imported project: what the file holds, and what the page says.
  await toProjects(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId(`project-export-${id1}`).click()]);
  const text = await readFile((await download.path())!, "utf8");
  const exported = JSON.parse(text) as Record<string, unknown>;
  await settle(page);
  log.export = {
    filename: download.suggestedFilename(),
    version: exported.composerProjectExport,
    keys: Object.keys(exported),
    hasCompositionsKeyAnywhere: /"compositions"\s*:/.test(text),
    tokens: TOKENS.filter((t) => text.includes(t)),
    flowsEqual: JSON.stringify(exported.flows) === JSON.stringify([JOURNEY]),
    keptScreen: ((exported.contract as { examples: Array<{ id: string }> }).examples ?? []).some((e) => e.id === KEPT.id),
    noticeAfterExport: (await look(page)).notice?.text ?? null,
    // The original file, as uploaded, is untouched by definition (the browser only reads it); recorded for the diff.
    originalHadSection: /"compositions"\s*:/.test(fileText),
  };

  // 9. Unreadable and edge sections, through the page.
  const edge: Record<string, unknown> = {};
  for (const [label, compositions] of [
    ["unreadable: a string", "rv-unreadable-section"],
    ["unreadable: items is not a list", { items: "rv-unreadable-section" }],
    ["items: [] beside drafts", { items: [], drafts: [ITEM] }],
    ["intended shape, items: []", section([])],
    ["null", null],
  ] as Array<[string, unknown]>) {
    await toProjects(page);
    const name = `Edge ${Object.keys(edge).length + 1}`;
    await importByChooser(page, upload(name, projectFile(name, { compositions })));
    await imported(page, name);
    edge[label] = (await look(page)).notice?.text ?? null;
  }
  log.edgeSections = edge;
  log.leaksAtEnd = leaked(await snap(page));

  // 10. Reload: said on import only.
  await page.reload();
  await expect(page.getByTestId("project-context")).toBeVisible();
  await settle(page);
  log.afterReload = await look(page);

  record(`default-journey-${BUILD}`, log);
});

test("D-R: refused and cancelled imports write nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await newProject(page, "shadcn", "Other work");
  await toProjects(page);
  await importByChooser(page, upload("Earlier import", projectFile("Earlier import")));
  await imported(page, "Earlier import");
  await toProjects(page);
  const before = await snap(page);
  const noticeBefore = (await look(page)).notice?.text ?? null;
  const populated = { compositions: section([ITEM]) };
  const rows: unknown[] = [];
  const cases: Array<[string, string]> = [
    ["not JSON", '{ "compositions": [1], not json'],
    ["format 0.2", JSON.stringify(projectFile("Bad", { ...populated, composerProjectExport: "0.2" }))],
    ["format missing", JSON.stringify({ ...projectFile("Bad", populated), composerProjectExport: undefined })],
    ["a JSON list", JSON.stringify([projectFile("Bad", populated)])],
    ["no contract", JSON.stringify(projectFile("Bad", { ...populated, contract: "none" }))],
    ["contract without components", JSON.stringify(projectFile("Bad", { ...populated, contract: { name: "x" } }))],
    ["no profile", JSON.stringify({ ...projectFile("Bad", populated), profile: undefined })],
    ["profile that does not load", JSON.stringify(projectFile("Bad", { ...populated, profile: { nope: true } }))],
    ["flows not a list", JSON.stringify(projectFile("Bad", { ...populated, flows: "three" }))],
    ["a malformed journey", JSON.stringify(projectFile("Bad", { ...populated, flows: [{ id: "x" }] }))],
  ];
  for (const [label, body] of cases) {
    await importByChooser(page, upload("Bad", body));
    await expect(page.getByTestId("import-error")).toBeVisible();
    await settle(page);
    const l = await look(page);
    const d = diff(before, await snap(page));
    rows.push({ label, error: l.importError, stillOnProjects: await page.getByTestId("import-project").isVisible(), sentenceOnPage: l.sentenceOnPage, notice: l.notice?.text ?? null, storageIdentical: d.identical });
  }
  // Cancel the browser's chooser.
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles([]);
  await settle(page);
  const l = await look(page);
  rows.push({ label: "cancelled chooser", error: l.importError, stillOnProjects: await page.getByTestId("import-project").isVisible(), sentenceOnPage: l.sentenceOnPage, notice: l.notice?.text ?? null, storageIdentical: diff(before, await snap(page)).identical });
  record(`default-refusals-${BUILD}`, { build: BUILD, noticeBefore, beforeShape: shape(before), rows });
});

/** D4, from a phone's width at the start: a fresh page per width, never resized after the import. */
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]] as const) {
  test(`D-P ${w}x${h}: where the notice lands, ordinary and populated, first and repeated`, async ({ browser }) => {
    test.setTimeout(120_000);
    const out: Record<string, unknown> = { build: BUILD, viewport: [w, h] };
    const fresh = async () => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto("/");
      await toProjects(page);
      return { context, page };
    };
    const step = async (page: Page, name: string, body: unknown) => {
      const at = await importByChooser(page, upload(name, body));
      await imported(page, (body as { name: string }).name);
      const l = await look(page);
      return { clickedAt: at, scrollY: l.scrollY, notice: l.notice, focus: l.focus, overflowX: l.overflowX };
    };

    // a. An ordinary file: the scroll an import has always left.
    {
      const { context, page } = await fresh();
      out.ordinary = await step(page, "Plain", projectFile("Plain phone"));
      await context.close();
    }
    // b. A populated file, then the same file again, then an ordinary file, in one session.
    {
      const { context, page } = await fresh();
      const file = projectFile("Phone copy", { compositions: section([ITEM]) });
      out.populated = await step(page, "Phone copy", file);
      await page.screenshot({ path: `${OUT}/default-${BUILD}-${w}-populated.png` });
      // Scroll within Build, then back: does the page jump again when nothing new was said?
      await page.evaluate(() => window.scrollTo(0, 300));
      await settle(page);
      out.afterScrollingInBuild = { scrollY: (await look(page)).scrollY };
      await page.getByTestId("nav-projects").click();
      await expect(page.getByTestId("import-project")).toBeVisible();
      out.noticeOnProjectsBeforeRepeat = (await look(page)).notice?.text ?? null;
      out.populatedAgain = await step(page, "Phone copy", file);
      await page.screenshot({ path: `${OUT}/default-${BUILD}-${w}-populated-again.png` });
      await page.getByTestId("nav-projects").click();
      await expect(page.getByTestId("import-project")).toBeVisible();
      out.ordinaryAfterPopulated = await step(page, "Plain", projectFile("Plain phone"));
      await context.close();
    }
    // c. An ordinary file whose NAME is the P4 sentence: does the text match move the page for an unrelated notice?
    {
      const { context, page } = await fresh();
      out.ordinaryNamedAsTheSentence = await step(page, "Named", projectFile(SENTENCE));
      await context.close();
    }
    // d. An unreadable section.
    {
      const { context, page } = await fresh();
      out.unreadable = await step(page, "Unreadable", projectFile("Unreadable phone", { compositions: "rv-unreadable-section" }));
      await context.close();
    }
    // e. By keyboard alone: Tab to Import, Enter, choose. Where focus is afterwards.
    {
      const { context, page } = await fresh();
      page.on("filechooser", () => undefined);
      await page.waitForTimeout(200);
      let reached = false;
      for (let i = 0; i < 80 && !reached; i++) {
        reached = (await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null)) === "import-project";
        if (!reached) await page.keyboard.press("Tab");
      }
      const scrollAtKey = await page.evaluate(() => Math.round(window.scrollY));
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
      await chooser.setFiles(upload("Keyboard copy", projectFile("Keyboard copy", { compositions: section([ITEM]) })));
      await imported(page, "Keyboard copy");
      const l = await look(page);
      out.keyboard = { reached, scrollAtKey, scrollY: l.scrollY, notice: l.notice, focus: l.focus };
      await context.close();
    }
    record(`default-phone-${BUILD}-${w}`, out);
  });
}
