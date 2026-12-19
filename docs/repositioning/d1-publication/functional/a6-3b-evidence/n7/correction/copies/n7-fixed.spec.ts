/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md; A6.3-ARCHITECTURE.md sections 4.1 to 4.3, D8): two
 * real pages of one browser context, sharing this origin's storage and Web Locks, as two tabs do. Experimental build
 * only, A2UI 0.9.1; shadcn/ui. Agent-free and local; every value is synthetic.
 *
 * A restore is held at a chosen point by this page's own means: the page's `crypto.subtle.digest` waits (the digests
 * are taken once every key is staged, before the journal says "staged"), or the other page holds the project list's
 * Web Lock (the restore waits for it to add the project). Nothing in Composer is changed.
 *
 * - R8, N4  Same-name, repeated and simultaneous restores, of the same file and of different files: a project each.
 * - N5      Another tab creates, renames, duplicates and removes during a restore: the restore ends listed, and no
 *           project's content changes.
 * - N6      A live restore in another tab is never cleaned; an old journal whose lock is held is left alone, and is
 *           cleaned once the lock is free (the negative control).
 * - N7      A tab closed or reloaded before staging finished, after staging, and after the commit: removed, offered
 *           back, and listed.
 * - N13     Storage cleared by another tab: before the commit, not restored; after it, listed with no content.
 * - D8      Another tab changes the project while Save a copy is open: nothing downloads; the dialog says so and shows
 *           the copy as it is now; the next press downloads it.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
import { start } from "/home/user/dspack-studio/e2e/v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, download, keysOf, listedIds, local, newIds, openSave, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "/home/user/dspack-studio/e2e/a6-3b";

const NAME = "Pilot copy";
const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
/** Every key a restore of a seeded copy leaves for its project, once listed. */
const contentOf = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();

async function second(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await start(page, { blocks: true });
  await toProjects(page);
  return page;
}

/** Hold this page's next restore once every key is staged, before its journal says "staged". */
async function holdBeforeStaged(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    const known = new Set(Object.keys(localStorage).filter((k) => k.endsWith(".restoring")));
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    w.__gate = new Promise((open) => (w.__open = open));
    w.__held = false;
    crypto.subtle.digest = (async (...args: Parameters<SubtleCrypto["digest"]>) => {
      if (Object.keys(localStorage).some((k) => k.endsWith(".restoring") && !known.has(k))) {
        w.__held = true;
        await w.__gate;
      }
      return digest(...args);
    }) as SubtleCrypto["digest"];
  });
}
const held = (page: Page) => expect.poll(() => page.evaluate(() => (window as unknown as { __held: boolean }).__held), { timeout: 30_000 }).toBe(true);
const release = (page: Page) => page.evaluate(() => (window as unknown as { __open: () => void }).__open());

/** Hold a Web Lock in this page until `free`. */
const hold = (page: Page, name: string) =>
  page.evaluate(
    (n) =>
      new Promise<void>((granted) => {
        void navigator.locks.request(n, () => {
          granted();
          return new Promise<void>((free) => ((window as unknown as Record<string, unknown>).__free = free));
        });
      }),
    name,
  );
const free = (page: Page) => page.evaluate(() => (window as unknown as { __free: () => void }).__free());

const journalOf = async (page: Page, id: string) => {
  const text = (await local(page))[`${WORKSPACE}project.${id}.restoring`];
  return text ? (JSON.parse(text) as { data: { stage: string } }).data : null;
};
/** The one restore journal that was not there before. */
const newJournal = async (page: Page, before: string[]) => {
  let id = "";
  await expect
    .poll(async () => {
      id = newIds(before, (await storedKeys(page)).filter((k) => k.endsWith(".restoring")))[0] ?? "";
      return id;
    }, { timeout: 30_000 })
    .not.toBe("");
  return id;
};
/** Projects shown again in this page, so that it looks for restores that did not finish. */
async function reshow(page: Page) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await toProjects(page);
}
/** No tab of this origin holds or waits for this Web Lock now (navigator.locks.query sees every tab). */
const lockIdle = (page: Page, name: string) =>
  expect
    .poll(
      () =>
        page.evaluate(async (n) => {
          const q = await navigator.locks.query();
          return [...(q.held ?? []), ...(q.pending ?? [])].filter((l) => l.name === n).length;
        }, name),
      { timeout: 30_000 },
    )
    .toBe(0);
