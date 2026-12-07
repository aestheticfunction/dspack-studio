/**
 * D1.1b acceptance against the local demonstration runner (docs/repositioning/d1-publication/PLAN.md, section 4):
 * the local-only artifact, connected to the local test authority on loopback, with synthetic people, groups and keys
 * seeded fresh before every test. Nothing here reaches a deployed authority, a model or any other host.
 *
 * - The demonstration (AC6, AC8, AC10, AC19, AC25, AC26): v4 is published and eligible; a v5 draft is sent, approved
 *   and published; agents are told they can't run the task (its confirmation step is not reviewed); stop publishing
 *   v5 and v4 is eligible again.
 * - AC4: after approving for 0.9.1 and reloading, approved for 0.9.1 and not for 1.0.
 * - AC5: an author-only person: the roles as last reported, Copy approval request, the authority unchanged.
 * - AC7: withdrawal ends the publications; restoring for one A2UI version leaves the other voided.
 * - AC11: the runner stops answering: the last answer stays, dated and marked old.
 * - AC12 and AC3: no key material in any response, storage, the page, the console or the artifact's files; every
 *   request same-origin.
 * - AC20: a different v5 already on the authority: the conflict, and the next number.
 * - AC21: a dropped answer to Approve: "outcome not known", then Check now settles it, both ways.
 * - AC22: every observation names its source, time and key; the find-only key's answer is that key's.
 * - AC23: in A2UI 1.0, a missing screen never reads "screens in place" or "eligible to run".
 * - Dialog focus: each confirmation opens on Cancel and returns focus when it closes.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { chooseVersion, openSample, openVersionMenu } from "./workspace";

const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
/** An agent key's text (apps/authority/src/credential.ts): it must never reach the page. */
const KEY_TEXT = /afc_[0-9a-f]{32}\./;
const PRIVATE_KEY = /-----BEGIN|"d":"[A-Za-z0-9_-]{40,}"|privateKey/;

async function harness(request: APIRequestContext, path: string, body: Record<string, unknown> = {}) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  expect(r.status(), `harness ${path}`).toBe(200);
  return r.json();
}
/** The authority's own state, read the way the page reads it (same origin, the runner's header). */
async function authority(request: APIRequestContext) {
  const r = await request.get(`${PRODUCT}/runner/v1/authority`, { headers: { "X-Composer-Runner": "1" } });
  return (await r.json()).result as { generation: number; definitions: Array<{ composition: string; version: number; definitionSha256: string; protocols: Record<string, { state: string }> }> };
}
async function storedDefinitions(request: APIRequestContext) {
  const r = await request.get(`${PRODUCT}/runner/v1/definitions`, { headers: { "X-Composer-Runner": "1" } });
  return (await r.json()).result.definitions as Array<{ composition: string; version: number; definitionSha256: string; definition: { summary: string } }>;
}

const status = (page: Page) => page.getByTestId("version-status");
const primary = (page: Page) => page.locator('[data-primary="true"]');
const dialog = (page: Page) => page.getByTestId("connected-dialog");
const notice = (page: Page) => page.getByTestId("authoring-notice");
/** The observed task whose step this composition fills with a selected version (Reserve a hotel's results step). */
const selectedTask = (page: Page) => page.getByTestId("observation").locator("[data-task]").filter({ has: page.locator('[data-level="selected"]:not([data-value="none"])') });

/** Every connected answer is in, and nothing is being sent. */
async function settle(page: Page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60_000 });
}

