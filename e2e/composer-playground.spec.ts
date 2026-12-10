/**
 * The Interactive Playground (experimental, local and synthetic), in a real browser on the real canvas, after the
 * independent review's corrections (T1 to T13, decisions J1 to J8):
 * - fresh-device preflight and the route to the Library fix; declared-phrase matching; exact-version restart;
 * - the hotel journey across two compositions, with real typing, validation named by labels, current guidance,
 *   governed replacement, and intended versus observed transitions;
 * - ended screens as records; negative tests through explicit controls; simulated outcomes; reload;
 * - private values cleared after accepted use and on withdrawal; nothing private recorded anywhere;
 * - withdrawal in this tab and another; Conversation and Trace; Experience and Inspect; Test conditions;
 * - the Library round trip and an explicit new run on a revised version; phone sheets; widths; appearances.
 *
 * PLAYGROUND_SHOTS=1 writes the screenshots to docs/repositioning/m1/playground/.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import type { Page } from "@playwright/test";
import { chooseVersion, openSample } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const PRIVATE = "LOYAL-7731-PRIVATE";

async function openLibrary(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const lib = (page: Page) => page.getByTestId("composition-library");
const frame = (page: Page) => page.getByTestId("pg-frame");
const log = (page: Page) => page.getByTestId("pg-log");
const lastAgent = (page: Page) => page.locator('[data-testid="pg-log"] [data-kind="agent"]').last();
const shot = async (page: Page, name: string) => {
  if (process.env.PLAYGROUND_SHOTS) await page.screenshot({ path: `docs/repositioning/m1/playground/${name}.png` });
};
async function inspector(page: Page) {
  if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
}
async function libraryInspector(page: Page) {
  await inspector(page);
  await page.getByTestId("tab-design").click();
}
async function checkAndApprove(page: Page) {
  await libraryInspector(page);
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 20_000 });
  await page.getByTestId("draft-approve").click();
  await page.getByTestId("approve-confirm-button").click();
}
async function compositions(page: Page) {
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-compositions").click();
}
/**
 * Hotel search with the private loyalty number, made safe through the existing authoring and approval: a draft of v1
 * (the historical version that asks for it), its field masked, checked and approved on this device as v3. The sample's
 * v2 leaves the field out (D1.1a, decision 223), so a journey about private values starts here.
 */
