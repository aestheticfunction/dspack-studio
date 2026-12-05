/**
 * D1.2 against the local demonstration runner (docs/repositioning/d1-publication/d12/): the Agents segment, connected
 * to the local test authority, answers whether one group's agents have the experiences a task needs, what stops it
 * and which composition needs attention. Every answer here is the real authority's, asked by the runner with a key it
 * keeps; nothing is mocked. A few preconditions are made through the runner's own routes, with the product's origin,
 * exactly as the page makes them, to keep each test short; the journeys a designer takes are driven in the page.
 *
 * - Identity: an answer is drawn only for the agent group, test key and A2UI version it was asked for (AC37).
 * - Freshness: not asked, loading, current, old, disconnected, refused (the demonstration changed) (AC38).
 * - Levels: records, offers, selection per step, screens in place, eligible for this key, kept apart (AC39, AC40).
 * - Every blocking step is listed; unknown reasons are never invented (AC41).
 * - Navigation opens exactly the version named, or says why it can't; never the latest (AC42).
 * - Staging, then the intended group, as two separate publications; "observed elsewhere" in the publish dialog (AC43, AC44).
 * - Switching group, key or A2UI version while an ask is in flight (AC45).
 * - Responsive and accessible at three widths (AC46).
 */
import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const KEY_TEXT = /afc_[0-9a-f]{32}\./;

type Json = Record<string, any>;

async function harness(request: APIRequestContext, path: string, body: Record<string, unknown> = {}) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  expect(r.status(), `harness ${path}`).toBe(200);
  return r.json();
}
async function read(request: APIRequestContext, name: "session" | "definitions" | "authority" | "publications"): Promise<Json> {
  const r = await request.get(`${PRODUCT}/runner/v1/${name}`, { headers: { "X-Composer-Runner": "1" } });
  expect(r.status(), `read ${name}`).toBe(200);
  return (await r.json()).result;
}
/** A write through the runner's allowlist, as the page sends it: the product's origin and the session it is in. */
async function write(request: APIRequestContext, method: "POST" | "DELETE", path: string, body?: Json): Promise<Json> {
  const s = await read(request, "session");
  const r = await request.fetch(`${PRODUCT}/runner/v1/${path}`, {
    method,
    headers: { "X-Composer-Runner": "1", Origin: PRODUCT, "X-Runner-Instance": s.instance, "X-Runner-Person": String(s.personGeneration), ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { data: body } : {}),
  });
  const json = await r.json();
  expect(r.status(), `${method} ${path}: ${JSON.stringify(json).slice(0, 200)}`).toBe(200);
  return json.result;
}
/** Approve a stored version for an A2UI version (checks first), and publish it to a group. */
async function publish(request: APIRequestContext, composition: string, version: number, slug: string, p: "0.9.1" | "1.0" = "0.9.1") {
  const stored = (await read(request, "definitions")).definitions.find((d: Json) => d.composition === composition && d.version === version);
  const sha = stored.definitionSha256 as string;
  const standing = () => read(request, "authority").then((a) => a.definitions.find((d: Json) => d.composition === composition && d.version === version).protocols[p]);
  if ((await standing()).state !== "approved") {
    const v = await write(request, "POST", `definitions/${composition}/${version}/validations`, { definitionSha256: sha, protocolVersion: p });
    const generation = (await read(request, "authority")).generation;
    await write(request, "POST", `definitions/${composition}/${version}/approvals`, { definitionSha256: sha, protocolVersion: p, validationId: v.validationId, expectedGeneration: generation });
  }
  const s = await standing();
  const audienceId = (await read(request, "publications")).audiences.find((a: Json) => a.slug === slug).audienceId;
  await write(request, "POST", "publications", { composition, version, definitionSha256: sha, protocolVersion: p, approvalId: s.approvalId, approvalGeneration: s.generation, audienceId });
  return sha;
}
async function stopPublishing(request: APIRequestContext, composition: string, version: number, slug: string) {
  const pubs = await read(request, "publications");
  const audienceId = pubs.audiences.find((a: Json) => a.slug === slug).audienceId;
  const r = pubs.publications.find((x: Json) => x.composition === composition && x.version === version && x.audienceId === audienceId && x.state === "live");
  await write(request, "DELETE", `publications/${r.publicationId}`);
}
/** Hotel results v5: v4's content with another summary, stored on the authority (sent as the page sends it). */
async function sendV5(request: APIRequestContext, summary = "Hotel results v5: the confirmation step is not yet on the reviewed list.") {
  const v4 = (await read(request, "definitions")).definitions.find((d: Json) => d.composition === "hotel-results" && d.version === 4);
  const r = await write(request, "POST", "candidates", { definition: { ...v4.definition, version: 5, summary } });
  return r.definitionSha256 as string;
}

