/**
 * A6.3a independent review, probes U (what the designer is told) and V (freshness and storage, in the page).
 * Experimental artifact; A2UI 0.9.1 and 1.0 (the config's two projects); Astryx. Records are the real writers'
 * (probe-u-seed.json, from zz-review-u-fixture.test.ts). Every observation is written to REVIEW_OUT.
 *
 *  U1  an approved version over an unreadable record: standing, approval lines, eligibility, the notice, readiness
 *  U2  Try again by keyboard: what is announced while still unreadable and once readable; where focus is afterwards
 *  U3  a promotion refused from a stale view: the notice, nothing made, the record kept
 *  U4  discarding the only draft over an unreadable record: the notice with nothing selected
 *  U5  refusal sentences as shown (draft approval, approval for an A2UI version)
 *  V1  approval for an A2UI version: the record becomes unreadable as the approval is being recorded
 *  V2  the record's reads start to throw (a scoped store whose reads throw)
 *  V3  the page has no storage adapter at all (window.localStorage throws from the start)
 *  V4  the storage adapter goes away after load, for one promotion, and comes back
 */
import { appendFileSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents } from "./a5-gate";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, openFromBlock, openPublish, openSample, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
const PREFIX = "composer.experimental.workspace.";
const line = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const SEED = JSON.parse(readFileSync(process.env.REVIEW_SEED!, "utf8")) as Record<"astryx" | "shadcn", { ids: Record<"plain" | "guide" | "table" | "resolved" | "single", string>; full: Record<string, string | null>; single: Record<string, string | null> }>;
const REF = "astryx" as const;
const IDS = SEED[REF].ids;
const BAD = "{not json";
const keyOf = (id: string, kind: string) => `${PREFIX}project.${id}.${kind}`;

function observe(name: string, data: Json) {
  if (process.env.REVIEW_OUT) appendFileSync(process.env.REVIEW_OUT, `${JSON.stringify({ probe: name.split(" ")[0], name, a2ui: line(), ...data })}\n`);
}
const settled = (page: Page) => expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const put = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);
const records = (page: Page, id: string) =>
  page.evaluate((p) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(p) && /\.(versions|drafts|promotions)(\.preserved)?$/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])), `${PREFIX}project.${id}.`);
const text = async (page: Page, testId: string) => ((await page.getByTestId(testId).count()) ? ((await page.getByTestId(testId).first().innerText()) ?? "").replace(/\s+/g, " ").trim() : null);
/** What the polite live regions hold now (what a screen reader is given). */
const announced = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[aria-live="polite"]')].map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim()).filter(Boolean));
const focused = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a ? `${a.tagName.toLowerCase()}${a.getAttribute("data-testid") ? `[${a.getAttribute("data-testid")}]` : ""}${a === document.body ? " (body)" : ""}` : null; });

async function seeded(page: Page, name: string, which: "full" | "single" = "full", promotions?: string | null): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, name, REF);
  const r = SEED[REF][which];
  const entries: Array<[string, string | null]> = [
    [keyOf(id, "versions"), r.versions],
    [keyOf(id, "drafts"), r.drafts],
    [keyOf(id, "promotions"), promotions === undefined ? r.promotions : promotions],
  ];
  await page.evaluate(([e]) => { for (const [k, v] of e as Array<[string, string | null]>) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }, [entries] as const);
  await page.reload();
  await settled(page);
  return id;
}
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
async function primaryOf(page: Page): Promise<string> {
  const primary = page.locator('.cl-vbar [data-primary="true"]');
  await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
  return (await primary.getAttribute("data-testid")) ?? "";
}
async function approveDraft(page: Page) {
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
}
async function standing(page: Page) {
  const s = page.getByTestId("version-status");
  const lineOf = page.getByTestId("approval-by-version").locator(`[data-a2ui="${line()}"]`);
  return { text: ((await s.innerText()) ?? "").replace(/\s+/g, " ").trim(), standing: await s.getAttribute("data-standing"), approvalLine: (await lineOf.count()) ? await lineOf.getAttribute("data-approval") : null };
}
async function eligibility(page: Page) {
  await openPublish(page);
  const e = page.getByTestId("agent-eligibility");
  await expect(e).toBeVisible({ timeout: 30_000 });
  await expect(e).toHaveAttribute("data-eligible", /true|false/, { timeout: 30_000 });
  return { eligible: await e.getAttribute("data-eligible"), text: ((await e.innerText()) ?? "").replace(/\s+/g, " ").trim().slice(0, 500) };
}