async function openLibrary(page: Page, o: { a2ui?: "1.0" } = {}) {
  await page.addInitScript(([d, v]) => {
    localStorage.setItem("composer.experimental.workspace.onboarding", d);
    if (v) sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v);
  }, [DISMISSED, o.a2ui ?? ""] as const);
  await page.goto("/");
  await openSample(page);
  await expect(status(page)).toBeVisible();
  await settle(page);
}
async function choose(page: Page, composition: string, version?: number) {
  const lib = page.getByTestId("composition-library");
  const item = page.getByTestId(`library-item-${composition}`);
  // One side panel below 1440 px: the list may be closed, or hidden while the inspector is open.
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
async function openPanel(page: Page) {
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await status(page).click();
  await expect(page.getByTestId("connected-panel")).toBeVisible();
}
/** Open a confirmation with `opener`, check it opens on Cancel, confirm it, and wait for it to close and settle. */
async function confirmWith(page: Page, opener: () => Promise<void>, check?: (text: string) => void) {
  await opener();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByTestId("connected-cancel")).toBeFocused();
  if (check) check(((await dialog(page).textContent()) ?? "").replace(/\s+/g, " "));
  await page.getByTestId("connected-confirm").click();
  await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
  await settle(page);
}
async function sentence(page: Page) {
  return ((await status(page).innerText()) ?? "").replace(/\s+/g, " ").trim();
}

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("the demonstration: send, approve and publish v5; agents can't run it; stop publishing and v4 is eligible again", async ({ page, request }) => {
  const responses: string[] = [];
  const foreign: string[] = [];
  // The browser's diagnostics: everything the page logs, and every error it throws.
  const diagnostics: string[] = [];
  page.on("console", (m) => diagnostics.push(m.text()));
  page.on("pageerror", (e) => diagnostics.push(`${e.name}: ${e.message}\n${e.stack ?? ""}`));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith("http") && u.origin !== PRODUCT) foreign.push(r.url());
  });
  page.on("response", async (r) => {
    if (new URL(r.url()).pathname.startsWith("/runner/")) responses.push(await r.text().catch(() => ""));
  });

  await openLibrary(page);
  // The scope label says where versions go, in the header; the person is chosen in the harness, not here.
  await expect(page.locator('[data-scope="local-runner"]')).toContainText("Local test authority (synthetic)");
  await expect(page.getByTestId("person-label")).toContainText("Ana");

  // AC10: a version final here but not on the authority reads "not sent", and is offered Send, never an approval.
  await choose(page, "hotel-results", 3);
  await expect(status(page)).toContainText("In the sample · not sent");
  await expect(status(page)).not.toContainText(/approved/i);
  await expect(page.getByTestId("connected-send")).toBeVisible();

  await choose(page, "hotel-results", 4);
  // v4 is stored and published; nobody has asked what agents get yet.
  await expect(status(page)).toContainText("Published to concierge-test");
  await expect(page.getByTestId("connected-ask")).toBeVisible();
  await page.getByTestId("connected-ask").click();
  await settle(page);
  await expect(status(page)).toContainText("Published to concierge-test · agents get this version");
  await openPanel(page);
  await expect(page.getByTestId("observation-source")).toContainText("concierge-test-full");
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toHaveAttribute("data-value", "true");

  // AC6: the records, labelled as records.
  const records = page.getByTestId("publication-records");
  await expect(records.locator('[data-group="concierge-test"][data-a2ui="0.9.1"]')).toContainText("Record Published to concierge-test for A2UI 0.9.1");
  await expect(records.locator('[data-group="concierge-staging"][data-a2ui="0.9.1"]')).toContainText("Record Not published to concierge-staging for A2UI 0.9.1");
  await expect(records.locator('[data-group="concierge-test"][data-a2ui="1.0"]')).toContainText("Record Not published to concierge-test for A2UI 1.0");

  // A v5 draft, edited and checked here.
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  await expect(status(page)).toContainText("Draft on this device");
  const edited = "Compares the hotels a search found, lets the person choose one, and confirms it. Edited for v5.";
  await page.getByTestId("edit-summary").fill(edited);
  await page.getByTestId("edit-summary").blur();
  await primary(page).click(); // Run checks, on this device
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  await expect(status(page)).toContainText("checks pass here");
  await expect(page.getByTestId("connected-send")).toBeVisible();

  // Send for approval: final here, stored there, the authority's checks run there.
  await confirmWith(page, () => page.getByTestId("connected-send").click(), (t) => {
    expect(t).toContain("Send v5 for approval?");
    expect(t).toContain("v5 becomes final on this device");
    expect(t).toContain("Sending doesn’t approve it");
  });
  await expect(notice(page)).toContainText("Sent: v5 is stored on the authority and can’t change. Its checks for A2UI 0.9.1 pass there. It is not approved yet.");
  await expect(status(page)).toContainText("On the authority · not approved");
  // AC19: listed with its hash; the device copy is read-only; the number can't hold other content.
  const v5 = (await storedDefinitions(request)).find((d) => d.composition === "hotel-results" && d.version === 5)!;
  expect(v5.definition.summary).toBe(edited);
  await openPanel(page);
  await page.getByTestId("connected-identity").locator("summary").click();
  await expect(page.getByTestId("connected-identity")).toContainText(v5.definitionSha256.slice(0, 16));
  await expect(page.getByTestId("edit-summary")).toHaveCount(0);

  // Approve for A2UI 0.9.1 (AC26: the button, the dialog and the notice name it).
  await expect(page.getByTestId("connected-approve")).toHaveText("Approve for A2UI 0.9.1…");
  await confirmWith(page, () => page.getByTestId("connected-approve").click(), (t) => {
    expect(t).toContain("Approve v5 for A2UI 0.9.1 on the authority?");
    expect(t).toContain("Approve for A2UI 0.9.1");
    expect(t).toContain("Approving doesn’t cover its confirmation step");
  });
  await expect(notice(page)).toContainText("Approved for A2UI 0.9.1 on the authority: v5");
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not published");

  // AC4: reload; the approval is read back from the authority, for 0.9.1 only.
  await page.reload();
  await openSample(page);
  await choose(page, "hotel-results", 5);
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not published");
  await openPanel(page);
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="0.9.1"]')).toHaveAttribute("data-approval", "approved");
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="1.0"]')).toHaveAttribute("data-approval", "none");

  // Publish to concierge-test: the dialog states the rule, what isn't known and what was last observed (AC25: and
  // nothing about the version's review status).
  await confirmWith(page, () => page.getByTestId("connected-publish").click(), (t) => {
    expect(t).toContain("Publish v5 to an agent group for A2UI 0.9.1?");
    // B3: the rule is conditional on what the authority actually offers; publishing replaces nothing by itself.
    expect(t).toContain("the authority selects the highest-numbered matching version among those it actually offers the group");
    expect(t).toContain("v4 is also published to concierge-test for A2UI 0.9.1: where the authority offers v5 for a step, it selects v5 over v4; where it doesn’t, publishing v5 changes nothing there.");
    expect(t).not.toMatch(/replaces/);
    expect(t).toContain("Not known");
    expect(t).toContain("Last observed");
    expect(t).not.toMatch(/\b(is|was|been|not|un)\s?reviewed\b|reviewed list|review status|certif/i);
  });
  await expect(notice(page)).toContainText("Published v5 to concierge-test for A2UI 0.9.1");
  // AC8: agents are told they can't run the task; the reason is the confirmation step.
  await expect(status(page)).toContainText("Published to concierge-test · agents there are told they can’t run");
  await openPanel(page);
  await expect(selectedTask(page).locator('[data-level="selected"]')).toHaveAttribute("data-value", "5");
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toHaveAttribute("data-value", "false");
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toContainText("is not on engineering’s reviewed list");
  await expect(page.getByTestId("confirmation-answer")).toHaveAttribute("data-confirmation", "missing");

  // Stop publishing v5: the next observation reads v4, eligible to run.
  await expect(page.getByTestId("connected-stop")).toHaveText("Stop publishing v5 to concierge-test…");
  await confirmWith(page, () => page.getByTestId("connected-stop").click(), (t) => expect(t).toContain("v5’s approval stands"));
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not published");
  await openPanel(page);
  await expect(selectedTask(page).locator('[data-level="selected"]')).toHaveAttribute("data-value", "4");
  await chooseVersion(page, 4);
  await settle(page);
  await expect(status(page)).toContainText("Published to concierge-test · agents get this version");
  await openPanel(page);
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toHaveAttribute("data-value", "true");
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toContainText("Eligible to run, for this key, when asked");

  // AC9: no control offers to review, certify or mark a step reviewed (D1.1a's rule, over the workspace's own controls:
  // not the canvas, and not names that are the compositions' content), and no sentence says approval covers it.
  await openPanel(page);
  const controls = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="composition-library"] :is(button, a[href], summary, select, input, [role="button"], [role="link"], [role="menuitem"], [role="tab"])')]
      .filter((e) => !e.closest("[data-project-canvas]") && !e.closest('[data-testid^="library-item-"]') && !e.closest('[data-testid="state-select"]') && !e.closest('[data-testid="scenario-chips"]') && !e.closest('[data-testid="state-tree"]'))
      .map((e) => [e.getAttribute("aria-label"), e.textContent, e.getAttribute("title")].filter(Boolean).join(" ").trim()),
  );
  expect(controls.length).toBeGreaterThan(10);
  expect(controls).not.toContainEqual(expect.stringMatching(/^\s*(review|certify|mark)\b|\b(review|certify) (the |this |its )?(confirmation|step)|mark(ed)? (as )?reviewed|certif/i));
  expect(await page.getByTestId("tabpanel-publish").innerText()).not.toMatch(/approv\w*(?: here)? (?:covers|certifies|reviews|includes)|reviewed by approving|approv\w* (?:it|this) (?:also )?reviews/i);

  // AC12 and AC3: no key material anywhere the page can reach; every request same-origin.
  const stores = await page.evaluate(async () => {
    const out: string[] = [JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage }), document.documentElement.outerHTML];
    for (const info of await indexedDB.databases()) {
      if (!info.name) continue;
      const db = await new Promise<IDBDatabase>((done, fail) => {
        const r = indexedDB.open(info.name!);
        r.onsuccess = () => done(r.result);
        r.onerror = () => fail(r.error);
      });
      for (const name of [...db.objectStoreNames]) {
        const all = await new Promise<unknown[]>((done) => {
          const r = db.transaction(name).objectStore(name).getAll();
          r.onsuccess = () => done(r.result);
          r.onerror = () => done([]);
        });
        out.push(JSON.stringify(all));
      }
      db.close();
    }
    return out;
  });
  expect(responses.length).toBeGreaterThan(20);
  for (const text of [...responses, ...stores, ...diagnostics]) {
    expect(text).not.toMatch(KEY_TEXT);
    expect(text).not.toMatch(PRIVATE_KEY);
  }
  expect(foreign).toEqual([]);
});

