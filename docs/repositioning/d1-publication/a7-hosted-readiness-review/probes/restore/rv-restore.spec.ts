/**
 * A7 review probes for the concurrent-restore correction (915ebc79). The review's own; not part of the candidate. Run
 * against two builds (restore.config.ts): "cand" (fd2e5dc7) and "neg" (the same with the correction's three files as
 * before it). Every value is synthetic; disposable browser contexts; no agent, no model.
 *
 * Navigation uses the committed helpers of e2e/a6-3b.ts and e2e/v5.ts (unchanged since main); what is asserted is here.
 *
 * - RN  Natural rounds: 2 and 3 tabs restore at the same moment, the same file and different files, nothing arranged.
 *       Tallied: a round is "whole" when every tab's project is listed once, well-formed, with all of its content.
 * - RC  Controlled: tab A's own opening write of the project list is held back (a synchronous stall just before the
 *       write, after its read), and tab B restores inside that window. Deterministic: no race has to be won.
 *       RC1 Restore a copy against Restore a copy (same file; different files).
 *       RC2 Finish restoring against Restore a copy.
 *       RC3 The tightest handoff: A's opening asks for the lock while B holds it to add its project, and is granted it
 *           the moment B has written. A's read under the lock must already hold B's project.
 * - RD  Lock order and re-entry, observed: every request for a Composer lock, with the Composer locks its page holds at
 *       that moment, through two restores at once, an unfinished restore, a sweep and Finish restoring.
 * - RX  The holder goes away: a tab that holds the list's lock (as a restore's opening does) is closed mid-hold; the
 *       other tab's restore still ends listed and opened. And a tab closed while its own restore waits for the lock:
 *       nothing listed, content kept, Finish restoring offered in the surviving tab and it completes.
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { start } from "./v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, download, local, openSave, restoreThroughChooser, seededCopy, toProjects } from "./a6-3b";

const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
const contentKeys = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();
const ROUNDS = Number(process.env.RV_ROUNDS ?? 4);

type Entry = { id: string; name: string; description?: unknown; source?: { kind?: string }; createdAt?: unknown; updatedAt?: unknown; lastOpenedAt?: unknown };

async function tab(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await start(page, { blocks: true });
  await toProjects(page);
  return page;
}

/** The stored list, raw and parsed; fails on a list that is not JSON or not an array (a torn list). */
async function listOf(page: Page): Promise<Entry[]> {
  const raw = (await local(page))[PROJECTS_KEY] ?? "[]";
  const parsed = JSON.parse(raw) as unknown;
  expect(Array.isArray(parsed), "the stored project list is a list").toBe(true);
  return parsed as Entry[];
}
/** No torn or duplicated entry anywhere in the list. */
function wellFormed(list: Entry[]) {
  const ids = list.map((e) => e.id);
  expect(new Set(ids).size, "no id is listed twice").toBe(ids.length);
  for (const e of list) {
    expect(typeof e.id === "string" && e.id.length > 0, `entry id ${JSON.stringify(e).slice(0, 80)}`).toBe(true);
    expect(typeof e.name).toBe("string");
    expect(["reference", "agent", "imported"]).toContain(e.source?.kind);
    for (const k of ["createdAt", "updatedAt", "lastOpenedAt"] as const) expect(Number.isFinite(e[k] as number), `${k} of ${e.id}`).toBe(true);
  }
}
/** A project's stored content with its own id and every ISO time replaced, so two restores of one file compare equal. */
function normalized(all: Record<string, string>, id: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of contentKeys(id)) out[key.split(id).join("ID")] = (all[key] ?? "<missing>").split(id).join("ID").replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g, "T");
  return out;
}
const composerLocks = (page: Page) =>
  page.evaluate(async () => {
    const q = await navigator.locks.query();
    return [...(q.held ?? []), ...(q.pending ?? [])].map((l) => l.name ?? "").filter((n) => /^composer\.(projects\.v1|experimental\.restore\.)/.test(n));
  });
const journals = async (page: Page) => Object.keys(await local(page)).filter((k) => k.endsWith(".restoring"));

/**
 * Before a restore or a recovery action is started in a page: note from now on whether the page shows one running (the
 * Restore button disabled, or the status line busy), by a MutationObserver, so that a state too brief to poll is seen.
 * Without this, a sentence left on the status line by something earlier (Save a copy says one) reads as an outcome.
 */
