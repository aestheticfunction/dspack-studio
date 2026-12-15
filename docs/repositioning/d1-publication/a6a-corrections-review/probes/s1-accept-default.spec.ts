/**
 * A6a, S1: targeted independent acceptance. The DEFAULT build, through ordinary browser controls.
 *
 * Not part of the candidate. Copied into a scratch worktree's e2e/ folder as zz-a6a-s1-default.spec.ts beside the
 * original review's lib.ts (as zz-a6a-review-lib.ts, unchanged) and run on two built artifacts with the scratch config:
 * the previously reviewed candidate's (A6A_BUILD=previous, 3195e62) and the revised candidate's (A6A_BUILD=revised,
 * 88f686e). It OBSERVES and records to A6A_OUT; it asserts only what it needs to continue, so the same probe runs on
 * both builds and the verdict is read from the two records side by side.
 *
 * Every case opens a fresh browser context at the width it measures, from the start. Imports go through the page's own
 * Import button and the browser's file chooser.
 *
 * What is measured:
 *   - where the notice is in the viewport once Build has opened (top, bottom, ratio on screen), not merely that it is
 *     in the DOM; the page's scroll and how far Build can scroll;
 *   - every call the page makes to Element.scrollIntoView, counted from the page's first script (an init script wraps
 *     the method and records, for each call, whether the element holds the notice and what the notice said then).
 *     Playwright's own scrolling does not go through that method;
 *   - where keyboard focus is; what the browser stored.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import { BUILD, ITEM, SENTENCE, diff, importByChooser, leaked, look, projectFile, projects, record, section, snap, toProjects, upload } from "./zz-a6a-review-lib";

const SIZES = [
  [320, 640],
  [390, 844],
  [1440, 900],
] as const;
const settle = (page: Page, ms = 400) => page.waitForTimeout(ms);
const opened = async (page: Page, name: string) => {
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
  await settle(page);
};
const populated = (name: string, items: unknown[] = [ITEM]) => projectFile(name, { compositions: section(items) });
const SECOND_ITEM = { ...ITEM, definition: { ...ITEM.definition, id: "rv-refund" } };

async function fresh(browser: Browser, w: number, h: number) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  await context.addInitScript(() => {
    const win = window as unknown as { rvCalls: unknown[] };
    win.rvCalls = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, ...args: unknown[]) {
      const notice = document.querySelector('[data-testid="notice"]');
      win.rvCalls.push({
        holdsNotice: !!notice && (this === notice || this.contains(notice)),
        noticeThen: notice?.textContent?.slice(0, 64) ?? null,
        onBuild: !!document.querySelector('[data-testid="build-prompt"]'),
        scrollYThen: Math.round(window.scrollY),
        args: JSON.stringify(args),
      });
      return (original as (...a: unknown[]) => void).apply(this, args);
    };
  });
  const page = await context.newPage();
  await page.goto("/");
  await toProjects(page);
  return { context, page };
}

/** The calls the page has made to scrollIntoView so far: those on the notice's own wrapper, and any other. */
async function calls(page: Page) {
  const all = await page.evaluate(() => (window as unknown as { rvCalls: Array<{ holdsNotice: boolean; noticeThen: string | null; onBuild: boolean; scrollYThen: number; args: string }> }).rvCalls);
  return { onNotice: all.filter((c) => c.holdsNotice).length, other: all.filter((c) => !c.holdsNotice).length, list: all.filter((c) => c.holdsNotice) };
}

/** What a person would see and where they are: the notice's place, the scroll, the focus. */
async function measure(page: Page) {
  const l = await look(page);
  const max = await page.evaluate(() => Math.round(document.documentElement.scrollHeight - window.innerHeight));
  const c = await calls(page);
  return {
    notice: l.notice ? { saysNotKept: l.notice.text?.includes(SENTENCE) ?? false, text: l.notice.text?.slice(0, 96), top: l.notice.box?.top, bottom: l.notice.box?.bottom, ratioOnScreen: l.notice.box?.ratio, role: l.notice.role, live: l.notice.live } : null,
    scrollY: l.scrollY,
    maxScroll: max,
    focus: l.focus ? { tag: l.focus.tag, testid: l.focus.testid, insideNotice: l.focus.insideNotice } : null,
    project: l.project,
    importError: l.importError,
    overflowX: l.overflowX,
    scrollIntoViewOnNotice: c.onNotice,
    scrollIntoViewElsewhere: c.other,
  };
}

/** Projects, with Import brought to where a person can press it, then the file. Returns the scroll at the click. */
async function importFile(page: Page, label: string, body: unknown) {
  await toProjects(page);
  return importByChooser(page, upload(label, body));
}

const storage = (d: ReturnType<typeof diff>) => {
  const id = d.newProjects[0]?.id ?? "<none>";
  return {
    added: d.local.added.map((k) => k.replace(id, "<new>")),
    removed: d.local.removed,
    changed: d.local.changed,
    idb: d.idb,
    newProjects: d.newProjects.length,
    newProjectSource: d.newProjects[0]?.source ?? null,
    earlierEntriesByteIdentical: d.earlierEntriesByteIdentical,
    identical: d.identical,
  };
};

