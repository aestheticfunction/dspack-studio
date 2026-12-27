/**
 * Independent acceptance review of CSA-3 (pull request 205): the disclosed gaps and the contract's edges, in the built experimental artifact.
 *   G1  Negative control f: an edit that is applied late (the browser's digest slowed from outside the application). Presses that arrive before
 *       the removal is applied: at one place; on two different Removes in one step; on the last two examples at once.
 *   G2  Negative control i: another project opened while the workspace is not shown, and the first again.
 *   G3  A state renamed through the states' editor; the state removed.
 *   G4  The draft changed in another tab, where no block information is held (the Sample's draft).
 *   G5  How long: a reload, another version, a discard and a new draft of the same number, an approval; an outline discarded, begun again, created.
 *   G6  RR-N1: the State field of an example.
 * RV_BASELINE=1 marks a run against main's artifact: only the tests that describe main are run, and they record what main does.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { sampleDraft, settled, toStates } from "./confirmations";
import { newProject, openNew, start, storedFlows } from "./v5";
import { chooseVersion, confirmApproval, draftFrom, openSample, openVersionMenu, showInspector } from "./workspace";
import { EXAMPLES, LISTS, OUTLINE, focusOf, itemsWhen, note, part, projectOf, recording, rect, removeAndReturn, same, type Json } from "./rv-lib";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 15_000 });
const BASELINE = !!process.env.RV_BASELINE;
const PREFIX = "composer.experimental.workspace.";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<"astryx", { ids: { promoted: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;

/** Slow the browser's own digest, which the loader awaits while an edit is validated: the application is not changed. */
const slowDigest = (page: Page) =>
  page.addInitScript(() => {
    const real = crypto.subtle.digest.bind(crypto.subtle);
    const w = window as unknown as { rvDelay: number; rvDigests: number };
    w.rvDelay = 0;
    w.rvDigests = 0;
    crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
      w.rvDigests++;
      if (w.rvDelay) await new Promise((r) => setTimeout(r, w.rvDelay));
      return real(...a);
    }) as typeof crypto.subtle.digest;
  });
const slow = (page: Page, ms: number) => page.evaluate((d) => void ((window as unknown as { rvDelay: number }).rvDelay = d), ms);
const ids = async (page: Page) => ((await sampleDraft(page)).scenarios as Json[]).map((s) => s.id as string);
const toExamples = async (page: Page) => {
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await expect(page.getByTestId("examples-list")).toBeVisible();
};
/** The ids once they have stopped changing for `quiet` ms. */
async function idsSettled(page: Page, quiet = 1500) {
  let now = await ids(page);
  let since = Date.now();
  while (Date.now() - since < quiet) {
    await page.waitForTimeout(100);
    const next = await ids(page);
    if (!same(next, now)) [now, since] = [next, Date.now()];
  }
  return now;
}

/* ================================================================== G1 */

for (const [n, gap] of [[2, 0], [3, 40], [6, 100], [2, 250]] as const)
  test(`G1a an edit applied late: Remove pressed ${n} times, ${gap} ms apart, at one place, before the removal is applied`, async ({ page }, info) => {
    await slowDigest(page);
    await EXAMPLES.ready(page, "1440x900");
    const before = await ids(page);
    const p = (await rect(page, '[data-testid="remove-two"]'))!;
    await slow(page, 1500);
    const t0 = Date.now();
    const seen: Json[] = [];
    for (let i = 0; i < n; i++) {
      if (i && gap) await page.waitForTimeout(gap);
      await page.mouse.click(p.cx, p.cy);
      seen.push({ ms: Date.now() - t0, stored: (await ids(page)).length, receipt: await page.locator('[data-testid="receipt-two"]').count(), put: await page.locator('[data-testid="receipt-two-back"]:not([disabled])').count() });
    }
    const after = await idsSettled(page);
    await slow(page, 0);
    const digests = await page.evaluate(() => (window as unknown as { rvDigests: number }).rvDigests);
    // The presses arrived before the removal was applied if what is stored still held every example at the last press.
    const arrivedBefore = seen.at(-1)!.stored === before.length;
    note({ p: "G1a", baseline: BASELINE, project: info.project.name, n, gap, before, after, seen, arrivedBefore, digests });
    expect(arrivedBefore, "the probe is valid: every press arrived before the removal was applied").toBe(true);
    if (BASELINE) {
      // What main does: recorded, and expected to be more than the one example.
      expect(after.length, "main removes more than the one pressed").toBeLessThan(before.length - 1);
      return;
    }
    expect(after, "one example went, the one pressed").toEqual(before.filter((x) => x !== "two"));
    expect(seen.every((s) => s.receipt === 1), "the receipt stood from the first press").toBe(true);
    expect(seen.every((s) => s.put === 0), "nothing to put back until the removal is applied").toBe(true);
    await expect(page.locator('[data-testid="receipt-two-back"]:not([disabled])')).toHaveCount(1);
  });