const armRun = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __rvRun?: { ran: boolean; observer: MutationObserver } };
    w.__rvRun?.observer.disconnect();
    const state = { ran: false, observer: null as unknown as MutationObserver };
    const look = () => {
      const by = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
      if (by("import-project")?.getAttribute("aria-disabled") === "true" || by("restore-status")?.getAttribute("aria-busy") === "true") state.ran = true;
    };
    state.observer = new MutationObserver(look);
    state.observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["aria-disabled", "aria-busy"], childList: true });
    w.__rvRun = state;
  });
/** Restore a file in a page, through its own button and the browser's chooser, with the page's run noted. */
async function restoreIn(page: Page, upload: ReturnType<typeof asUpload>) {
  await armRun(page);
  await restoreThroughChooser(page, upload);
}
/**
 * How a tab's restore ended, as the page says it: "opened" (What arrived is shown), or "over-the-list" (a restore was
 * seen running, is no longer, and the page says an outcome over the project list: its status line or its alert).
 */
async function ended(page: Page): Promise<"opened" | "over-the-list"> {
  let how: "opened" | "over-the-list" | null = null;
  await expect
    .poll(
      async () => {
        how = await page.evaluate(() => {
          const by = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
          if (by("what-arrived")) return "opened" as const;
          const restore = by("import-project");
          const status = by("restore-status");
          if (!restore || !status) return null; // not on Projects: opening
          const running = restore.getAttribute("aria-disabled") === "true" || status.getAttribute("aria-busy") === "true";
          const said = (status.textContent ?? "").trim() !== "" || !!by("import-error");
          const ran = !!(window as unknown as { __rvRun?: { ran: boolean } }).__rvRun?.ran;
          return ran && !running && said ? ("over-the-list" as const) : null;
        });
        return how;
      },
      { timeout: 30_000, intervals: [50] },
    )
    .not.toBeNull();
  return how!;
}
async function backToProjects(page: Page) {
  if (await page.getByTestId("what-arrived").isVisible()) await page.getByTestId("what-arrived-close").click();
  await toProjects(page);
}
/** A copy saved from the restored project equals the file it was restored from (its export time aside). */
async function savesBackAs(page: Page, id: string, file: string) {
  await toProjects(page);
  await openSave(page, { card: id });
  const saved = JSON.parse((await download(page)).text) as Record<string, unknown>;
  const from = JSON.parse(file) as Record<string, unknown>;
  expect({ ...saved, exportedAt: null }).toEqual({ ...from, exportedAt: null });
  await toProjects(page);
}