/**
 * N7 only (A6.3b.md section 19.4): as `reshow`, with one precondition. A tab reloaded with a project open renders Projects
 * for a moment before it reopens the project, and that look at the restores takes each restore's lock briefly; a look
 * that finds the lock held leaves that restore alone (A6.3-ARCHITECTURE.md section 5: "Its lock is held | Live. Left
 * alone"). Projects is shown only once this page has reopened its project and no look at this restore's lock is held or
 * waiting in any tab, so that the showing asserted is one whose look finds the lock free.
 */
async function reshowOnceIdle(page: Page, id: string) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await expect(page.getByTestId("build-frame")).toBeVisible();
  await lockIdle(page, `composer.experimental.restore.${id}`);
  await toProjects(page);
}


import { appendFileSync } from "node:fs";
/* ---- verification hooks (untracked copy only); no-ops unless N7_MODE is set ---- */
const MODE = process.env.N7_MODE ?? "";
const OBS_OUT = process.env.N7_OBS ?? "/tmp/claude-0/s/011906504873/scratchpad/n7c/obs.jsonl";
/** In a document whose tab's sessionStorage has n7probe = ms: its first ifAvailable look at a restore lock runs its callback ms later. */
function slowFirstLook() {
  const ms = Number(sessionStorage.getItem("n7probe") || 0);
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!ms || !locks) return;
  const orig = locks.request.bind(locks);
  let done = false;
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    if (!done && typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) {
      done = true;
      const cb = b as (lock: unknown) => unknown;
      return orig(name, a, async (lock: unknown) => {
        if (lock) await new Promise((r) => setTimeout(r, ms));
        return cb(lock);
      });
    }
    return orig(name, a, b);
  };
}
/** NC2: in a document whose tab's sessionStorage has n7refuse, every ifAvailable look at a restore lock is refused without asking. */
function refuseRestoreLooks() {
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!sessionStorage.getItem("n7refuse") || !locks) return;
  const orig = locks.request.bind(locks);
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    if (typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) return Promise.resolve().then(() => (b as (l: unknown) => unknown)(null));
    return orig(name, a, b);
  };
}
/** OBS: observation only; every restore-lock request, grant and callback end, with the browser's shared clock. */
function observe() {
  const w = window as unknown as Record<string, unknown>;
  const docId = Math.random().toString(36).slice(2, 8);
  w.__docId = docId;
  const now = () => Math.round((performance.timeOrigin + performance.now()) * 1000) / 1000;
  const log = (e: Record<string, unknown>) => console.log("LOCKLOG " + JSON.stringify({ t: now(), doc: docId, ...e }));
  w.__mark = (what: string) => log({ ev: "mark", what });
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (!locks) return;
  const orig = locks.request.bind(locks);
  locks.request = (name: unknown, a: unknown, b?: unknown) => {
    const cb = (typeof a === "function" ? a : b) as (lock: unknown) => unknown;
    const seq = Math.random().toString(36).slice(2, 7);
    const mine = typeof name === "string" && name.startsWith("composer.experimental.restore.");
    if (mine) log({ ev: "request", name, seq });
    const wrapped = (lock: unknown) => {
      if (mine) log({ ev: lock ? "granted" : "not-granted", name, seq });
      const r = cb(lock);
      if (mine) Promise.resolve(r).finally(() => log({ ev: "ended", name, seq })).catch(() => {});
      return r;
    };
    return typeof a === "function" ? orig(name, wrapped) : orig(name, a, wrapped);
  };
}
const LOG: Array<Record<string, unknown>> = [];
let FROM = 0;
async function injectStart(page: Page, context: BrowserContext) {
  await context.addInitScript(slowFirstLook);
  await context.addInitScript(refuseRestoreLooks);
  if (MODE.startsWith("OBS")) {
    await context.addInitScript(observe);
    context.on("console", (m) => {
      const t = m.text();
      if (t.startsWith("LOCKLOG ")) LOG.push(JSON.parse(t.slice(8)));
    });
  }
}
async function beforeBReload(b: Page) {
  if (MODE === "A4") await b.evaluate(() => sessionStorage.setItem("n7probe", "4000"));
  FROM = LOG.at(-1)?.t as number ?? 0;
}
async function beforePageShowing(b: Page, page: Page, staged: string) {
  if (MODE === "B15") await page.evaluate(() => sessionStorage.setItem("n7probe", "1500"));
  if (MODE === "NC1") await page.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)).forEach((k) => localStorage.removeItem(k)), staged);
  if (MODE === "NC2") await page.evaluate(() => sessionStorage.setItem("n7refuse", "1"));
  if (MODE === "NC3") await hold(b, `composer.experimental.restore.${staged}`);
}
async function afterPageShowing(page: Page) {
  await page.evaluate(() => {
    sessionStorage.removeItem("n7probe");
    sessionStorage.removeItem("n7refuse");
  });
}
async function recordLooks(page: Page, staged: string) {
  if (!MODE.startsWith("OBS")) return;
  const name = `composer.experimental.restore.${staged}`;
  const pageDoc = await page.evaluate(() => (window as unknown as { __docId: string }).__docId);
  const looks: Array<{ doc: string; seq: string; request: number; granted?: number; notGranted?: number; ended?: number }> = [];
  for (const e of LOG) {
    if (e.name !== name || (e.t as number) <= FROM) continue;
    let l = looks.find((x) => x.seq === e.seq);
    if (!l) looks.push((l = { doc: e.doc as string, seq: e.seq as string, request: e.t as number }));
    if (e.ev === "granted") l.granted = e.t as number;
    if (e.ev === "not-granted") l.notGranted = e.t as number;
    if (e.ev === "ended") l.ended = e.t as number;
  }
  const deciding = [...looks].reverse().find((l) => l.doc === pageDoc);
  const overlapping = deciding ? looks.filter((l) => l !== deciding && l.request <= (deciding.ended ?? deciding.notGranted ?? Infinity) && (l.ended ?? l.notGranted ?? Infinity) >= deciding.request).length : null;
  const before = deciding ? looks.filter((l) => l !== deciding && l.request < deciding.request) : [];
  const margin = deciding && before.length ? Math.round((deciding.request - Math.max(...before.map((l) => l.ended ?? l.notGranted ?? Infinity))) * 10) / 10 : null;
  appendFileSync(OBS_OUT, JSON.stringify({ mode: MODE, staged, pageDoc, from: FROM, raw: looks.map((l) => ({ ...l, request: Math.round(l.request - FROM), granted: l.granted && Math.round(l.granted - FROM), notGranted: l.notGranted && Math.round(l.notGranted - FROM), ended: l.ended && Math.round(l.ended - FROM) })), looks: looks.length, deciding: deciding ? (deciding.granted ? "granted" : "not-granted") : "none", overlapping, marginMs: margin }) + "\n");
}