test("U1 an approved version over an unreadable record: suspended, not withdrawn; what the page says", async ({ page }) => {
  test.setTimeout(240_000);
  const id = await seeded(page, "RV U1");
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  expect(await primaryOf(page)).toBe("draft-approve");
  await approveDraft(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  const readable = { standing: await standing(page), eligibility: await eligibility(page) };
  const authorityBefore = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));

  // Unreadable, in this page (not reloaded), then after a reload.
  await put(page, keyOf(id, "promotions"), BAD);
  const kept = await records(page, id);
  await page.getByTestId("nav-compositions").click();
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  const stale = { standing: await standing(page), eligibility: await eligibility(page) };
  await showInspector(page);
  const note = page.getByTestId("promotion-storage-note");
  const noteFacts = {
    text: await text(page, "promotion-storage-note"),
    role: await note.getAttribute("role"),
    ariaLive: await note.getAttribute("aria-live"),
    insideLiveRegion: await note.evaluate((n) => !!n.closest("[aria-live]")),
    retryTag: await page.getByTestId("promotion-storage-retry").evaluate((b) => `${b.tagName.toLowerCase()} type=${(b as HTMLButtonElement).type} tabindex=${b.getAttribute("tabindex")}`),
    announcedWhenItAppeared: await announced(page),
  };
  await openAgents(page);
  const excluded = page.getByTestId(`discovery-excluded-${IDS.plain}-2`);
  const agents = { excludedShown: await excluded.isVisible(), excludedText: (await excluded.count()) ? ((await excluded.innerText()) ?? "").replace(/\s+/g, " ").slice(0, 700) : null, eligibleShown: (await page.getByTestId(`discovery-eligible-${IDS.plain}-2`).count()) > 0 };

  await page.reload();
  await settled(page);
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  const reloaded = { standing: await standing(page), eligibility: await eligibility(page) };
  // A block-made draft: what its readiness says.
  await openComposition(page, IDS.guide);
  const draftPrimary = await primaryOf(page);
  await openPublish(page).catch(() => {});
  const readiness = { primary: draftPrimary, unreadableItem: await text(page, "promotion-unreadable"), readiness: await text(page, "draft-readiness") };
  observe("U1 approved version, unreadable record", { readable, stale, reloaded, note: noteFacts, agents, readiness, storedUnchanged: JSON.stringify(await records(page, id)) === JSON.stringify(kept), authorityBefore });
  for (const s of [stale, reloaded]) {
    expect(s.standing.standing).toBe("device");
    expect(s.standing.text).not.toMatch(/withdrawn/i);
    expect(s.standing.approvalLine).toBe("device");
    expect(s.eligibility.eligible).toBe("false");
    expect(s.eligibility.text).toMatch(/block information/);
  }
  expect(agents.eligibleShown).toBe(false);
  expect(draftPrimary).not.toBe("draft-approve");
  expect(JSON.stringify(await records(page, id))).toBe(JSON.stringify(kept));
});

test("U2 Try again by keyboard: announced while still unreadable, and once readable; the existing rules decide", async ({ page }) => {
  test.setTimeout(240_000);
  const id = await seeded(page, "RV U2");
  const good = (await stored(page, keyOf(id, "promotions")))!;
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  await approveDraft(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  await put(page, keyOf(id, "promotions"), BAD);
  await page.getByTestId("nav-compositions").click();
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  await showInspector(page);
  const retry = page.getByTestId("promotion-storage-retry");
  await expect(retry).toBeVisible();
  await retry.focus();
  const focusOnRetry = await focused(page);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  const still = { announced: await announced(page), noteStillShown: await retry.isVisible(), focus: await focused(page) };
  await put(page, keyOf(id, "promotions"), good);
  await page.keyboard.press("Space");
  await expect(page.getByTestId("promotion-storage-note")).toHaveCount(0);
  await page.waitForTimeout(300);
  const back = { announced: await announced(page), focus: await focused(page), eligibility: await eligibility(page), standing: await standing(page) };
  // The block-made draft is still held by its block item; the withdrawn/never-approved are not approved by the retry.
  await openComposition(page, IDS.guide);
  const guidePrimary = await primaryOf(page);
  observe("U2 Try again by keyboard", { focusOnRetry, still, back, blockMadeDraftPrimaryAfterRecovery: guidePrimary });
  expect(still.announced.join(" | ")).toContain("still can’t be read");
  expect(back.announced.join(" | ")).toContain("can be read again");
  expect(back.eligibility.eligible).toBe("true");
  expect(guidePrimary).not.toBe("draft-approve");
});

const SAMPLE_KEY = `${PREFIX}promotions`;
const sampleRecords = (page: Page) => page.evaluate((p) => Object.fromEntries(["versions", "drafts", "promotions", "promotions.preserved"].map((k) => [k, localStorage.getItem(p + k)])), PREFIX);
/** The Sample, with a block-made draft made through the page (so its promotions record exists and is the real writer's). */
async function sampleWithPromotion(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, { blocks: true });
  await openSample(page);
  await openFromBlock(page);
  await page.getByTestId("block-guide-steps").getByTestId("promote-guide-steps").click();
  await page.getByTestId("promote-confirm-button").click();
  await expect(page.getByTestId("promotion-details")).toBeVisible({ timeout: 30_000 });
}

