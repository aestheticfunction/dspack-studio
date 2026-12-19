/**
 * Local diagnostic only (untracked; not part of the repository): e2e/composer-a6-3b-tabs.spec.ts's N7, parts 1 and 2
 * copied step for step, with observation added and nothing else changed. Part 3 runs after the failure point and is
 * left out. The repository's own helpers are imported from the repository.
 *
 * Added: a context init script that logs every Web Lock request, grant and release in every document, and every write
 * or removal of a restore journal or the project list, with the browser's shared clock (performance.timeOrigin + now);
 * marks at the test's steps; and, when the row is not there within the test's own 5 seconds, a capture of lock
 * ownership (navigator.locks.query), the journal, the list, the keys, the rows in both tabs, and a second showing.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
import { start } from "/home/user/dspack-studio/e2e/v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, keysOf, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "/home/user/dspack-studio/e2e/a6-3b";

const OUT = process.env.DIAG_OUT ?? "/tmp/claude-0/s/011906504873/scratchpad/n7/diag.jsonl";
const NAME = "Pilot copy";
const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
const contentOf = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();

/** Observation only: the original request, its callback and its storage writes are passed through unchanged. */
function observe() {
  const w = window as unknown as Record<string, unknown>;
  const docId = Math.random().toString(36).slice(2, 8);
  w.__docId = docId;
  const now = () => Math.round((performance.timeOrigin + performance.now()) * 1000) / 1000;
  const log = (e: Record<string, unknown>) => console.log("LOCKLOG " + JSON.stringify({ t: now(), doc: docId, ...e }));
  w.__mark = (what: string) => log({ ev: "mark", what });
  const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  if (locks) {
    const orig = locks.request.bind(locks);
    locks.request = (name: unknown, a: unknown, b?: unknown) => {
      const opts = (typeof a === "function" ? {} : (a ?? {})) as { ifAvailable?: boolean };
      const cb = (typeof a === "function" ? a : b) as (lock: unknown) => unknown;
      const seq = Math.random().toString(36).slice(2, 7);
      log({ ev: "request", name, ifAvailable: !!opts.ifAvailable, seq });
      const wrapped = (lock: unknown) => {
        log({ ev: lock ? "granted" : "not-granted", name, seq });
        let r: unknown;
        try {
          r = cb(lock);
        } catch (e) {
          log({ ev: "callback-ended", name, seq });
          throw e;
        }
        Promise.resolve(r)
          .finally(() => log({ ev: "callback-ended", name, seq }))
          .catch(() => {});
        return r;
      };
      return typeof a === "function" ? orig(name, wrapped) : orig(name, a, wrapped);
    };
  }
  const set = Storage.prototype.setItem;
  const remove = Storage.prototype.removeItem;
  const watched = (k: string) => k === "composer.projects.v1" || /\.restoring$/.test(k);
  Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
    if (this === localStorage && watched(k)) {
      let detail: unknown;
      try {
        const parsed = JSON.parse(v);
        detail = k === "composer.projects.v1" ? (parsed as Array<{ id: string }>).map((p) => p.id) : parsed.data?.stage;
      } catch {
        detail = "unparsed";
      }
      log({ ev: "set", key: k, detail });
    }
    return set.call(this, k, v);
  };
  Storage.prototype.removeItem = function (this: Storage, k: string) {
    if (this === localStorage && watched(k)) log({ ev: "remove", key: k });
    return remove.call(this, k);
  };
  addEventListener("pagehide", () => log({ ev: "pagehide" }));
  log({ ev: "boot", href: location.href });
}

const mark = (p: Page, what: string) => p.evaluate((w) => (window as unknown as { __mark: (s: string) => void }).__mark(w), what);
const docOf = (p: Page) => p.evaluate(() => (window as unknown as { __docId: string }).__docId);

async function second(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await start(page, { blocks: true });
  await toProjects(page);
  return page;
}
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
async function reshow(page: Page) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await toProjects(page);
}
const rowsOf = (p: Page) => p.locator('[data-testid^="restore-row-"]').evaluateAll((els) => els.map((e) => ({ kind: e.getAttribute("data-testid"), id: e.getAttribute("data-id") })));

