/**
 * A6.3a independent review, probe K: connected-mode Send (library.tsx, sendNow), in the local-only artifact against
 * the local demonstration runner. Every outgoing write to the runner is recorded at the page's network boundary
 * (method, path and which definition the body carries), and the runner's own list of stored definitions is read back.
 *
 * The Sample's device records are the real writers' (probe-k-seed.json, made by zz-review-k-fixture.test.ts):
 *   hotel-results@5   device version, finalized, ordinary
 *   guide-steps@1     block-made draft, own check passing, one block item unresolved
 *   records-table@1   block-made, FINALIZED with two block items unresolved
 *
 * Each test states the invariant as an expectation: "the runner receives no definition the local promotion gate
 * refuses". A failing expectation here is the reproduction; what was observed is written to REVIEW_OUT either way.
 */
import { appendFileSync, readFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { chooseVersion, openSample, openVersionMenu } from "./workspace";

type Json = Record<string, any>;
const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const SEED = JSON.parse(readFileSync(process.env.REVIEW_SEED!, "utf8")) as { promotionsKey: string; records: Record<string, string> };
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const BAD = "<<<not json>>>";
const KEY = SEED.promotionsKey;

function observe(name: string, data: Json) {
  if (process.env.REVIEW_OUT) appendFileSync(process.env.REVIEW_OUT, `${JSON.stringify({ probe: "K", name, ...data })}\n`);
}
async function harness(request: APIRequestContext, path: string, body: Json = {}) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  expect(r.status(), `harness ${path}`).toBe(200);
  return r.json();
}
async function storedDefinitions(request: APIRequestContext) {
  const r = await request.get(`${PRODUCT}/runner/v1/definitions`, { headers: { "X-Composer-Runner": "1" } });
  return ((await r.json()).result.definitions as Array<{ composition: string; version: number }>).map((d) => `${d.composition}@${d.version}`).sort();
}
async function authorityOf(request: APIRequestContext, key: string) {
  const r = await request.get(`${PRODUCT}/runner/v1/authority`, { headers: { "X-Composer-Runner": "1" } });
  const d = ((await r.json()).result.definitions as Array<{ composition: string; version: number; protocols: Record<string, { state: string }> }>).find((x) => `${x.composition}@${x.version}` === key);
  return d ? Object.fromEntries(Object.entries(d.protocols).map(([k, v]) => [k, v.state])) : null;
}

const status = (page: Page) => page.getByTestId("version-status");
const primary = (page: Page) => page.locator('[data-primary="true"]');
const dialog = (page: Page) => page.getByTestId("connected-dialog");
const notice = (page: Page) => page.getByTestId("authoring-notice");
const text = async (l: ReturnType<Page["locator"]>) => ((await l.count()) ? ((await l.first().innerText()) ?? "").replace(/\s+/g, " ").trim() : null);