test("U3 a promotion refused from a view that loaded the record while readable (the Sample): nothing made, the record kept, said", async ({ page }) => {
  test.setTimeout(240_000);
  await sampleWithPromotion(page);
  await put(page, SAMPLE_KEY, BAD);
  const kept = await sampleRecords(page);
  await openFromBlock(page);
  await page.getByTestId("block-auth-form").getByTestId("promote-auth-form").click();
  const confirmText = await text(page, "promote-confirm");
  await page.getByTestId("promote-confirm-button").click();
  await page.waitForTimeout(800);
  const after = await sampleRecords(page);
  const notices = { authoring: await text(page, "authoring-notice"), anyNotice: await page.evaluate(() => [...document.querySelectorAll('[role="alert"],[role="status"],.cl-notice')].map((e) => `${e.getAttribute("role") ?? "no role"}: ${(e.textContent ?? "").replace(/\s+/g, " ").trim()}`).filter((t) => /block information|nothing was made/i.test(t))), announced: await announced(page), dialogStillOpen: (await page.getByTestId("new-composition-dialog").count()) > 0 && (await page.getByTestId("new-composition-dialog").isVisible()) };
  observe("U3 promotion refused, stale view (Sample)", { confirmText: confirmText?.slice(0, 200), notices, storedUnchanged: JSON.stringify(after) === JSON.stringify(kept), draftIds: (JSON.parse(after.drafts ?? "{}").data?.drafts ?? []).map((d: Json) => d.id) });
  expect(JSON.stringify(after)).toBe(JSON.stringify(kept));
  expect([notices.authoring, ...notices.anyNotice, ...notices.announced].join(" | ")).toMatch(/nothing was made/);
});