test("G1b an edit applied late: two different Removes pressed in one step take those two examples, by their ids", async ({ page }, info) => {
  await slowDigest(page);
  await EXAMPLES.ready(page, "1440x900");
  const before = await ids(page);
  await slow(page, 400);
  // Both presses are made on the controls as drawn before either removal is applied.
  await page.evaluate(() => {
    const [a, b] = [document.querySelector<HTMLElement>('[data-testid="remove-two"]')!, document.querySelector<HTMLElement>('[data-testid="remove-one"]')!];
    a.click();
    b.click();
  });
  const after = await idsSettled(page);
  await slow(page, 0);
  note({ p: "G1b", baseline: BASELINE, project: info.project.name, before, after });
  if (BASELINE) {
    expect(after, "main removes by position: not the two pressed").not.toEqual(before.filter((x) => x !== "two" && x !== "one"));
    return;
  }
  expect(after).toEqual(before.filter((x) => x !== "two" && x !== "one"));
  // Each returns whole, in either order.
  const whole = (await sampleDraft(page)).scenarios;
  await page.getByTestId("receipt-one-back").click();
  await expect(page.getByTestId("receipt-one")).toHaveCount(0);
  await page.getByTestId("receipt-two-back").click();
  await expect(page.getByTestId("receipt-two")).toHaveCount(0);
  expect(await itemsWhen(page, EXAMPLES, []), "as before").toHaveLength(before.length);
  expect(await ids(page)).toEqual(before);
  expect(whole.length).toBe(before.length - 2);
});

test("G1c an edit applied late: the last two examples' Removes pressed in one step leave one example", async ({ page }, info) => {
  test.skip(BASELINE, "main has no receipts");
  await slowDigest(page);
  await EXAMPLES.ready(page, "1440x900");
  for (const key of ["three", "two", "one"]) {
    await page.getByTestId(`remove-${key}`).click();
    await expect(page.getByTestId(`receipt-${key}-back`)).toBeEnabled();
  }
  const before = await ids(page);
  expect(before).toEqual(["none", "confirm"]);
  await slow(page, 400);
  const pressed = await page.evaluate(() => {
    const [a, b] = [document.querySelector<HTMLButtonElement>('[data-testid="remove-none"]')!, document.querySelector<HTMLButtonElement>('[data-testid="remove-confirm"]')!];
    a.click();
    const second = b.isConnected ? (b.disabled ? "disabled" : "enabled") : "gone";
    b.click();
    return second;
  });
  const after = await idsSettled(page);
  await slow(page, 0);
  const receipts = await page.locator("[data-receipt]").count();
  const last = await page.locator('[data-testid^="remove-"]').evaluateAll((all) => all.map((e) => [(e as HTMLButtonElement).dataset.testid, (e as HTMLButtonElement).disabled]));
  note({ p: "G1c", project: info.project.name, before, after, secondControl: pressed, receipts, last });
  expect(after, "one example is left, and it is one of the two").toHaveLength(1);
  expect(receipts, "three receipts and the one more").toBe(4);
  expect(last, "the last example's Remove cannot be pressed").toEqual([[`remove-${after[0]}`, true]]);
  // With four receipts standing, the last example still cannot be removed; and each of the four returns.
  for (const key of ["none", "three", "one", "two"].filter((k) => k !== after[0])) {
    await page.getByTestId(`receipt-${key}-back`).click();
    await expect(page.getByTestId(`receipt-${key}`)).toHaveCount(0);
  }
  expect((await idsSettled(page, 600)).slice().sort()).toEqual(["confirm", "none", "one", "three", "two"].sort());
});

/* ================================================================== G2 */

const appSettled = (page: Page) => expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const g = page.getByTestId("composition-gallery");
  await expect(g.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await g.isVisible())) await page.getByTestId("gallery-open").first().click();
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
/** A project with a draft made from a block, its examples shown, one of two examples removed. Returns the project's id. */
async function projectWithReceipt(page: Page, name: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, { blocks: true });
  const project = await newProject(page, name, "astryx");
  const promoted = FIXTURE.astryx.ids.promoted;
  await page.evaluate(([entries]) => { for (const [k, v] of entries as Array<[string, string]>) localStorage.setItem(k, v); }, [Object.entries(FIXTURE.astryx.records).map(([kind, v]) => [`${PREFIX}project.${project}.${kind}`, JSON.stringify(v)])] as const);
  await page.reload();
  await appSettled(page);
  await openComposition(page, promoted);
  await toExamples(page);
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  await page.getByTestId("remove-new-example").click();
  await expect(page.getByTestId("receipt-new-example-back")).toBeEnabled();
  return { project, promoted };
}
const projectDraft = async (page: Page, project: string, promoted: string) => (JSON.parse((await page.evaluate((k) => localStorage.getItem(k), `${PREFIX}project.${project}.drafts`)) ?? "{}").data?.drafts ?? []).find((d: Json) => d.id === promoted) as Json | undefined;