test("AC12: no file of the local-only artifact holds key material", () => {
  const root = fileURLToPath(new URL("../apps/composer/out-local/", import.meta.url));
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
  const all = files(root);
  expect(all.filter((f) => f.endsWith(".js")).length).toBeGreaterThan(10);
  for (const f of all) {
    const text = readFileSync(f, "latin1");
    expect([f, KEY_TEXT.test(text) || PRIVATE_KEY.test(text)]).toEqual([f, false]);
  }
});

test("AC5: an author-only person is shown their roles and offered Copy approval request; the authority is unchanged", async ({ page, request, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: PRODUCT });
  await harness(request, "person", { person: "ben" });
  const before = await authority(request);
  await openLibrary(page, { a2ui: "1.0" });
  await expect(page.getByTestId("person-label")).toContainText("Ben");
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not for A2UI 1.0");
  await expect(page.getByTestId("connected-copy-approval-request")).toHaveText("Copy approval request");
  await expect(page.getByTestId("connected-approve")).toHaveCount(0);
  await page.getByTestId("connected-copy-approval-request").click();
  await expect(notice(page)).toContainText("Copied an approval request for Hotel results v4, A2UI 1.0");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Please approve Hotel results v4 for A2UI 1.0, on the local test authority (synthetic).");
  expect(copied).toContain("Asked by: Ben (test person)");
  await openPanel(page);
  await expect(page.getByTestId("approval-handoff")).toContainText("Your roles here, as last reported: viewer and author");

  // Approving anyway: the authority refuses; the sentence names the roles as reported and asserts no single cause.
  await confirmWith(page, () => page.getByTestId("authority-approve-1.0").click());
  await expect(notice(page)).toContainText("Your roles here, as last reported: viewer and author. That report can lag.");
  const after = await authority(request);
  expect(after.definitions.map((d) => [d.composition, d.version, d.protocols])).toEqual(before.definitions.map((d) => [d.composition, d.version, d.protocols]));
  expect(after.generation).toBe(before.generation);
});

test("AC4, AC26 and AC23: A2UI 1.0 is approved on its own; before then, a missing screen never reads eligible", async ({ page }) => {
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not for A2UI 1.0");
  // AC23: ask what agents get in 1.0 with nothing approved or published for it.
  await openPanel(page);
  await page.getByTestId("observe-ask").click();
  await settle(page);
  const observation = page.getByTestId("observation");
  await expect(observation).toHaveAttribute("data-a2ui", "1.0");
  await expect(observation.locator('[data-level="screens"]').first()).toBeVisible();
  await expect(observation.locator('[data-level="screens"][data-value="true"], [data-level="eligible"][data-value="true"]')).toHaveCount(0);
  await expect(observation).toContainText("Missing a screen");
  await expect(observation).not.toContainText("Screens in place");
  await expect(observation).not.toContainText("Eligible to run,");

  await expect(page.getByTestId("connected-approve")).toHaveText("Approve for A2UI 1.0…");
  await confirmWith(page, () => page.getByTestId("connected-approve").click(), (t) => {
    expect(t).toContain("Approve v4 for A2UI 1.0 on the authority?");
    expect(t).toContain("A2UI 0.9.1 is approved separately");
  });
  await expect(notice(page)).toContainText("Approved for A2UI 1.0 on the authority: v4");
  await expect(status(page)).toContainText("Approved for A2UI 1.0 · not published");
  await page.reload();
  await openSample(page);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Approved for A2UI 1.0 · not published");
  await openPanel(page);
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="0.9.1"]')).toHaveAttribute("data-approval", "approved");
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="1.0"]')).toHaveAttribute("data-approval", "approved");
});

test("AC7: withdrawal needs a reason and ends every publication; restoring one A2UI version leaves the other voided", async ({ page }) => {
  await openLibrary(page);
  await choose(page, "hotel-search", 2);
  await expect(status(page)).toContainText("Published to concierge-test");
  await openPanel(page);
  await page.getByTestId("authority-withdraw").click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByTestId("connected-cancel")).toBeFocused();
  await expect(page.getByTestId("connected-confirm")).toBeDisabled();
  await expect(dialog(page)).toContainText("Every publication of v2 ends now (1 live)");
  await page.getByTestId("withdraw-reason").selectOption("incorrect");
  await page.getByTestId("connected-confirm").click();
  await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
  await settle(page);
  await expect(notice(page)).toContainText("1 publication ended with it");
  await expect(status(page)).toContainText("Approval withdrawn · no agent gets it");
  await openPanel(page);
  await expect(page.locator('[data-testid="publication-records"] [data-reason="withdrawn"]')).toContainText("ended when its approval was withdrawn");
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="0.9.1"]')).toHaveAttribute("data-approval", "withdrawn");

  await confirmWith(page, () => page.getByTestId("connected-restore").click(), (t) => {
    expect(t).toContain("Restore v2’s approval for A2UI 0.9.1?");
    expect(t).toContain("A2UI 1.0 stays voided until it is approved again");
    expect(t).toContain("Publications don’t come back");
  });
  await expect(notice(page)).toContainText("restored for A2UI 0.9.1 only");
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not published");
  await openPanel(page);
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="1.0"]')).toHaveAttribute("data-approval", /voided|none/);
  await expect(page.locator('[data-testid="publication-records"] [data-group="concierge-test"][data-a2ui="0.9.1"]')).toHaveAttribute("data-record", "none");
});