for (const [w, h] of SIZES) {
  test(`S1-D ${w}x${h}: the seven cases in the default build`, async ({ browser }) => {
    test.setTimeout(300_000);
    const out: Record<string, unknown> = { build: BUILD, viewport: [w, h] };

    // 1. The same populated file twice under the same name, then a third time; and what happens afterwards.
    {
      const { context, page } = await fresh(browser, w, h);
      const file = populated("Checkout copy");
      // An existing, unrelated project first: its records must not change.
      await importFile(page, "Earlier work", projectFile("Earlier work"));
      await opened(page, "Earlier work");
      const s0 = await snap(page);
      const at1 = await importFile(page, "Checkout copy", file);
      await opened(page, "Checkout copy");
      const first = await measure(page);
      const s1 = await snap(page);
      const at2 = await importFile(page, "Checkout copy", file);
      await opened(page, "Checkout copy");
      const second = await measure(page);
      const s2 = await snap(page);
      // Does anything arrive later and replace the notice or move the page again?
      await settle(page, 1500);
      const secondLater = await measure(page);
      // Scroll within Build, wait: is the disclosure brought back (the event consumed more than once)?
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await settle(page, 600);
      const afterScrollingDown = await measure(page);
      // Other views and back to Build, scrolled down each time: is an earlier disclosure replayed?
      const visits: Record<string, unknown> = {};
      for (const dest of ["nav-surfaces", "nav-flows", "nav-build"]) {
        const link = page.getByTestId(dest);
        if (!(await link.count()) || !(await link.first().isVisible())) { visits[dest] = "not on screen"; continue; }
        await link.first().click();
        await settle(page);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await settle(page, 500);
        const m = await measure(page);
        visits[dest] = { scrollY: m.scrollY, maxScroll: m.maxScroll, scrollIntoViewOnNotice: m.scrollIntoViewOnNotice, noticeSaysNotKept: m.notice?.saysNotKept };
      }
      const at3 = await importFile(page, "Checkout copy", file);
      await opened(page, "Checkout copy");
      const third = await measure(page);
      const s3 = await snap(page);
      const ids = projects(s3).filter((p) => p.name === "Checkout copy").map((p) => p.id);
      const earlier = projects(s0).find((p) => p.name === "Earlier work")!.id;
      out.sameFileTwice = {
        first: { clickedAt: at1.scrollY, ...first, storage: storage(diff(s0, s1)) },
        second: { clickedAt: at2.scrollY, ...second, storage: storage(diff(s1, s2)) },
        secondAfter1500ms: secondLater,
        afterScrollingDownInBuild: afterScrollingDown,
        afterVisitingOtherViews: visits,
        third: { clickedAt: at3.scrollY, ...third, storage: storage(diff(s2, s3)) },
        identities: { count: ids.length, distinct: new Set(ids).size === ids.length },
        earlierProjectRecordsByteIdentical: Object.keys(s0.local).filter((k) => k.includes(earlier)).every((k) => s3.local[k] === s0.local[k]),
        earlierProjectRecords: Object.keys(s0.local).filter((k) => k.includes(earlier)).length,
        leaks: leaked(s3),
        callsOnNotice: (await calls(page)).list,
      };
      await context.close();
    }

    // 2. Two different populated files under one project name (a newer save with more compositions).
    {
      const { context, page } = await fresh(browser, w, h);
      const s0 = await snap(page);
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const first = await measure(page);
      const s1 = await snap(page);
      await importFile(page, "Checkout copy newer", populated("Checkout copy", [ITEM, SECOND_ITEM]));
      await opened(page, "Checkout copy");
      const second = await measure(page);
      const s2 = await snap(page);
      const ids = projects(s2).filter((p) => p.name === "Checkout copy").map((p) => p.id);
      out.twoFilesOneName = {
        first: { ...first, storage: storage(diff(s0, s1)) },
        second: { ...second, storage: storage(diff(s1, s2)) },
        identities: { count: ids.length, distinct: new Set(ids).size === ids.length },
        leaks: leaked(s2),
        refundStored: Object.values(s2.local).some((v) => v.includes("rv-refund")),
      };
      await context.close();
    }

    // 3. An ordinary file after a populated one; and an ordinary file alone, for what an ordinary import leaves.
    {
      const alone = await fresh(browser, w, h);
      const atAlone = await importFile(alone.page, "Plain file", projectFile("Plain file"));
      await opened(alone.page, "Plain file");
      const ordinaryAlone = { clickedAt: atAlone.scrollY, ...(await measure(alone.page)) };
      await alone.context.close();

      const { context, page } = await fresh(browser, w, h);
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const before = await measure(page);
      const at = await importFile(page, "Plain file", projectFile("Plain file"));
      await opened(page, "Plain file");
      const after = await measure(page);
      out.ordinaryAfterPopulated = { ordinaryAlone, populated: before, ordinary: { clickedAt: at.scrollY, ...after } };
      await context.close();
    }

    // 4. Opening another project after a populated import (not an import: its own "Opened …" notice).
    {
      const { context, page } = await fresh(browser, w, h);
      await importFile(page, "Earlier work", projectFile("Earlier work"));
      await opened(page, "Earlier work");
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const before = await measure(page);
      await toProjects(page);
      const s = await snap(page);
      const other = projects(s).find((p) => p.name === "Earlier work")!;
      const row = page.getByTestId(`project-open-${other.id}`);
      await row.scrollIntoViewIfNeeded();
      const clickedAt = await page.evaluate(() => Math.round(window.scrollY));
      await row.click();
      await opened(page, "Earlier work");
      const after = await measure(page);
      const s2 = await snap(page);
      out.openingAnotherProject = { populated: before, clickedAt, opened: after, storageChangedKeys: diff(s, s2).local.changed, storageAdded: diff(s, s2).local.added };
      await context.close();
    }

    // 5. An ordinary file whose project name contains the P4 sentence: first, and after a populated import.
    {
      const name = `Copy notes: ${SENTENCE}`;
      const a = await fresh(browser, w, h);
      const at = await importFile(a.page, "Copy notes", projectFile(name));
      await opened(a.page, "Copy notes");
      const first = { clickedAt: at.scrollY, ...(await measure(a.page)) };
      await a.context.close();

      const { context, page } = await fresh(browser, w, h);
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const before = await measure(page);
      const at2 = await importFile(page, "Copy notes", projectFile(name));
      await opened(page, "Copy notes");
      const after = await measure(page);
      out.nameContainsTheSentence = { asFirstImport: first, afterAPopulatedImport: { populated: before, ordinary: { clickedAt: at2.scrollY, ...after } } };
      await context.close();
    }

    // 6. A refused import, then a cancelled chooser, after a populated import.
    {
      const { context, page } = await fresh(browser, w, h);
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const before = await measure(page);
      await toProjects(page);
      const s0 = await snap(page);
      const at = await importByChooser(page, upload("Bad", { ...populated("Bad"), composerProjectExport: "0.2" }));
      await expect(page.getByTestId("import-error")).toBeVisible();
      await settle(page);
      const refused = await measure(page);
      const s1 = await snap(page);
      await page.getByTestId("import-project").scrollIntoViewIfNeeded();
      const atCancel = await page.evaluate(() => Math.round(window.scrollY));
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
      await chooser.setFiles([]);
      await settle(page, 600);
      const cancelled = await measure(page);
      const s2 = await snap(page);
      // And the next populated import after them: is it still disclosed on screen?
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const next = await measure(page);
      out.refusedThenCancelled = {
        populated: before,
        refused: { clickedAt: at.scrollY, ...refused, storageIdentical: diff(s0, s1).identical },
        cancelled: { clickedAt: atCancel, ...cancelled, storageIdentical: diff(s1, s2).identical },
        nextPopulated: next,
      };
      await context.close();
    }

    // 7. By keyboard: Import reached and pressed with the keyboard, twice; where focus is afterwards.
    {
      const { context, page } = await fresh(browser, w, h);
      // The chooser is waited for with its own short limit, and what held focus when Enter was pressed is recorded, so
      // that a press that opens no chooser is seen for what it is (see REVIEW.md, harness errors).
      const byKeyboard = async () => {
        await toProjects(page);
        const button = page.getByTestId("import-project");
        await button.scrollIntoViewIfNeeded();
        await button.focus();
        const focusAtPress = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null);
        const waiting = page.waitForEvent("filechooser", { timeout: 15_000 }).catch(() => null);
        await page.keyboard.press("Enter");
        const chooser = await waiting;
        if (!chooser) return { noChooser: true, focusAtPress, focusAfter: await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null) };
        await chooser.setFiles(upload("Keyboard copy", populated("Keyboard copy")));
        await opened(page, "Keyboard copy");
        return { focusAtPress, ...(await measure(page)) };
      };
      const first = await byKeyboard();
      const second = await byKeyboard();
      out.byKeyboard = { first, second };
      await context.close();
    }

    // 8. A reload, then an ordinary import: nothing from before the reload is acted on.
    {
      const { context, page } = await fresh(browser, w, h);
      await importFile(page, "Checkout copy", populated("Checkout copy"));
      await opened(page, "Checkout copy");
      const before = await measure(page);
      const stored = await snap(page);
      await page.reload();
      await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
      await settle(page, 800);
      const reloaded = await measure(page);
      const at = await importFile(page, "Plain file", projectFile("Plain file"));
      await opened(page, "Plain file");
      const ordinary = await measure(page);
      out.reload = {
        populated: before,
        afterReload: reloaded,
        ordinaryAfterReload: { clickedAt: at.scrollY, ...ordinary },
        anyStoredKeyOrValueNamesTheEvent: Object.entries(stored.local).some(([k, v]) => /importDisclosure/i.test(k) || /importDisclosure/i.test(v)),
        sessionStorageKeys: await page.evaluate(() => Object.keys(sessionStorage)),
      };
      await context.close();
    }

    record(`s1-accept-default-${BUILD}-${w}`, out);
  });
}