test("N7 diagnostic: parts 1 and 2 of N7, observed", async ({ page, context }) => {
  test.setTimeout(300_000);
  const log: Array<Record<string, unknown>> = [];
  await context.addInitScript(observe);
  context.on("console", (m) => {
    const t = m.text();
    if (t.startsWith("LOCKLOG ")) log.push(JSON.parse(t.slice(8)));
  });
  const pilot = await seededCopy(page, NAME);

  // Part 1, as N7.
  let b = await second(context);
  await holdBeforeStaged(b);
  let before = await storedKeys(page);
  await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  await held(b);
  const early = await newJournal(page, before);
  await b.close();
  await reshow(page);
  await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  await expect.poll(() => keysOf(page, early)).toEqual([]);
  expect(await listedIds(page)).not.toContain(early);

  // Part 2, as N7, with marks.
  b = await second(context);
  await hold(page, PROJECTS_KEY);
  before = await storedKeys(page);
  await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  const staged = await newJournal(page, before);
  await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
  const docs: Record<string, string> = { page: await docOf(page), bOld: await docOf(b) };
  await mark(page, "part2: staged seen; b.reload next");
  await b.reload();
  docs.bNew = await docOf(b);
  await mark(page, "part2: b.reload returned; free next");
  await free(page);
  await mark(page, "part2: free returned; reshow next");
  await reshow(page);
  docs.pageNew = await docOf(page);
  await mark(page, "part2: reshow returned");
  const row = page.getByTestId("restore-row-did-not-finish");
  const found = await expect(row)
    .toHaveAttribute("data-id", staged, { timeout: 5_000 })
    .then(() => true, () => false);

  const lockName = `composer.experimental.restore.${staged}`;
  const diag: Record<string, unknown> = { found, staged, docs, workerIndex: test.info().workerIndex, repeatEachIndex: test.info().repeatEachIndex };
  if (!found) {
    diag.locksFromPage = await page.evaluate(() => navigator.locks.query());
    diag.journal = await journalOf(page, staged);
    diag.listed = (await listedIds(page)).includes(staged);
    diag.keys = await keysOf(page, staged);
    diag.pageRows = await rowsOf(page);
    diag.bUrl = b.url();
    diag.bOnProjects = await b.getByTestId("import-project").isVisible();
    diag.bRows = await rowsOf(b);
    await mark(page, "diag: second showing next");
    await reshow(page);
    diag.secondShowingRows = await rowsOf(page);
    diag.secondShowingFound = (diag.secondShowingRows as Array<{ id: string | null }>).some((r) => r.id === staged);
  }
  // The lock events for the staged restore's lock, and the registry lock, from the first mark of part 2 on.
  const from = log.find((e) => e.ev === "mark" && e.what === "part2: staged seen; b.reload next")?.t as number;
  diag.timeline = log.filter((e) => (e.t as number) >= from - 1 && (e.name === lockName || e.name === PROJECTS_KEY || e.ev === "mark" || e.ev === "boot" || e.ev === "pagehide" || (typeof e.key === "string" && (e.key === PROJECTS_KEY || (e.key as string).includes(staged)))));
  // Every look at the staged restore's lock from part 2 on, by document: [request, granted or not, callback ended].
  const looks: Array<{ doc: string; who: string; seq: string; request: number; granted?: number; notGranted?: number; ended?: number }> = [];
  const who = (d: string) => Object.entries(docs).find(([, v]) => v === d)?.[0] ?? d;
  for (const e of log) {
    if (e.name !== lockName || (e.t as number) < from) continue;
    let l = looks.find((x) => x.seq === e.seq);
    if (!l) looks.push((l = { doc: e.doc as string, who: who(e.doc as string), seq: e.seq as string, request: e.t as number }));
    if (e.ev === "granted") l.granted = e.t as number;
    if (e.ev === "not-granted") l.notGranted = e.t as number;
    if (e.ev === "callback-ended") l.ended = e.t as number;
  }
  diag.looks = looks.map((l) => ({ ...l, request: Math.round(l.request - from), granted: l.granted && Math.round(l.granted - from), notGranted: l.notGranted && Math.round(l.notGranted - from), ended: l.ended && Math.round(l.ended - from) }));
  // The margin before this tab's last look: its request minus the latest end of any other look that asked before it.
  const last = [...looks].reverse().find((l) => l.who === "pageNew");
  const others = looks.filter((l) => l !== last && last && l.request < last.request);
  const latestEnd = others.length ? Math.max(...others.map((l) => l.ended ?? l.notGranted ?? Infinity)) : null;
  diag.lastPageLook = last ? (last.granted ? "granted" : last.notGranted ? "not-granted" : "unanswered") : "none";
  diag.marginMs = last && latestEnd !== null ? Math.round((last.request - latestEnd) * 10) / 10 : null;
  appendFileSync(OUT, JSON.stringify(diag) + "\n");
  test.info().annotations.push({ type: "diag", description: JSON.stringify({ found, marginMs: diag.marginMs, lastPageLook: diag.lastPageLook }) });
  expect(found, JSON.stringify(diag, null, 1)).toBe(true);
});