test("AC20: a different v5 already on the authority is a conflict, offered as v6; nothing is overwritten", async ({ page, request }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  await primary(page).click(); // Run checks, on this device
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  // Meanwhile, Cara sends her own v5.
  await harness(request, "scenarios/other-v5");
  const theirs = (await storedDefinitions(request)).find((d) => d.composition === "hotel-results" && d.version === 5)!;
  await confirmWith(page, () => page.getByTestId("connected-send").click());
  await expect(notice(page)).toContainText("v6");
  await expect(status(page)).toContainText("Final on this device · a different v5 is on the authority");
  await expect(page.getByTestId("connected-send-next")).toHaveText("Send as v6…");
  // Nothing overwritten: the authority's v5 is Cara's.
  expect((await storedDefinitions(request)).find((d) => d.composition === "hotel-results" && d.version === 5)!.definitionSha256).toBe(theirs.definitionSha256);

  await confirmWith(page, () => page.getByTestId("connected-send-next").click(), (t) => {
    expect(t).toContain("Send as v6?");
    expect(t).toContain("Yours stays on this device as it is");
  });
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "6");
  await expect(status(page)).toContainText("On the authority · not approved");
  const after = await storedDefinitions(request);
  expect(after.find((d) => d.version === 5 && d.composition === "hotel-results")!.definitionSha256).toBe(theirs.definitionSha256);
  expect(after.some((d) => d.version === 6 && d.composition === "hotel-results")).toBe(true);
  // Your v5 is still on this device, unchanged, and still says so.
  await chooseVersion(page, 5);
  await settle(page);
  await expect(status(page)).toContainText("a different v5 is on the authority");
});

for (const [when, outcome, settled] of [
  ["after-forwarding", "v4 is now approved for A2UI 1.0 on the authority.", "Approved for A2UI 1.0 · not published"],
  ["before-forwarding", "v4 isn’t approved for A2UI 1.0 on the authority now.", "Approved for A2UI 0.9.1 · not for A2UI 1.0"],
] as const) {
  test(`AC21: Approve's answer lost ${when}: outcome not known, until Check now says what is true now`, async ({ page, request }) => {
    await openLibrary(page, { a2ui: "1.0" });
    await choose(page, "hotel-results", 4);
    await harness(request, "faults", { lose: when, loseOnly: "approve" });
    await confirmWith(page, () => page.getByTestId("connected-approve").click());
    await expect(status(page)).toContainText("Approval for A2UI 1.0 sent · outcome not known");
    await expect(notice(page)).toContainText("outcome not known");
    // The primary action, and the same action beside the notice in the Publish panel.
    await expect(primary(page)).toHaveAttribute("data-testid", "connected-check-now");
    await openPanel(page);
    await expect(page.getByTestId("connected-uncertain")).toContainText("Approving v4 for A2UI 1.0 was sent at");
    await expect(page.getByTestId("connected-uncertain")).toContainText("the outcome is not known.");
    for (const t of [await sentence(page), await notice(page).innerText()]) expect(t).not.toMatch(/nothing (changed|happened)|not approved|failed/i);
    await primary(page).click();
    await settle(page);
    await expect(notice(page)).toContainText(outcome);
    expect(await notice(page).innerText()).not.toMatch(/happen|safe/i);
    await expect(status(page)).toContainText(settled);
  });
}

test("partial: Send stores v5 and its checks get no answer; it reads stored, not checked, until Run the authority's checks", async ({ page, request }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await primary(page).click(); // Run checks, on this device
  await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
  await harness(request, "faults", { lose: "before-forwarding", loseOnly: "validate" });
  await confirmWith(page, () => page.getByTestId("connected-send").click());
  // B2: the checks' answer was lost; whether they ran isn't known, and their result can't be read back.
  await expect(notice(page)).toContainText("v5 is stored on the authority. The authority’s checks for A2UI 0.9.1 were asked for, and no answer came. Their result can’t be read back: run them again.");
  await expect(status(page)).toContainText("On the authority · no result of its checks here");
  await expect(primary(page)).toHaveAttribute("data-testid", "connected-run-checks");
  expect((await storedDefinitions(request)).some((d) => d.composition === "hotel-results" && d.version === 5)).toBe(true);
  await primary(page).click();
  await settle(page);
  await expect(notice(page)).toContainText("The authority’s checks for A2UI 0.9.1 pass for v5.");
  await expect(status(page)).toContainText("On the authority · not approved");
});

test("AC11: the runner stops answering: the last answer stays, dated and marked old; it comes back when the runner does", async ({ page, request }) => {
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await openPanel(page);
  await page.getByTestId("observe-ask").click();
  await settle(page);
  await harness(request, "faults", { offline: true });
  await confirmWith(page, () => page.getByTestId("connected-approve").click());
  await expect(notice(page)).toContainText("Can’t reach the authority, so nothing was sent");
  await expect(status(page)).toContainText(/^Can’t reach the authority · showing what it said at \d\d:\d\d/);
  await expect(page.getByTestId("connected-try-again")).toBeVisible();
  await openPanel(page);
  await expect(page.getByTestId("connected-stale").first()).toBeVisible();
  await expect(page.getByTestId("observation")).toHaveAttribute("data-current", "false");
  await expect(page.getByTestId("observation-old")).toContainText("From before the authority stopped answering");
  // What was read stays readable: the records and the approvals, as last read.
  await expect(page.locator('[data-testid="authority-approval-by-version"] [data-a2ui="0.9.1"]')).toHaveAttribute("data-approval", "approved");
  await harness(request, "faults", { offline: false });
  await page.getByTestId("connected-try-again").click();
  await settle(page);
  await expect(status(page)).toContainText("Approved for A2UI 0.9.1 · not for A2UI 1.0");
});

test("AC11: a runner that has not answered since the page opened: nothing from the authority is drawn, nothing is offered to send", async ({ page, request }) => {
  await harness(request, "faults", { offline: true });
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toHaveText("Can’t reach the authority · nothing to show yet");
  await expect(primary(page)).toHaveText("Try again");
  await openPanel(page);
  await expect(page.getByTestId("connected-stale")).toContainText("Nothing from it can be shown, and nothing can be sent until it answers.");
  // No authority state is inferred: not "not on the authority", not "asking", not approved or published.
  await expect(page.getByTestId("publish-this-version")).toHaveText("Whether the authority stores v4 isn’t known: it hasn’t answered since this page opened.");
  await expect(page.getByTestId("connected-approved-for")).toContainText("Not known until the authority answers.");
  await expect(page.getByTestId("connected-published-to")).toContainText("Not known until the authority answers.");
  const panel = await page.getByTestId("tabpanel-publish").innerText();
  expect(panel).not.toMatch(/Not on the authority|doesn’t have it|not sent|Asking the authority|Approved on the authority|Published to concierge|agents get this version/);
  await harness(request, "faults", { offline: false });
  await page.getByTestId("connected-retry").first().click();
  await settle(page);
  await expect(status(page)).toContainText("Published to concierge-test");
});

test("AC11: asking what agents get while the runner is not answering marks every earlier answer old", async ({ page, request }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Published to concierge-test");
  await harness(request, "faults", { offline: true });
  await page.getByTestId("connected-ask").click();
  // N3: no answer arrived; whether the runner asked the authority is not known, so it is not said.
  await expect(notice(page)).toContainText("No answer arrived from the runner. Earlier answers stay as they were, dated.");
  await expect(status(page)).toContainText(/^Can’t reach the authority · showing what it said at \d\d:\d\d/);
  await harness(request, "faults", { offline: false });
  await page.getByTestId("connected-try-again").click();
  await settle(page);
  await expect(status(page)).toContainText("Published to concierge-test");
  // N8: once the authority answers again, the "no answer" notice is gone.
  await expect(notice(page)).toHaveCount(0);
});

