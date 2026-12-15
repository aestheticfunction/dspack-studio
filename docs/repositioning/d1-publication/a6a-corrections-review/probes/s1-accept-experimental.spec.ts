/**
 * A6a, S1: targeted independent acceptance. The EXPERIMENTAL build: is its warning as it was?
 *
 * Not part of the candidate. Copied into a scratch worktree's e2e/ folder as zz-a6a-s1-experimental.spec.ts beside the
 * original review's lib.ts (as zz-a6a-review-lib.ts, unchanged). Run on the previously reviewed candidate's build
 * (A6A_BUILD=previous) and the revised candidate's (A6A_BUILD=revised); the two records are compared.
 *
 * E-P: at 320 x 640 and 390 x 844 from the start, a populated file imported twice under one name while the first
 * warning stands. E-S: at 1440 x 900, the same with existing records to protect: the Sample's own draft, another
 * project with a composition of its own, an earlier import, and the device authority's IndexedDB records.
 */
import { expect, test, type Page } from "@playwright/test";
import { newProject, start } from "./v5";
import { createDraft, openSample } from "./workspace";
import { BUILD, ITEM, diff, importByChooser, leaked, look, projectFile, projects, record, section, shape, snap, toProjects, upload } from "./zz-a6a-review-lib";

const settle = (page: Page, ms = 400) => page.waitForTimeout(ms);
const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const imported = async (page: Page, name: string) => {
  await expect(page.getByTestId("build-frame")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
  await settle(page);
};
const populated = (name: string) => projectFile(name, { compositions: section([ITEM]) });

/** The warning as a person meets it, and whether it is the element that was there before (a mark set on the first). */
async function measure(page: Page) {
  const l = await look(page);
  const extra = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="notice-import-warning"]');
    const all = document.querySelectorAll('[data-testid="notice-import-warning"]').length;
    return { count: all, carriesTheFirstMark: !!el?.hasAttribute("data-rv-first"), defaultNoticeElements: document.querySelectorAll('[data-testid="notice"]').length };
  });
  return {
    warning: l.warning ? { text: l.warning.text, top: l.warning.box?.top, bottom: l.warning.box?.bottom, ratioOnScreen: l.warning.box?.ratio, role: l.warning.role, live: l.warning.live, kind: l.warning.kind, dismiss: l.warning.dismiss ? { label: l.warning.dismiss.label, ratioOnScreen: l.warning.dismiss.box?.ratio, w: l.warning.dismiss.w, h: l.warning.dismiss.h } : null } : null,
    ...extra,
    toast: l.toast?.text ?? null,
    scrollY: l.scrollY,
    focus: l.focus ? { tag: l.focus.tag, id: l.focus.id, testid: l.focus.testid, insideNotice: l.focus.insideNotice } : null,
    project: l.project,
    overflowX: l.overflowX,
  };
}
const mark = (page: Page) => page.evaluate(() => document.querySelector('[data-testid="notice-import-warning"]')?.setAttribute("data-rv-first", ""));
const storage = (d: ReturnType<typeof diff>) => {
  const id = d.newProjects[0]?.id ?? "<none>";
  return { added: d.local.added.map((k) => k.replace(id, "<new>")), removed: d.local.removed, changed: d.local.changed, idb: d.idb, newProjects: d.newProjects.length, earlierEntriesByteIdentical: d.earlierEntriesByteIdentical };
};

for (const [w, h] of [[320, 640], [390, 844]] as const) {
  test(`S1-E-P ${w}x${h}: a populated file twice under one name, from this width at the start`, async ({ browser }) => {
    test.setTimeout(180_000);
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await start(page);
    const out: Record<string, unknown> = { build: BUILD, viewport: [w, h] };
    await toProjects(page);
    const s0 = await snap(page);
    await importByChooser(page, upload("Checkout copy", populated("Checkout copy")));
    await imported(page, "Checkout copy");
    const first = await measure(page);
    await mark(page);
    const s1 = await snap(page);
    await toProjects(page);
    const standingOnProjects = await measure(page);
    await importByChooser(page, upload("Checkout copy", populated("Checkout copy")));
    await imported(page, "Checkout copy");
    const second = await measure(page);
    const s2 = await snap(page);
    // Dismiss the second, by keyboard, then a third import: raised again.
    await page.getByTestId("notice-import-warning-dismiss").focus();
    await page.keyboard.press("Enter");
    await settle(page);
    const dismissed = await measure(page);
    await toProjects(page);
    await importByChooser(page, upload("Checkout copy", populated("Checkout copy")));
    await imported(page, "Checkout copy");
    const third = await measure(page);
    const ids = projects(await snap(page)).filter((p) => p.name === "Checkout copy").map((p) => p.id);
    Object.assign(out, {
      first: { ...first, storage: storage(diff(s0, s1)) },
      standingOnProjects,
      second: { ...second, storage: storage(diff(s1, s2)) },
      dismissed,
      third,
      identities: { count: ids.length, distinct: new Set(ids).size === ids.length },
      leaks: leaked(s2),
    });
    await context.close();
    record(`s1-accept-experimental-phone-${BUILD}-${w}`, out);
  });
}

test("S1-E-S 1440x900: the same, with the Sample, another project and the authority records to protect", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const out: Record<string, unknown> = { build: BUILD, viewport: [1440, 900] };
  await start(page);
  await openSample(page);
  await settled(page);
  await createDraft(page);
  await newProject(page, "Field notes", "astryx");
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Site visit");
  await page.getByTestId("new-composition-purpose").selectOption("data-collection");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  await toProjects(page);
  await importByChooser(page, upload("Earlier import", projectFile("Earlier import")));
  await imported(page, "Earlier import");
  await toProjects(page);

  const s0 = await snap(page);
  out.beforeShape = shape(s0);
  await importByChooser(page, upload("Checkout copy", populated("Checkout copy")));
  await imported(page, "Checkout copy");
  const first = await measure(page);
  await mark(page);
  const s1 = await snap(page);
  await toProjects(page);
  await importByChooser(page, upload("Checkout copy", populated("Checkout copy")));
  await imported(page, "Checkout copy");
  const second = await measure(page);
  const s2 = await snap(page);
  const NAV = ["composer.experimental.workspace.view", "composer.experimental.workspace.context"];
  const guarded = (a: typeof s0, b: typeof s0) => Object.keys(a.local).filter((k) => k !== "composer.projects.v1" && k !== "composer.lastProject.v1" && !NAV.includes(k));
  out.first = { ...first, storage: storage(diff(s0, s1)) };
  out.second = { ...second, storage: storage(diff(s1, s2)) };
  out.everyOtherRecordByteIdentical = { keysHeld: guarded(s0, s2).length, changed: guarded(s0, s2).filter((k) => s2.local[k] !== s0.local[k]), idbStores: Object.keys(s0.idb).length, idbChanged: Object.keys(s0.idb).filter((k) => s2.idb[k] !== s0.idb[k]) };
  out.leaks = leaked(s2);
  record(`s1-accept-experimental-records-${BUILD}`, out);
});