for (const which of ["single", "full"] as const)
  test(`U4 discarding a block-made draft over an unreadable record: is the notice shown? (${which === "single" ? "the project's only composition: no compositions remain" : "other compositions remain: nothing selected"})`, async ({ page }) => {
    test.setTimeout(240_000);
    const id = await seeded(page, `RV U4 ${which}`, which);
    const target = which === "single" ? IDS.single : IDS.guide;
    await openComposition(page, target);
    await put(page, keyOf(id, "promotions"), BAD);
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    await page.getByTestId("discard-confirm-button").click();
    const drafts = async () => (JSON.parse((await stored(page, keyOf(id, "drafts"))) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id);
    await expect.poll(drafts, { timeout: 30_000 }).not.toContain(target);
    await page.waitForTimeout(500);
    const notice = page.getByTestId("authoring-notice");
    const o = { noticeVisible: (await notice.count()) > 0 && (await notice.first().isVisible()), notice: await text(page, "authoring-notice"), noticeRole: (await notice.count()) ? await notice.first().getAttribute("role") : null, announced: await announced(page), focus: await focused(page), shown: ((await page.locator(".cl-empty, [data-testid='empty-open-list'], [data-testid='gallery-open']").allInnerTexts()).join(" | ")).replace(/\s+/g, " ").slice(0, 200), record: await stored(page, keyOf(id, "promotions")), preserved: await stored(page, keyOf(id, "promotions.preserved")) };
    observe(`U4 discard, unreadable (${which})`, o);
    expect(o.record).toBe(BAD);
    expect(o.preserved).toBeNull();
    expect(o.noticeVisible, "the discard says what it left as it is").toBe(true);
    expect(o.notice ?? "").toMatch(/block information/);
  });

test("U5 refusal sentences as shown: a draft approval and an approval for an A2UI version, from a stale view", async ({ page }) => {
  test.setTimeout(240_000);
  const id = await seeded(page, "RV U5");
  const good = (await stored(page, keyOf(id, "promotions")))!;
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  expect(await primaryOf(page)).toBe("draft-approve");
  await put(page, keyOf(id, "promotions"), BAD);
  await approveDraft(page);
  const draft = { notice: await text(page, "authoring-notice"), standing: (await standing(page)).standing, announced: await announced(page) };
  await put(page, keyOf(id, "promotions"), good);
  await page.reload();
  await settled(page);
  await openComposition(page, IDS.resolved);
  await expect(page.getByTestId("primary-approve-protocol")).toBeVisible({ timeout: 30_000 });
  await put(page, keyOf(id, "promotions"), BAD);
  await page.getByTestId("primary-approve-protocol").click();
  await confirmApproval(page);
  const protocol = { notice: await text(page, "authoring-notice"), standing: (await standing(page)).standing, announced: await announced(page) };
  observe("U5 refusal sentences", { draft, protocol });
  expect(draft.standing).toBe("draft");
  expect(protocol.standing).toBe("not-here");
});

test("V1 approval for an A2UI version: the record becomes unreadable as the approval is being recorded", async ({ page }) => {
  test.setTimeout(240_000);
  // Armed, the first read-write IndexedDB transaction (the authority's update) damages the record just before it runs.
  await page.addInitScript(() => {
    const w = window as any;
    w.__zz = { arm: null as null | { key: string; value: string }, events: [] as string[] };
    const tx = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, names: any, mode?: any, ...rest: any[]) {
      if (mode === "readwrite") {
        w.__zz.events.push(`idb readwrite on ${this.name}`);
        // The approval's own first read-write transaction is the authority's read (it opens one); the gate reads the
        // record next; the transaction after that is where the approval is written. Damage lands just before that one.
        if (w.__zz.arm && w.__zz.arm.skip-- <= 0) {
          Storage.prototype.setItem.call(window.localStorage, w.__zz.arm.key, w.__zz.arm.value);
          w.__zz.events.push("record damaged here");
          w.__zz.arm = null;
        }
      }
      return (tx as any).call(this, names, mode, ...rest);
    };
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (this: Storage, k: string) {
      if (w.__zz.watch && k === w.__zz.watch) w.__zz.events.push("record read");
      return get.call(this, k);
    };
  });
  const id = await seeded(page, "RV V1");
  const good = (await stored(page, keyOf(id, "promotions")))!;
  await openComposition(page, IDS.resolved);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
  await expect(page.getByTestId("primary-approve-protocol")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("primary-approve-protocol").click();
  await expect(page.getByTestId("approve-confirm")).toBeVisible();
  await page.evaluate(([k, v]) => { const z = (window as any).__zz; z.events.length = 0; z.watch = k; z.arm = { key: k, value: v, skip: 1 }; }, [keyOf(id, "promotions"), BAD]);
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("approve-confirm")).toBeHidden();
  await page.waitForTimeout(500);
  const events = await page.evaluate(() => { const z = (window as any).__zz; z.watch = null; return z.events.slice(0, 40); });
  const during = { notice: await text(page, "authoring-notice"), standing: await standing(page), record: (await stored(page, keyOf(id, "promotions"))) === BAD ? "unreadable" : "other" };
  const whileUnreadable = await eligibility(page);
  await openAgents(page);
  const offeredWhileUnreadable = (await page.getByTestId(`discovery-eligible-${IDS.resolved}-1`).count()) > 0;
  await put(page, keyOf(id, "promotions"), good);
  await openComposition(page, IDS.resolved);
  await showInspector(page);
  if (await page.getByTestId("promotion-storage-retry").count()) await page.getByTestId("promotion-storage-retry").click();
  await page.waitForTimeout(500);
  const afterRecovery = { standing: await standing(page), eligibility: await eligibility(page) };
  const firstRw = events.findIndex((e) => e === "record damaged here");
  observe("V1 protocol approval, record damaged at the authority update", { events, readsBeforeDamage: events.slice(0, firstRw).filter((e) => e === "record read").length, during, whileUnreadable, offeredWhileUnreadable, afterRecovery });
  // Whatever was recorded, nothing is offered to agents while the record is unreadable.
  expect(events.slice(0, firstRw).filter((e) => e === "record read").length, "the gate read the record before it was damaged").toBeGreaterThan(0);
  expect(whileUnreadable.eligible).toBe("false");
  expect(offeredWhileUnreadable).toBe(false);
});

test("V2 the record's reads start to throw after load (a scoped store whose reads throw): unknown, refused, said", async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const w = window as any;
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (this: Storage, k: string) {
      if (w.__zzThrow && k === w.__zzThrow) throw new DOMException("The operation is insecure.", "SecurityError");
      return get.call(this, k);
    };
  });
  const id = await seeded(page, "RV V2");
  await openComposition(page, IDS.plain);
  await chooseVersion(page, 2);
  expect(await primaryOf(page)).toBe("draft-approve");
  const kept = await records(page, id);
  await page.evaluate((k) => void ((window as any).__zzThrow = k), keyOf(id, "promotions"));
  await approveDraft(page);
  const o = { notice: await text(page, "authoring-notice"), standing: (await standing(page)).standing };
  await showInspector(page);
  const note = await text(page, "promotion-storage-note");
  await page.evaluate(() => void ((window as any).__zzThrow = null));
  observe("V2 record reads throw", { ...o, note, storedUnchanged: JSON.stringify(await records(page, id)) === JSON.stringify(kept) });
  expect(o.standing).toBe("draft");
  expect(o.notice ?? "").toMatch(/block information/);
  expect(JSON.stringify(await records(page, id))).toBe(JSON.stringify(kept));
});