for (const via of ["another project", "the Sample", "the Sample, its workspace seen", "the Sample, left after 300 ms", "the Sample, left after 1000 ms", "the Sample, left after 3000 ms"] as const)
  test(`G2 an example's receipt in a project: the workspace left, ${via} opened, and the first project again`, async ({ page }, info) => {
    test.skip(BASELINE, "main has no receipts");
    const { project, promoted } = await projectWithReceipt(page, "First");
    // Looked away from, within the project: it stays.
    await page.getByTestId("nav-build").click();
    await openComposition(page, promoted).catch(async () => {
      await page.getByTestId("nav-compositions").click();
    });
    await toExamples(page);
    const keptWithin = await page.locator('[data-testid="receipt-new-example"]').count();
    // The workspace is left for the Projects page, so it is not there to see the other project opened.
    await page.getByTestId("nav-projects").click();
    if (via === "another project") {
      await page.getByTestId("new-project-open").click();
      await page.getByTestId("new-project-name").fill("Second");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await expect(page.getByTestId("build-frame")).toBeVisible();
    } else {
      await page.getByTestId("nav-library").click();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-context", "sample");
      const wait = /left after (\d+) ms/.exec(via);
      if (wait) await page.waitForTimeout(Number(wait[1]));
      else if (via !== "the Sample") await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
    }
    await page.getByTestId("nav-projects").click();
    await page.getByTestId(`project-open-${project}`).click();
    await appSettled(page);
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("version-status").or(page.getByTestId("composition-gallery")).first()).toBeVisible({ timeout: 30_000 });
    // What the workspace shows first, coming back.
    const first = { status: await page.getByTestId("version-status").count(), version: await page.getByTestId("version-select").getAttribute("data-version").catch(() => null) };
    if (!(await page.getByTestId("version-status").count())) await openComposition(page, promoted);
    await toExamples(page);
    const receipts = await page.locator('[data-testid="examples-list"] [data-receipt]').count();
    const draft = await projectDraft(page, project, promoted);
    note({ p: "G2", project: info.project.name, via, keptWithin, first, receiptsAfter: receipts, stillRemoved: !draft!.scenarios.some((s: Json) => s.id === "new-example") });
    expect(keptWithin, "kept while only looked away from within the project").toBe(1);
    expect(receipts, `${via} was opened: no receipt`).toBe(0);
    expect(draft!.scenarios.some((s: Json) => s.id === "new-example"), "what was removed stays removed").toBe(false);
  });

for (const via of ["another project", "the Sample"] as const)
  test(`G2 an outline's receipt: ${via} opened, and the first project again`, async ({ page }, info) => {
    test.skip(BASELINE, "main has no receipts");
    await OUTLINE.ready(page, "1440x900");
    const first = projectOf.get(page)!;
    await page.getByTestId("flow-plan-remove-1").click();
    await expect(page.locator("[data-receipt]")).toHaveCount(1);
    await page.getByTestId("nav-projects").click();
    if (via === "another project") {
      await page.getByTestId("new-project-open").click();
      await page.getByTestId("new-project-name").fill("Second");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await expect(page.getByTestId("build-frame")).toBeVisible();
    } else {
      await page.getByTestId("nav-library").click();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-context", "sample");
    }
    await page.getByTestId("nav-projects").click();
    await page.getByTestId(`project-open-${first}`).click();
    await appSettled(page);
    await page.getByTestId("nav-build").click();
    await page.waitForTimeout(500);
    const editor = await page.getByTestId("flow-plan-editor").count();
    const receipts = await page.locator("[data-receipt]").count();
    note({ p: "G2 outline", project: info.project.name, via, outlineStillOpen: editor, receiptsAfter: receipts, steps: editor ? (await OUTLINE.items(page)).map(OUTLINE.keyOf) : null });
    expect(receipts, `${via} was opened: no receipt`).toBe(0);
  });

/* ================================================================== G3 */