async function settle(page: Page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60_000 });
}
/** The writes the page sends to the runner, as they leave it. */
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
/** The Sample with the seed's device records, seeded once (a reload keeps what the page then wrote). */
async function openSeeded(page: Page, promotions?: string) {
  await page.addInitScript(
    ([d, records, key, promotions]) => {
      localStorage.setItem("composer.experimental.workspace.onboarding", d as string);
      if (localStorage.getItem("zz-review-seeded")) return;
      for (const [k, v] of Object.entries(records as Record<string, string>)) localStorage.setItem(k, v);
      if (promotions) localStorage.setItem(key as string, promotions as string);
      localStorage.setItem("zz-review-seeded", "1");
    },
    [DISMISSED, SEED.records, KEY, promotions ?? ""] as const,
  );
  await page.goto("/");
  await openSample(page);
  await expect(status(page)).toBeVisible();
  await settle(page);
}
async function choose(page: Page, composition: string, version?: number) {
  const lib = page.getByTestId("composition-library");
  const item = page.getByTestId(`library-item-${composition}`);
  if ((await lib.getAttribute("data-library")) !== "open" || !(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await settle(page);
  if (version !== undefined) {
    await chooseVersion(page, version);
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", String(version));
    await settle(page);
  }
}
/** Click `opener`, confirm the dialog, wait for the answer. `between` runs while the confirmation is open. */
async function confirmWith(page: Page, testId: string, between?: () => Promise<void>) {
  await page.getByTestId(testId).click();
  await expect(dialog(page)).toBeVisible();
  const said = ((await dialog(page).textContent()) ?? "").replace(/\s+/g, " ");
  if (between) await between();
  await page.getByTestId("connected-confirm").click();
  await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
  await settle(page);
  return said;
}
const damage = (page: Page) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [KEY, BAD]);
const recordNow = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);
async function view(page: Page) {
  return {
    status: await text(status(page)),
    standing: await status(page).getAttribute("data-standing"),
    sendOffered: (await page.getByTestId("connected-send").count()) > 0 && (await page.getByTestId("connected-send").isVisible()),
    sendDisabled: (await page.getByTestId("connected-send").count()) > 0 ? await page.getByTestId("connected-send").isDisabled() : null,
    storageNote: await text(page.getByTestId("promotion-storage-note")),
  };
}

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("K1 · a block-made DRAFT with an unresolved block item, record readable: Send is refused before anything leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, "guide-steps");
  const before = await view(page);
  let ran = false;
  if (!before.sendOffered && (await primary(page).count())) {
    await primary(page).click(); // Run checks, on this device
    await settle(page);
    ran = true;
  }
  const after = await view(page);
  let said: string | null = null;
  let noticeText: string | null = null;
  if (after.sendOffered && !after.sendDisabled) {
    said = await confirmWith(page, "connected-send");
    noticeText = await text(notice(page));
  }
  const stored = await storedDefinitions(request);
  observe("K1 draft, unresolved, readable", { before, ranChecks: ran, after, dialog: said, notice: noticeText, writes, runnerHolds: stored.includes("guide-steps@1"), finalStatus: await text(status(page)) });
  expect(writes.filter((w) => w.path === "candidates")).toEqual([]);
  expect(stored).not.toContain("guide-steps@1");
});

test("K2 · an ordinary DRAFT, the record made unreadable while the confirmation is open: Send is refused, nothing leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, "hotel-results", 5);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "6");
  await primary(page).click(); // Run checks, on this device
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  const before = await view(page);
  const said = await confirmWith(page, "connected-send", () => damage(page));
  const noticeText = await text(notice(page));
  const stored = await storedDefinitions(request);
  observe("K2 draft, unreadable at Send", { before, dialog: said.slice(0, 160), notice: noticeText, writes, runnerHolds: stored.includes("hotel-results@6"), statusAfter: await text(status(page)), recordIntact: (await recordNow(page)) === BAD });
  expect(writes.filter((w) => w.path === "candidates")).toEqual([]);
  expect(stored).not.toContain("hotel-results@6");
  expect(noticeText ?? "").toMatch(/Not sent/);
});

for (const when of ["before the page loads", "after the page loaded (stale view)"] as const)
  test(`K3 · an already FINALIZED device version, record unreadable ${when}: what the runner receives`, async ({ page, request }) => {
    const writes = writesOf(page);
    await openSeeded(page, when === "before the page loads" ? BAD : undefined);
    await choose(page, "hotel-results", 5);
    if (when !== "before the page loads") await damage(page);
    const before = await view(page);
    const steps: Json = {};
    if (before.sendOffered && !before.sendDisabled) {
      steps.sendDialog = (await confirmWith(page, "connected-send")).slice(0, 200);
      steps.sendNotice = await text(notice(page));
      steps.statusAfterSend = await text(status(page));
    }
    const stored = await storedDefinitions(request);
    // What follows on the authority, as far as the page offers it: approve, publish, and what agents get.
    if (stored.includes("hotel-results@5")) {
      if (await page.getByTestId("connected-approve").count()) {
        await confirmWith(page, "connected-approve");
        steps.approveNotice = await text(notice(page));
        steps.statusAfterApprove = await text(status(page));
      }
      if (await page.getByTestId("connected-publish").count()) {
        await confirmWith(page, "connected-publish");
        steps.publishNotice = await text(notice(page));
        steps.statusAfterPublish = await text(status(page));
      }
      if (await page.getByTestId("connected-ask").count()) {
        await page.getByTestId("connected-ask").click();
        await settle(page);
        steps.statusAfterAsk = await text(status(page));
      }
    }
    observe(`K3 finalized device version, unreadable ${when}`, { before, ...steps, writes, runnerHolds: stored.includes("hotel-results@5"), authority: await authorityOf(request, "hotel-results@5"), storageNoteNow: await text(page.getByTestId("promotion-storage-note")), recordIntact: (await recordNow(page)) === BAD });
    expect(writes.filter((w) => w.path === "candidates"), "no definition leaves while promotion state is unknown").toEqual([]);
    expect(stored).not.toContain("hotel-results@5");
  });