test.describe("RN natural rounds", () => {
  test("RN: 2 and 3 tabs restore at once, the same file and different files", async ({ page, context }, info) => {
    test.setTimeout(480_000);
    const one = await seededCopy(page, "Rv one", "astryx");
    const two = await seededCopy(page, "Rv two", "astryx", true);
    const b = await tab(context);
    const c = await tab(context);
    const plans: Array<{ label: string; files: Array<{ text: string; name: string }> }> = [
      { label: "2 tabs, same file", files: [{ text: one.text, name: "Rv one" }, { text: one.text, name: "Rv one" }] },
      { label: "2 tabs, different files", files: [{ text: one.text, name: "Rv one" }, { text: two.text, name: "Rv two" }] },
      { label: "3 tabs, same file", files: [{ text: one.text, name: "Rv one" }, { text: one.text, name: "Rv one" }, { text: one.text, name: "Rv one" }] },
      { label: "3 tabs, different files", files: [{ text: one.text, name: "Rv one" }, { text: two.text, name: "Rv two" }, { text: one.text, name: "Rv one" }] },
    ];
    const tabs = [page, b, c];
    const tally: Array<{ round: number; label: string; ends: string[]; expected: number; listed: number; whole: boolean }> = [];
    const reference: Record<string, Record<string, string>> = {};
    let last: Array<{ id: string; file: string }> = [];
    for (let round = 0; round < ROUNDS; round++) {
      const plan = plans[round % plans.length]!;
      const used = tabs.slice(0, plan.files.length);
      await Promise.all(tabs.map(backToProjects));
      const was = (await listOf(page)).map((e) => e.id);
      await Promise.all(used.map((t, i) => restoreIn(t, asUpload(`r${round}t${i}`, plan.files[i]!.text))));
      const ends = await Promise.all(used.map(ended));
      await expect.poll(() => composerLocks(page), { timeout: 30_000 }).toEqual([]);
      await page.waitForTimeout(150); // every tab's last write has reached this one
      const list = await listOf(page);
      wellFormed(list);
      const added = list.filter((e) => !was.includes(e.id));
      const all = await local(page);
      // Every project that IS listed is whole, whatever happened to the others.
      for (const e of added) {
        expect(Object.keys(all).filter((k) => k.includes(e.id) && !/\.(view|library|context|restore-notice)$/.test(k)).sort(), `all of ${e.id}'s content`).toEqual(contentKeys(e.id));
        const norm = normalized(all, e.id);
        reference[e.name] ??= norm;
        expect(norm, `${e.id} holds what every other restore of "${e.name}" holds`).toEqual(reference[e.name]);
      }
      const names = added.map((e) => e.name).sort();
      const whole = added.length === plan.files.length && JSON.stringify(names) === JSON.stringify(plan.files.map((f) => f.name).sort()) && ends.every((x) => x === "opened");
      tally.push({ round, label: plan.label, ends, expected: plan.files.length, listed: added.length, whole });
      if (whole) last = added.map((e) => ({ id: e.id, file: plan.files.find((f) => f.name === e.name)!.text }));
    }
    console.log(`RN-TALLY ${info.project.name} repeat=${info.repeatEachIndex} ${JSON.stringify(tally)}`);
    // Complete content, end to end, for the last whole round: each project saves back as the file it came from.
    // The first tab is reloaded first: a tab shows the list it read when it last wrote it, not what other tabs added since.
    await Promise.all(tabs.map(backToProjects));
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    for (const p of last) await savesBackAs(page, p.id, p.file);
    const lost = tally.filter((t) => !t.whole);
    expect(lost, "rounds in which a project was not listed, or a restore was not opened").toEqual([]);
    expect(await journals(page), "no restore's journal is left").toEqual([]);
  });
});

/** In this page only, before the application: hold back the `nth` write of the project list after arming, for `ms`. */
function stallOpening() {
  const LIST = "composer.projects.v1";
  const state = { armed: 0, writes: 0, ms: 0, stalled: 0, log: [] as Array<{ at: number; held: boolean; ids: string[] }> };
  (window as unknown as { __rv: typeof state }).__rv = state;
  let holding = 0;
  const request = LockManager.prototype.request as (...args: unknown[]) => Promise<unknown>;
  LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
    if (name !== LIST) return request.call(this, name, ...rest);
    const work = rest.pop() as (lock: unknown) => unknown;
    return request.call(this, name, ...rest, async (lock: unknown) => {
      holding++;
      try {
        return await work(lock);
      } finally {
        holding--;
      }
    });
  } as LockManager["request"];
  const { setItem } = Storage.prototype;
  Storage.prototype.setItem = function (key, value) {
    if (this === localStorage && key === LIST) {
      state.writes++;
      state.log.push({ at: Date.now(), held: holding > 0, ids: (JSON.parse(value) as Array<{ id: string }>).map((p) => p.id) });
      if (state.armed && state.writes === state.armed) {
        // The read this write is made from has happened. Say so to the other tabs, then hold the write back.
        setItem.call(localStorage, "rv.marker", String(Date.now()));
        const until = Date.now() + state.ms;
        while (Date.now() < until) {
          /* a synchronous stall: the page's own thread, between the read of the list and the write of it */
        }
        state.stalled++;
      }
    }
    return setItem.call(this, key, value);
  };
}
const arm = (page: Page, nth: number, ms: number) => page.evaluate(([n, m]) => Object.assign((window as unknown as { __rv: { armed: number; writes: number; ms: number } }).__rv, { armed: n, writes: 0, ms: m }), [nth, ms] as const);
const rv = (page: Page) => page.evaluate(() => (window as unknown as { __rv: { stalled: number; writes: number; log: Array<{ at: number; held: boolean; ids: string[] }> } }).__rv);
const markerSeen = (page: Page) => expect.poll(() => page.evaluate(() => localStorage.getItem("rv.marker")), { timeout: 30_000, intervals: [10] }).not.toBeNull();