test("G3 an example's state renamed in the states' editor, then removed: refused naming the state, nothing changed; renamed back, it returns whole", async ({ page }, info) => {
  test.skip(BASELINE, "main has no receipts");
  test.setTimeout(240_000);
  await EXAMPLES.ready(page, "1440x900");
  await toStates(page);
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill("quiet");
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId("state-row-quiet")).toBeVisible();
  // RR-N1: the editor's State field keeps no choice, so the example gets its state as a stored draft that the application's own loader reads.
  await page.evaluate(() => {
    const k = "composer.experimental.workspace.drafts";
    const r = JSON.parse(localStorage.getItem(k)!);
    r.data.drafts.find((d: { id: string }) => d.id === "hotel-results").scenarios.find((x: { id: string }) => x.id === "two").state = "quiet";
    localStorage.setItem(k, JSON.stringify(r));
  });
  await page.reload();
  await settled(page);
  await chooseVersion(page, 5);
  // The draft is written once by the application itself (another state added), so that what is compared is in the application's own order of keys and not my hand-written one.
  await toStates(page);
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill("spare");
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId("state-row-spare")).toBeVisible();
  await toExamples(page);
  await page.waitForTimeout(400);
  const before = await EXAMPLES.items(page);
  expect(before.find((s) => s.id === "two")!.state).toBe("quiet");
  await page.getByTestId("remove-two").click();
  await expect(page.getByTestId("receipt-two-back")).toBeEnabled();
  // Renamed, through the states' editor.
  const rename = async (from: string, to: string) => {
    await toStates(page);
    await page.getByTestId(`state-row-${from}`).click();
    await page.getByTestId("state-rename-input").fill(to);
    await page.getByTestId("state-rename-apply").click();
    await expect(page.getByTestId(`state-row-${to}`)).toBeVisible();
  };
  await rename("quiet", "calm");
  await toExamples(page);
  await expect(page.getByTestId("receipt-two"), "the receipt is still there").toBeVisible();
  const draft = JSON.stringify(await sampleDraft(page));
  const got: Json = {};
  for (const tries of [1, 2]) {
    await page.getByTestId("receipt-two-back").click();
    await expect(page.getByTestId("receipt-two-refused")).toBeVisible();
    got[`refused${tries}`] = await page.getByTestId("receipt-two-refused").innerText();
    got[`role${tries}`] = await page.getByTestId("receipt-two-refused").getAttribute("role");
    got[`focus${tries}`] = await focusOf(page);
    got[`unchanged${tries}`] = JSON.stringify(await sampleDraft(page)) === draft;
    await expect(page.getByTestId("receipt-two-back")).toBeEnabled();
  }
  // Renamed back: it returns whole, where it was.
  await rename("calm", "quiet");
  await toExamples(page);
  await page.getByTestId("receipt-two-back").click();
  await expect(page.getByTestId("receipt-two")).toHaveCount(0);
  const afterRename = await itemsWhen(page, EXAMPLES, before);
  got.returnedWhole = same(afterRename, before);
  if (!got.returnedWhole) got.differs = { before, after: afterRename };
  // Removed again; the state removed: refused; nothing changes.
  await page.keyboard.press("Shift");
  await page.getByTestId("remove-two").click();
  await expect(page.getByTestId("receipt-two-back")).toBeEnabled();
  await toStates(page);
  await page.getByTestId("state-row-quiet").click();
  await page.getByTestId("state-remove").click();
  await page.getByTestId("state-remove-confirm").click();
  await expect(page.getByTestId("state-row-quiet")).toHaveCount(0);
  await toExamples(page);
  const draft2 = JSON.stringify(await sampleDraft(page));
  await page.getByTestId("receipt-two-back").click();
  await expect(page.getByTestId("receipt-two-refused")).toBeVisible();
  got.refusedRemoved = await page.getByTestId("receipt-two-refused").innerText();
  got.unchangedRemoved = JSON.stringify(await sampleDraft(page)) === draft2;
  note({ p: "G3", project: info.project.name, ...got });
  expect(got.refused1).toContain("“quiet”");
  expect(got.refused1).toContain("Not put back");
  expect(got.role1).toBe("alert");
  expect(got.focus1).toBe("receipt-two-words");
  expect(got.unchanged1 && got.unchanged2, "nothing changed by a refusal").toBe(true);
  expect(got.returnedWhole, "renamed back, it returns whole").toBe(true);
  expect(got.refusedRemoved).toContain("“quiet”");
  expect(got.unchangedRemoved).toBe(true);
});

/* ================================================================== G4 */