// The header keeps D1.1a's rows (AC15, AC24): who is signed in is said inside the one scope label, and the roles as
// last reported are in the Publish panel, beside the actions they govern.
for (const [w, h, bound] of [
  [1280, 800, 200],
  [820, 1180, 300],
  [390, 844, 360],
] as const) {
  test(`AC15 and AC24 at ${w}: the person is in the scope label, the roles in the panel; the canvas starts within ${bound} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openLibrary(page);
    await choose(page, "hotel-results", 4);
    await expect(page.locator("[data-scope]")).toHaveCount(1);
    await expect(page.locator('[data-scope="local-runner"] [data-testid="person-label"]')).toHaveText("signed in as Ana");
    const frame = page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').first();
    await frame.waitFor({ state: "visible" });
    // Measure the page as it settles, in its own type. The faces are self-hosted with font-display: swap, so the first
    // paint uses the fallback, whose wider metrics add a line to the local scope label at 820 and 390 (README, section 6,
    // O8). A face that never loads fails here rather than being measured.
    await expect
      .poll(() => page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family === "plexSans" && f.status === "loaded"); }), { message: "IBM Plex Sans is loaded before the header is measured" })
      .toBe(true);
    const top = await frame.evaluate((e) => Math.round(e.getBoundingClientRect().top));
    expect(top, `canvas frame top at ${w} × ${h}`).toBeLessThanOrEqual(bound);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await openPanel(page);
    await expect(page.getByTestId("person-roles")).toHaveText("Signed in as Ana · viewer, author, approver and publisher (as last reported), chosen in the demonstration harness.");
  });
}

// The scope label's line breaks must not depend on the type's metrics (F6). CI measured 371 px at 390 even with IBM Plex
// Sans loaded: the label's first line had 2.5 px to spare in its 60% pill, and the runner's text rendering took it. The fallback faces are wider than any such difference, so the label is measured with them.
test("AC15 and AC24 at 390 with the fallback faces: the local scope label keeps two lines; the canvas starts within 360 px", async ({ page }) => {
  await page.route(/\.woff2$/, (r) => r.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await expect(page.locator('[data-scope="local-runner"] [data-testid="person-label"]')).toHaveText("signed in as Ana");
  const frame = page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').first();
  await frame.waitFor({ state: "visible" });
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family === "plexSans" && f.status === "loaded")), "measured with the fallback faces").toBe(false);
  const label = await page.locator("[data-scope]").evaluate((e) => ({ height: Math.round(e.getBoundingClientRect().height), lineHeight: parseFloat(getComputedStyle(e).lineHeight) }));
  expect(label.height, "two lines and the pill's padding and border").toBeLessThan(label.lineHeight * 3);
  const top = await frame.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(top, "canvas frame top at 390 × 844 with the fallback faces").toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

// D1.1a's accessibility bar (AC14) over the connected states: the Publish panel with an observation, the stale state
// and a confirmation dialog, at the three widths D1.1a measured.
for (const [w, h] of [
  [1440, 900],
  [820, 1180],
  [390, 844],
] as const) {
  test(`no axe finding at ${w} px in the connected Publish panel, the stale state and the send dialog`, async ({ page, request }) => {
    await page.setViewportSize({ width: w, height: h });
    const axe = async (where: string) => {
      const r = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), where).toEqual([]);
    };
    const closeDrawer = async () => {
      if ((await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow" && (await page.getByTestId("tabpanel-publish").isVisible())) await page.keyboard.press("Escape");
    };
    await openLibrary(page);
    await choose(page, "hotel-results", 4);
    await harness(request, "faults", { offline: true });
    await page.getByTestId("connected-ask").click();
    await expect(status(page)).toContainText("Can’t reach the authority");
    await openPanel(page);
    await axe("stale, Publish panel");
    await closeDrawer();
    await harness(request, "faults", { offline: false });
    await page.getByTestId("connected-try-again").click();
    await settle(page);
    await page.getByTestId("connected-ask").click();
    await settle(page);
    await openPanel(page);
    await expect(page.getByTestId("observation-source")).toBeVisible();
    await axe("published and asked, Publish panel");
    await closeDrawer();
    await choose(page, "hotel-results", 3);
    await page.getByTestId("connected-send").click();
    await expect(dialog(page)).toBeVisible();
    await axe("send dialog");
    await page.getByTestId("connected-cancel").click();
    await expect(dialog(page)).toBeHidden();
  });
}

test("AC22: an observation names its source, time and key; the find-only key's answer is that key's", async ({ page }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await openPanel(page);
  await page.getByTestId("observe-key").selectOption("find-only");
  await page.getByTestId("observe-ask").click();
  await settle(page);
  const observation = page.getByTestId("observation");
  await expect(observation).toHaveAttribute("data-key", "find-only");
  await expect(page.getByTestId("observation-source")).toHaveText(/^Asked at \d\d:\d\d:\d\d( [AP]M)? with the test key concierge-test-find-only \(may only find\), in A2UI 0\.9\.1 · local test authority$/);
  await expect(observation.locator('[data-level="offered"]')).toContainText("Offered to concierge-test: v4, exactly this version.");
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toContainText("Not eligible to run, for this key: This key may not start or act on this task.");
  // The full key, asked next, says otherwise of the same moment's publications: each answer is its key's.
  await page.getByTestId("observe-key").selectOption("full");
  await page.getByTestId("observe-ask").click();
  await settle(page);
  await expect(selectedTask(page).locator('[data-level="eligible"]')).toContainText("Eligible to run, for this key, when asked");
});

test("the harness: the person is switched outside the product, and a page left open is told to reload", async ({ page }) => {
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto(HARNESS + "/");
  await expect(page.getByTestId("harness-status")).toContainText("Signed in to the product as Ana");
  const product = page.frameLocator('[data-testid="harness-product"]');
  await openSample(product);
  await expect(product.getByTestId("person-label")).toContainText("Ana");
  await page.getByTestId("harness-person").selectOption("ben");
  await expect(page.getByTestId("harness-status")).toContainText("Signed in to the product as Ben");
  await openSample(product);
  await expect(product.getByTestId("person-label")).toContainText("Ben");
  // Nothing in the product switches the person.
  await expect(product.locator("select, button").filter({ hasText: /^(Ana|Ben|Cara)$/ })).toHaveCount(0);
});

test("N1: inside the harness, Ben's Copy approval request reaches the clipboard, and sends nothing", async ({ page, context }) => {
  // Reading the clipboard back needs the permission; writing it from the framed product needs the frame's delegation.
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: HARNESS });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: PRODUCT });
  await page.addInitScript(([d, v]) => {
    localStorage.setItem("composer.experimental.workspace.onboarding", d);
    sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v);
  }, [DISMISSED, "1.0"] as const);
  await page.goto(HARNESS + "/");
  await expect(page.getByTestId("harness-product")).toHaveAttribute("allow", `clipboard-write ${PRODUCT}`);
  await page.getByTestId("harness-person").selectOption("ben");
  await expect(page.getByTestId("harness-status")).toContainText("Signed in to the product as Ben");
  const product = page.frameLocator('[data-testid="harness-product"]');
  await openSample(product);
  await expect(product.getByTestId("person-label")).toContainText("Ben");
  const lib = product.getByTestId("composition-library");
  if ((await lib.getAttribute("data-library")) !== "open") await product.getByTestId("toggle-library").click();
  await product.getByTestId("library-item-hotel-results").click();
  await chooseVersion(product, 4);
  await expect(product.getByTestId("version-status")).toContainText("Approved for A2UI 0.9.1 · not for A2UI 1.0");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await product.getByTestId("connected-copy-approval-request").click();
  await expect(product.getByTestId("authoring-notice")).toContainText("Copied an approval request for Hotel results v4, A2UI 1.0");
  expect(requests).toEqual([]);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Please approve Hotel results v4 for A2UI 1.0, on the local test authority (synthetic).");
  expect(copied).toContain("Asked by: Ben (test person)");
});

test("a page left open across a reset is told the demonstration changed, and sends nothing more", async ({ page, request }) => {
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await harness(request, "reset");
  await confirmWith(page, () => page.getByTestId("connected-approve").click());
  await expect(status(page)).toContainText("The demonstration changed · reload to continue");
  await expect(page.getByTestId("connected-reload")).toBeVisible();
  const a = await authority(request);
  expect(a.definitions.find((d) => d.composition === "hotel-results" && d.version === 4)!.protocols["1.0"].state).not.toBe("approved");
});

// ---- D1.1b remediation: B1 to B4, failing first against the reviewed head (edc731d) --------------------------------
//
// docs/repositioning/d1-publication/d11b/REMEDIATION.md records each failure at the reviewed head. Every case reads the
// authority back on its own (the runner's same-origin reads), and counts the page's own writes: Check now sends none.

interface Records {
  audiences: Array<{ audienceId: string; slug: string }>;
  publications: Array<{ publicationId: string; composition: string; version: number; protocolVersion: string; audienceId: string; state: string; revokeReason: string | null }>;
}
async function publications(request: APIRequestContext) {
  const r = await request.get(`${PRODUCT}/runner/v1/publications`, { headers: { "X-Composer-Runner": "1" } });
  return (await r.json()).result as Records;
}
/** The live publications of a version to one group, in one A2UI version, as the authority records them. */
const liveTo = (p: Records, slug: string, o: { composition?: string; version?: number; a2ui?: string } = {}) =>
  p.publications.filter((r) => r.composition === (o.composition ?? "hotel-results") && r.version === (o.version ?? 4) && r.protocolVersion === (o.a2ui ?? "0.9.1") && r.state === "live" && r.audienceId === p.audiences.find((a) => a.slug === slug)!.audienceId);
/** Every write the page sends to the runner, as "METHOD path". */
function writesOf(page: Page) {
  const seen: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith("/runner/v1/") && r.method() !== "GET") seen.push(`${r.method()} ${u.pathname.slice("/runner/v1/".length)}`);
  });
  return seen;
}
async function publishTo(page: Page, slug: string) {
  await openPanel(page);
  await page.getByTestId("authority-publish").click();
  await expect(dialog(page)).toBeVisible();
  await page.getByTestId("publish-group").selectOption(slug);
  await page.getByTestId("connected-confirm").click();
  await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
  await settle(page);
}
async function askIn(page: Page, slug: string) {
  await openPanel(page);
  await page.getByTestId("observe-group").selectOption(slug);
  await page.getByTestId("observe-ask").click();
  await settle(page);
}
async function switchA2ui(page: Page, to: "0.9.1" | "1.0") {
  await page.getByTestId("a2ui-version-select").selectOption(to);
  await expect(status(page)).toBeVisible();
  await settle(page);
}
/** What Check now said: never a cause, never a promise about a retry. */
async function settled(page: Page, expected: string) {
  await primary(page).click();
  await expect(notice(page)).toContainText(expected);
  await settle(page);
  expect(await notice(page).innerText()).not.toMatch(/happen|safe/i);
}

for (const [when, published] of [
  ["before-forwarding", false],
  ["after-forwarding", true],
] as const) {
  test(`B1: Publish v4 to concierge-staging while concierge-test is live, its answer lost ${when}: Check now reads concierge-staging's records only`, async ({ page, request }) => {
    const sent = writesOf(page);
    await openLibrary(page);
    await choose(page, "hotel-results", 4);
    await expect(status(page)).toContainText("Published to concierge-test");
    await harness(request, "faults", { lose: when, loseOnly: "publish" });
    await publishTo(page, "concierge-staging");
    await expect(status(page)).toContainText("outcome not known");
    await settled(page, published ? "The records now show v4 published to concierge-staging for A2UI 0.9.1." : "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.");
    // The authority, read on its own.
    const p = await publications(request);
    expect(liveTo(p, "concierge-staging")).toHaveLength(published ? 1 : 0);
    expect(liveTo(p, "concierge-test")).toHaveLength(1);
    expect(sent.filter((s) => s === "POST publications")).toHaveLength(1);
  });
}

