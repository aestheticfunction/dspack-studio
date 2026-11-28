/**
 * The Interactive Playground (experimental, local and synthetic), in a real browser on the real canvas:
 * - the multi-composition hotel journey, with real typing, validation, repeated-item payloads, data-driven state
 *   selection, governed replacement, focus, and intended versus observed transitions;
 * - an unsupported request refused; no eligible version, no substitute;
 * - scenarios: several options, one (refused by a rule), none (empty), invalid input, unexpected and
 *   unacceptable next data, isolated examples, confirmation and cancellation;
 * - consequential actions with synthetic outcomes: pending, succeeded, failed, unknown, duplicate, conflict, reload;
 * - authorization throughout the session, in this tab and from another;
 * - nothing private recorded anywhere; accessibility and responsive layouts; appearance isolation.
 *
 * PLAYGROUND_SHOTS=1 writes the screenshots to docs/repositioning/m1/playground/.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const PRIVATE = "LOYAL-7731-PRIVATE";

async function openLibrary(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const lib = (page: Page) => page.getByTestId("composition-library");
const frame = (page: Page) => page.getByTestId("pg-frame");
const says = (page: Page) => page.getByTestId("pg-agent-says");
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
  await page.getByTestId("run-checks").click();
  await expect(page.getByTestId("authoring-bar")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
  await page.getByTestId("approve").click();
  await page.getByTestId("approve-confirm-button").click();
}
async function compositions(page: Page) {
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-compositions").click();
}

/** Correct Hotel search's private field through the existing authoring and approval (a draft, masked, checked, approved). */
async function correctHotelSearch(page: Page) {
  await compositions(page);
  await page.getByTestId("library-item-hotel-search").click();
  await ready(page);
  await page.getByTestId("create-draft").click();
  await libraryInspector(page);
  await page.getByTestId("mask-fix").click();
  await checkAndApprove(page);
  await expect(page.getByRole("radio", { name: /v2 Approved/i })).toBeChecked();
}

/** Hotel results v2 (the packaged draft): Choose intended to lead to Confirm, Back to Ready; checked and approved. */
async function approveResultsWithIntent(page: Page) {
  await compositions(page);
  await page.getByTestId("library-item-hotel-results").click();
  await ready(page);
  await page.getByRole("radio", { name: /v2 Draft/i }).check();
  await ready(page);
  await page.getByTestId("view-structure").click();
  await inspector(page);
  await page.getByTestId("edit-states").click();
  await page.getByTestId("action-leads-choose-confirm").check();
  await page.getByTestId("action-leads-back-ready").check();
  await checkAndApprove(page);
  await expect(page.getByRole("radio", { name: /v2 Approved/i })).toBeChecked();
}

async function playground(page: Page) {
  await page.getByTestId("dest-playground").click();
  await expect(page.getByTestId("pg-canvas")).toBeVisible();
}
async function startHotel(page: Page) {
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
}
async function search(page: Page, trip: Partial<Record<"destination" | "checkIn" | "checkOut" | "guests" | "member", string>> = {}) {
  const f = frame(page);
  const t = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2", member: PRIVATE, ...trip };
  await f.getByLabel("Destination").fill("");
  // Real typing, key by key, into the governed field.
  await f.getByLabel("Destination").pressSequentially(t.destination);
  await f.getByLabel("Check-in date").fill(t.checkIn);
  await f.getByLabel("Check-out date").fill(t.checkOut);
  await f.getByLabel("Guests").fill(t.guests);
  await f.getByLabel("Loyalty number (optional)").fill(t.member);
  await f.getByRole("button", { name: "Search hotels" }).click();
}
const surfaces = (page: Page) => frame(page).getAttribute("data-surface");