async function anotherTab(context: BrowserContext): Promise<Page> {
  const other = await context.newPage();
  await other.setViewportSize({ width: 1440, height: 900 });
  await other.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await other.goto("/");
  await appSettled(other);
  return other;
}
test("G4 the Sample's draft changed in another tab (no block information held): what Put back does, recorded", async ({ page, context }, info) => {
  test.skip(BASELINE, "main has no receipts");
  test.setTimeout(240_000);
  await EXAMPLES.ready(page, "1440x900");
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  await page.getByTestId("remove-new-example").click();
  await expect(page.getByTestId("receipt-new-example-back")).toBeEnabled();
  // Another tab opens the same draft and adds an example: there, nothing holds the id.
  const other = await anotherTab(context);
  await openSample(other);
  await settled(other);
  await chooseVersion(other, 5);
  await toExamples(other);
  await other.getByTestId("add-example").click();
  await expect.poll(async () => (await ids(other)).length).toBe(6);
  const theirs = await ids(other);
  await other.getByTestId("example-three").click();
  await other.close();
  const mineBefore = await page.locator('[data-testid="examples-list"] [data-testid^="example-"]').count();
  await page.getByTestId("receipt-new-example-back").click();
  await page.waitForTimeout(1500);
  const refused = (await page.getByTestId("receipt-new-example-refused").count()) ? await page.getByTestId("receipt-new-example-refused").innerText() : null;
  const after = await ids(page);
  note({ p: "G4", project: info.project.name, otherTabStored: theirs, refused, storedAfterPutBack: after, drawnBefore: mineBefore });
  // Recorded, not judged here: the review's section on the stale draft says what this means.
  expect(new Set(after).size, "whatever is stored, no id is held twice").toBe(after.length);
});

/* ================================================================== G5 */

test("G5 an example's receipt: gone with a reload, another version, a discard and a new draft of the same number, and an approval; not restored checks", async ({ page }, info) => {
  test.skip(BASELINE, "main has no receipts");
  test.setTimeout(300_000);
  await EXAMPLES.ready(page, "1440x900");
  const got: Json = {};
  const receipts = () => page.locator('[data-testid="examples-list"] [data-receipt]').count();
  const remove = async (key: string) => {
    await page.getByTestId(`remove-${key}`).click();
    await expect(page.getByTestId(`receipt-${key}-back`)).toBeEnabled();
  };
  // Not by looking away: another tab of the inspector and back.
  await remove("two");
  await page.getByTestId("tab-design").click();
  await page.getByTestId("tab-examples").click();
  got.keptAcrossTabs = await receipts();
  // Another version and back.
  await chooseVersion(page, 1);
  await chooseVersion(page, 5);
  await toExamples(page);
  got.afterVersion = await receipts();
  // A reload.
  await remove("one");
  await page.reload();
  await settled(page);
  await chooseVersion(page, 5);
  await toExamples(page);
  got.afterReload = await receipts();
  got.storedAfterReload = await ids(page);
  // The checks: passed; removed and put back; not passed again, Approve not offered.
  const status = page.getByTestId("version-status");
  got.checksShownAfterReload = await status.getAttribute("data-checks");
  if (await page.getByTestId("draft-run-checks").count()) await page.getByTestId("draft-run-checks").click();
  await expect(status).toHaveAttribute("data-checks", "pass");
  await remove("none");
  got.checksAfterRemove = await status.getAttribute("data-checks");
  await page.getByTestId("receipt-none-back").click();
  await expect(page.getByTestId("receipt-none")).toHaveCount(0);
  await page.keyboard.press("Shift");
  got.checksAfterBack = await status.getAttribute("data-checks");
  got.approveOffered = await page.getByTestId("draft-approve").count();
  // Discarded, and a new draft with the same number.
  await remove("confirm");
  await openVersionMenu(page);
  await page.getByTestId("version-discard").click();
  await page.getByTestId("discard-confirm-button").click();
  await expect(status).not.toHaveAttribute("data-standing", "draft");
  got.newDraftNumber = await draftFrom(page, 1);
  await settled(page);
  await toExamples(page);
  got.afterDiscard = await receipts();
  got.newDraftIds = await ids(page);
  // Approved with one away.
  await remove("one");
  await page.getByTestId("draft-run-checks").click();
  await expect(status).toHaveAttribute("data-checks", "pass");
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(status).not.toHaveAttribute("data-standing", "draft");
  got.afterApproval = await page.locator("[data-receipt]").count();
  got.nextDraft = await draftFrom(page, 5);
  await toExamples(page);
  got.nextDraftReceipts = await receipts();
  got.nextDraftHasOne = await page.getByTestId("example-one").count();
  note({ p: "G5 example", project: info.project.name, ...got });
  expect(got).toMatchObject({ keptAcrossTabs: 1, afterVersion: 0, afterReload: 0, checksAfterRemove: "unchecked", checksAfterBack: "unchecked", approveOffered: 0, newDraftNumber: 5, afterDiscard: 0, afterApproval: 0, nextDraftReceipts: 0, nextDraftHasOne: 0 });
  expect(got.storedAfterReload).toEqual(["three", "none", "confirm"]);
  expect(got.newDraftIds).toEqual(["three", "two", "one", "none", "confirm"]);
});