async function controlled(a: Page, b: Page, begin: () => Promise<void>, bFile: string, names: [string, string], aFile: string) {
  const was = (await listOf(b)).map((e) => e.id);
  await b.evaluate(() => localStorage.removeItem("rv.marker"));
  await arm(a, 2, 2500); // A's second write of the list: its opening (the first is its adding)
  await begin();
  await markerSeen(b); // A has read the list for its opening and is about to write it
  const atMarker = (await listOf(b)).map((e) => e.id).filter((id) => !was.includes(id));
  expect(atMarker, "A's project is listed when its opening begins").toHaveLength(1);
  await restoreIn(b, asUpload("b", bFile)); // B restores inside A's read-to-write window
  const ends = await Promise.all([ended(a), ended(b)]);
  await expect.poll(() => composerLocks(b), { timeout: 30_000 }).toEqual([]);
  await b.waitForTimeout(200);
  const list = await listOf(b);
  wellFormed(list);
  const added = list.filter((e) => !was.includes(e.id));
  const seen = await rv(a);
  console.log(`RC ${JSON.stringify({ ends, added: added.map((e) => e.name), aWrites: seen.log.map((w) => ({ held: w.held, n: w.ids.length })), stalled: seen.stalled })}`);
  expect(seen.stalled, "the stall was applied to A's opening write").toBe(1);
  expect(added.map((e) => e.name).sort(), "both projects are listed after A's held-back opening").toEqual([...names].sort());
  expect(ends).toEqual(["opened", "opened"]);
  const all = await local(b);
  for (const e of added) expect(Object.keys(all).filter((k) => k.includes(e.id) && !/\.(view|library|context|restore-notice)$/.test(k)).sort()).toEqual(contentKeys(e.id));
  expect(await journals(b)).toEqual([]);
  await Promise.all([backToProjects(a), backToProjects(b)]);
  const mine = added.find((e) => e.id === atMarker[0])!;
  const theirs = added.find((e) => e.id !== atMarker[0])!;
  await savesBackAs(b, mine.id, aFile);
  await savesBackAs(b, theirs.id, bFile);
  // Each opens from its card, in the tab that did not restore it.
  await a.reload();
  await expect(a.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await toProjects(a);
  await a.getByTestId(`project-open-${theirs.id}`).click();
  await expect(a.getByTestId("build-frame")).toBeVisible();
  await expect(a.getByRole("heading", { level: 1 })).toHaveText(theirs.name);
}

test.describe("RC controlled interleaving", () => {
  for (const which of ["the same file", "different files"] as const) {
    test(`RC1 ${which}: B restores between the read and the write of A's opening`, async ({ page, context }) => {
      test.setTimeout(240_000);
      await page.addInitScript(stallOpening);
      const one = await seededCopy(page, "Rv one", "astryx");
      const other = which === "the same file" ? { text: one.text, name: "Rv one" } : { text: (await seededCopy(page, "Rv two", "astryx", true)).text, name: "Rv two" };
      const b = await tab(context);
      await toProjects(page);
      await controlled(page, b, () => restoreIn(page, asUpload("a", one.text)), other.text, ["Rv one", other.name], one.text);
    });
  }

  test("RC2: B restores between the read and the write of the opening after A's Finish restoring", async ({ page, context }) => {
    test.setTimeout(240_000);
    await page.addInitScript(stallOpening);
    const one = await seededCopy(page, "Rv one", "astryx");
    const two = await seededCopy(page, "Rv two", "astryx", true);
    const b = await tab(context);
    await toProjects(page);
    // An unfinished restore in A: B holds the list's lock while A's restore waits to add its project, and A is reloaded.
    await b.evaluate((k) => void navigator.locks.request(k, () => new Promise<void>((free) => ((window as unknown as { rvFree: () => void }).rvFree = free))), PROJECTS_KEY);
    await restoreIn(page, asUpload("a", one.text));
    await expect.poll(() => b.evaluate(async (k) => ((await navigator.locks.query()).pending ?? []).filter((l) => l.name === k).length, PROJECTS_KEY)).toBe(1);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await b.evaluate(() => (window as unknown as { rvFree: () => void }).rvFree());
    await toProjects(page);
    const finish = page.locator('[data-testid^="restore-finish-"]');
    await expect(finish).toHaveCount(1);
    await controlled(page, b, async () => { await armRun(page); await finish.click(); }, two.text, ["Rv one", "Rv two"], one.text);
  });
});

/** In this page only: while armed, a 50 ms timer (the restore's settle wait after its adding) is parked until released. */
function parkSettle() {
  const park = { armed: false, parked: [] as Array<() => void>, release: () => {} };
  (window as unknown as { __rvPark: typeof park }).__rvPark = park;
  const set = window.setTimeout.bind(window);
  park.release = () => {
    park.armed = false;
    for (const run of park.parked.splice(0)) run();
  };
  window.setTimeout = ((handler: TimerHandler, ms?: number, ...args: unknown[]) => {
    if (park.armed && ms === 50 && typeof handler === "function") {
      park.parked.push(() => (handler as (...a: unknown[]) => void)(...args));
      return 0;
    }
    return set(handler, ms, ...args);
  }) as typeof window.setTimeout;
}

test.describe("RC3 the tightest handoff", () => {
  test("RC3: A's opening is granted the lock the moment B's adding has written; A's read under it holds B's project", async ({ page, context }, info) => {
    test.setTimeout(240_000);
    await page.addInitScript(parkSettle);
    await page.addInitScript(stallOpening); // unarmed in A: only its log of list writes is used
    const one = await seededCopy(page, "Rv one", "astryx");
    const two = await seededCopy(page, "Rv two", "astryx", true);
    const b = await context.newPage();
    await b.addInitScript(stallOpening);
    await start(b, { blocks: true });
    await toProjects(b);
    await toProjects(page);
    const was = (await listOf(b)).map((e) => e.id);
    // A adds its project and is parked in the settle wait that follows.
    await page.evaluate(() => void ((window as unknown as { __rvPark: { armed: boolean } }).__rvPark.armed = true));
    await restoreIn(page, asUpload("a", one.text));
    await expect.poll(async () => (await listOf(b)).filter((e) => !was.includes(e.id)).length, { timeout: 30_000 }).toBe(1);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __rvPark: { parked: unknown[] } }).__rvPark.parked.length)).toBeGreaterThan(0);
    const [aId] = (await listOf(b)).filter((e) => !was.includes(e.id)).map((e) => e.id);
    // B takes the lock to add its project and is held back inside the hold, after its read and before its write.
    await page.evaluate(() => localStorage.removeItem("rv.marker"));
    await arm(b, 1, 2500);
    await restoreIn(b, asUpload("b", two.text));
    await markerSeen(page);
    // A goes on: its opening is now due, while B holds the lock.
    await page.evaluate(() => (window as unknown as { __rvPark: { release: () => void } }).__rvPark.release());
    const queue = async () => page.evaluate(async (k) => { const q = await navigator.locks.query(); return { held: (q.held ?? []).filter((l) => l.name === k).length, pending: (q.pending ?? []).filter((l) => l.name === k).length }; }, PROJECTS_KEY);
    let during = { held: 0, pending: 0 };
    if (info.project.name === "cand") {
      await expect.poll(async () => (during = await queue()), { timeout: 2000, intervals: [20] }).toEqual({ held: 1, pending: 1 });
      expect((await listOf(page)).map((e) => e.id), "B has not written yet").not.toHaveLength(was.length + 2);
    } else during = await queue();
    const ends = await Promise.all([ended(page), ended(b)]);
    await expect.poll(() => composerLocks(b), { timeout: 30_000 }).toEqual([]);
    await b.waitForTimeout(200);
    const list = await listOf(b);
    wellFormed(list);
    const added = list.filter((e) => !was.includes(e.id));
    const bId = added.find((e) => e.id !== aId)?.id;
    const aLog = (await rv(page)).log;
    const bLog = (await rv(b)).log;
    console.log(`RC3 ${JSON.stringify({ ends, during, added: added.map((e) => e.name), aWrites: aLog.map((w) => ({ at: w.at, held: w.held, hasB: !!bId && w.ids.includes(bId) })), bWrites: bLog.map((w) => ({ at: w.at, held: w.held, hasA: w.ids.includes(aId!) })) })}`);
    expect(added.map((e) => e.name).sort()).toEqual(["Rv one", "Rv two"]);
    expect(ends).toEqual(["opened", "opened"]);
    if (info.project.name === "cand") {
      const opening = aLog.at(-1)!;
      const adding = bLog.find((w) => w.ids.includes(bId!))!;
      expect(opening.held, "A's opening was written holding the lock").toBe(true);
      expect(opening.at, "after B's adding").toBeGreaterThanOrEqual(adding.at);
      expect(opening.ids, "A's opening was written from a list that already held B's project").toContain(bId);
    }
    const all = await local(b);
    for (const e of added) expect(Object.keys(all).filter((k) => k.includes(e.id) && !/\.(view|library|context|restore-notice)$/.test(k)).sort()).toEqual(contentKeys(e.id));
    expect(await journals(b)).toEqual([]);
    await Promise.all([backToProjects(page), backToProjects(b)]);
    await savesBackAs(b, aId!, one.text);
    await savesBackAs(b, bId!, two.text);
  });
});

