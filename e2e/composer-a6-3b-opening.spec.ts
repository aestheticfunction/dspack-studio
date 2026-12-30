/**
 * The concurrent-restore correction (docs/repositioning/d1-publication/functional/A7-CORRECTIONS.md, section 2; found
 * while investigating CI run 52419476652's failure in composer-a6-3b-tabs.spec.ts "R8, N4", which stays as it was): opening the project a
 * restore has just listed writes the project list too, and waits for the list's Web Lock as the restore's own adding
 * does. Experimental build only, A2UI 0.9.1. Agent-free and local; every value is synthetic.
 *
 * The order is arranged with the lock alone, by a third tab that asks for it and holds it, as another restore does.
 * Nothing in Composer is changed, slowed or replaced, and no test here depends on winning a race: before the correction
 * the opening wrote the list while another tab held its lock, on every run.
 *
 * - O1  Restore a copy in two tabs, the same file and different files: the opening waits its turn, and is written from
 *       the list as read under the lock, with the project the other tab added in between.
 * - O2  Finish restoring, the same.
 * - O3  The lock cannot be asked for when the restored project is to be opened: it is said to be restored, it is
 *       listed, nothing is lost, and its card opens it with What arrived.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { start } from "./v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, download, keysOf, listedIds, local, newIds, openSave, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "./a6-3b";

const NAME = "Pilot copy";
const OTHER = "Second copy";
const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
/** Every key a restore of a seeded copy leaves for its project, once listed. */
const contentOf = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();

/** In every page, before the application: records each read and write of the project list, and in which hold of its lock (0: in none). */
function watchList() {
  const LIST = "composer.projects.v1";
  const seen = { log: [] as Array<{ op: "read" | "write"; hold: number; ids: string[] }>, hold: 0, holds: 0 };
  (window as unknown as { __list: typeof seen }).__list = seen;
  const ids = (text: string | null) => (JSON.parse(text ?? "[]") as Array<{ id: string }>).map((p) => p.id);
  const { getItem, setItem } = Storage.prototype;
  Storage.prototype.getItem = function (key) {
    const value = getItem.call(this, key);
    if (this === localStorage && key === LIST) seen.log.push({ op: "read", hold: seen.hold, ids: ids(value) });
    return value;
  };
  Storage.prototype.setItem = function (key, value) {
    if (this === localStorage && key === LIST) seen.log.push({ op: "write", hold: seen.hold, ids: ids(value) });
    return setItem.call(this, key, value);
  };
  const request = LockManager.prototype.request as (...args: unknown[]) => Promise<unknown>;
  LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
    if (name !== LIST) return request.call(this, name, ...rest);
    const work = rest.pop() as (lock: unknown) => unknown;
    return request.call(this, name, ...rest, async (lock: unknown) => {
      seen.hold = ++seen.holds;
      try {
        return await work(lock);
      } finally {
        seen.hold = 0;
      }
    });
  } as LockManager["request"];
}
type Entry = { op: "read" | "write"; hold: number; ids: string[] };
const listLog = (page: Page) => page.evaluate(() => (window as unknown as { __list: { log: Entry[] } }).__list.log) as Promise<Entry[]>;
const forget = (page: Page) => page.evaluate(() => void ((window as unknown as { __list: { log: Entry[] } }).__list.log.length = 0));

async function tab(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await start(page, { blocks: true });
  await toProjects(page);
  return page;
}

/** The third tab asks for the project list's lock under a name of its own, and holds it from its turn until `free`. */
const ask = (page: Page, as: string) =>
  page.evaluate(
    ([list, name]) => {
      const w = window as unknown as Record<string, { list?: string | null; free?: () => void }>;
      const mine: { list?: string | null; free?: () => void } = (w[name!] = {});
      void navigator.locks.request(list!, () => new Promise<void>((free) => Object.assign(mine, { list: localStorage.getItem(list!), free })));
    },
    [PROJECTS_KEY, as] as const,
  );
const isHeld = (page: Page, as: string) => expect.poll(() => page.evaluate((name) => !!(window as unknown as Record<string, { free?: unknown }>)[name]!.free, as)).toBe(true);
const free = (page: Page, as: string) => page.evaluate((name) => (window as unknown as Record<string, { free: () => void }>)[name]!.free(), as);
/** How many requests, in any tab, wait for the project list's lock. */
const waiting = (page: Page) => page.evaluate(async (name) => ((await navigator.locks.query()).pending ?? []).filter((l) => l.name === name).length, PROJECTS_KEY);
const idle = (page: Page) =>
  expect
    .poll(() => page.evaluate(async () => { const q = await navigator.locks.query(); return [...(q.held ?? []), ...(q.pending ?? [])].map((l) => l.name).filter((n) => /^composer\.(projects\.v1|experimental\.restore\.)/.test(n ?? "")); }))
    .toEqual([]);

