/**
 * A6.3a targeted corrections, F-2 (A6-DECISIONS.md, section 12): connected Send in the LOCAL-ONLY artifact, against the
 * local demonstration runner on loopback, with synthetic people and keys seeded fresh before every test. Never the
 * deployable artifact; nothing here reaches a deployed authority, a model or any other host.
 *
 * Send evaluates the existing promotion gate on the definition it is about to send: first before anything changes (so
 * a refused draft is neither finalized nor numbered again), and again immediately before the request leaves the page.
 * Every write the page sends to the runner is recorded where it leaves the page (method, path, and which definition
 * its body carries, as `id@version`: never the body itself, a credential or a header), and the runner's own list of
 * stored definitions is read back.
 *
 * The Sample's device records are the real writers' (e2e/a6-3a-connected-fixture.json, kept equal to them by
 * experimental/workspace/a6-3a-corrections.test.ts):
 *   hotel-results v5   an ordinary device version, finalized here
 *   guide-steps v1     a block-made draft whose own check passes; one block item unresolved
 *   records-table v1   a block-made version finalized with its block items unresolved
 *   hotel-results v3   a genuinely packaged Sample version
 *
 * - S1  an ordinary finalized device version, record readable: sent, stored (valid connected behaviour, unchanged).
 * - S2  the same version, record unreadable before the page loads, and after it loaded: refused, nothing leaves.
 * - S3  a finalized block-made version with unresolved block items, record readable: refused, nothing leaves.
 * - S4  a genuinely packaged Sample version, record unreadable: sent, as the owner accepts.
 * - S5  a draft made unreadable while its confirmation is open: refused before it is finalized; still a draft.
 * - S6  the record becomes unreadable during preparation, after the draft is final here and before the request:
 *       refused at the late gate; nothing leaves; the version stays final on this device and the page says so.
 * - S7  Send as the next number, record unreadable: refused before a new draft is made.
 * - S8  a block-made draft with an unresolved block item, record readable: Send is not offered, nothing leaves.
 * - Recorded, not asserted: the record made unreadable as the request leaves the page. A client cannot withdraw a
 *   request it has sent (A6.3a.md, section 18).
 */
import { appendFileSync, readFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { chooseVersion, openSample, openVersionMenu } from "./workspace";

type Json = Record<string, any>;
const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-connected-fixture.json", import.meta.url), "utf8")) as {
  ids: Record<"device" | "finalUnresolved" | "draftUnresolved" | "packaged", { id: string; version: number }>;
  records: Record<string, string>;
};
const IDS = FIXTURE.ids;
const KEY = "composer.experimental.workspace.promotions";
const VERSIONS_KEY = "composer.experimental.workspace.versions";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const UNREADABLE = "{not json";

/** A6_3A_EVIDENCE: where each test's observations are appended (JSON lines), for the correction's evidence. */
function observe(name: string, data: Json) {
  if (process.env.A6_3A_EVIDENCE) appendFileSync(process.env.A6_3A_EVIDENCE, `${JSON.stringify({ name, ...data })}\n`);
}
async function harness(request: APIRequestContext, path: string, body: Json = {}) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  expect(r.status(), `harness ${path}`).toBe(200);
  return r.json();
}
async function storedOnRunner(request: APIRequestContext) {
  const r = await request.get(`${PRODUCT}/runner/v1/definitions`, { headers: { "X-Composer-Runner": "1" } });
  return ((await r.json()).result.definitions as Array<{ composition: string; version: number }>).map((d) => `${d.composition}@${d.version}`).sort();
}

const status = (page: Page) => page.getByTestId("version-status");
const primary = (page: Page) => page.locator('[data-primary="true"]');
const dialog = (page: Page) => page.getByTestId("connected-dialog");
const notice = (page: Page) => page.getByTestId("authoring-notice");
const text = async (page: Page, testId: string) => ((await page.getByTestId(testId).count()) ? ((await page.getByTestId(testId).first().innerText()) ?? "").replace(/\s+/g, " ").trim() : null);

/** Every connected answer is in, and nothing is being sent. */
async function settle(page: Page) {
  await page.waitForFunction(
    () => {
      const s = document.querySelector('[data-testid="version-status"]');
      if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
      return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
    },
    null,
    { timeout: 60_000 },
  );
}

/** The writes the page sends to the runner, where they leave the page: method, path, and the definition carried. */
function writesOf(page: Page) {
  const writes: Array<{ method: string; path: string; carries?: string }> = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/runner/v1/") || r.method() === "GET") return;
    let carries: string | undefined;
    try {
      const d = (r.postDataJSON() as Json | null)?.definition;
      if (d) carries = `${d.id}@${d.version}`;
    } catch {
      /* no body */
    }
    writes.push({ method: r.method(), path: u.pathname.replace("/runner/v1/", ""), ...(carries ? { carries } : {}) });
  });
  return writes;
}
const sent = (writes: ReturnType<typeof writesOf>) => writes.filter((w) => w.path === "candidates");