/** Every connected answer is in, and nothing is being sent. */
async function settle(page: Page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60_000 });
}
async function openLibrary(page: Page) {
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await expect(page.getByTestId("version-status")).toBeVisible();
  await settle(page);
}
async function openAgents(page: Page) {
  await openLibrary(page);
  await page.getByTestId("seg-agents").click();
  await expect(page.getByTestId("agents-connected")).toBeVisible();
  await expect(page.getByTestId("agents-group")).toHaveValue("concierge-test");
}
const view = (page: Page) => page.getByTestId("agents-connected");
const answer = (page: Page) => page.getByTestId("agents-answer");
const task = (page: Page, id: string) => answer(page).locator(`[data-task="${id}"]`);
const step = (page: Page, t: string, s: string) => task(page, t).locator(`[data-step="${s}"]`);
async function ask(page: Page) {
  await page.getByTestId("agents-ask").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "current", { timeout: 60_000 });
  await expect(answer(page)).toBeVisible();
}
async function identity(page: Page) {
  return { group: await view(page).getAttribute("data-group"), key: await view(page).getAttribute("data-key"), a2ui: await view(page).getAttribute("data-a2ui") };
}

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("ready and eligible with the full key; screens in place but not eligible with the find-only key; each answer is its own key's", async ({ page }) => {
  const runner: string[] = [];
  page.on("response", async (r) => {
    if (new URL(r.url()).pathname.startsWith("/runner/")) runner.push(await r.text().catch(() => ""));
  });
  await openAgents(page);
  // Before anything is asked, nothing is drawn as an answer.
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await expect(page.getByTestId("agents-state")).toHaveText("Not asked for concierge-test with concierge-test-full in A2UI 0.9.1 in this page.");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByTestId("agents-key-fact")).toContainText("concierge-test-full: may find, start and act (scopes: discover, session, act)");

  await ask(page);
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "full", a2ui: "0.9.1" });
  await expect(page.getByTestId("agents-source")).toContainText(/Asked at \d\d:\d\d:\d\d with the test key concierge-test-full, in A2UI 0\.9\.1 · local test authority\./);
  await expect(page.getByTestId("agents-source")).toContainText("Put together from separate requests, one after another: not one snapshot.");
  // Reserve a hotel: each step's exact version, screens in place, eligible for this key, its confirmation step.
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-ready", "true");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
  await expect(step(page, "reserve-hotel", "search")).toHaveAttribute("data-selected", "hotel-search@2");
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@4");
  await expect(task(page, "reserve-hotel").locator('[data-level="eligible"]')).toHaveText("Eligible to run, for concierge-test-full");
  await expect(task(page, "reserve-hotel").locator('[data-level="confirmation"]')).toHaveText("Confirmation step reviewed by engineering for v4.");
  await expect(task(page, "reserve-hotel")).toContainText("A run can still be refused.");

  // The find-only key: not asked yet for this key; the full key's answer is not shown in its place.
  await page.getByTestId("agents-key").selectOption("find-only");
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await expect(answer(page)).toHaveCount(0);
  await ask(page);
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "find-only", a2ui: "0.9.1" });
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-ready", "true");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "false");
  await expect(task(page, "reserve-hotel").locator('[data-level="eligible"]')).toHaveText("Not eligible to run, for concierge-test-find-only");
  await expect(task(page, "reserve-hotel").getByTestId("agents-why-not")).toHaveText("This key may not start or act on this task.");
  await expect(page.getByTestId("agents-key-fact")).toContainText("concierge-test-find-only: may only find (scopes: discover)");

  // Both answers are held, each for its own key; choosing the full key's shows it again, unchanged.
  await expect(page.getByTestId("agents-held").locator("button")).toHaveCount(2);
  await page.getByTestId("agents-held-concierge-test-full-0.9.1").click();
  await expect(page.getByTestId("agents-key")).toHaveValue("full");
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");

  // No key material reached the page.
  expect(runner.join("\n")).not.toMatch(KEY_TEXT);
  expect(await page.content()).not.toMatch(KEY_TEXT);
});