for (const [when, ended] of [
  ["before-forwarding", false],
  ["after-forwarding", true],
] as const) {
  test(`B1: Stop publishing concierge-staging while concierge-test is live, its answer lost ${when}: Check now reads the targeted publication`, async ({ page, request }) => {
    const sent = writesOf(page);
    await openLibrary(page);
    await choose(page, "hotel-results", 4);
    await publishTo(page, "concierge-staging");
    const [target] = liveTo(await publications(request), "concierge-staging");
    expect(target).toBeDefined();
    await harness(request, "faults", { lose: when, loseOnly: "stop-publishing" });
    await openPanel(page);
    await confirmWith(page, () => page.getByTestId("stop-concierge-staging-0.9.1").click(), (t) => expect(t).toContain("Stop publishing v4 to concierge-staging for A2UI 0.9.1?"));
    await expect(status(page)).toContainText("outcome not known");
    await settled(page, ended ? "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is now ended (ended by a person)." : "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is still live.");
    const p = await publications(request);
    expect(p.publications.find((r) => r.publicationId === target!.publicationId)!.state).toBe(ended ? "revoked" : "live");
    expect(liveTo(p, "concierge-test")).toHaveLength(1);
    expect(sent.filter((s) => s.startsWith("DELETE publications/"))).toEqual([`DELETE publications/${target!.publicationId}`]);
  });
}