/** In every page: each request for a Composer lock, and which Composer locks the page holds when it asks. */
function watchLocks() {
  const mine = /^composer\.(projects\.v1|experimental\.restore\.)/;
  const seen = { holding: [] as string[], asks: [] as Array<{ name: string; holding: string[]; ifAvailable: boolean }> };
  (window as unknown as { __rvLocks: typeof seen }).__rvLocks = seen;
  const request = LockManager.prototype.request as (...args: unknown[]) => Promise<unknown>;
  LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
    if (!mine.test(name)) return request.call(this, name, ...rest);
    const work = rest.pop() as (lock: unknown) => unknown;
    const options = (rest[0] ?? {}) as { ifAvailable?: boolean };
    seen.asks.push({ name: name.replace(/[0-9a-f-]{36}$/, "<id>"), holding: seen.holding.map((n) => n.replace(/[0-9a-f-]{36}$/, "<id>")), ifAvailable: !!options.ifAvailable });
    return request.call(this, name, ...rest, async (lock: unknown) => {
      if (lock === null) return work(lock);
      seen.holding.push(name);
      try {
        return await work(lock);
      } finally {
        seen.holding.splice(seen.holding.indexOf(name), 1);
      }
    });
  } as LockManager["request"];
}

test.describe("RD lock order and re-entry", () => {
  test("RD: no holder of the project list's lock asks for any lock; the list's lock is asked for by a restore's holder or by no holder", async ({ page, context }) => {
    test.setTimeout(240_000);
    await context.addInitScript(watchLocks);
    const one = await seededCopy(page, "Rv one", "astryx");
    const b = await tab(context);
    await toProjects(page);
    const was = (await listOf(page)).map((e) => e.id);
    // Two restores at once.
    await Promise.all([restoreIn(page, asUpload("a", one.text)), restoreIn(b, asUpload("b", one.text))]);
    expect(await Promise.all([ended(page), ended(b)])).toEqual(["opened", "opened"]);
    await Promise.all([backToProjects(page), backToProjects(b)]);
    // An unfinished restore (its tab reloaded while it waits to add), the sweep that finds it, and Finish restoring.
    await b.evaluate((k) => void navigator.locks.request(k, () => new Promise<void>((free) => ((window as unknown as { rvFree: () => void }).rvFree = free))), PROJECTS_KEY);
    await restoreIn(page, asUpload("c", one.text));
    await expect.poll(() => b.evaluate(async (k) => ((await navigator.locks.query()).pending ?? []).filter((l) => l.name === k).length, PROJECTS_KEY)).toBe(1);
    const before = await page.evaluate(() => (window as unknown as { __rvLocks: { asks: unknown[] } }).__rvLocks.asks);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await b.evaluate(() => (window as unknown as { rvFree: () => void }).rvFree());
    await toProjects(page);
    const finish = page.locator('[data-testid^="restore-finish-"]');
    await expect(finish).toHaveCount(1);
    await armRun(page);
    await finish.click();
    expect(await ended(page)).toBe("opened");
    await expect.poll(() => composerLocks(page), { timeout: 30_000 }).toEqual([]);
    const asks = [
      ...(before as Array<{ name: string; holding: string[]; ifAvailable: boolean }>),
      ...(await page.evaluate(() => (window as unknown as { __rvLocks: { asks: Array<{ name: string; holding: string[]; ifAvailable: boolean }> } }).__rvLocks.asks)),
      ...(await b.evaluate(() => (window as unknown as { __rvLocks: { asks: Array<{ name: string; holding: string[]; ifAvailable: boolean }> } }).__rvLocks.asks)),
    ];
    const shapes = [...new Set(asks.map((a) => `${a.name}${a.ifAvailable ? " (if available)" : " (waits)"} while holding [${a.holding.join(", ")}]`))].sort();
    console.log(`RD ${JSON.stringify({ asks: asks.length, shapes })}`);
    for (const a of asks) {
      expect(a.holding, `a holder of the list's lock asked for ${a.name}`).not.toContain("composer.projects.v1");
      if (a.name === "composer.projects.v1") expect(a.holding.every((h) => h.startsWith("composer.experimental.restore.")) && a.holding.length <= 1, `the list's lock asked for while holding [${a.holding}]`).toBe(true);
      else {
        expect(a.holding, `a restore's lock asked for while holding [${a.holding}]`).toEqual([]);
        expect(a.ifAvailable, "a restore's own lock is never waited for").toBe(true);
      }
    }
    expect((await listOf(page)).filter((e) => !was.includes(e.id))).toHaveLength(3);
    expect(await journals(page)).toEqual([]);
  });
});