async function correctHotelSearch(page: Page) {
  await compositions(page);
  await page.getByTestId("library-item-hotel-search").click();
  await ready(page);
  await chooseVersion(page, 1);
  await page.getByTestId("create-draft").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  await libraryInspector(page);
  // V4.0 (C3): what is left before approval, with its fix, is where the status opens (it was in the Inspector's foot).
  await page.getByTestId("version-status").click();
  await page.getByTestId("mask-fix").click();
  await checkAndApprove(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
}
/** Hotel results v5, a draft of the sample's v4: Choose intended to lead to Confirm, Back to Ready; checked and approved. */
async function approveResultsWithIntent(page: Page) {
  await compositions(page);
  await page.getByTestId("library-item-hotel-results").click();
  await ready(page);
  await chooseVersion(page, 4);
  await page.getByTestId("create-draft").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  await page.getByTestId("view-structure").click();
  await inspector(page);
  await page.getByTestId("edit-states").click();
  await page.getByTestId("action-leads-choose-confirm").check();
  await page.getByTestId("action-leads-back-ready").check();
  await checkAndApprove(page);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
}
async function playground(page: Page) {
  await page.getByTestId("seg-playground").click();
  await expect(page.getByTestId("pg-canvas")).toBeVisible();
}
async function startHotel(page: Page) {
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
}
/** Search for a trip; `member: null` for a version of Hotel search with no loyalty field (the sample's v2). */
async function search(page: Page, trip: Partial<Record<"destination" | "checkIn" | "checkOut" | "guests", string>> & { member?: string | null } = {}) {
  const f = frame(page);
  const t = { destination: "Lisbon", checkIn: "2027-03-10", checkOut: "2027-03-13", guests: "2", member: PRIVATE as string | null, ...trip };
  // Type only into a settled screen, and check what was typed before sending it.
  await expect(f).not.toHaveAttribute("aria-busy", "true");
  await f.getByLabel("Destination").fill("");
  await f.getByLabel("Destination").pressSequentially(t.destination);
  await f.getByLabel("Check-in date").fill(t.checkIn);
  await f.getByLabel("Check-out date").fill(t.checkOut);
  await f.getByLabel("Guests").fill(t.guests);
  if (t.member !== null) await f.getByLabel("Loyalty number (optional)").fill(t.member);
  await expect(f.getByLabel("Destination")).toHaveValue(t.destination);
  await expect(f.getByLabel("Check-out date")).toHaveValue(t.checkOut);
  await f.getByRole("button", { name: "Search hotels" }).click();
}
async function mode(page: Page, m: "experience" | "inspect") {
  await page.getByTestId(`pg-mode-${m}`).click();
  await expect(page.getByTestId(`pg-mode-${m}`)).toHaveAttribute("aria-pressed", "true");
}
async function conditions(page: Page) {
  await mode(page, "inspect");
  const d = page.getByTestId("pg-conditions");
  if ((await d.getAttribute("open")) === null) await page.getByTestId("pg-conditions-toggle").click();
}
async function closeConditions(page: Page) {
  const d = page.getByTestId("pg-conditions");
  if ((await d.getAttribute("open")) !== null) await page.getByTestId("pg-conditions-toggle").click();
}
const surfaceOf = (page: Page) => frame(page).getAttribute("data-surface");
const top = (page: Page) => page.evaluate(() => Math.round(document.querySelector('[data-testid="pg-frame"]')!.getBoundingClientRect().top));
const logShortfall = (page: Page) => page.evaluate(() => {
  const el = document.querySelector('[data-testid="pg-log"]')!;
  return Math.round(el.scrollHeight - el.clientHeight - el.scrollTop);
});

test.describe("Interactive Playground", () => {
  test("fresh device (D1.1a, AC1): Reserve a hotel is ready with no editing and no approval, and the sample run completes", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await playground(page);
    // The sample world (decision 223): Hotel search v2 leaves out the private member number, and Hotel results v4's
    // confirmation is on the reviewed list. Both are approved in the sample, so the task is ready as it opens.
    const card = page.getByTestId("pg-task-reserve-hotel");
    await expect(card).toHaveAttribute("data-ready", "true");
    await expect(card.getByTestId("pg-preflight")).toHaveText("Ready: Hotel search v2 · Hotel results v4");
    await expect(card.getByTestId("pg-fix-in-library")).toHaveCount(0);
    await shot(page, "01-fresh-ready");
    await startHotel(page);
    await expect(page.getByTestId("pg-version")).toHaveText("v2 · exact version");
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveCount(0);
    await search(page, { member: null });
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v4 · exact version");
    await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    await expect(frame(page)).toContainText("Review your reservation");
    await frame(page).getByRole("button", { name: "Reserve Hotel Miradouro" }).click();
    await expect(page.getByTestId("pg-outcome")).toContainText("Reserved (simulated)");
    await expect(frame(page)).toHaveAttribute("data-state-kind", "completed");
    await shot(page, "02-fresh-completed");
    // Nothing was edited or approved on the way: the device holds no draft and no approved version of its own.
    const stored = await page.evaluate(() => [localStorage.getItem("composer.experimental.workspace.drafts"), localStorage.getItem("composer.experimental.workspace.versions")]);
    for (const record of stored) expect(record === null || !/"(drafts|approved)":\[\{/.test(record)).toBe(true);
  });

  test("declared-phrase matching: unsupported and negated requests start nothing; a recognized phrase says what it did not read (T1)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await playground(page);
    for (const request of ["Reserve a restaurant", "I do not want to reserve a hotel", "Cancel my hotel reservation", "Book a meeting room"]) {
      await page.getByTestId("pg-goal").fill(request);
      await page.getByTestId("pg-ask").click();
      await expect(lastAgent(page)).toContainText("This request does not begin with one, so nothing was started.");
      await expect(frame(page)).toHaveCount(0);
    }
    await page.getByTestId("pg-goal").fill("Reserve a hotel in Lisbon next week");
    await page.getByTestId("pg-ask").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await expect(log(page)).toContainText("I did not read the rest of your request (“in Lisbon next week”); type the details on the screen.");
    await shot(page, "04-phrase-matching");
  });

  test("the hotel journey: labels in validation, current guidance, governed replacement, intent, completion as a record; Experience and Inspect share one run", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await approveResultsWithIntent(page);
    await playground(page);
    await startHotel(page);
    await expect(page.getByTestId("pg-mode-experience")).toHaveAttribute("aria-pressed", "true");
    await expect(lastAgent(page)).toHaveText(/Where and when would you like to stay/);
    await shot(page, "05-search-experience");

    // Invalid input: the strip names fields by their labels, once; nothing sent; what was typed stays.
    const first = await surfaceOf(page);
    await search(page, { guests: "12", checkIn: "10 March" });
    await expect(page.getByTestId("pg-fields")).toContainText("Check-in date is not a date in the form YYYY-MM-DD.");
    await expect(page.getByTestId("pg-fields")).toContainText("Guests must be between 1 and 8.");
    expect(await surfaceOf(page)).toBe(first);
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Lisbon");
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveValue(PRIVATE);
    await expect(lastAgent(page)).toHaveText(/Some details need fixing\. What you typed stays\./);
    await shot(page, "06-validation");

    // Search: Hotel results v5 (the newest eligible, approved on this device with its intent) with three hotels.
    await search(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v5 · exact version");
    await expect(lastAgent(page)).toHaveText(/I found 3 hotels in Lisbon for 3 nights/);
    await expect(log(page)).toContainText("Loyalty number (optional): private, not recorded.");

    // Choose the second card; then switch to Inspect: same run, same surface, conditions unchanged.
    await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    const confirmSurface = await surfaceOf(page);
    await mode(page, "inspect");
    expect(await surfaceOf(page)).toBe(confirmSurface);
    await expect(page.getByTestId("pg-version")).toHaveText("v5 · exact version");
    await expect(page.getByTestId("pg-conditions-toggle")).toContainText("As expected · Reservation succeeds");
    await expect(page.getByTestId("pg-trace-list")).toContainText("matches intended transition");
    await shot(page, "07-confirm-inspect");

    // Back: the guidance describes the list now shown, never the chosen hotel (T4).
    await frame(page).getByRole("button", { name: "Back to results" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "ready");
    await expect(lastAgent(page)).toHaveText(/Here are the 3 hotels in Lisbon again/);
    await expect(lastAgent(page)).not.toContainText("Miradouro");

    // Unexpected data: shown as the data decides, said, and the mismatch strip in Inspect.
    await conditions(page);
    await page.getByTestId("pg-answers-unexpected-next").check();
    await closeConditions(page);
    await frame(page).getByRole("button", { name: "Choose Lumen Chiado" }).click();
    await expect(page.getByTestId("pg-mismatch")).toContainText("Does not match the intended transition.");
    await expect(lastAgent(page)).toHaveText(/I could not confirm that choice\. Please choose again\./);
    await shot(page, "08-mismatch");

    // Back to Experience: the run is unchanged, the test condition is kept.
    const before = await surfaceOf(page);
    await mode(page, "experience");
    expect(await surfaceOf(page)).toBe(before);
    await conditions(page);
    await expect(page.getByTestId("pg-answers-unexpected-next")).toBeChecked();
    await page.getByTestId("pg-answers-normal").check();
    await closeConditions(page);
    await mode(page, "experience");

    // Reserve: completed, as a record that cannot be used, with the outcome from the task's declaration.
    await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    await frame(page).getByRole("button", { name: "Reserve Hotel Miradouro" }).click();
    await expect(page.getByTestId("pg-outcome")).toContainText("Reserved (simulated)");
    await expect(page.getByTestId("pg-outcome")).toContainText("Hotel Miradouro · 2027-03-10 to 2027-03-13 · $564");
    await expect(frame(page)).toHaveAttribute("data-state-kind", "completed");
    await expect(frame(page)).toHaveAttribute("inert", "");
    const focusable = await frame(page).evaluate((el) => [...el.querySelectorAll("button, input")].filter((b) => { (b as HTMLElement).focus(); return document.activeElement === b; }).length);
    expect(focusable).toBe(0);
    // T7: the newest entry is in view above the ask form.
    expect(await logShortfall(page)).toBeLessThanOrEqual(2);
    await shot(page, "09-completed");

    // Negative tests through explicit controls: refused by the host, recorded in the trace, not the conversation.
    const conversationBefore = await log(page).locator("li").count();
    await conditions(page);
    await page.getByTestId("pg-test-confirming").click();
    await expect(page.getByTestId("pg-test-result")).toHaveText("Refused: as a duplicate.");
    await page.getByTestId("pg-test-replaced").click();
    await expect(page.getByTestId("pg-test-result")).toHaveText("Refused: not the current screen.");
    await page.getByTestId("pg-test-conflict").click();
    await expect(page.getByTestId("pg-test-result")).toContainText("A settled outcome is never overwritten");
    await shot(page, "10-negative-tests");
    await closeConditions(page);
    expect(await log(page).locator("li").count()).toBe(conversationBefore);
    await expect(page.getByTestId("pg-trace-list")).toContainText("refused as a duplicate");

    // Trace completeness: every record of the machine-readable trace is a trace row, and nothing private anywhere.
    await page.getByTestId("pg-trace").locator("summary").click();
    const trace = JSON.parse((await page.getByTestId("pg-trace-json").textContent())!);
    expect(trace).toMatchObject({ schema: "composer.playground-trace/2", scope: "local-synthetic" });
    expect(await page.getByTestId("pg-trace-list").locator("> li").count()).toBe(trace.records.length);
    expect(JSON.stringify(trace)).toContain("[sensitive]");
    expect(await page.content()).not.toContain(PRIVATE);
    const stored = await page.evaluate(async () => {
      const ls = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join("\n");
      const ss = Object.keys(sessionStorage).map((k) => `${k}=${sessionStorage.getItem(k)}`).join("\n");
      let idb = "";
      for (const d of await indexedDB.databases()) {
        const db = await new Promise<IDBDatabase>((res, rej) => {
          const r = indexedDB.open(d.name!);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        for (const name of Array.from(db.objectStoreNames)) {
          idb += JSON.stringify(await new Promise<unknown[]>((res) => {
            const q = db.transaction(name).objectStore(name).getAll();
            q.onsuccess = () => res(q.result);
          }));
        }
        db.close();
      }
      return ls + ss + idb;
    });
    expect(stored).not.toContain(PRIVATE);
    expect(stored).toContain("commitment.");
    // Selecting an earlier trace entry never changes the canvas.
    const surface = await surfaceOf(page);
    await page.getByTestId("pg-trace-5").click();
    await expect(page.getByTestId("pg-viewing")).toContainText("Viewing step 5 of");
    expect(await surfaceOf(page)).toBe(surface);
    await page.getByTestId("pg-back-to-latest").click();
    await expect(page.getByTestId("pg-viewing")).toHaveCount(0);
  });

  test("private values: cleared after accepted use when the next screen is refused, and on withdrawal; kept on a validation refusal (T6, J6)", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    const before = await surfaceOf(page);
    await search(page, { destination: "Sintra" });
    await expect(lastAgent(page)).toHaveText(/I found only one hotel in Sintra, so there is nothing to compare/);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    expect(await surfaceOf(page)).not.toBe(before);
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveValue("");
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Sintra");
    await expect(frame(page).getByLabel("Check-in date")).toHaveValue("2027-03-10");
    await shot(page, "11-refused-cleared");
    // Faro: none, the empty state.
    await search(page, { destination: "Faro" });
    await expect(frame(page)).toHaveAttribute("data-state", "empty");
    // New search, type the private value, then withdraw: the retained record holds nothing typed.
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await frame(page).getByLabel("Loyalty number (optional)").fill(PRIVATE);
    await conditions(page);
    await expect(page.getByTestId("pg-real")).toContainText("This is real, not simulated.");
    await page.getByTestId("pg-withdraw").click();
    await page.getByTestId("pg-withdraw-confirm-button").click();
    await expect(page.getByTestId("pg-withdrawn")).toContainText("Approval withdrawn on this device");
    await expect(frame(page)).toHaveAttribute("data-state-kind", "withdrawn");
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveValue("");
    expect(await page.content()).not.toContain(PRIVATE);
    await shot(page, "12-withdrawn-record");
    // Real: the Library shows it withdrawn; restoring stays there.
    await page.getByTestId("pg-withdrawn-open").click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
  });

  test("Test in Playground on Hotel results v4: Start again repeats exactly that version; a newer approved version is a separate, explicit run (T3, T10)", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await compositions(page);
    await page.getByTestId("library-item-hotel-results").click();
    await ready(page);
    // D1.1a: Hotel results opens on v4, the sample's newest approved version.
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
    // V3.3: at this width Test in Playground is a secondary tool, in More.
    await page.getByTestId("more-tools").click();
    await page.getByTestId("test-in-playground").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v4 · exact version");
    await expect(lastAgent(page)).toContainText("I searched Lisbon for");
    // T13: the synthetic dates are derived from today, never in the past.
    const today = new Date().toISOString().slice(0, 10);
    const checkIn = (await lastAgent(page).textContent())!.match(/(\d{4}-\d{2}-\d{2}) to/)![1]!;
    expect(checkIn > today).toBe(true);
    // From the running step to its exact composition in the Library; approve v5 there; come back.
    await page.getByTestId("pg-mode-inspect").click();
    await page.getByTestId("pg-tab-screen").click();
    await page.getByTestId("pg-open-library").click();
    await expect(page.getByTestId("library-item-hotel-results")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
    await approveResultsWithIntent(page);
    await playground(page);
    await expect(page.getByTestId("pg-version")).toHaveText("v4 · exact version");
    await expect(page.getByTestId("pg-newer")).toContainText("Hotel results v5 was approved on this device after this run started. This run stays on v4.");
    await shot(page, "13-newer-version");
    // Start again: exactly v4.
    await expect(page.getByTestId("pg-restart")).toHaveText("Start again on Hotel results v4");
    await page.getByTestId("pg-restart").click();
    await expect(page.getByTestId("pg-version")).toHaveText("v4 · exact version");
    // A new run on the newer version is a separate choice.
    await page.getByTestId("pg-newer-run").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await search(page);
    await expect(page.getByTestId("pg-version")).toHaveText("v5 · exact version");
  });

  test("non-private values typed survive a visit to the Library; the private one does not (T10)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await frame(page).getByLabel("Destination").pressSequentially("Porto");
    await frame(page).getByLabel("Loyalty number (optional)").fill(PRIVATE);
    await page.getByTestId("seg-compositions").click();
    await ready(page);
    await playground(page);
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Porto");
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveValue("");
  });

  test("simulated outcomes: failed then retried; unknown and pending wait as records, reconciled under Test conditions; pending across a reload", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await conditions(page);
    await page.getByTestId("pg-outcome-reservation-fails").check();
    await closeConditions(page);
    const before = await surfaceOf(page);
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(lastAgent(page)).toHaveText(/That did not go through\. You can try again\./);
    await expect(frame(page)).toHaveAttribute("data-state-kind", "live");
    expect(await surfaceOf(page)).not.toBe(before);

    await conditions(page);
    await page.getByTestId("pg-outcome-reservation-unknown").check();
    await closeConditions(page);
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-waiting")).toHaveAttribute("data-status", "unknown");
    await expect(frame(page)).toHaveAttribute("data-state-kind", "waiting");
    await shot(page, "14-waiting");
    await conditions(page);
    await page.getByTestId("pg-reconcile-succeeded").click();
    await expect(page.getByTestId("pg-outcome")).toContainText("Reserved (simulated)");
    await page.getByTestId("pg-outcome-reservation-pending").check();
    await closeConditions(page);

    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-waiting")).toHaveAttribute("data-status", "pending");
    await conditions(page);
    await page.getByTestId("pg-test-confirming").click();
    await expect(page.getByTestId("pg-test-result")).toHaveText("Refused: as a duplicate.");
    await page.reload();
    await ready(page);
    await playground(page);
    await startHotel(page);
    await conditions(page);
    await expect(page.getByTestId("pg-reconcile")).toContainText("kept from an earlier run on this device");
    await page.getByTestId("pg-reconcile-succeeded").click();
    await expect(page.getByTestId("pg-reconcile")).toHaveCount(0);
  });

  test("withdrawal from another tab while a reservation is pending: applied at once, and the reservation is still reconciled", async ({ browser }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await conditions(page);
    await page.getByTestId("pg-outcome-reservation-pending").check();
    await closeConditions(page);
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-waiting")).toBeVisible();
    const other = await context.newPage();
    await openLibrary(other);
    await compositions(other);
    await other.getByTestId("library-item-hotel-results").click();
    await ready(other);
    // The run's Hotel results is v4, the version the Library opens on; withdrawal is in its Publish panel (D1.1a).
    await chooseVersion(other, 4);
    await inspector(other);
    await other.getByTestId("tab-publish").click();
    await other.getByTestId("withdraw").click();
    await other.getByTestId("withdraw-confirm-button").click();
    await expect(other.getByTestId("approval-withdrawn")).toBeVisible();
    await expect(page.getByTestId("pg-withdrawn")).toContainText("Approval withdrawn on this device", { timeout: 10_000 });
    await conditions(page);
    await page.getByTestId("pg-reconcile-succeeded").click();
    await page.getByTestId("pg-tab-trace").click();
    await expect(page.getByTestId("pg-trace-list")).toContainText("Succeeded");
    await shot(page, "15-withdrawn-other-tab");
    await context.close();
  });

  test("state previews: marked, not interactive, not in the conversation, with one way back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await search(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(lastAgent(page)).toHaveText(/I found 3 hotels/);
    const conversation = await log(page).locator("li").count();
    await conditions(page);
    await page.getByTestId("pg-example").selectOption("one");
    await page.getByTestId("pg-example").selectOption("three");
    await closeConditions(page);
    await expect(frame(page)).toHaveAttribute("data-state-kind", "preview");
    await expect(frame(page)).toHaveAttribute("inert", "");
    expect(await log(page).locator("li").count()).toBe(conversation);
    await shot(page, "16-preview");
    await page.getByTestId("pg-back-to-run").click();
    await expect(frame(page)).toHaveAttribute("data-state-kind", "live");
    await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(3);
  });

  test("after a replacement, the focus hint moves focus into the new screen, but never takes it from a field the person has already moved to", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    // Without interaction: the new screen receives focus once it renders.
    let before = await surfaceOf(page);
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).not.toHaveAttribute("data-surface", before!);
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-testid="pg-frame"]'))).toBe(true);
    // Typing at once into the replaced screen: every keystroke stays in the field (it used to lose the rest when the
    // hint moved focus about 60 ms after the screen appeared).
    before = await surfaceOf(page);
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).not.toHaveAttribute("data-surface", before!);
    await frame(page).getByLabel("Destination").pressSequentially("Lisbon", { delay: 25 });
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Lisbon");
    await expect(frame(page).getByLabel("Destination")).toBeFocused();
  });

  test("the experimental Projects page leads to the Playground (T13)", async ({ page }) => {
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto("/");
    await page.getByTestId("projects-playground-entry").click();
    await expect(page.getByTestId("pg-canvas")).toBeVisible();
    await expect(page.getByTestId("seg-playground")).toHaveAttribute("aria-current", "page");
  });

  // Design targets (section 6): where the composition starts in a plain running state; and accessibility.
  for (const [w, h, target] of [
    [1440, 900, 215],
    [1280, 800, 240],
    [1024, 768, 260],
    [390, 844, 360],
  ] as const) {
    test(`at ${w} px: the composition starts within ${target} px; axe, keyboard and no horizontal overflow`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      // D1.1a, item 7: the Agents segment, at every width.
      await page.getByTestId("seg-agents").click();
      // V6d: Test in Playground is in the Agents card's More menu.
      await page.getByTestId("agents-more-hotel-results-1").click();
      await page.getByTestId("discovery-test-hotel-results-1").click();
      await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
      // A run on v1 by choice: v4 came with the sample before it started, so nothing says v4 was approved after (D1.1a).
      await expect(page.getByTestId("pg-version")).toHaveText("v1 · exact version");
      await expect(page.getByTestId("pg-newer")).toHaveCount(0);
      if (w === 1440) await mode(page, "inspect");
      if (w === 1280 && (await lib(page).getAttribute("data-library")) === "open") await page.getByTestId("toggle-library").click();
      if (w === 1280) await expect(page.getByTestId("pg-agent-says")).toBeVisible();
      if (w === 1440) {
        await expect(lib(page)).toHaveAttribute("data-library", "open");
        await expect(lib(page)).toHaveAttribute("data-inspector", "open");
      }
      // At 390 px the A2UI version selector has a row of its own (P2b review N2), since D1.1a inside the Playground's
      // toolbar rather than below the segments; the target stays, plus exactly that row.
      const row = w === 390 ? await page.evaluate(() => Math.round(document.querySelector(".pg-protocol")!.getBoundingClientRect().height)) : 0;
      expect(row).toBeLessThanOrEqual(56);
      expect(await top(page)).toBeLessThanOrEqual(target + row);
      if (w === 390) {
        // J5: 44 px targets for the segments on a phone.
        for (const id of ["seg-compositions", "seg-playground", "seg-agents"]) expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await shot(page, "17-phone-canvas");
      }
      // Keyboard: the canvas is used by keyboard alone; focus follows the governed replacement.
      await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).focus();
      await page.keyboard.press("Enter");
      await expect(frame(page)).toHaveAttribute("data-state", "confirm");
      await expect(page.locator(":focus")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      if (w === 390) {
        // The sheets have Close controls that return focus to their toggles; trace rows are 44 px targets.
        await page.getByTestId("toggle-inspector").click();
        await expect(page.getByTestId("pg-inspector")).toBeVisible();
        const rows = page.getByTestId("pg-trace-list").locator("button");
        for (let i = 0; i < Math.min(await rows.count(), 4); i++) expect((await rows.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(44);
        const axe2 = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
        expect(axe2.violations.map((v) => v.id)).toEqual([]);
        await shot(page, "18-phone-inspector");
        await page.getByTestId("pg-close-inspector").click();
        await expect(page.getByTestId("pg-inspector")).toBeHidden();
        await expect(page.getByTestId("toggle-inspector")).toBeFocused();
        await page.getByTestId("toggle-library").click();
        await expect(page.getByTestId("pg-conversation")).toBeVisible();
        await shot(page, "19-phone-conversation");
        await page.getByTestId("pg-close-conversation").click();
        await expect(page.getByTestId("toggle-library")).toBeFocused();
      } else {
        await page.getByTestId("toggle-inspector").click();
        const axe2 = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
        expect(axe2.violations.map((v) => v.id)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        if (w === 1024) await shot(page, "20-1024");
      }
    });
  }

  test("the six workspace appearances, Custom included, change Composer's chrome, never the rendered composition", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    // The frame's border is Composer's chrome; the frame's own canvas properties and everything inside belong to the design system.
    const canvasStyles = () =>
      frame(page).evaluate((el) => {
        const props = ["color", "background-color", "font-family", "font-size", "font-weight", "line-height", "border-top-color", "border-top-width", "border-radius", "box-shadow", "color-scheme", "padding-top", "gap"];
        const own = ["background-color", "color", "color-scheme", "font-family", "font-size"].map((p) => getComputedStyle(el).getPropertyValue(p)).join(";");
        return [own, ...[...el.querySelectorAll("*")].map((n) => props.map((p) => getComputedStyle(n).getPropertyValue(p)).join(";"))].join("\n");
      });
    let reference: string | null = null;
    for (const base of ["default", "ember", "slate", "neutral-dark", "neutral-light", "custom"]) {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId(`theme-${base}`).click();
      await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
      if (base === "custom") {
        // Custom, targeted: a light scheme and a different surface hue, which the review did not exercise.
        await page.getByTestId("custom-scheme").selectOption("light");
        await page.getByTestId("custom-surfaceHue").selectOption("amber");
        await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
      }
      await openSample(page);
      await ready(page);
      await page.getByTestId("seg-agents").click();
      // V6d: Test in Playground is in the Agents card's More menu.
      await page.getByTestId("agents-more-hotel-results-1").click();
      await page.getByTestId("discovery-test-hotel-results-1").click();
      await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
      await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(3);
      const styles = await canvasStyles();
      if (reference === null) reference = styles;
      else expect(styles, base).toBe(reference);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(axe.violations.map((v) => `${base} ${v.id}`)).toEqual([]);
      if (base === "neutral-light") await shot(page, "21-neutral-light");
      if (base === "custom") await shot(page, "22-custom");
    }
  });
});