test("B1: the targeted publication ended, and another tab published v4 to the same group since: Check now tells the two records apart", async ({ page, request, context }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await publishTo(page, "concierge-staging");
  const [target] = liveTo(await publications(request), "concierge-staging");
  await harness(request, "faults", { lose: "after-forwarding", loseOnly: "stop-publishing" });
  await openPanel(page);
  await confirmWith(page, () => page.getByTestId("stop-concierge-staging-0.9.1").click());
  await expect(status(page)).toContainText("outcome not known");
  // Another tab publishes v4 to concierge-staging again: a new record, with its own id.
  const other = await context.newPage();
  await openLibrary(other);
  await choose(other, "hotel-results", 4);
  await publishTo(other, "concierge-staging");
  await other.close();
  const [again] = liveTo(await publications(request), "concierge-staging");
  expect(again!.publicationId).not.toBe(target!.publicationId);
  await settled(page, "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is now ended (ended by a person).");
  await expect(notice(page)).toContainText("A different publication of v4 to concierge-staging for A2UI 0.9.1 is live now.");
});

test("B1: v4 live to both groups and concierge-staging asked: the status sentence and its Stop publishing action are both about concierge-staging", async ({ page, request }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await publishTo(page, "concierge-staging");
  await askIn(page, "concierge-staging");
  await expect(status(page)).toContainText("Published to concierge-test and concierge-staging · in concierge-staging, agents are told they can’t run");
  await expect(page.getByTestId("connected-stop")).toHaveText("Stop publishing v4 to concierge-staging…");
  await page.getByTestId("connected-stop").click();
  await expect(dialog(page)).toContainText("Stop publishing v4 to concierge-staging for A2UI 0.9.1?");
  await page.getByTestId("connected-cancel").click();
  expect(liveTo(await publications(request), "concierge-staging")).toHaveLength(1);
});

test("B1: while a write's outcome is not known, no other write for the version can be sent; it stays the one named until Check now", async ({ page, request }) => {
  const sent = writesOf(page);
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "before-forwarding", loseOnly: "publish" });
  await publishTo(page, "concierge-staging");
  await expect(status(page)).toContainText("outcome not known");
  await openPanel(page);
  for (const control of ["authority-publish", "authority-withdraw", "stop-concierge-test-0.9.1", "authority-approve-1.0"]) await expect(page.getByTestId(control), control).toBeDisabled();
  // Reading is not a write: asking what agents get still works.
  await expect(page.getByTestId("observe-ask")).toBeEnabled();
  await expect(status(page)).toContainText("Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known");
  await expect(page.getByTestId("connected-uncertain")).toContainText("Publishing v4 to concierge-staging for A2UI 0.9.1 was sent at");
  await settled(page, "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.");
  expect(sent.filter((s) => !s.startsWith("POST observations"))).toEqual(["POST publications"]);
});

test("B2: an approval lost before forwarding, then made in another tab: Check now says what is true now, not which request did it", async ({ page, request, context }) => {
  const sent = writesOf(page);
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "before-forwarding", loseOnly: "approve" });
  await confirmWith(page, () => page.getByTestId("connected-approve").click());
  await expect(status(page)).toContainText("outcome not known");
  const other = await context.newPage();
  await openLibrary(other, { a2ui: "1.0" });
  await choose(other, "hotel-results", 4);
  await confirmWith(other, () => other.getByTestId("connected-approve").click());
  await expect(notice(other)).toContainText("Approved for A2UI 1.0 on the authority");
  await other.close();
  await settled(page, "v4 is now approved for A2UI 1.0 on the authority.");
  expect((await authority(request)).definitions.find((d) => d.composition === "hotel-results" && d.version === 4)!.protocols["1.0"]!.state).toBe("approved");
  expect(sent.filter((s) => s.endsWith("/approvals"))).toHaveLength(1);
});

test("B2: a publication lost after forwarding, then the demonstration is reset: nothing is settled from the new demonstration, before or after a reload", async ({ page, request }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "after-forwarding", loseOnly: "publish" });
  await publishTo(page, "concierge-staging");
  await expect(status(page)).toContainText("outcome not known");
  await harness(request, "reset");
  // Check now in the page left open: the demonstration changed, so the outcome stays unknown.
  await primary(page).click();
  await expect(notice(page)).toContainText("Its outcome stays unknown");
  expect(await notice(page).innerText()).not.toMatch(/happen|safe/i);
  await expect(status(page)).toContainText("The demonstration changed · reload to continue");
  await openPanel(page);
  await expect(page.getByTestId("connected-uncertain")).toContainText("Publishing v4 to concierge-staging for A2UI 0.9.1 was sent at");
  // Reloaded: the new demonstration's own state, and the earlier write said to be unknown, not settled from it.
  await page.reload();
  await openSample(page);
  await settle(page);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Published to concierge-test");
  await openPanel(page);
  await expect(page.getByTestId("connected-earlier")).toContainText("Publishing v4 to concierge-staging for A2UI 0.9.1 was sent at");
  await expect(page.getByTestId("connected-earlier")).toContainText("Its outcome stays unknown");
  expect(await page.getByTestId("connected-earlier").innerText()).not.toMatch(/happen|safe/i);
  expect(liveTo(await publications(request), "concierge-staging")).toHaveLength(0);
});

test("B2: the test person changed while an approval's outcome is not known: Check now keeps it unknown", async ({ page, request }) => {
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "after-forwarding", loseOnly: "approve" });
  await confirmWith(page, () => page.getByTestId("connected-approve").click());
  await expect(status(page)).toContainText("outcome not known");
  await harness(request, "person", { person: "ben" });
  await primary(page).click();
  await expect(notice(page)).toContainText("Its outcome stays unknown");
  expect(await notice(page).innerText()).not.toMatch(/happen|safe/i);
  await expect(status(page)).toContainText("The demonstration changed · reload to continue");
});

test("B2: an A2UI switch while an approval for 1.0 is not known: the marker stays, for 1.0, and Check now reads 1.0", async ({ page, request }) => {
  const sent = writesOf(page);
  await openLibrary(page, { a2ui: "1.0" });
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "before-forwarding", loseOnly: "approve" });
  await confirmWith(page, () => page.getByTestId("connected-approve").click());
  await expect(status(page)).toContainText("outcome not known");
  await switchA2ui(page, "0.9.1");
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
  await expect(status(page)).toContainText("Approval for A2UI 1.0 sent · outcome not known");
  await settled(page, "v4 isn’t approved for A2UI 1.0 on the authority now.");
  await expect(status(page)).toContainText("Published to concierge-test");
  expect(sent.filter((s) => s.endsWith("/approvals"))).toHaveLength(1);
});