test("G5 an outline's receipt: gone with a reload, a discard and the same outline begun again, and its creation; the journey holds no key", async ({ page }, info) => {
  test.skip(BASELINE, "main has no receipts");
  test.setTimeout(300_000);
  await OUTLINE.ready(page, "1440x900");
  const project = projectOf.get(page)!;
  const got: Json = {};
  const steps = await OUTLINE.items(page);
  await page.getByTestId("flow-plan-remove-1").click();
  await expect(page.locator("[data-receipt]")).toHaveCount(1);
  // Looked away from, within the project.
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("nav-build").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  got.keptWithin = await page.locator("[data-receipt]").count();
  // A reload.
  await page.reload();
  await appSettled(page);
  got.afterReloadEditor = await page.getByTestId("flow-plan-editor").count();
  got.afterReload = await page.locator("[data-receipt]").count();
  if (!got.afterReloadEditor) {
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  }
  got.afterReloadSteps = (await OUTLINE.items(page)).map(OUTLINE.keyOf);
  // Discarded, and the same one begun again.
  await page.getByTestId("flow-plan-remove-0").click();
  await expect(page.locator("[data-receipt]")).toHaveCount(1);
  await page.getByTestId("flow-plan-discard").click();
  await page.getByTestId("flow-plan-discard-confirm").click();
  await expect(page.getByTestId("flow-plan-editor")).toHaveCount(0);
  await openNew(page, "journey");
  await page.getByTestId("journey-teammate-onboarding").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  got.afterDiscard = await page.locator("[data-receipt]").count();
  got.afterDiscardSteps = (await OUTLINE.items(page)).map(OUTLINE.keyOf);
  // Two removed, one put back, then created.
  const now = await OUTLINE.items(page);
  await page.getByTestId("flow-plan-remove-2").click();
  await page.getByTestId("flow-plan-remove-0").click();
  await expect(page.locator("[data-receipt]")).toHaveCount(2);
  await page.getByTestId("flow-plan-gone-0-back").click();
  await expect(page.locator("[data-receipt]")).toHaveCount(1);
  await page.keyboard.press("Shift");
  await page.getByTestId("flow-plan-accept").click();
  await expect(page.getByTestId("flow-plan-editor")).toHaveCount(0);
  const flows = (await storedFlows(page, project)) as unknown as Json[];
  const made = flows.at(-1)!;
  got.madeTitles = made.steps.map((s: Json) => s.title);
  got.madeStepKeys = [...new Set((made.steps as Json[]).flatMap((s) => Object.keys(s)))].sort();
  got.madeKeys = Object.keys(made).sort();
  got.afterCreate = await page.locator("[data-receipt]").count();
  got.everyStorageKeyWithReceiptWords = await page.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter((k) => /receipt|gone|put.?back/i.test(k) || /"(gone|beside|pressed|receipt)"\s*:/.test(localStorage.getItem(k) ?? sessionStorage.getItem(k) ?? "")));
  note({ p: "G5 outline", project: info.project.name, first: steps.map(OUTLINE.keyOf), ...got });
  expect(got.keptWithin).toBe(1);
  expect(got.afterReload).toBe(0);
  expect(got.afterDiscard).toBe(0);
  expect(got.afterDiscardSteps).toEqual(steps.slice(0, 3).map(OUTLINE.keyOf));
  expect(got.madeTitles).toEqual([now[0]!.title, now[1]!.title]);
  expect(got.madeStepKeys.filter((k: string) => !["description", "id", "surfaceId", "title"].includes(k))).toEqual([]);
  expect(got.afterCreate).toBe(0);
  expect(got.everyStorageKeyWithReceiptWords).toEqual([]);
});

/* ================================================================== G6 */