/**
 * The Sample with the fixture's device records, written once before the first load (a reload keeps what the page then
 * wrote). `promotions` replaces the record. Armed (`window.__a63c.damageAfterVersionsWrite`), the first write of the
 * versions record makes the promotions record unreadable just after it: another tab writing while Send prepares.
 */
async function openSeeded(page: Page, promotions?: string) {
  await page.addInitScript(
    ([dismissed, records, key, versionsKey, promotions, unreadable]) => {
      localStorage.setItem("composer.experimental.workspace.onboarding", dismissed as string);
      const w = window as unknown as { __a63c: { damageAfterVersionsWrite: boolean; events: string[] } };
      w.__a63c = { damageAfterVersionsWrite: false, events: [] };
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
        set.call(this, k, v);
        if (k === versionsKey && w.__a63c.damageAfterVersionsWrite) {
          w.__a63c.damageAfterVersionsWrite = false;
          set.call(this, key as string, unreadable as string);
          w.__a63c.events.push("versions written; record made unreadable");
        }
      };
      if (localStorage.getItem("a6-3a-seeded")) return;
      for (const [k, v] of Object.entries(records as Record<string, string>)) localStorage.setItem(k, v);
      if (promotions) localStorage.setItem(key as string, promotions as string);
      localStorage.setItem("a6-3a-seeded", "1");
    },
    [DISMISSED, FIXTURE.records, KEY, VERSIONS_KEY, promotions ?? "", UNREADABLE] as const,
  );
  await page.goto("/");
  await openSample(page);
  await expect(status(page)).toBeVisible();
  await settle(page);
}
async function choose(page: Page, v: { id: string; version: number }) {
  const lib = page.getByTestId("composition-library");
  const item = page.getByTestId(`library-item-${v.id}`);
  if ((await lib.getAttribute("data-library")) !== "open" || !(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await settle(page);
  await chooseVersion(page, v.version);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", String(v.version));
  await settle(page);
}
/** Click `testId`, confirm the dialog, wait for the answer. `between` runs while the confirmation is open. */
async function confirmWith(page: Page, testId: string, between?: () => Promise<void>) {
  await page.getByTestId(testId).click();
  await expect(dialog(page)).toBeVisible();
  if (between) await between();
  await page.getByTestId("connected-confirm").click();
  await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
  await settle(page);
}
const damage = (page: Page) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [KEY, UNREADABLE]);
const recordNow = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);
const key = (v: { id: string; version: number }) => `${v.id}@${v.version}`;

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("S1 · an ordinary finalized device version, record readable: sent and stored, as before", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.device);
  await confirmWith(page, "connected-send");
  const runner = await storedOnRunner(request);
  observe("S1 ordinary, readable", { writes, notice: await text(page, "authoring-notice"), runnerHolds: runner.includes(key(IDS.device)) });
  expect(sent(writes).map((w) => w.carries)).toEqual([key(IDS.device)]);
  expect(runner).toContain(key(IDS.device));
});

for (const when of ["before the page loads", "after the page loaded"] as const)
  test(`S2 · the same version, record unreadable ${when}: refused, nothing leaves, the record is kept`, async ({ page, request }) => {
    const writes = writesOf(page);
    await openSeeded(page, when === "before the page loads" ? UNREADABLE : undefined);
    await choose(page, IDS.device);
    if (when === "after the page loaded") await damage(page);
    await confirmWith(page, "connected-send");
    const said = await text(page, "authoring-notice");
    const runner = await storedOnRunner(request);
    observe(`S2 ordinary, unreadable ${when}`, { writes, notice: said, runnerHolds: runner.includes(key(IDS.device)), record: (await recordNow(page)) === UNREADABLE ? "kept" : "changed" });
    expect(sent(writes), "nothing leaves while promotion state is unknown").toEqual([]);
    expect(runner).not.toContain(key(IDS.device));
    expect(said ?? "").toMatch(/^Not sent: .*block information/);
    expect(await recordNow(page)).toBe(UNREADABLE);
  });

test("S3 · a finalized block-made version with unresolved block items, record readable: refused, nothing leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.finalUnresolved);
  const offered = (await page.getByTestId("connected-send").count()) > 0;
  if (offered) await confirmWith(page, "connected-send");
  const said = await text(page, "authoring-notice");
  const runner = await storedOnRunner(request);
  observe("S3 finalized block-made, readable", { offered, writes, notice: said, runnerHolds: runner.includes(key(IDS.finalUnresolved)) });
  expect(sent(writes), "no definition with unresolved block items leaves").toEqual([]);
  expect(runner).not.toContain(key(IDS.finalUnresolved));
  if (offered) expect(said ?? "").toMatch(/^Not sent: /);
});