test("B2: a reload, and another composition and back, while a publication's outcome is not known: still said, and Check now settles it from that group's records", async ({ page, request }) => {
  const sent = writesOf(page);
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  await harness(request, "faults", { lose: "before-forwarding", loseOnly: "publish" });
  await publishTo(page, "concierge-staging");
  await choose(page, "hotel-search", 2);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("outcome not known");
  await page.reload();
  await openSample(page);
  await settle(page);
  await choose(page, "hotel-results", 4);
  await expect(status(page)).toContainText("Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known");
  await openPanel(page);
  await expect(page.getByTestId("connected-uncertain")).toContainText("Before this page reloaded");
  await settled(page, "No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.");
  expect(sent.filter((s) => s === "POST publications")).toHaveLength(1);
});

for (const [when, expected, withdrawn] of [
  ["before-forwarding", "v2’s approval isn’t withdrawn on the authority now.", false],
  ["after-forwarding", "v2’s approval is now withdrawn on the authority. No live publication of v2 is recorded now.", true],
] as const) {
  test(`B2: Withdraw approval, its answer lost ${when}: Check now says the approval as it stands`, async ({ page, request }) => {
    const sent = writesOf(page);
    await openLibrary(page);
    await choose(page, "hotel-search", 2);
    await harness(request, "faults", { lose: when, loseOnly: "withdraw" });
    await openPanel(page);
    await page.getByTestId("authority-withdraw").click();
    await page.getByTestId("withdraw-reason").selectOption("incorrect");
    await page.getByTestId("connected-confirm").click();
    await expect(dialog(page)).toBeHidden({ timeout: 60_000 });
    await settle(page);
    await expect(status(page)).toContainText("Withdrawal sent · outcome not known");
    await settled(page, expected);
    const state = (await authority(request)).definitions.find((d) => d.composition === "hotel-search" && d.version === 2)!;
    expect(state.protocols["0.9.1"]!.state === "withdrawn").toBe(withdrawn);
    expect(sent.filter((s) => s.endsWith("/withdrawals"))).toHaveLength(1);
  });
}

for (const [when, expected, stored] of [
  ["before-forwarding", "The authority doesn’t store a v5 now.", false],
  ["after-forwarding", "The authority now stores v5 with exactly this content. Its checks for A2UI 0.9.1 haven’t run in this session.", true],
] as const) {
  test(`B2: Send, its answer lost ${when}: Check now says what the authority stores now`, async ({ page, request }) => {
    const sent = writesOf(page);
    await openLibrary(page);
    await choose(page, "hotel-results", 4);
    await openVersionMenu(page);
    await page.getByTestId("version-create-draft").click();
    await settle(page);
    await primary(page).click(); // Run checks, on this device
    await expect(status(page)).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
    await settle(page);
    await harness(request, "faults", { lose: when, loseOnly: "send" });
    await confirmWith(page, () => page.getByTestId("connected-send").click());
    await expect(status(page)).toContainText("Sent for approval · outcome not known");
    await settled(page, expected);
    expect((await storedDefinitions(request)).some((d) => d.composition === "hotel-results" && d.version === 5)).toBe(stored);
    expect(sent.filter((s) => s === "POST candidates")).toHaveLength(1);
  });
}

/** A draft of Hotel search v1 (it asks for the private loyalty number), its field masked through the Checks fix, checked. */
async function maskedDraftOfV1(page: Page) {
  await choose(page, "hotel-search", 1);
  await openVersionMenu(page);
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  // V4.0 (C3): what is left before approval, with its fix, is where the status opens (it was in the Inspector's foot).
  await page.getByTestId("version-status").click();
  await page.getByTestId("mask-fix").click();
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 60_000 });
  await settle(page);
}
const PRIVATE_WORDS = "A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents.";

for (const a2ui of ["0.9.1", "1.0"] as const) {
  test(`B3: in A2UI ${a2ui}, a draft of Hotel search v1 with its private field masked and its checks passing is never offered Send; nothing is submitted`, async ({ page, request }) => {
    const sent = writesOf(page);
    await openLibrary(page, a2ui === "1.0" ? { a2ui } : {});
    await maskedDraftOfV1(page);
    await expect(status(page)).toContainText("asks for a private value");
    await expect(page.getByTestId("connected-send")).toHaveCount(0);
    await expect(page.getByTestId("connected-send-next")).toHaveCount(0);
    await openPanel(page);
    await expect(page.getByTestId("connected-private")).toHaveText(PRIVATE_WORDS);
    // Still the device's draft, as it was: refusing to send made nothing final.
    await expect(status(page)).toHaveAttribute("data-standing", "private");
    expect(sent.filter((s) => s === "POST candidates")).toEqual([]);
    expect((await storedDefinitions(request)).filter((d) => d.composition === "hotel-search").map((d) => d.version)).toEqual([2]);
  });
}

test("B3: a final, masked version of Hotel search approved on this device is never offered Send; nothing is submitted", async ({ page, request }) => {
  const sent = writesOf(page);
  await openLibrary(page);
  await maskedDraftOfV1(page);
  // V4.0 (C3): connected, the toolbar never offers a draft's approval on this device; it is the draft's version action.
  await openVersionMenu(page);
  await page.getByTestId("version-approve").click();
  await page.getByTestId("approve-confirm-button").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
  await expect(status(page)).toContainText("Final on this device · asks for a private value");
  await expect(page.getByTestId("connected-send")).toHaveCount(0);
  await openPanel(page);
  await expect(page.getByTestId("connected-private")).toHaveText(PRIVATE_WORDS);
  expect(sent.filter((s) => s === "POST candidates")).toEqual([]);
  expect((await storedDefinitions(request)).filter((d) => d.composition === "hotel-search").map((d) => d.version)).toEqual([2]);
});

test("B4: v4 offered only for 0.9.1: asked in 1.0 it is never offered, in either group; asked in 0.9.1 it is, exactly", async ({ page }) => {
  await openLibrary(page);
  await choose(page, "hotel-results", 4);
  // 0.9.1: concierge-staging is asked as part of publishing to it; then concierge-test.
  await publishTo(page, "concierge-staging");
  const observation = page.getByTestId("observation");
  for (const group of ["concierge-staging", "concierge-test"]) {
    await askIn(page, group);
    await expect(observation).toHaveAttribute("data-group", group);
    await expect(observation).toHaveAttribute("data-a2ui", "0.9.1");
    await expect(observation.locator('[data-level="offered"]')).toHaveAttribute("data-value", "true");
    await expect(observation).toContainText(`Offered to ${group}: v4, exactly this version.`);
  }
  await switchA2ui(page, "1.0");
  for (const group of ["concierge-test", "concierge-staging"]) {
    await askIn(page, group);
    await expect(observation).toHaveAttribute("data-group", group);
    await expect(observation).toHaveAttribute("data-a2ui", "1.0");
    await expect(observation.locator('[data-level="offered"]')).toHaveAttribute("data-value", "false");
    await expect(observation).toContainText(`Not offered to ${group}: v4.`);
    await expect(observation).not.toContainText("Versions of this composition listed to the group");
  }
});