test("several blocked steps are all listed; v5 without a reviewed confirmation step; v4 stays offered; stop publishing v5 and v4 is selected again", async ({ page, request }) => {
  await sendV5(request);
  await publish(request, "hotel-results", 5, "concierge-test");
  await openAgents(page);
  await ask(page);

  // Convert an estimate: every step the authority names as missing a screen, each with its own sentence.
  const blocked = task(page, "convert-estimate").getByTestId("agents-blocking");
  await expect(blocked).toHaveCount(3);
  await expect(blocked.nth(0)).toContainText("Missing a screen: no version of Estimate review is offered to this group in A2UI 0.9.1.");
  await expect(blocked.nth(1)).toContainText("Missing a screen: nothing offered to this group in A2UI 0.9.1 can fill “Project setup”.");
  await expect(blocked.nth(2)).toContainText("Missing a screen: no version of Conversion review is offered to this group in A2UI 0.9.1.");
  await expect(task(page, "convert-estimate").locator('[data-level="screens"]')).toHaveText("3 steps missing a screen");
  await expect(task(page, "convert-estimate").locator('[data-level="eligible"]')).toHaveAttribute("data-value", "false");

  // Reserve a hotel: v5 is selected (the highest offered), screens are in place, and the authority's one stop reason.
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@5");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-ready", "true");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "false");
  await expect(task(page, "reserve-hotel").getByTestId("agents-why-not")).toHaveText("The confirmation step of Hotel results v5 is not on engineering’s reviewed list.");
  // Said once: the stop reason names the confirmation step, so no second line repeats it.
  await expect(task(page, "reserve-hotel").locator('[data-level="confirmation"]')).toHaveCount(0);
  // v4 is still offered, beside v5: an agent that names it may still use it.
  const offered = page.getByTestId("agents-offered").locator('[data-composition="hotel-results"]');
  await expect(offered).toContainText("Hotel results: v4, v5");
  await expect(page.getByTestId("agents-offered")).toContainText("An agent that names an older exact version may still use it.");
  // The records are records: both versions are live to the group.
  await expect(page.getByTestId("agents-records").locator('[data-record="live"][data-composition="hotel-results"]')).toHaveCount(2);

  // From the step, exactly v5, in its Publish panel; stop publishing it there.
  await step(page, "reserve-hotel", "results").getByTestId("agents-open-hotel-results-5").click();
  await expect(page.getByTestId("version-select")).toHaveValue("5");
  await expect(page.getByTestId("authoring-notice")).toHaveText("Opened Hotel results v5 from Agents: exactly the version selected for “Hotel results” in Reserve a hotel, for concierge-test in A2UI 0.9.1.");
  await expect(page.getByTestId("connected-panel")).toBeVisible();
  await settle(page);
  await page.getByTestId("stop-concierge-test-0.9.1").click();
  await expect(page.getByTestId("connected-dialog")).toBeVisible();
  await page.getByTestId("connected-confirm").click();
  await expect(page.getByTestId("connected-dialog")).toBeHidden({ timeout: 60_000 });
  await settle(page);

  // Back in Agents for the same group and key: the answer asked after stopping, current, with v4 selected again.
  await page.getByTestId("open-agents").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "full", a2ui: "0.9.1" });
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@4");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
  await expect(page.getByTestId("agents-records").locator('[data-record="ended"][data-version="5"]')).toContainText("Hotel results v5 · A2UI 0.9.1 · ended by a person");
});

test("published for A2UI 0.9.1 and not offered in 1.0; the 0.9.1 answer is kept for 0.9.1", async ({ page }) => {
  await openAgents(page);
  await ask(page);
  await page.getByTestId("agents-group").selectOption("concierge-test");
  await page.getByTestId("a2ui-version-select").selectOption("1.0");
  await expect(view(page)).toHaveAttribute("data-a2ui", "1.0");
  // Another A2UI version is another identity: not asked yet, and nothing from 0.9.1 drawn in its place.
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await ask(page);
  await expect(page.getByTestId("agents-offered-none")).toHaveText("Nothing is offered to concierge-test in A2UI 1.0. Its live records are for another A2UI version: a version published for one A2UI version is offered only in that one.");
  await expect(page.getByTestId("agents-records").locator('[data-record="live"][data-a2ui="0.9.1"]')).toHaveCount(2);
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-ready", "false");
  await expect(task(page, "reserve-hotel").locator('[data-level="eligible"]')).toHaveAttribute("data-value", "false");
  await expect(task(page, "reserve-hotel").getByTestId("agents-blocking")).toHaveCount(2);
  await expect(answer(page)).not.toContainText(/Screens in place|Eligible to run, for/);

  await page.getByTestId("a2ui-version-select").selectOption("0.9.1");
  await expect(view(page)).toHaveAttribute("data-a2ui", "0.9.1");
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
});