test.describe("Interactive Playground", () => {
  test("the hotel journey across two compositions: real typing, validation, governed replacement, intended versus observed, and a simulated reservation", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await approveResultsWithIntent(page);

    // A clear starting point, and an unsupported request refused, not interpreted.
    await playground(page);
    await expect(page.getByTestId("pg-start")).toContainText("Reserve a hotel");
    await shot(page, "01-start");
    await page.getByTestId("pg-goal").fill("Book me a flight to Rome");
    await page.getByTestId("pg-ask").click();
    await expect(says(page)).toContainText("I can only run scripted tasks (“Reserve a hotel”)");
    await expect(frame(page)).toHaveCount(0);

    // A supported request: the agent discovers Hotel search v2 (v1 is not eligible) and shows it.
    await page.getByTestId("pg-goal").fill("Reserve a hotel in Lisbon");
    await page.getByTestId("pg-ask").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await expect(page.getByTestId("pg-version")).toHaveText("v2 · exact version");
    await expect(page.getByTestId("pg-why")).toContainText("The only eligible Hotel search version that meets this step");
    await expect(page.getByTestId("pg-not-chosen")).toContainText("v1: Member number is private, but its field shows what is typed.");
    await shot(page, "02-search");

    // Invalid input: refused by the host, nothing sent, what was typed stays.
    const first = await surfaces(page);
    await search(page, { guests: "12" });
    await expect(page.getByTestId("pg-fields")).toContainText("Guests must be between 1 and 8");
    expect(await surfaces(page)).toBe(first);
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Lisbon");
    await shot(page, "03-invalid-input");

    // The tool rejects the dates: the same composition in its invalid state, non-private values carried, focus kept on Search.
    await search(page, { checkOut: "2026-03-09" });
    await expect(frame(page)).toHaveAttribute("data-state", "invalid");
    await expect(frame(page).getByLabel("Destination")).toHaveValue("Lisbon");
    await expect(frame(page).getByLabel("Loyalty number (optional)")).toHaveValue("");
    await expect(frame(page).getByRole("button", { name: "Search hotels" })).toBeFocused();

    // A valid search: Hotel results v2 is discovered and resolved; three synthetic hotels; the search is replaced.
    await search(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v2 · exact version");
    await expect(says(page)).toContainText("I found 3 synthetic hotels in Lisbon for 3 nights");
    await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(3);
    await expect(page.getByTestId("pg-step").getByTestId("pg-transition")).toHaveAttribute("data-verdict", "none-declared");
    await shot(page, "04-results");

    // Repeated items: the second card's Choose sends the second hotel; the data chooses Confirm, as intended.
    await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    await expect(frame(page)).toContainText("Reserve Hotel Miradouro?");
    await expect(page.getByTestId("pg-step").getByTestId("pg-transition")).toHaveAttribute("data-verdict", "matches");
    await expect(page.getByTestId("pg-log")).toContainText("which sent hotel id “h-102”");
    await shot(page, "05-confirm-matches");

    // Cancellation: Back to results, as intended.
    await frame(page).getByRole("button", { name: "Back to results" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "ready");
    await expect(page.getByTestId("pg-step").getByTestId("pg-transition")).toHaveAttribute("data-verdict", "matches");

    // Unexpected next data: the screen is what the data chose (Ready), never what the intent says.
    await page.getByTestId("pg-behaviour").selectOption("unexpected-next");
    await frame(page).getByRole("button", { name: "Choose Lumen Chiado" }).click();
    await expect(page.getByTestId("pg-step").getByTestId("pg-transition")).toHaveAttribute("data-verdict", "does-not-match");
    await expect(frame(page)).toHaveAttribute("data-state", "ready");
    await shot(page, "06-does-not-match");

    // Unacceptable next data: refused by the composition's own rules; the results stay.
    await page.getByTestId("pg-behaviour").selectOption("unacceptable-data");
    const resultsSurface = await surfaces(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await expect(page.getByTestId("pg-step").getByTestId("pg-transition")).toHaveAttribute("data-verdict", "refused");
    expect(await surfaces(page)).toBe(resultsSurface);
    await shot(page, "07-refused-transition");

    // Confirmation, then the simulated reservation: pending, then succeeded. Nothing is booked.
    await page.getByTestId("pg-behaviour").selectOption("normal");
    await frame(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    await frame(page).getByRole("button", { name: "Reserve Hotel Miradouro" }).click();
    await expect(says(page)).toContainText("Reserved (simulated): Hotel Miradouro. Nothing was booked or paid");
    await expect(page.getByTestId("pg-log")).toContainText("Reservation pending");
    await expect(page.getByTestId("pg-log")).toContainText("Reservation succeeded");
    await expect(page.getByTestId("pg-inactive")).toContainText("Completed");
    await shot(page, "08-reserved");

    // Pressed again: refused as a duplicate. A conflicting outcome: refused, the outcome stays.
    await frame(page).getByRole("button", { name: "Reserve Hotel Miradouro" }).click();
    await expect(says(page)).toContainText("Refused as a duplicate");
    await page.getByTestId("pg-conflict").click();
    await expect(says(page)).toContainText("The conflicting outcome (failed) was refused");
    await shot(page, "09-duplicate-conflict");

    // Nothing private was recorded: not in the page, the trace, localStorage or IndexedDB.
    await page.getByTestId("pg-technical").locator("summary").first().click();
    await page.getByTestId("pg-trace").locator("summary").click();
    const trace = JSON.parse((await page.getByTestId("pg-trace-json").textContent())!);
    expect(trace).toMatchObject({ schema: "composer.playground-trace/1", scope: "local-synthetic" });
    expect(JSON.stringify(trace)).toContain("[sensitive]");
    expect(await page.content()).not.toContain(PRIVATE);
    const stored = await page.evaluate(async () => {
      const ls = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join("\n");
      const dbs = await indexedDB.databases();
      let idb = "";
      for (const d of dbs) {
        const db = await new Promise<IDBDatabase>((res, rej) => {
          const r = indexedDB.open(d.name!);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        for (const name of Array.from(db.objectStoreNames)) {
          const all = await new Promise<unknown[]>((res) => {
            const q = db.transaction(name).objectStore(name).getAll();
            q.onsuccess = () => res(q.result);
          });
          idb += JSON.stringify(all);
        }
        db.close();
      }
      return ls + idb;
    });
    expect(stored).not.toContain(PRIVATE);
    expect(stored).toContain("commitment.");
  });

  test("scenarios: two options, one refused by a rule, none, and isolated examples that are not transitions", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);

    // One hotel: the review rule refuses it; the search stays and can be used again.
    const searchSurface = await surfaces(page);
    await search(page, { destination: "Sintra" });
    await expect(says(page)).toContainText("a review before a transaction needs at least two options to compare");
    expect(await surfaces(page)).toBe(searchSurface);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await shot(page, "10-governed-refusal");

    // None: the empty state, which offers to search again from the results.
    await search(page, { destination: "Faro" });
    await expect(frame(page)).toHaveAttribute("data-state", "empty");
    await shot(page, "11-empty");
    await frame(page).getByLabel(/destination/i).fill("Porto");
    await frame(page).getByRole("button", { name: /search again/i }).click();
    await expect(frame(page)).toHaveAttribute("data-state", "ready");
    await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(2);

    // Isolated examples: shown on their own, marked, and nothing on them runs; then back to the journey.
    await page.getByTestId("pg-example").selectOption("one");
    await expect(page.getByTestId("pg-log")).toContainText("Not shown");
    await page.getByTestId("pg-example").selectOption("three");
    await expect(page.getByTestId("pg-preview-note")).toBeVisible();
    await frame(page).getByRole("button", { name: /^Choose / }).first().click();
    await expect(says(page)).toContainText("isolated example from the controls, so nothing it sends is run");
    await shot(page, "12-isolated-example");
    await page.getByTestId("pg-example").selectOption("");
    await expect(page.getByTestId("pg-preview-note")).toHaveCount(0);
    await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(2);
  });

  test("without an eligible Hotel search, the task cannot run and nothing else is used; Test in Playground starts on an exact version", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await playground(page);
    await page.getByTestId("pg-start-reserve-hotel").click();
    await expect(says(page)).toContainText("No eligible Hotel search version is available to agents now");
    await expect(page.getByTestId("pg-ended")).toBeVisible();
    await expect(frame(page)).toHaveCount(0);
    await shot(page, "13-no-eligible-version");

    // From the Library's Agents view: Test in Playground on Hotel results v1 starts there, on exactly that version.
    await page.getByTestId("dest-library").click();
    if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-agents").click();
    await page.getByTestId("discovery-test-hotel-results-1").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
    await expect(page.getByTestId("pg-version")).toHaveText("v1 · exact version");
    await expect(page.getByTestId("pg-why")).toContainText("You started the Playground on Hotel results v1");
  });

  test("consequential outcomes: failed then retried with a new key; unknown reconciled; pending kept across a reload and reconciled", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();

    await page.getByTestId("pg-behaviour").selectOption("reservation-fails");
    const before = await surfaces(page);
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(says(page)).toContainText("Trying again is safe: it is a new screen with a new key");
    await expect(frame(page)).toHaveAttribute("data-state", "confirm");
    expect(await surfaces(page)).not.toBe(before);

    await page.getByTestId("pg-behaviour").selectOption("reservation-unknown");
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-open-commitment")).toHaveAttribute("data-status", "unknown");
    await shot(page, "14-unknown");
    await page.getByTestId("pg-reconcile-succeeded").click();
    await expect(page.getByTestId("pg-log")).toContainText("Reconciled by its key: succeeded");

    // Pending, then a reload: kept on this device, re-attached settle-only; a second reservation waits for it.
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await page.getByTestId("pg-behaviour").selectOption("reservation-pending");
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-open-commitment")).toHaveAttribute("data-status", "pending");
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(says(page)).toContainText("Refused as a duplicate");
    await page.reload();
    await ready(page);
    await playground(page);
    await startHotel(page);
    await expect(page.getByTestId("pg-open-commitment")).toContainText("kept from an earlier session on this device");
    await shot(page, "15-pending-after-reload");
    await page.getByTestId("pg-reconcile-succeeded").click();
    await expect(page.getByTestId("pg-open-commitment")).toHaveCount(0);
  });

  test("authorization throughout the session: withdrawn while shown, while a reservation is pending, and from another tab", async ({ browser }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openLibrary(page);
    await correctHotelSearch(page);
    await playground(page);
    await startHotel(page);
    await search(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");

    // Withdrawn while the results are shown: at once, nothing on the screen runs, and nothing replaces it.
    await inspector(page);
    await page.getByTestId("pg-withdraw").click();
    await page.getByTestId("pg-withdraw-confirm-button").click();
    await expect(page.getByTestId("pg-inactive")).toContainText("Not eligible for agents now");
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await expect(page.getByTestId("pg-log")).toContainText("Refused: approval withdrawn");
    await expect(page.getByTestId("pg-now")).toContainText("no other version is used in its place");
    await shot(page, "16-withdrawn-while-shown");

    // Restored in the Library (its checks run again), the session still does not use it: a new session does.
    await page.getByTestId("dest-library").click();
    await compositions(page);
    await page.getByTestId("library-item-hotel-results").click();
    await ready(page);
    await page.getByTestId("refusal-restore").click();
    await page.getByTestId("restore-confirm-button").click();
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });

    // Pending reservation, then withdrawn: nothing new runs, and the commitment is still reconciled.
    await playground(page);
    await page.getByTestId("pg-behaviour").selectOption("reservation-pending");
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "hotel-search");
    await search(page);
    await frame(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await frame(page).getByRole("button", { name: "Reserve Casa do Rio" }).click();
    await expect(page.getByTestId("pg-open-commitment")).toHaveAttribute("data-status", "pending");

    // From another tab, in the Library: this tab's session applies it without anything being pressed.
    const other = await context.newPage();
    await openLibrary(other);
    await compositions(other);
    await other.getByTestId("library-item-hotel-results").click();
    await ready(other);
    await libraryInspector(other);
    await other.getByTestId("withdraw").click();
    await other.getByTestId("withdraw-confirm-button").click();
    await expect(other.getByTestId("approval-withdrawn")).toBeVisible();
    await expect(page.getByTestId("pg-inactive")).toContainText("Not eligible for agents now", { timeout: 10_000 });
    await page.getByTestId("pg-reconcile-succeeded").click();
    await expect(page.getByTestId("pg-log")).toContainText("reconciling an accepted commitment stays allowed");
    await shot(page, "17-reconciled-after-withdrawal");
    await context.close();
  });

  for (const [w, h] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [390, 844],
  ] as const) {
    test(`accessible and contained at ${w} px: axe, keyboard, and no horizontal overflow`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      if (w === 390) {
        // A phone opens the canvas alone; authoring happens in the sheets.
        await page.getByTestId("dest-playground").click();
        await page.getByTestId("pg-start-reserve-hotel").click();
        await expect(says(page)).toContainText("No eligible Hotel search version");
        await page.getByTestId("dest-library").click();
        await page.getByTestId("toggle-library").click();
        await page.getByTestId("view-agents").click();
        await page.getByTestId("discovery-test-hotel-results-1").click();
      } else {
        await page.getByTestId("dest-playground").click();
        await page.getByTestId("pg-start-reserve-hotel").click();
        await page.getByTestId("dest-library").click();
        await compositions(page);
        await page.getByTestId("view-agents").click();
        await page.getByTestId("discovery-test-hotel-results-1").click();
      }
      await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
      // Keyboard: the canvas is reached and used by keyboard alone; focus follows the governed replacement.
      const choose = frame(page).getByRole("button", { name: "Choose Hotel Miradouro" });
      await choose.focus();
      await page.keyboard.press("Enter");
      await expect(frame(page)).toHaveAttribute("data-state", "confirm");
      await expect(page.locator(":focus")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      if (w === 390) await shot(page, "18-phone-canvas");
      // The panels as sheets on a phone, or beside the canvas, are also clean.
      await page.getByTestId("toggle-inspector").click();
      await expect(page.getByTestId("pg-inspector")).toBeVisible();
      const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow2).toBeLessThanOrEqual(0);
      const axe2 = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(axe2.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      if (w === 390) {
        await shot(page, "19-phone-inspector");
        await page.keyboard.press("Escape");
        await page.getByTestId("toggle-library").click();
        await expect(page.getByTestId("pg-conversation")).toBeVisible();
        await shot(page, "20-phone-conversation");
      }
      if (w === 1024) await shot(page, "21-1024");
    });
  }

  test("the six workspace appearances change Composer's chrome, never the rendered composition", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    // The frame's border is Composer's chrome around the canvas; the frame's own canvas properties and everything
    // drawn inside it belong to the rendered design system.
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
      await page.getByTestId("nav-library").click();
      await ready(page);
      if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
      await page.getByTestId("view-agents").click();
      await page.getByTestId("discovery-test-hotel-results-1").click();
      await expect(frame(page)).toHaveAttribute("data-composition", "hotel-results");
      await expect(frame(page).getByRole("button", { name: /^Choose / })).toHaveCount(3);
      const styles = await canvasStyles();
      if (reference === null) reference = styles;
      else expect(styles, base).toBe(reference);
      if (base === "neutral-light") await shot(page, "22-neutral-light");
    }
  });
});