test("K4 · a FINALIZED block-made version with unresolved block items, record readable: what the runner receives", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, "records-table");
  const before = await view(page);
  const steps: Json = {};
  if (before.sendOffered && !before.sendDisabled) {
    steps.sendDialog = (await confirmWith(page, "connected-send")).slice(0, 200);
    steps.sendNotice = await text(notice(page));
    steps.statusAfterSend = await text(status(page));
  }
  const stored = await storedDefinitions(request);
  if (stored.includes("records-table@1") && (await page.getByTestId("connected-approve").count())) {
    await confirmWith(page, "connected-approve");
    steps.approveNotice = await text(notice(page));
    steps.statusAfterApprove = await text(status(page));
  }
  observe("K4 finalized, unresolved, readable", { before, ...steps, writes, runnerHolds: stored.includes("records-table@1"), authority: await authorityOf(request, "records-table@1") });
  expect(writes.filter((w) => w.path === "candidates"), "no definition with unresolved block items leaves").toEqual([]);
  expect(stored).not.toContain("records-table@1");
});

test("K5 · Send as the next number from a finalized version, record unreadable: the new draft is refused, nothing leaves", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, "hotel-results", 5);
  await harness(request, "scenarios/other-v5"); // a different v5 is on the authority
  const theirs = await storedDefinitions(request);
  await confirmWith(page, "connected-send");
  const conflict = { notice: await text(notice(page)), status: await text(status(page)), nextOffered: (await page.getByTestId("connected-send-next").count()) > 0 };
  const sentBefore = writes.length;
  let said: string | null = null;
  let noticeText: string | null = null;
  if (conflict.nextOffered) {
    said = await confirmWith(page, "connected-send-next", () => damage(page));
    noticeText = await text(notice(page));
  }
  const stored = await storedDefinitions(request);
  observe("K5 next number, unreadable", { authorityHeldBefore: theirs.filter((k) => k.startsWith("hotel-results")), conflict, dialog: said?.slice(0, 160) ?? null, notice: noticeText, writesBeforeDamage: writes.slice(0, sentBefore), writesAfterDamage: writes.slice(sentBefore), runnerHolds: stored.filter((k) => k.startsWith("hotel-results")), shown: await page.getByTestId("version-select").getAttribute("data-version"), statusAfter: await text(status(page)) });
  expect(writes.slice(sentBefore).filter((w) => w.path === "candidates")).toEqual([]);
  expect(stored).not.toContain("hotel-results@6");
});

test("K6 · the record becomes unreadable DURING preparation (after the draft is final here, as the first call leaves)", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page);
  await choose(page, "hotel-results", 5);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await primary(page).click();
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  let damagedAt: string | null = null;
  await page.route("**/runner/v1/candidates", async (route) => {
    if (!damagedAt) {
      await damage(page);
      damagedAt = "as POST candidates left the page";
    }
    await route.continue();
  });
  await confirmWith(page, "connected-send");
  const stored = await storedDefinitions(request);
  observe("K6 unreadable during preparation", { damagedAt, notice: await text(notice(page)), writes, runnerHolds: stored.includes("hotel-results@6"), statusAfter: await text(status(page)), storageNote: await text(page.getByTestId("promotion-storage-note")) });
  // Recorded, not asserted as a defect: the gate ran (and passed) before the change; see REVIEW.md, section 6.
  expect(damagedAt).not.toBeNull();
});

test("K7 · a genuinely packaged Sample version, record unreadable: sent as before (the owner's accepted exemption)", async ({ page, request }) => {
  const writes = writesOf(page);
  await openSeeded(page, BAD);
  await choose(page, "hotel-results", 3);
  const before = await view(page);
  const steps: Json = {};
  if (before.sendOffered && !before.sendDisabled) {
    await confirmWith(page, "connected-send");
    steps.sendNotice = await text(notice(page));
  }
  const stored = await storedDefinitions(request);
  observe("K7 packaged, unreadable", { before, ...steps, writes, runnerHolds: stored.includes("hotel-results@3") });
  expect(stored).toContain("hotel-results@3");
});