test("staging first: a composition missing in one group; open the exact version; publish it to the intended group separately; observe that group", async ({ page, request }) => {
  // Staging has both screens; the intended group has only the search step's.
  await publish(request, "hotel-search", 2, "concierge-staging");
  await publish(request, "hotel-results", 4, "concierge-staging");
  await stopPublishing(request, "hotel-results", 4, "concierge-test");
  await openAgents(page);

  await page.getByTestId("agents-group").selectOption("concierge-staging");
  await ask(page);
  expect(await identity(page)).toEqual({ group: "concierge-staging", key: "full", a2ui: "0.9.1" });
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@4");

  // The intended group: nothing from staging stands in for it.
  await page.getByTestId("agents-group").selectOption("concierge-test");
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await ask(page);
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-ready", "false");
  await expect(step(page, "reserve-hotel", "results").getByTestId("agents-blocking")).toContainText("Missing a screen: no version of Hotel results is offered to this group in A2UI 0.9.1.");
  await expect(step(page, "reserve-hotel", "search")).toHaveAttribute("data-selected", "hotel-search@2");
  await expect(page.getByTestId("agents-records").locator('[data-record="ended"][data-composition="hotel-results"]')).toContainText("ended by a person");

  // Back to staging's answer, then to exactly the version staging's agents were given.
  await page.getByTestId("agents-held-concierge-staging-full-0.9.1").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await step(page, "reserve-hotel", "results").getByTestId("agents-open-hotel-results-4").click();
  await expect(page.getByTestId("version-select")).toHaveValue("4");
  await expect(page.getByTestId("authoring-notice")).toContainText("Opened Hotel results v4 from Agents: exactly the version selected for “Hotel results” in Reserve a hotel, for concierge-staging in A2UI 0.9.1.");
  await settle(page);

  // A separate publication to the intended group. The dialog says what staging's agents were told, as observed only.
  await page.getByTestId("authority-publish").click();
  await expect(page.getByTestId("connected-dialog")).toBeVisible();
  await page.getByTestId("publish-group").selectOption("concierge-test");
  const elsewhere = page.getByTestId("publish-observed-elsewhere");
  await expect(elsewhere).toContainText(/In concierge-staging at \d\d:\d\d, with concierge-staging-full: Reserve a hotel selected exactly v4, eligible to run for that key\./);
  await expect(elsewhere).toContainText("Observed only: nothing was run or confirmed. concierge-test is a separate group, and may be told something different; ask it after publishing.");
  await page.getByTestId("connected-confirm").click();
  await expect(page.getByTestId("connected-dialog")).toBeHidden({ timeout: 60_000 });
  await settle(page);
  // Staging keeps its own publication: nothing moved.
  const pubs = await read(request, "publications");
  const staging = pubs.audiences.find((a: Json) => a.slug === "concierge-staging").audienceId;
  expect(pubs.publications.filter((r: Json) => r.audienceId === staging && r.state === "live").map((r: Json) => `${r.composition}@${r.version}`).sort()).toEqual(["hotel-results@4", "hotel-search@2"]);

  // Observe the intended group: asked after publishing, current, ready and eligible.
  await page.getByTestId("observe-group").selectOption("concierge-test");
  await page.getByTestId("open-agents").click();
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "full", a2ui: "0.9.1" });
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@4");
});