test("G6 RR-N1: an example's State field, and the fields beside it, in the Examples editor", async ({ page }, info) => {
  await EXAMPLES.ready(page, "1440x900");
  await page.getByTestId("example-two").click();
  const got: Json = { baseline: BASELINE };
  const two = async () => ((await sampleDraft(page)).scenarios as Json[]).find((s) => s.id === "two")!;
  got.options = await page.getByTestId("example-state").locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
  await page.getByTestId("example-state").selectOption("empty");
  await page.waitForTimeout(1200);
  got.stateStored = (await two()).state ?? null;
  got.stateShown = await page.getByTestId("example-state").inputValue();
  // The fields beside it: should be refused, by a rule; and a title.
  await page.getByTestId("expect-refused").check().catch(() => page.getByTestId("expect-refused").click());
  await page.waitForTimeout(1200);
  got.expectStored = (await two()).expect;
  got.ruleOptions = (await page.getByTestId("expect-rule").count()) ? await page.getByTestId("expect-rule").locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value)) : null;
  if (got.ruleOptions && got.ruleOptions.length > 1) {
    await page.getByTestId("expect-rule").selectOption(got.ruleOptions.at(-1)!);
    await page.waitForTimeout(1200);
    got.ruleChosen = got.ruleOptions.at(-1);
    got.ruleStored = (await two()).refusedBy ?? null;
  }
  note({ p: "G6", project: info.project.name, ...got });
  expect(got.options).toContain("empty");
});


test("G6b RR-N1 by the keyboard: the State field and the rule field of an example, a choice made with the arrow keys", async ({ page }, info) => {
  await EXAMPLES.ready(page, "1440x900");
  await page.getByTestId("example-two").click();
  const got: Json = { baseline: BASELINE };
  const two = async () => ((await sampleDraft(page)).scenarios as Json[]).find((s) => s.id === "two")!;
  const state = page.getByTestId("example-state");
  await state.focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(1200);
  got.state = { shown: await state.inputValue(), stored: (await two()).state ?? null };
  await page.getByTestId("expect-refused").check().catch(() => page.getByTestId("expect-refused").click());
  await page.waitForTimeout(1200);
  const rule = page.getByTestId("expect-rule");
  got.ruleBefore = { shown: await rule.inputValue(), stored: (await two()).refusedBy ?? null };
  await rule.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(1200);
  got.ruleAfter = { shown: await rule.inputValue(), stored: (await two()).refusedBy ?? null };
  // A text field of the same editor, for comparison: the title.
  note({ p: "G6b", project: info.project.name, ...got });
});

/* ================================================================== G7: scroll anchoring, 360 x 640 and beside it */


const AROUND = JSON.parse(process.env.RV_AROUND ?? '["360x640","360x600","360x620","360x660","360x680","360x720","350x640","370x640","384x640","375x667","393x851","344x882"]') as string[];
for (const forced of [false, true])
  for (const size of forced ? ["360x640", "360x680", "375x667"] : AROUND)
    test(`G7 the outline at ${size}${forced ? ", the browser's scroll anchoring forced back on from outside (a control)" : ""}: every step's Remove tapped six times, at five heights`, async ({ page }, info) => {
      test.skip(BASELINE, "main has no receipts");
      test.setTimeout(400_000);
      await OUTLINE.ready(page, size);
      if (forced) await page.addStyleTag({ content: "* { overflow-anchor: auto !important; }" });
      const cdp = await page.context().newCDPSession(page);
      await recording(page);
      const wrong: Json[] = [];
      const anchors = new Set<string>();
      let made = 0;
      let skipped = 0;
      let k = 0;
      for (const down of [0.2, 0.35, 0.5, 0.65, 0.8])
        for (const which of [0, 1, 2, 3, 4]) {
          const key = (await OUTLINE.drawn(page)).filter((d) => !d.receipt).at(which)!.key;
          const gap = [0, 30, 60, 0, 120][k++ % 5]!;
          // What the panel's anchoring is while the receipt is held: read just after the press, inside removeAndReturn's own wait.
          const got = await removeAndReturn(page, cdp, OUTLINE, key, { how: "tap", n: 6, gap, hold: 0 }, { how: "tap", n: 2, gap: 0, hold: 0 }, down);
          if (got.skipped) skipped++;
          else made++;
          wrong.push(...got.wrong);
          anchors.add(await page.evaluate(() => { let e: HTMLElement | null = document.querySelector("ol.bw-plan__steps"); const out: string[] = []; for (; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) out.push(`${e.className.split(" ")[0]}:${getComputedStyle(e).overflowAnchor}`); return out.join(","); }));
        }
      note({ p: "G7", project: info.project.name, size, forced, made, skipped, wrongCount: wrong.length, wrong: wrong.slice(0, 6), anchorsAfter: [...anchors] });
      if (forced) return; // A control: what it shows is recorded and read in the review.
      expect(wrong).toEqual([]);
      expect(made).toBeGreaterThanOrEqual(10);
    });

/* ================================================================== G8: where a receipt is drawn, and where its item returns */