/**
 * `begin` starts a restore, or Finish restoring, in tab `a` while the third tab holds the list's lock; tab `b` restores
 * `then`. The turns are: `a` adds; the third tab holds the lock again; `b` adds; `a` opens; `b` opens.
 */
async function interleaved(a: Page, b: Page, third: Page, begin: () => Promise<void>, then: string) {
  const was = await listedIds(a);
  await begin();
  await expect.poll(() => waiting(third)).toBe(1); // a: waits to add its project
  await ask(third, "again");
  await expect.poll(() => waiting(third)).toBe(2);
  await restoreThroughChooser(b, asUpload("two", then));
  await expect.poll(() => waiting(third)).toBe(3); // b: waits to add its project
  await free(third, "first"); // a adds its project; then the third tab holds the lock
  await isHeld(third, "again");
  await expect.poll(() => waiting(third), "the restore's own opening waits for the project list's lock").toBe(2); // b's adding, then a's opening
  const [then_, now] = await third.evaluate((k) => [(window as unknown as Record<string, { list: string | null }>).again!.list, localStorage.getItem(k)], PROJECTS_KEY);
  expect(now, "nothing writes the list while another tab holds its lock").toBe(then_);
  const [mine] = (await listedIds(third)).filter((id) => !was.includes(id));
  expect(mine).toBeTruthy();
  await expect(a.getByTestId("what-arrived")).toHaveCount(0);

  await free(third, "again");
  await Promise.all([closeArrived(a), closeArrived(b)]);
  const added = (await listedIds(a)).filter((id) => !was.includes(id));
  expect(added).toHaveLength(2);
  const theirs = added.find((id) => id !== mine)!;

  // Every write of the list by either restore: inside the lock, from the list as read in that same hold.
  for (const page of [a, b]) {
    const log = await listLog(page);
    const writes = log.map((e, at) => ({ ...e, at })).filter((e) => e.op === "write");
    expect(writes, "the adding and the opening").toHaveLength(2);
    for (const w of writes) {
      expect(w.hold, "written holding the lock").toBeGreaterThan(0);
      const read = log.slice(0, w.at).filter((e) => e.op === "read").at(-1)!;
      expect(read.hold, "from a read in the same hold").toBe(w.hold);
      expect([...read.ids, mine, theirs]).toEqual(expect.arrayContaining(w.ids));
      expect(w.ids, "and drops nothing that was read").toEqual(expect.arrayContaining(read.ids));
    }
  }
  // a's opening was written after b's adding, and holds b's project.
  expect((await listLog(a)).filter((e) => e.op === "write").at(-1)!.ids).toEqual(expect.arrayContaining([mine, theirs]));
  await idle(third);
  return { mine: mine!, theirs };
}

/** Both projects: every key, no name of the other's, and a copy saved from each equal to the file it was restored from. */
async function complete(page: Page, projects: Array<{ id: string; file: string; name: string }>) {
  const all = await local(page);
  for (const { id, name } of projects) {
    expect(await keysOf(page, id)).toEqual(contentOf(id));
    expect((JSON.parse(all[PROJECTS_KEY]!) as Array<{ id: string; name: string }>).find((p) => p.id === id)?.name).toBe(name);
    for (const other of projects) if (other.id !== id) for (const key of contentOf(id)) expect(all[key], `${key} names the other project`).not.toContain(other.id);
  }
  await toProjects(page);
  for (const { id, file } of projects) {
    await openSave(page, { card: id });
    const saved = JSON.parse((await download(page)).text) as Record<string, unknown>;
    const from = JSON.parse(file) as Record<string, unknown>;
    expect({ ...saved, exportedAt: null }).toEqual({ ...from, exportedAt: null });
  }
  // Scope: what the designer then does in one leaves every record of the other as it was.
  const [one, other] = projects as [{ id: string }, { id: string }];
  const before = await local(page);
  await page.getByTestId(`project-open-${one.id}`).click();
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("restore-line-dismiss").click();
  const after = await local(page);
  expect(after).toHaveProperty([`${WORKSPACE}project.${one.id}.restore-notice`]);
  for (const key of contentOf(other.id)) expect(after[key]).toBe(before[key]);
  expect(after).not.toHaveProperty([`${WORKSPACE}project.${other.id}.restore-notice`]);
}