test("navigation opens only the exact version: a different v5 on this device is said, and nothing else is opened", async ({ page, request }) => {
  // This device makes its own v5 draft; another person's v5 (other content) is approved and published to the group.
  await openLibrary(page);
  if (!(await page.getByTestId("library-item-hotel-results").isVisible())) await page.getByTestId("toggle-library").click();
  await page.getByTestId("library-item-hotel-results").click();
  await settle(page);
  await page.getByTestId("version-select").selectOption("4");
  await settle(page);
  await page.getByTestId("version-menu").locator("summary").click();
  await page.getByTestId("version-create-draft").click();
  await settle(page);
  await expect(page.getByTestId("version-select")).toHaveValue("5");
  await harness(request, "scenarios/other-v5");
  await publish(request, "hotel-results", 5, "concierge-test");

  await page.reload();
  await page.getByTestId("nav-library").click();
  await settle(page);
  await page.getByTestId("seg-agents").click();
  await ask(page);
  await expect(step(page, "reserve-hotel", "results")).toHaveAttribute("data-selected", "hotel-results@5");
  const cannot = step(page, "reserve-hotel", "results").getByTestId("agents-cannot-open-hotel-results-5");
  await expect(cannot).toHaveAttribute("data-holding", "other-content");
  await expect(cannot).toContainText("this device holds a different v5, so it isn’t opened");
  await expect(step(page, "reserve-hotel", "results").getByRole("button")).toHaveCount(0);
  // v4, which the device holds exactly, still opens from the offered list.
  await expect(page.getByTestId("agents-offered").getByTestId("agents-open-hotel-results-4")).toBeVisible();
  await expect(page.getByTestId("agents-offered").getByTestId("agents-open-hotel-results-5")).toHaveCount(0);
});

test("a lost observation keeps the earlier answer, dated, as not current; Ask now recovers; a changed publication makes an answer old", async ({ page, request }) => {
  await openAgents(page);
  await ask(page);
  const asked = (await page.getByTestId("agents-source").innerText()).match(/Asked at (\d\d:\d\d)/)![1];

  await harness(request, "faults", { offline: true });
  await page.getByTestId("agents-ask").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "disconnected", { timeout: 60_000 });
  await expect(page.getByTestId("agents-state")).toContainText(/^No answer arrived from the runner at \d\d:\d\d: whether it asked the authority is not known\. The answer shown is from \d\d:\d\d\./);
  await expect(page.getByTestId("agents-state")).toContainText(`The answer shown is from ${asked}.`);
  await expect(answer(page)).toBeVisible();

  await harness(request, "faults", { offline: false });
  await ask(page);
  await expect(page.getByTestId("agents-state")).toHaveCount(0);

  // The publications change (stopped elsewhere): the next read makes the earlier answer old, never current.
  await stopPublishing(request, "hotel-search", 2, "concierge-test");
  await page.getByTestId("agents-group").selectOption("concierge-staging");
  await ask(page);
  await page.getByTestId("agents-held-concierge-test-full-0.9.1").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "old");
  await expect(page.getByTestId("agents-state")).toHaveText("Asked before the latest change to the publication records. Ask again for what the group’s agents are told now.");
  await expect(page.getByTestId("agents-held-concierge-test-full-0.9.1")).toContainText("from before a change");
});

test("the demonstration changes: nothing asked before is drawn as this session's", async ({ page, request }) => {
  await openAgents(page);
  await ask(page);
  await harness(request, "reset");
  await page.getByTestId("agents-ask").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "session-changed", { timeout: 60_000 });
  await expect(page.getByTestId("agents-state")).toHaveText("The demonstration was reset, or the test person changed, since this page loaded. Nothing asked before is shown. Reload to continue.");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByTestId("agents-ask")).toBeDisabled();
});