for (const list of LISTS)
  test(`G8 ${list.name}: every earlier item removed, one added, the last earlier one removed: where its receipt is drawn and where it returns`, async ({ page }, info) => {
    test.skip(BASELINE, "main has no receipts");
    await list.ready(page, "1440x900");
    const first = (await list.drawn(page)).map((d) => d.key);
    const click = async (sel: string) => {
      await page.locator(sel).click();
      await page.keyboard.press("Shift");
    };
    for (const key of first.slice(0, 4)) {
      await click(await list.removeSel(page, key));
      await expect.poll(() => list.receiptSel(page, key)).not.toBeNull();
    }
    if (list === EXAMPLES) {
      await page.getByTestId("add-example").click();
      await expect(page.getByTestId("example-new-example")).toBeVisible();
    } else {
      await page.getByTestId("flow-plan-add").click();
      await page.getByTestId("flow-plan-title-1").fill("Added later");
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    }
    const added = list === EXAMPLES ? "new-example" : "Added later";
    const beforeLast = await list.drawn(page);
    const last = first[4]!;
    await click(await list.removeSel(page, last));
    await expect.poll(() => list.receiptSel(page, last)).not.toBeNull();
    const afterLast = await list.drawn(page);
    await page.screenshot({ path: `${process.env.RV_SHOTS ?? "."}/g8-${list === EXAMPLES ? "example" : "outline"}-${info.project.name}-receipts.png` }).catch(() => {});
    await click(part((await list.receiptSel(page, last))!, "back"));
    await expect.poll(() => list.receiptSel(page, last)).toBeNull();
    const afterBack = await list.drawn(page);
    const live = (await list.items(page)).map(list.keyOf);
    // Then every other one, first removed first.
    for (const key of first.slice(0, 4)) {
      await click(part((await list.receiptSel(page, key))!, "back"));
      await expect.poll(() => list.receiptSel(page, key)).toBeNull();
    }
    const end = (await list.items(page)).map(list.keyOf);
    const drawnWhereItReturned = same(afterBack, afterLast.map((d) => (d.key === last ? { key: last, receipt: false } : d)));
    note({ p: "G8", project: info.project.name, list: list.name, beforeLast, afterLast, afterBack, live, end, drawnWhereItReturned });
    // The contract's rule holds for what is kept: the last one returns directly before the nearest item that came after it and is still there.
    expect(live, "returned directly before the item that came after it").toEqual([last, added]);
    expect(end, "everything back, in its first order, the added one last").toEqual([...first, added]);
  });

/* ================================================================== G9: G8's corner, pressed again and again */

for (const list of LISTS)
  for (const [size, how] of [["360x640", "tap"], ["390x844", "tap"], ["1440x900", "mouse"]] as const)
    for (const [n, gap] of [[3, 0], [3, 80], [6, 150]] as const)
      test(`G9 ${list.name} ${size} ${how}: every earlier item removed and two added, then the last earlier one's Remove pressed ${n} times ${gap} ms apart`, async ({ page }, info) => {
        test.skip(BASELINE, "main has no receipts");
        test.setTimeout(240_000);
        await list.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        await recording(page);
        const first = (await list.drawn(page)).map((d) => d.key);
        for (const key of first.slice(0, 4)) {
          await page.locator(await list.removeSel(page, key)).click();
          await page.keyboard.press("Shift");
          await expect.poll(() => list.receiptSel(page, key)).not.toBeNull();
        }
        if (list === EXAMPLES) {
          await page.getByTestId("add-example").click();
          await expect(page.getByTestId("example-new-example")).toBeVisible();
          await page.getByTestId("add-example").click();
          await expect(page.getByTestId("example-new-example-2")).toBeVisible();
        } else {
          for (const [i, title] of [[1, "Added A"], [2, "Added B"]] as const) {
            await page.getByTestId("flow-plan-add").click();
            await page.getByTestId(`flow-plan-title-${i}`).fill(title);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          }
        }
        const last = first[4]!;
        const liveBefore = (await list.items(page)).map(list.keyOf);
        const got = await removeAndReturn(page, cdp, list, last, { how, n, gap, hold: 0 }, { how, n: 1, gap: 0, hold: 0 }, 0.35);
        const liveAfter = (await list.items(page)).map(list.keyOf);
        const kinds = [...new Set(got.wrong.flatMap((w) => Object.keys(w).filter((k) => !["list", "key", "how", "n", "gap", "hold", "down"].includes(k))))];
        note({ p: "G9", project: info.project.name, list: list.name, size, how, n, gap, skipped: got.skipped ?? null, liveBefore, liveAfter, kinds, wrong: got.wrong.slice(0, 4) });
        expect(got.skipped ?? null).toBeNull();
        // What must hold whatever is drawn: the presses took one item, and none of them reached another control.
        expect(got.wrong.filter((w) => "lost" in w || "laterPressesReached" in w || "underThePress" in w)).toEqual([]);
      });