test.describe("A6.3b: two tabs", () => {
  test("R8, N4: same-name, repeated and simultaneous restores, of the same file and of different files: a project each, with its own scope", async ({ page, context }) => {
    test.setTimeout(300_000);
    const pilot = await seededCopy(page, NAME);
    const other = await seededCopy(page, "Second copy", "astryx", true);
    const b = await second(context);
    for (const [first, then] of [
      [pilot.text, pilot.text],
      [pilot.text, other.text],
    ] as const) {
      await Promise.all([toProjects(page), toProjects(b)]);
      const was = await listedIds(page);
      await Promise.all([restoreThroughChooser(page, asUpload("one", first)), restoreThroughChooser(b, asUpload("two", then))]);
      await Promise.all([closeArrived(page), closeArrived(b)]);
      const added = (await listedIds(page)).filter((id) => !was.includes(id));
      expect(added).toHaveLength(2);
      for (const id of added) expect(await keysOf(page, id)).toEqual(contentOf(id));
      const names = (JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; name: string }>).filter((p) => added.includes(p.id)).map((p) => p.name).sort();
      expect(names).toEqual(first === then ? [NAME, NAME] : [NAME, "Second copy"]);
    }
    // Repeated: the same file once more, in one tab, is a third project of that name.
    const was = await listedIds(page);
    await toProjects(page);
    await restoreThroughChooser(page, asUpload("three", pilot.text));
    await closeArrived(page);
    const third = (await listedIds(page)).filter((id) => !was.includes(id));
    expect(third).toHaveLength(1);
    // Separate scopes: dismissing one copy's Compositions line leaves every other copy's alone.
    const pilots = (JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; name: string }>).filter((p) => p.name === NAME && p.id !== pilot.id).map((p) => p.id);
    expect(pilots.length).toBe(4);
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("restore-line-dismiss").click();
    const notices = Object.keys(await local(page)).filter((k) => k.endsWith(".restore-notice"));
    expect(notices).toEqual([`${WORKSPACE}project.${third[0]}.restore-notice`]);
  });

  test("N5: another tab creates, renames, duplicates and removes while a restore is held: the restore ends listed, and no project's content changes", async ({ page, context }) => {
    test.setTimeout(300_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);
    // A project to remove, made before.
    await page.getByTestId("new-project-open").click();
    await page.getByTestId("new-project-name").fill("To remove");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await toProjects(page);
    const stored = await local(page);
    const removeId = (JSON.parse(stored[PROJECTS_KEY]!) as Array<{ id: string; name: string }>).find((p) => p.name === "To remove")!.id;
    const pilotContent = Object.fromEntries((await keysOf(page, pilot.id)).map((k) => [k, stored[k]]));

    await holdBeforeStaged(b);
    const before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    await held(b);
    const id = await newJournal(page, before);
    expect((await journalOf(page, id))!.stage).toBe("staging");

    // Meanwhile, in the other tab: create, rename, duplicate, remove.
    await page.getByTestId("new-project-open").click();
    await page.getByTestId("new-project-name").fill("Made meanwhile");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await toProjects(page);
    await page.getByTestId(`project-menu-${pilot.id}`).click();
    await page.getByTestId(`project-rename-${pilot.id}`).click();
    await page.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
    await page.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
    await page.getByTestId(`project-menu-${pilot.id}`).click();
    await page.getByTestId(`project-duplicate-${pilot.id}`).click();
    await page.getByTestId(`project-menu-${removeId}`).click();
    await page.getByTestId(`project-delete-${removeId}`).click();
    await page.getByTestId(`project-delete-confirm-${removeId}`).click();
    await expect(page.getByTestId(`project-${removeId}`)).toHaveCount(0);

    await release(b);
    await closeArrived(b);
    const list = JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; name: string }>;
    const names = list.map((p) => p.name);
    expect(names).toContain("Made meanwhile");
    expect(names).toContain("Pilot copy, renamed");
    expect(names.filter((n) => n.startsWith("Pilot copy, renamed")).length).toBe(2);
    expect(names).not.toContain("To remove");
    expect(list.find((p) => p.id === id)?.name).toBe(NAME);
    expect(await keysOf(page, id)).toEqual(contentOf(id));
    const after = await local(page);
    for (const [k, v] of Object.entries(pilotContent)) expect(after[k], k).toBe(v);
  });

  test("N6: a live restore in another tab is never cleaned; an old journal whose lock is held is left alone, and cleaned once it is free", async ({ page, context }) => {
    test.setTimeout(240_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);
    await holdBeforeStaged(b);
    const before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    await held(b);
    const live = await newJournal(page, before);
    const staged = await keysOf(page, live);
    // Projects shown again in this tab looks for restores that did not finish: the live one is not one.
    await reshow(page);
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    expect(await keysOf(page, live)).toEqual(staged);
    await release(b);
    await closeArrived(b);
    expect(await listedIds(page)).toContain(live);

    // A journal dated years ago, "staging", with its lock held by the other tab.
    const old = "5e1d3c2a-0000-4000-8000-0000000a6b36";
    await page.evaluate(
      ([i, k]) => {
        localStorage.setItem(`composer.project.vocab.${i}`, JSON.stringify({ contract: {}, profile: {}, previewRegistry: "shadcn" }));
        localStorage.setItem(k!, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: i, name: "Years ago", description: "", startedAt: "2019-03-01T09:00:00.000Z", stage: "staging", keys: [] } }));
      },
      [old, `${WORKSPACE}project.${old}.restoring`] as const,
    );
    await hold(b, `composer.experimental.restore.${old}`);
    await reshow(page);
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    expect(await keysOf(page, old)).toEqual([`composer.project.vocab.${old}`, `${WORKSPACE}project.${old}.restoring`].sort());
    // Negative control: the lock is what kept it. Freed, the next look removes what never reached "staged".
    await free(b);
    await reshow(page);
    await expect.poll(() => keysOf(page, old)).toEqual([]);
  });

  test("N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed", async ({ page, context }) => {
    test.setTimeout(300_000);
    await injectStart(page, context);
    const pilot = await seededCopy(page, NAME);

    // Before staging finished: the tab closes. What it copied is removed when Projects is next shown.
    let b = await second(context);
    await holdBeforeStaged(b);
    let before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    await held(b);
    const early = await newJournal(page, before);
    await b.close();
    await reshowOnceIdle(page, early);
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    await expect.poll(() => keysOf(page, early)).toEqual([]);
    expect(await listedIds(page)).not.toContain(early);

    // After staging: the restore waits for the project list, and its tab reloads. Preserved and offered back.
    b = await second(context);
    await hold(page, PROJECTS_KEY);
    before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    const staged = await newJournal(page, before);
    await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
    await beforeBReload(b);
    await b.reload();
    await expect(b.getByTestId("build-frame")).toBeVisible();
    await free(page);
    await beforePageShowing(b, page, staged);
    await reshowOnceIdle(page, staged);
    await afterPageShowing(page);
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toHaveAttribute("data-id", staged);
    await recordLooks(page, staged);
    await expect(row).toContainText("A restore of “Pilot copy” did not finish.");
    await expect(page.getByTestId(`restore-finish-${staged}`)).toBeVisible();
    expect(await listedIds(page)).not.toContain(staged);
    expect((await keysOf(page, staged)).filter((k) => !k.endsWith(".restoring"))).toEqual(contentOf(staged));
    await page.getByTestId(`restore-finish-${staged}`).click();
    await closeArrived(page);
    expect(await listedIds(page)).toContain(staged);

    // After the commit: the tab closes as soon as the project is in the list. Listed, with all of it.
    await toProjects(page);
    await toProjects(b);
    const was = await listedIds(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    let late = "";
    await expect
      .poll(async () => {
        late = (await listedIds(page)).find((i) => !was.includes(i)) ?? "";
        return late;
      }, { timeout: 30_000, intervals: [5] })
      .not.toBe("");
    const journalLeft = (await journalOf(page, late)) !== null;
    await b.close();
    test.info().annotations.push({ type: "N7, after the commit", description: journalLeft ? "the tab closed with the journal still present" : "the tab closed after it removed the journal" });
    await reshowOnceIdle(page, late);
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    await expect.poll(() => keysOf(page, late)).toEqual(contentOf(late));
  });

  test("N13: storage cleared by another tab: before the commit, not restored; after it, listed with no content", async ({ page, context }) => {
    test.setTimeout(240_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);

    // Before the commit: cleared while the restore is held with every key staged.
    await holdBeforeStaged(b);
    let before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    await held(b);
    const early = await newJournal(page, before);
    await page.evaluate(() => localStorage.clear());
    await release(b);
    await expect(b.getByTestId("import-error")).toHaveText("“Pilot copy” was not restored: this browser’s storage for Composer changed while it was being copied. Nothing was added to your projects.");
    await expect(b.locator(".ph__next")).toHaveText("Restore the file again.");
    expect(await keysOf(page, early)).toEqual([]);
    expect(await listedIds(page)).not.toContain(early);

    // After it: cleared while the restore waits for the project list, staged and read back.
    await reshow(b);
    await hold(page, PROJECTS_KEY);
    before = await storedKeys(page);
    await restoreThroughChooser(b, asUpload(NAME, pilot.text));
    const late = await newJournal(page, before);
    await expect.poll(async () => (await journalOf(page, late))?.stage, { timeout: 30_000 }).toBe("staged");
    await page.evaluate(() => localStorage.clear());
    await free(page);
    const status = b.getByTestId("restore-status");
    await expect(status.or(b.getByTestId("import-error")).first()).toContainText("“Pilot copy” was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.");
    const row = b.getByTestId("restore-row-content-missing");
    await expect(row).toHaveAttribute("data-id", late);
    await expect(b.getByTestId(`restore-unlist-${late}`)).toBeVisible();
    await expect(b.getByTestId("what-arrived")).toHaveCount(0);
    expect(await listedIds(page)).toEqual([late]);
  });

  test("D8: another tab changes the project while Save a copy is open: nothing downloads, the dialog says so, and the next press saves it as it is now", async ({ page, context }) => {
    test.setTimeout(180_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);
    const dialog = await openSave(page, { card: pilot.id });
    await expect(dialog.getByTestId("save-ready")).toBeVisible();
    // The other tab renames it.
    await b.getByTestId(`project-menu-${pilot.id}`).click();
    await b.getByTestId(`project-rename-${pilot.id}`).click();
    await b.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
    await b.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
    let downloads = 0;
    page.on("download", () => downloads++);
    await page.getByTestId("save-confirm").click();
    await expect(dialog.getByTestId("save-changed")).toHaveText("This project changed in another tab. This is the copy as it is now.");
    await expect(dialog.getByTestId("save-ready")).toBeVisible();
    await page.waitForTimeout(1_500);
    expect(downloads).toBe(0);
    await expect(dialog).toBeVisible();
    const { text, name } = await download(page);
    expect(name).toBe("pilot-copy-renamed.composerproject.json");
    expect((JSON.parse(text) as { name: string }).name).toBe("Pilot copy, renamed");
    // From a card, Projects says it in its own status line.
    await expect(page.getByTestId("restore-status")).toHaveText("Saved a copy of “Pilot copy, renamed”.");
  });
});