test("S4 · a genuinely packaged Sample version, record unreadable: sent, as the owner accepts", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page, UNREADABLE);
  await choose(page, IDS.packaged);
  await confirmWith(page, "connected-send");
  const runner = await storedOnRunner(request);
  observe("S4 packaged, unreadable", { writes, notice: await text(page, "authoring-notice"), runnerHolds: runner.includes(key(IDS.packaged)) });
  expect(sent(writes).map((w) => w.carries)).toEqual([key(IDS.packaged)]);
  expect(runner).toContain(key(IDS.packaged));
});

test("S5 · an ordinary draft, record made unreadable while the confirmation is open: refused before it is finalized", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.device);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", String(IDS.device.version + 1));
  await primary(page).click(); // Run checks, on this device
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  await confirmWith(page, "connected-send", () => damage(page));
  const said = await text(page, "authoring-notice");
  const runner = await storedOnRunner(request);
  const finalized = await page.evaluate(([k, n]) => (JSON.parse(localStorage.getItem(k!) ?? "{}").data?.approved ?? []).some((c: { id: string; version: number }) => `${c.id}@${c.version}` === n), [VERSIONS_KEY, `${IDS.device.id}@${IDS.device.version + 1}`]);
  observe("S5 draft, unreadable at Send", { writes, notice: said, runnerHolds: runner.includes(`${IDS.device.id}@${IDS.device.version + 1}`), finalizedHere: finalized, status: await text(page, "version-status") });
  expect(sent(writes)).toEqual([]);
  expect(said ?? "").toMatch(/^Not sent: /);
  expect(finalized, "the refused draft stays a draft").toBe(false);
});

test("S6 · the record becomes unreadable during preparation, after the draft is final here: refused at the late gate, nothing leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.device);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await primary(page).click();
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  await confirmWith(page, "connected-send", () => page.evaluate(() => void ((window as unknown as { __a63c: { damageAfterVersionsWrite: boolean } }).__a63c.damageAfterVersionsWrite = true)));
  const events = await page.evaluate(() => (window as unknown as { __a63c: { events: string[] } }).__a63c.events);
  const said = await text(page, "authoring-notice");
  const runner = await storedOnRunner(request);
  const n = `${IDS.device.id}@${IDS.device.version + 1}`;
  observe("S6 unreadable during preparation", { events, writes, notice: said, runnerHolds: runner.includes(n), status: await text(page, "version-status") });
  expect(events, "the record changed after the draft was finalized").toEqual(["versions written; record made unreadable"]);
  expect(sent(writes), "nothing leaves").toEqual([]);
  expect(runner).not.toContain(n);
  expect(said ?? "").toMatch(/final on this device.*not sent: .*block information/i);
});

test("S7 · Send as the next number from a finalized version, record unreadable: refused before a new draft is made", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.device);
  await harness(request, "scenarios/other-v5"); // a different v5 is on the authority
  await confirmWith(page, "connected-send");
  await expect(page.getByTestId("connected-send-next")).toBeVisible({ timeout: 60_000 });
  const before = writes.length;
  await confirmWith(page, "connected-send-next", () => damage(page));
  const said = await text(page, "authoring-notice");
  const drafts = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.experimental.workspace.drafts") ?? "{}").data?.drafts ?? []).map((d: { id: string; version: number }) => `${d.id}@${d.version}`));
  observe("S7 next number, unreadable", { writesAfter: writes.slice(before), notice: said, drafts });
  expect(sent(writes.slice(before))).toEqual([]);
  expect(said ?? "").toMatch(/^Not sent: /);
  expect(drafts.filter((d: string) => d.startsWith(`${IDS.device.id}@`)), "no new draft was made").toEqual([]);
});

test("S8 · a block-made draft with an unresolved block item, record readable: Send is not offered, nothing leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.draftUnresolved);
  if (!(await page.getByTestId("connected-send").count()) && (await primary(page).count())) {
    await primary(page).click(); // Run checks, on this device
    await settle(page);
  }
  const offered = (await page.getByTestId("connected-send").count()) > 0 && (await page.getByTestId("connected-send").isEnabled());
  if (offered) await confirmWith(page, "connected-send");
  const runner = await storedOnRunner(request);
  observe("S8 block-made draft, readable", { offered, writes, notice: await text(page, "authoring-notice") });
  expect(sent(writes)).toEqual([]);
  expect(runner).not.toContain(key(IDS.draftUnresolved));
});

test("recorded · the record made unreadable as the request leaves the page", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, IDS.device);
  let damagedAt: string | null = null;
  await page.route("**/runner/v1/candidates", async (route) => {
    if (!damagedAt) {
      await damage(page);
      damagedAt = "as POST candidates left the page";
    }
    await route.continue();
  });
  await confirmWith(page, "connected-send");
  const runner = await storedOnRunner(request);
  observe("recorded: unreadable as the request leaves", { damagedAt, writes, notice: await text(page, "authoring-notice"), runnerHolds: runner.includes(key(IDS.device)) });
  expect(damagedAt).not.toBeNull();
});