test.describe("RX the holder goes away", () => {
  test("RX1: a tab holding the project list's lock is closed; another tab's restore still adds and opens", async ({ page, context }) => {
    test.setTimeout(240_000);
    const one = await seededCopy(page, "Rv one", "astryx");
    const holder = await tab(context);
    await holder.evaluate((k) => void navigator.locks.request(k, () => new Promise<void>(() => {})), PROJECTS_KEY); // never released by its holder
    await expect.poll(() => page.evaluate(async (k) => ((await navigator.locks.query()).held ?? []).filter((l) => l.name === k).length, PROJECTS_KEY)).toBe(1);
    const was = (await listOf(page)).map((e) => e.id);
    await restoreIn(page, asUpload("a", one.text));
    await expect.poll(() => page.evaluate(async (k) => ((await navigator.locks.query()).pending ?? []).filter((l) => l.name === k).length, PROJECTS_KEY)).toBe(1);
    await page.waitForTimeout(1500);
    expect((await listOf(page)).map((e) => e.id), "nothing is listed while the lock is held elsewhere").toEqual(was);
    await expect(page.getByTestId("what-arrived")).toHaveCount(0);
    await holder.close(); // the holder goes away without releasing
    expect(await ended(page)).toBe("opened");
    const added = (await listOf(page)).filter((e) => !was.includes(e.id));
    expect(added.map((e) => e.name)).toEqual(["Rv one"]);
    await expect.poll(() => composerLocks(page)).toEqual([]);
    expect(await journals(page)).toEqual([]);
  });

  test("RX2: a tab is closed while its restore waits for the lock; the other tab is offered Finish restoring, and it completes", async ({ page, context }) => {
    test.setTimeout(240_000);
    const one = await seededCopy(page, "Rv one", "astryx");
    const doomed = await tab(context);
    await page.evaluate((k) => void navigator.locks.request(k, () => new Promise<void>((free) => ((window as unknown as { rvFree: () => void }).rvFree = free))), PROJECTS_KEY);
    const was = (await listOf(page)).map((e) => e.id);
    await restoreIn(doomed, asUpload("a", one.text));
    await expect.poll(() => page.evaluate(async (k) => ((await navigator.locks.query()).pending ?? []).filter((l) => l.name === k).length, PROJECTS_KEY)).toBe(1);
    await doomed.close();
    await page.evaluate(() => (window as unknown as { rvFree: () => void }).rvFree());
    await expect.poll(() => composerLocks(page)).toEqual([]);
    expect((await listOf(page)).map((e) => e.id), "the closed tab's restore listed nothing").toEqual(was);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await toProjects(page);
    const finish = page.locator('[data-testid^="restore-finish-"]');
    await expect(finish).toHaveCount(1);
    await armRun(page);
    await finish.click();
    expect(await ended(page)).toBe("opened");
    const added = (await listOf(page)).filter((e) => !was.includes(e.id));
    expect(added.map((e) => e.name)).toEqual(["Rv one"]);
    const all = await local(page);
    expect(Object.keys(all).filter((k) => k.includes(added[0]!.id) && !/\.(view|library|context|restore-notice)$/.test(k)).sort()).toEqual(contentKeys(added[0]!.id));
    await backToProjects(page);
    await savesBackAs(page, added[0]!.id, one.text);
    expect(await journals(page)).toEqual([]);
  });
});