test("V3 no storage adapter from the start (window.localStorage throws): what the workspace is", async ({ page }) => {
  test.setTimeout(120_000);
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("The operation is insecure.", "SecurityError"); } });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`${e.name}: ${e.message}`.slice(0, 200)));
  await page.goto("/");
  await page.waitForTimeout(4000);
  const o = {
    settled: await page.getByTestId("app-bar").getAttribute("data-settled").catch(() => null),
    pageErrors: errors.slice(0, 5),
    storageNote: await text(page, "promotion-storage-note"),
    body: ((await page.locator("body").innerText()) ?? "").replace(/\s+/g, " ").slice(0, 400),
    projectsNav: await page.getByTestId("nav-projects").count(),
  };
  observe("V3 no storage adapter from the start", o);
  expect(typeof o.body).toBe("string");
});

test("V4 the storage adapter goes away after load for one promotion, then returns (the Sample): is the new draft's provenance kept?", async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const w = window as any;
    const real = window.localStorage;
    w.__zzReal = real;
    Object.defineProperty(window, "localStorage", { configurable: true, get() { if (w.__zzGone) throw new DOMException("The operation is insecure.", "SecurityError"); return real; } });
  });
  await sampleWithPromotion(page);
  const read = (k: string) => page.evaluate((key) => (window as any).__zzReal.getItem(key), k);
  const entries = async () => (JSON.parse((await read(SAMPLE_KEY)) ?? "{}").data?.promoted ?? []).map((p: Json) => p.composition).sort();
  const drafts = async () => (JSON.parse((await read(`${PREFIX}drafts`)) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id).sort();
  const before = { entries: await entries(), drafts: await drafts() };
  await openFromBlock(page);
  await page.getByTestId("block-auth-form").getByTestId("promote-auth-form").click();
  await page.evaluate(() => void ((window as any).__zzGone = true));
  await page.getByTestId("promote-confirm-button").click();
  await page.waitForTimeout(1000);
  const made = { notice: await text(page, "authoring-notice"), status: await text(page, "version-status"), blockItems: await text(page, "promotion-blocked"), entries: await entries(), drafts: await drafts(), announced: await announced(page) };
  await page.evaluate(() => void ((window as any).__zzGone = false));
  // The designer's next edit, with storage back: one of the product's own block resolutions.
  let edited: Json = { possible: false };
  const remove = page.getByTestId("promotion-remove-auth_forgot");
  if (await remove.count()) {
    await remove.click();
    await page.waitForTimeout(1000);
    edited = { possible: true, entries: await entries(), drafts: await drafts(), blockItemsInSession: await text(page, "promotion-blocked") };
  }
  await page.reload();
  await settled(page);
  await openSample(page);
  const after: Json = { entries: await entries(), drafts: await drafts() };
  const newDraft = after.drafts.find((d: string) => !before.drafts.includes(d));
  if (newDraft) {
    // Best effort in the page; the stored records above are the facts.
    try {
      const item = page.getByTestId(`library-item-${newDraft}`);
      if (!(await item.isVisible())) await page.getByTestId("gallery-open").first().click({ timeout: 5000 }).catch(() => {});
      if (await item.isVisible()) await item.click({ timeout: 5000 });
      else await page.getByTestId(`gallery-open-${newDraft}`).click({ timeout: 5000 });
      await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(1500);
      after.status = await text(page, "version-status");
      after.blockItemsListed = (await page.getByTestId("promotion-blocked").count()) > 0;
      after.promotionDetails = (await page.getByTestId("promotion-details").count()) > 0;
      after.readiness = await text(page, "draft-readiness");
    } catch (e) {
      after.pageNavigation = `not reached: ${String(e).slice(0, 120)}`;
    }
  }
  observe("V4 adapter gone for one promotion (Sample)", { before, made, edited, after, newDraft: newDraft ?? null });
  // The invariant, as an expectation: a stored block-made draft has its stored provenance.
  expect(newDraft ? after.entries.includes(newDraft) : true, "the stored draft has its stored block information").toBe(true);
});
