/**
 * A6a independent review: the EXPERIMENTAL build, probed through ordinary browser controls. See lib.ts.
 */
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { newProject, start } from "./v5";
import { createDraft, openSample, projectAction } from "./workspace";
import { BUILD, ITEM, JOURNEY, KEPT, OUT, TOKENS, diff, importByChooser, leaked, look, projectFile, projects, record, section, shape, snap, toProjects, upload } from "./zz-a6a-review-lib";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const settle = (page: Page) => page.waitForTimeout(400);
const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const imported = async (page: Page, name: string) => {
  await expect(page.getByTestId("build-frame")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
  await settle(page);
};

async function newComposition(page: Page, name: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption("data-collection");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

test("E-J: the import journey, storage and the warning's life, at 1440", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const log: Record<string, unknown> = { build: BUILD };
  await start(page);
  // Existing records to protect: the Sample's own draft, another project with a composition, an earlier import.
  await openSample(page);
  await settled(page);
  await createDraft(page);
  const fieldNotes = await newProject(page, "Field notes", "astryx");
  await newComposition(page, "Site visit");
  await toProjects(page);
  await importByChooser(page, upload("Earlier import", projectFile("Earlier import")));
  await imported(page, "Earlier import");
  log.ordinaryImport = await look(page);
  await toProjects(page);

  const before = await snap(page);
  log.beforeShape = shape(before);
  const file = projectFile("Checkout copy", { compositions: section([ITEM]) });
  await importByChooser(page, upload("Checkout copy", file));
  await imported(page, "Checkout copy");
  log.populatedImport = await look(page);
  const after = await snap(page);
  const d1 = diff(before, after);
  const id1 = d1.newProjects[0]?.id ?? "";
  log.populatedDiff = { ...d1, local: { added: d1.local.added.map((k) => k.replace(id1, "<new>")), removed: d1.local.removed, changed: d1.local.changed }, idb: { added: d1.idb.added.map((k) => k.replace(id1, "<new>")), removed: d1.idb.removed, changed: d1.idb.changed } };
  log.populatedLeaks = leaked(after);
  const stored = await page.evaluate((i) => ({ vocab: localStorage.getItem(`composer.project.vocab.${i}`), flows: localStorage.getItem(`composer.project.flows.${i}`) }), id1);
  log.keptScreenStored = JSON.parse(stored.vocab!).contract.examples.some((e: { id: string }) => e.id === KEPT.id);
  log.journeyStored = JSON.stringify(JSON.parse(stored.flows!)) === JSON.stringify([JOURNEY]);
  log.axeWarning = (await new AxeBuilder({ page }).include('[data-testid="notice-import-warning"]').withTags(TAGS).analyze()).violations.map((v) => v.id);
  log.axePage = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((v) => `${v.id} (${v.nodes.length})`);

  // Compositions for the imported project, and the warning across destinations.
  const across: Record<string, unknown> = {};
  await page.getByTestId("nav-compositions").click();
  await settle(page);
  const unavailable = page.getByTestId("compositions-unavailable");
  log.compositionsForImported = { unavailable: await unavailable.count(), reason: (await unavailable.count()) ? await unavailable.getAttribute("data-reason") : null, text: (await unavailable.count()) ? (await unavailable.innerText()).slice(0, 300) : null, anyCompositionNamedInPage: (await page.locator("body").innerText()).includes("Order summary") };
  across["compositions"] = (await look(page)).warning?.text ?? null;
  for (const dest of ["nav-design-system", "nav-build", "nav-agents"]) {
    const el = page.getByTestId(dest);
    if (!(await el.count()) || !(await el.first().isVisible())) { across[dest] = "not on screen"; continue; }
    await el.first().click();
    await settle(page);
    across[dest] = (await look(page)).warning?.text ?? null;
  }
  log.warningAcrossDestinations = across;

  // Opening another project while the warning stands.
  await toProjects(page);
  log.onProjects = (await look(page)).warning?.text ?? null;
  await page.getByTestId(`project-open-${fieldNotes}`).click();
  await settle(page);
  const l2 = await look(page);
  log.afterOpeningAnother = { project: l2.project, warning: l2.warning?.text ?? null, toast: l2.toast?.text ?? null };

  // An ordinary file while the warning stands; then an ordinary file with the SAME project name.
  await toProjects(page);
  await importByChooser(page, upload("Plain", projectFile("Plain file")));
  await imported(page, "Plain file");
  const l3 = await look(page);
  log.ordinaryWhileWarningStands = { project: l3.project, warning: l3.warning?.text ?? null, toast: l3.toast?.text ?? null };
  await toProjects(page);
  await importByChooser(page, upload("Checkout copy plain", projectFile("Checkout copy")));
  await imported(page, "Checkout copy");
  const l4 = await look(page);
  log.ordinarySameNameWhileWarningStands = { project: l4.project, warning: l4.warning?.text ?? null, toast: l4.toast?.text ?? null };

  // Another populated file: the one slot.
  await toProjects(page);
  await importByChooser(page, upload("Second copy", projectFile("Second copy", { compositions: section([ITEM]) })));
  await imported(page, "Second copy");
  log.secondPopulated = (await look(page)).warning?.text ?? null;

  // Dismiss by keyboard; where focus goes.
  let reached = false;
  for (let i = 0; i < 80 && !reached; i++) {
    reached = (await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null)) === "notice-import-warning-dismiss";
    if (!reached) await page.keyboard.press("Tab");
  }
  const focusRing = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return { outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, boxShadow: s.boxShadow.slice(0, 80) }; });
  await page.keyboard.press("Enter");
  await settle(page);
  const l5 = await look(page);
  log.dismissByKeyboard = { reached, focusRing, warningAfter: l5.warning, focusAfter: l5.focus };

  // The same file again after a dismissal: raised anew; and twice in a row.
  await toProjects(page);
  const b6 = await snap(page);
  await importByChooser(page, upload("Checkout copy", file));
  await imported(page, "Checkout copy");
  const a6 = await snap(page);
  const d6 = diff(b6, a6);
  log.sameFileAgain = { warning: (await look(page)).warning?.text ?? null, newProjects: d6.newProjects.length, distinct: d6.newProjects[0]?.id !== id1, earlierByteIdentical: d6.earlierEntriesByteIdentical, sameNameCount: projects(a6).filter((p) => p.name === "Checkout copy").length };
  // Dismiss by pointer this time.
  await page.getByTestId("notice-import-warning-dismiss").click();
  await settle(page);
  const l7 = await look(page);
  log.dismissByPointer = { warningAfter: l7.warning, focusAfter: l7.focus };

  // Export the first imported project: the file, and what the page says.
  await toProjects(page);
  const [download] = await Promise.all([page.waitForEvent("download"), projectAction(page, id1, "export")]);
  const text = await readFile((await download.path())!, "utf8");
  const exported = JSON.parse(text) as Record<string, unknown>;
  await settle(page);
  const l8 = await look(page);
  log.export = { version: exported.composerProjectExport, keys: Object.keys(exported), hasCompositionsKeyAnywhere: /"compositions"\s*:/.test(text), tokens: TOKENS.filter((t) => text.includes(t)), flowsEqual: JSON.stringify(exported.flows) === JSON.stringify([JOURNEY]), toastAfter: l8.toast?.text ?? null, noticeAfter: l8.notice?.text ?? null };
  log.leaksAtEnd = leaked(await snap(page));

  // A populated import, then a reload: said on import only.
  await importByChooser(page, upload("Reload copy", projectFile("Reload copy", { compositions: section([ITEM]) })));
  await imported(page, "Reload copy");
  log.beforeReload = (await look(page)).warning?.text ?? null;
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await settle(page);
  const l9 = await look(page);
  log.afterReload = { project: l9.project, warning: l9.warning, sentenceOnPage: l9.sentenceOnPage };

  record(`experimental-journey-${BUILD}`, log);
});