test.describe("A restore's own opening and the project list's lock", () => {
  for (const which of ["the same file", "different files"] as const) {
    test(`O1 ${which}: the opening waits for the lock another tab holds, and is written from the list as read under it`, async ({ page, context }) => {
      test.setTimeout(240_000);
      await context.addInitScript(watchList);
      const pilot = await seededCopy(page, NAME);
      const other = which === "the same file" ? { text: pilot.text, name: NAME } : { text: (await seededCopy(page, OTHER, "astryx", true)).text, name: OTHER };
      const b = await tab(context);
      const third = await tab(context);
      await ask(third, "first");
      await isHeld(third, "first");
      await Promise.all([forget(page), forget(b)]);
      const { mine, theirs } = await interleaved(page, b, third, () => restoreThroughChooser(page, asUpload("one", pilot.text)), other.text);
      await complete(page, [{ id: mine, file: pilot.text, name: NAME }, { id: theirs, file: other.text, name: other.name }]);
    });
  }

  test("O2: Finish restoring opens what it listed the same way", async ({ page, context }) => {
    test.setTimeout(240_000);
    await context.addInitScript(watchList);
    const pilot = await seededCopy(page, NAME);
    const other = await seededCopy(page, OTHER, "astryx", true);
    const b = await tab(context);
    const third = await tab(context);
    const before = await storedKeys(page);
    await ask(third, "first");
    await isHeld(third, "first");
    // A restore whose tab is reloaded while it waits to add its project: everything is copied, nothing is listed.
    await restoreThroughChooser(page, asUpload("one", pilot.text));
    await expect.poll(() => waiting(third)).toBe(1);
    const [id] = newIds(before, await storedKeys(page));
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await toProjects(page);
    const finish = page.getByTestId(`restore-finish-${id}`);
    await expect(finish).toBeVisible();
    await expect.poll(() => waiting(third)).toBe(0);
    const copied = await local(page);
    await Promise.all([forget(page), forget(b)]);
    const { mine, theirs } = await interleaved(page, b, third, () => finish.click(), other.text);
    expect(mine).toBe(id);
    const now = await local(page);
    for (const key of contentOf(id!)) expect(now[key], key).toBe(copied[key]);
    await complete(page, [{ id: mine, file: pilot.text, name: NAME }, { id: theirs, file: other.text, name: OTHER }]);
  });

  for (const how of ["Restore a copy", "Finish restoring"] as const) {
    test(`O3 ${how}: the lock cannot be asked for when the project is to be opened: said to be restored, listed and whole; its card opens it with What arrived`, async ({ page }) => {
      test.setTimeout(240_000);
      const pilot = await seededCopy(page, NAME);
      const before = await storedKeys(page);
      const was = await listedIds(page);
      // The page's requests for the list's lock from the `n`th on are refused by the browser; every other works as usual.
      const refuse = (n: number) =>
        page.evaluate(
          ([list, from]) => {
            const w = window as unknown as { __request?: LockManager["request"] };
            const request = (w.__request ??= LockManager.prototype.request) as (...args: unknown[]) => Promise<unknown>;
            let asked = 0;
            LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
              return name === list && ++asked >= (from as number) ? Promise.reject(new TypeError("injected: registry lock")) : request.call(this, name, ...rest);
            } as LockManager["request"];
          },
          [PROJECTS_KEY, n] as const,
        );
      if (how === "Finish restoring") {
        await refuse(1);
        await restoreThroughChooser(page, asUpload("one", pilot.text));
        await expect(page.getByTestId("restore-row-did-not-finish")).toBeVisible();
        const [staged] = newIds(before, await storedKeys(page));
        await refuse(2);
        await page.getByTestId(`restore-finish-${staged}`).click();
      } else {
        await refuse(2);
        await restoreThroughChooser(page, asUpload("one", pilot.text));
      }
      await expect(page.getByTestId("restore-status")).toHaveText(how === "Finish restoring" ? `“${NAME}” was added to your projects.` : `Restored “${NAME}”.`);
      await expect(page.getByTestId("restore-rows")).toHaveCount(0);
      await expect(page.getByTestId("what-arrived")).toHaveCount(0);
      const [id] = (await listedIds(page)).filter((x) => !was.includes(x));
      expect(await keysOf(page, id!)).toEqual(contentOf(id!));
      await expect(page.getByTestId("import-project")).toBeFocused();
      await page.getByTestId(`project-open-${id}`).click();
      await closeArrived(page);
      expect((await listedIds(page)).sort()).toEqual([...was, id!].sort());
    });
  }
});
