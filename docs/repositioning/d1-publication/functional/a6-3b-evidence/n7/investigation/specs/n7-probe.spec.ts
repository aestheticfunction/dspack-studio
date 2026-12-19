/**
 * PROBES (local diagnostic only; untracked). Mechanism probes for N7 part 2, built on the diagnostic's copy of N7. Each
 * slows ONE restore-lock look's callback in one document (gated by that tab's sessionStorage), holding the lock the way a busy
 * main thread does between grant and callback. The product and the repository's test are unchanged.
 *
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

const OUT = process.env.DIAG_OUT ?? "/tmp/claude-0/s/011906504873/scratchpad/n7/probe.jsonl";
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

async function upToStaged(page: Page, context: BrowserContext, log: Array<Record<string, unknown>>) {
  await context.addInitScript(observe);
  await context.addInitScript(slowFirstLook);
  context.on("console", (m) => {
    const t = m.text();
    if (t.startsWith("LOCKLOG ")) log.push(JSON.parse(t.slice(8)));
  });
  const pilot = await seededCopy(page, NAME);
  const b = await second(context);
  await hold(page, PROJECTS_KEY);
  const before = await storedKeys(page);
  await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  const staged = await newJournal(page, before);
  await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
  return { b, staged };
}
async function state(page: Page, b: Page, staged: string) {
  return {
    journal: (await journalOf(page, staged))?.stage ?? null,
    listed: (await listedIds(page)).includes(staged),
    contentIntact: JSON.stringify((await keysOf(page, staged)).filter((k) => !k.endsWith(".restoring"))) === JSON.stringify(contentOf(staged)),
    pageRows: await rowsOf(page),
    bRows: await rowsOf(b),
  };
}
const looksAt = (log: Array<Record<string, unknown>>, staged: string, from: number) =>
  log.filter((e) => e.name === `composer.experimental.restore.${staged}` && (e.t as number) >= from && e.ev !== "request").map((e) => `${e.doc}:${e.ev}@${Math.round((e.t as number) - from)}`);
const rowWithin5s = (page: Page, staged: string) =>
  expect(page.getByTestId("restore-row-did-not-finish")).toHaveAttribute("data-id", staged, { timeout: 5_000 }).then(() => true, () => false);

test("Probe A: the reloaded tab's own look is slow (2 s) while this tab shows Projects", async ({ page, context }) => {
  test.setTimeout(300_000);
  const log: Array<Record<string, unknown>> = [];
  const { b, staged } = await upToStaged(page, context, log);
  await b.evaluate((ms) => sessionStorage.setItem("n7probe", ms), process.env.PROBE_A_MS ?? "2000");
  const from = log.at(-1)!.t as number;
  await b.reload();
  const bDoc = await docOf(b);
  const bLooked = await expect.poll(() => log.some((e) => e.doc === bDoc && e.name === `composer.experimental.restore.${staged}` && e.ev === "granted"), { timeout: 10_000 }).toBe(true).then(() => true, () => false);
  const bOnProjects = await b.getByTestId("import-project").isVisible();
  await free(page);
  await reshow(page);
  const found = await rowWithin5s(page, staged);
  const after = await state(page, b, staged);
  const pageDocs = await docOf(page);
  await reshow(page);
  const nextShowing = await rowWithin5s(page, staged);
  const result = { probe: "A", holdMs: process.env.PROBE_A_MS ?? "2000", precondition: { bLooked, bOnProjects }, rowWithinTheTests5s: found, ...after, nextShowingRow: nextShowing, pageDoc: pageDocs, bDoc: await docOf(b), looks: looksAt(log, staged, from) };
  appendFileSync(OUT, JSON.stringify(result) + "\n");
  test.info().annotations.push({ type: "probe", description: JSON.stringify(result) });
});

test("Probe B: this tab's first look is slow (1.5 s) when its second look, after the Projects click, asks", async ({ page, context }) => {
  test.setTimeout(300_000);
  const log: Array<Record<string, unknown>> = [];
  const { b, staged } = await upToStaged(page, context, log);
  const from = log.at(-1)!.t as number;
  await b.reload();
  // Let the reloaded tab's own look finish first, so that only this tab's two looks meet.
  await expect.poll(() => log.filter((e) => e.name === `composer.experimental.restore.${staged}` && e.ev === "callback-ended" && (e.t as number) >= from).length, { timeout: 30_000 }).toBeGreaterThan(0);
  await free(page);
  await page.evaluate(() => sessionStorage.setItem("n7probe", "1500"));
  await reshow(page);
  await page.evaluate(() => sessionStorage.removeItem("n7probe"));
  const found = await rowWithin5s(page, staged);
  const after = await state(page, b, staged);
  const pageDoc = await docOf(page);
  await reshow(page);
  const nextShowing = await rowWithin5s(page, staged);
  const thisTabLooks = log.filter((e) => e.doc === pageDoc && e.name === `composer.experimental.restore.${staged}` && e.ev === "request").length;
  const result = { probe: "B", precondition: { thisTabLooks }, rowWithinTheTests5s: found, ...after, nextShowingRow: nextShowing, pageDoc, bDoc: await docOf(b), looks: looksAt(log, staged, from) };
  appendFileSync(OUT, JSON.stringify(result) + "\n");
  test.info().annotations.push({ type: "probe", description: JSON.stringify(result) });
});