test("E-R: refused and cancelled imports write nothing and raise no warning", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await openSample(page);
  await settled(page);
  await createDraft(page);
  await toProjects(page);
  const before = await snap(page);
  const populated = { compositions: section([ITEM]) };
  const rows: unknown[] = [];
  const cases: Array<[string, string]> = [
    ["not JSON", '{ "compositions": [1], not json'],
    ["format 0.2", JSON.stringify(projectFile("Bad", { ...populated, composerProjectExport: "0.2" }))],
    ["no contract", JSON.stringify(projectFile("Bad", { ...populated, contract: "none" }))],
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
    rows.push({ label, error: l.importError, stillOnProjects: await page.getByTestId("import-project").isVisible(), warning: l.warning, sentenceOnPage: l.sentenceOnPage, storageIdentical: diff(before, await snap(page)).identical });
  }
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles([]);
  await settle(page);
  const l = await look(page);
  rows.push({ label: "cancelled chooser", error: l.importError, stillOnProjects: await page.getByTestId("import-project").isVisible(), warning: l.warning, sentenceOnPage: l.sentenceOnPage, storageIdentical: diff(before, await snap(page)).identical });
  record(`experimental-refusals-${BUILD}`, { build: BUILD, beforeShape: shape(before), rows });
});

for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]] as const) {
  test(`E-P ${w}x${h}: the warning from this width at the start`, async ({ browser }) => {
    test.setTimeout(120_000);
    const out: Record<string, unknown> = { build: BUILD, viewport: [w, h] };
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await start(page);
    await toProjects(page);
    const at = await importByChooser(page, upload("Phone copy", projectFile("Phone copy", { compositions: section([ITEM]) })));
    await imported(page, "Phone copy");
    const l = await look(page);
    out.populated = { clickedAt: at, scrollY: l.scrollY, warning: l.warning, toast: l.toast, focus: l.focus, overflowX: l.overflowX };
    await page.screenshot({ path: `${OUT}/experimental-${BUILD}-${w}-populated.png` });
    // Is the Dismiss button on screen, unobscured, and does a pointer reach it?
    const dismiss = page.getByTestId("notice-import-warning-dismiss");
    if (await dismiss.count()) {
      out.dismissHit = await page.evaluate(() => { const b = document.querySelector('[data-testid="notice-import-warning-dismiss"]')!; const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { topmostIsButton: top === b || b.contains(top), topmost: top?.getAttribute("data-testid") ?? top?.tagName }; });
      // What the warning covers: is the page's primary content still reachable below it?
      out.warningHeight = await page.evaluate(() => Math.round(document.querySelector('[data-testid="notice-import-warning"]')!.getBoundingClientRect().height));
      await dismiss.click();
      await settle(page);
      const l2 = await look(page);
      out.afterDismiss = { warning: l2.warning, focus: l2.focus, scrollY: l2.scrollY };
      await page.screenshot({ path: `${OUT}/experimental-${BUILD}-${w}-dismissed.png` });
    }
    // The same file again at this width: said again.
    await toProjects(page);
    await importByChooser(page, upload("Phone copy", projectFile("Phone copy", { compositions: section([ITEM]) })));
    await imported(page, "Phone copy");
    const l3 = await look(page);
    out.populatedAgain = { scrollY: l3.scrollY, warning: l3.warning };
    await context.close();
    record(`experimental-phone-${BUILD}-${w}`, out);
  });
}