test("switching group, key or A2UI version while an ask is in flight: the answer lands on its own identity only", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let held = 0;
  await page.route("**/runner/v1/observations", async (route) => {
    held += 1;
    await gate;
    await route.continue();
  });
  await openAgents(page);
  await page.getByTestId("agents-ask").click();
  await expect(view(page)).toHaveAttribute("data-freshness", "loading");
  await expect(page.getByTestId("agents-ask")).toHaveText("Asking…");
  await expect.poll(() => held).toBe(1);

  // Another group, then another key: neither is loading, nothing is drawn for them, and one ask at a time.
  await page.getByTestId("agents-group").selectOption("concierge-staging");
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await expect(page.getByTestId("agents-ask")).toBeDisabled();
  await expect(page.getByTestId("agents-ask")).toHaveText("Ask now");
  // The disabled Ask now has its reason: which ask is in flight.
  await expect(page.getByTestId("agents-asking-other")).toHaveText("Asking concierge-test with concierge-test-full in A2UI 0.9.1 now. Ask now waits until that answer arrives.");
  await page.getByTestId("agents-key").selectOption("find-only");
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  // Another A2UI version (the workspace is drawn again; the page's connection and choices stay).
  await page.getByTestId("a2ui-version-select").selectOption("1.0");
  await expect(view(page)).toHaveAttribute("data-a2ui", "1.0");
  await expect(page.getByTestId("agents-group")).toHaveValue("concierge-staging");
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await expect(page.getByTestId("agents-asking-other")).toContainText("Asking concierge-test with concierge-test-full in A2UI 0.9.1 now.");

  release();
  // The answer arrives for concierge-test, full, 0.9.1: nothing changes for the identity on screen.
  await expect(page.getByTestId("agents-ask")).toBeEnabled({ timeout: 60_000 });
  await expect(page.getByTestId("agents-asking-other")).toHaveCount(0);
  await expect(view(page)).toHaveAttribute("data-freshness", "not-asked");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByTestId("agents-held-concierge-test-full-0.9.1")).toBeDisabled();

  await page.getByTestId("a2ui-version-select").selectOption("0.9.1");
  await expect(view(page)).toHaveAttribute("data-a2ui", "0.9.1");
  await page.getByTestId("agents-held-concierge-test-full-0.9.1").click();
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "full", a2ui: "0.9.1" });
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await expect(answer(page)).toHaveAttribute("data-group", "concierge-test");
  await expect(task(page, "reserve-hotel")).toHaveAttribute("data-executable", "true");
});

test("the device's own evaluation stays, closed, under the group's answer; Agents and the Publish panel lead to each other", async ({ page }) => {
  await openAgents(page);
  await expect(page.locator("#cl-agents-title")).toHaveText("Agents on the local test authority");
  const device = page.getByTestId("agents-device");
  await expect(device).not.toHaveAttribute("open", "");
  await device.locator(":scope > summary").click();
  await expect(page.getByTestId("agents-device-scope")).toContainText("It is not the authority’s answer, and no group’s agents see it.");
  await expect(page.getByTestId("discovery")).toBeVisible();
  // One A2UI control on the page.
  await expect(page.getByTestId("a2ui-version-select")).toHaveCount(1);

  // From a version's Publish panel to the group's every task, for the group and key asked there.
  await page.getByTestId("seg-compositions").click();
  if (!(await page.getByTestId("library-item-hotel-results").isVisible())) await page.getByTestId("toggle-library").click();
  await page.getByTestId("library-item-hotel-results").click();
  await settle(page);
  await page.getByTestId("version-select").selectOption("4");
  await settle(page);
  await page.getByTestId("connected-ask").click();
  await settle(page);
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
  await expect(page.getByTestId("observation-agents")).toContainText("This shows only the tasks this version can fill.");
  await page.getByTestId("open-agents").click();
  expect(await identity(page)).toEqual({ group: "concierge-test", key: "full", a2ui: "0.9.1" });
  await expect(view(page)).toHaveAttribute("data-freshness", "current");
  await expect(task(page, "convert-estimate")).toBeVisible();
});

for (const [w, h] of [
  [1440, 900],
  [820, 1180],
  [390, 844],
] as const) {
  test(`the Agents view at ${w} px: no axe finding, no overflow, keyboard to Ask now, targets of 24 px, and 44 px on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openAgents(page);
    await page.getByTestId("agents-key").selectOption("find-only");
    await page.getByTestId("agents-key").selectOption("full");
    // Keyboard: from the test key to Ask now, past the A2UI version, and Enter asks.
    await page.getByTestId("agents-key").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("a2ui-version-select")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("agents-ask")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(view(page)).toHaveAttribute("data-freshness", "current", { timeout: 60_000 });
    const r = await new AxeBuilder({ page }).include('[data-testid="agents-view"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    const overflow = await page.getByTestId("agents-view").evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // Every control, the short version links ("v4") among them, is at least 24 × 24 px; on a phone, 44 × 44.
    const least = w === 390 ? 44 : 24;
    const small = await page.getByTestId("agents-view").evaluate((root, n) =>
      [...root.querySelectorAll<HTMLElement>("button, select, summary, a[href]")]
        .filter((e) => e.offsetParent !== null && !e.closest("[data-testid='agents-device']"))
        .map((e) => ({ t: e.getAttribute("data-testid") ?? e.textContent?.trim().slice(0, 30), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }))
        .filter((x) => x.h < n || x.w < n),
      least,
    );
    expect(small).toEqual([]);
  });
}
