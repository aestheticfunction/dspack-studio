/**
 * Composition authoring, the first increment (M1 A1 to A4), in the experimental Library: create and discard a
 * draft, edit its details, parameters and examples, run its checks, and approve it on this device. Agent-free:
 * nothing here calls a model, and the Library makes no request.
 *
 * D1.1a: the sample world (decision 223) has no packaged draft. Hotel results opens on v4 (v1, v3 and v4 are
 * approved in the sample) and Hotel search on v2 (v1, which asks for a private value, and v2); a spec makes its
 * draft from the version on screen, as a designer does, and runs its checks before approving it.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { chooseVersion, createDraft, openPublish, openSample, openVersionMenu, showInspector } from "./workspace";

const NS = "composer.experimental.workspace.";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function openLibrary(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!sessionStorage.getItem("onboarding-seeded")) {
      localStorage.setItem("composer.experimental.workspace.onboarding", v);
      sessionStorage.setItem("onboarding-seeded", "1");
    }
  }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)');
const storage = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
/** V4.0 (C3): a draft's checks are its status's `data-checks`; the Inspector's authoring foot is gone. */
const bar = (page: Page) => page.getByTestId("version-status");
/** A draft of Hotel results, made from v4 on screen with its primary action: v5, with the inspector open. */
async function openDraft(page: Page) {
  expect(await createDraft(page)).toBe(5);
  await showInspector(page);
}

async function choose(page: Page, composition: string) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId(`library-item-${composition}`).click();
}

/** The definition hash of the selected version, from Technical details (where a designer never needs to look). */
async function definitionHash(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  const tech = page.getByTestId("technical-details");
  if ((await tech.getAttribute("open")) === null) await tech.locator("summary").click();
  const text = (await tech.textContent()) ?? "";
  await tech.locator("summary").click();
  return /Definition hash([0-9a-f]{12})/.exec(text)?.[1] ?? null;
}

async function runChecks(page: Page, expected: "pass" | "fail") {
  await page.getByTestId("draft-run-checks").click();
  await expect(bar(page)).toHaveAttribute("data-checks", expected);
}

test.describe("A1: create and discard drafts", () => {
  test("Create draft forks v3 from approved v2, opens it for editing, and leaves v2 exactly as it was, across a reload", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await choose(page, "hotel-search");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "2");
    const v2 = await definitionHash(page);
    expect(v2).toMatch(/^[0-9a-f]{12}$/);
    // D1.1a: Create draft is the approved version's one next step, in the quiet tone (W1 note 5).
    const create = page.getByTestId("create-draft");
    await expect(create).toHaveAttribute("data-primary", "true");
    await create.click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await expect(page.getByTestId("authoring-notice")).toContainText("Draft v3 created from v2. v2 stays approved in the sample and unchanged.");
    await expect(page.getByTestId("tab-design")).toHaveText("Details");
    await expect(page.getByTestId("edit-name")).toHaveValue("Hotel search");
    await expect(bar(page)).toHaveAttribute("data-checks", "unchecked");
    // Previewed through the pipeline, labelled as not checked.
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "preview");
    await expect(page.getByTestId("check-pill")).toContainText("Preview · not checked");
    await expect(canvas(page)).toContainText("Find a hotel");
    await chooseVersion(page, 2);
    expect(await definitionHash(page)).toBe(v2);
    await expect(page.getByTestId("create-draft")).toHaveCount(0);
    await openPublish(page);
    await expect(page.getByTestId("open-draft")).toHaveText("Open draft v3");
    await page.reload();
    await ready(page);
    await choose(page, "hotel-search");
    await openVersionMenu(page);
    await expect(page.getByTestId("version-option-3")).toHaveCount(1);
    await chooseVersion(page, 2);
    expect(await definitionHash(page)).toBe(v2);
    const stored = await storage(page);
    expect(JSON.parse(stored[`${NS}drafts`]!).data.drafts.map((d: { id: string; version: number }) => `${d.id}@${d.version}`)).toEqual(["hotel-search@3"]);
  });

  test("an approved version with a draft directs to the draft instead of making another", async ({ page }) => {
    await openLibrary(page);
    await openDraft(page);
    await chooseVersion(page, 4);
    await expect(page.getByTestId("create-draft")).toHaveCount(0);
    // No primary action: the next step is the draft's, one click away in the Publish panel (decision 69).
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await openPublish(page);
    await page.getByTestId("open-draft").click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  });

  test("Discard asks first; discarding a draft leaves the approved versions as they were, and a new draft can be made", async ({ page }) => {
    // D1.1a: the sample world has no packaged draft to withdraw (decision 223); the designer discards their own.
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    const v4 = await definitionHash(page);
    await openDraft(page);
    // V4.0 (C1): Discard is the draft's version action, in its version menu; it asks first in a dialog.
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    const confirm = page.getByTestId("discard-confirm");
    await expect(confirm).toContainText("Discard draft v5?");
    await expect(confirm).toContainText("The approved versions are not affected.");
    await confirm.getByRole("button", { name: "Keep the draft" }).click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    await page.getByTestId("discard-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Draft v5 discarded");
    await openVersionMenu(page);
    await expect(page.getByTestId("version-option-4")).toHaveCount(1);
    await expect(page.getByTestId("version-option-5")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("create-draft")).toBeVisible();
    expect(await definitionHash(page)).toBe(v4);
    await page.reload();
    await ready(page);
    await expect(page.getByTestId("create-draft")).toBeVisible();
    const stored = await storage(page);
    expect(JSON.parse(stored[`${NS}drafts`] ?? '{"data":{"drafts":[]}}').data.drafts).toEqual([]);
    expect(stored[`${NS}versions`]).toBeUndefined();
  });
});

test.describe("A2: edit a draft", () => {
  test("name and summary are edited in place, applied only when valid, and kept across a reload", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await page.getByTestId("edit-name").fill("Hotel choices");
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel choices");
    await page.getByTestId("edit-name").fill("");
    await expect(page.getByText("Not applied:")).toBeVisible();
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel choices");
    await page.getByTestId("edit-name").fill("Hotel choices, compact");
    await expect(page.getByText("Not applied:")).toHaveCount(0);
    await page.getByTestId("edit-summary").fill("Compares the hotels a search found.");
    await expect(bar(page)).toHaveAttribute("data-checks", "unchecked");
    await openPublish(page);
    await expect(page.getByTestId("draft-changes")).toContainText("The name reads “Hotel choices, compact”.");
    await expect(page.getByTestId("draft-changes")).toContainText("The summary is reworded.");
    await page.reload();
    await ready(page);
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel choices, compact");
  });

  test("declared parameters are edited with typed controls; a composition without parameters says so", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await expect(page.getByTestId("no-parameters")).toBeVisible();
    // A3 (the review's S3): a composition with declared data and no parameters says only that it declares no parameters.
    await expect(page.getByTestId("no-parameters")).toHaveText("This composition declares no parameters.");
    await choose(page, "hotel-search");
    await page.getByTestId("create-draft").click();
    await page.getByTestId("param-title-description").fill("The form's heading.");
    await page.getByTestId("param-title-maxLength").fill("40");
    await expect(page.getByTestId("param-title-maxLength")).toHaveValue("40");
    await page.getByTestId("param-title-required").check();
    await openPublish(page);
    await expect(page.getByTestId("draft-changes")).toContainText("The “title” parameter changed.");
  });

  test("examples are added, duplicated, renamed, edited as a form and removed; the canvas previews each change", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("duplicate-two").click();
    await expect(page.getByTestId("scenario-two-hotels-copy")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("edit-example-title").fill("Two hotels in Porto");
    await page.getByTestId("data-destination").fill("Porto");
    await expect(canvas(page)).toContainText("Hotels in Porto");
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "preview");
    await expect(page.getByTestId("scenario-chips")).toContainText("Two hotels in Porto");
    await page.getByTestId("data-hotels-add").click();
    await page.getByTestId("data-hotels-2-name").fill("Casa Ribeira");
    await expect(page.getByTestId("example-issues")).toContainText("Hotels, item 3, id: is empty; it needs some text");
    await page.getByTestId("data-hotels-2-remove").click();
    await expect(page.getByTestId("example-issues")).toHaveCount(0);
    await page.getByTestId("add-example").click();
    await expect(page.getByTestId("scenario-new-example")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("example-issues")).toBeVisible();
    await page.getByTestId("remove-new-example").click();
    await expect(page.getByTestId("scenario-new-example")).toHaveCount(0);
    await page.reload();
    await ready(page);
    await expect(page.getByTestId("scenario-two-hotels-copy")).toHaveText("Two hotels in Porto");
  });

  test("invalid data is said in plain words before the checks; the last valid preview is kept, labelled", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("example-two").click();
    await page.getByTestId("data-nights").fill("0");
    await expect(page.getByTestId("example-issues")).toContainText("Nights: must be at least 1");
    const refusal = page.getByTestId("refusal");
    await expect(refusal).toContainText("Not shown: this data does not fit the composition");
    await expect(page.getByTestId("refusal-data")).toContainText("Nights: must be at least 1");
    await expect(page.getByTestId("kept-instance").locator("summary")).toHaveText("Last valid preview · not interactive");
    await page.getByTestId("data-nights").fill("3");
    await expect(canvas(page)).toContainText("Hotels in Lisbon");
  });

  test("an expected refusal names a rule from the contract, and the checks hold the example to it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("example-two").click();
    await page.getByTestId("data-hotels-1-remove").click();
    await expect(page.getByTestId("refusal")).toContainText("A comparison needs at least two options to choose from.");
    await page.getByTestId("expect-refused").check();
    await expect(page.getByTestId("expect-rule")).toHaveValue("rule.review-offers-alternatives");
    await expect(page.getByTestId("expect-rule").locator("option:checked")).toContainText("A comparison needs at least two options");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-expected", "true");
    await runChecks(page, "pass");
    await page.getByTestId("tab-checks").click();
    await expect(page.getByTestId("check-row-two")).toContainText("Refused by a rule");
    await expect(page.getByTestId("check-row-two")).toContainText("✓ As expected");
  });
});

test.describe("A3 and A4: checks and approval", () => {
  test("an unexpected failure says which example and what to do; an edit makes a passing check stale", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await runChecks(page, "pass");
    await expect(page.getByTestId("draft-approve")).toBeVisible();
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("example-two").click();
    await page.getByTestId("data-hotels-1-remove").click();
    // The pass no longer applies: an edit drops it, so approval is no longer offered, and the status sentence and the
    // Publish panel say so (decision 27).
    await expect(bar(page)).toHaveAttribute("data-checks", "unchecked");
    await expect(page.getByTestId("draft-approve")).toHaveCount(0);
    await expect(page.getByTestId("version-status")).toHaveText("Draft · not checked");
    await page.getByTestId("tab-publish").click();
    await expect(page.getByTestId("draft-check-state")).toHaveText("It is not checked as it is now. Run the checks before it can be approved.");
    await runChecks(page, "fail");
    await expect(bar(page)).toHaveText("Draft · 1 example fails");
    await page.getByTestId("tab-checks").click();
    await expect(page.getByTestId("check-status")).toHaveAttribute("data-check", "fail");
    await expect(page.getByTestId("check-why-two")).toContainText("A design rule refuses it: A comparison needs at least two options to choose from.");
    await expect(page.getByTestId("tab-checks")).toContainText("fails");
    await page.getByTestId("edit-example-two").click();
    await expect(page.getByTestId("tabpanel-examples")).toBeVisible();
    await expect(page.getByTestId("example-editor")).toContainText("Edit “Two hotels”");
  });

  test("approval needs a passing check of this exact draft, says what it means first, and records exactly that version", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    const v4 = await definitionHash(page);
    await openDraft(page);
    await expect(page.getByTestId("draft-approve")).toHaveCount(0);
    await runChecks(page, "pass");
    await page.getByTestId("draft-approve").click();
    // D1.1a (item 9, W3): the dialog names the A2UI version and where the approval is kept.
    const confirm = page.getByTestId("approve-confirm");
    await expect(confirm.getByRole("heading")).toHaveText("Approve v5 on this device for A2UI 0.9.1?");
    await expect(confirm).toContainText("v5 becomes final: it can’t change. A further change needs a new draft.");
    await expect(confirm).toContainText("v4 and every other approved version stay available.");
    await expect(confirm).toContainText("Recorded on this device only, for A2UI 0.9.1.");
    await expect(confirm).toContainText("Nothing is published, and no agent outside this page gets anything.");
    await expect(page.getByTestId("approve-confirm-button")).toHaveText("Approve for A2UI 0.9.1 on this device");
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Approved on this device for A2UI 0.9.1: v5 can’t change now, and v4 stays available. Nothing is published.");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    await expect(page.getByTestId("version-status")).toHaveText("Approved on this device for A2UI 0.9.1");
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
    await openPublish(page);
    await expect(page.getByTestId("versions").locator("li").first()).toHaveText("v5 Approved on this device for A2UI 0.9.1 (shown)");
    const v5 = await definitionHash(page);
    expect(v5).not.toBe(v4);
    await page.reload();
    await ready(page);
    await chooseVersion(page, 5);
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
    expect(await definitionHash(page)).toBe(v5);
    await chooseVersion(page, 4);
    expect(await definitionHash(page)).toBe(v4);
    await expect(canvas(page)).toContainText("Compare and choose one.");
    // Both stay approved; the next draft is v6, and the picker carries each version's standing.
    await chooseVersion(page, 5);
    expect(await createDraft(page)).toBe(6);
    await openVersionMenu(page);
    const menu = page.getByTestId("version-menu");
    await expect(menu.locator(".cl-vmenu__v")).toHaveText(["v6", "v5", "v4", "v3", "v1"]);
    await expect(menu.locator(".cl-vmenu__standing")).toHaveText(["Draft", "Approved on this device", "Approved in the sample", "Approved in the sample", "Approved in the sample"]);
    await page.keyboard.press("Escape");
    const stored = JSON.parse((await storage(page))[`${NS}versions`]!).data;
    expect(stored.approved.map((c: { id: string; version: number; status: string }) => `${c.id}@${c.version}:${c.status}`)).toEqual(["hotel-results@5:approved"]);
  });

  test("when the approval cannot be stored, nothing is approved and the draft stays a draft", async ({ page }) => {
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === "composer.experimental.workspace.versions") throw new DOMException("quota", "QuotaExceededError");
        return set.call(this, key, value);
      };
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await openDraft(page);
    await runChecks(page, "pass");
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Not approved: nothing was approved");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await page.reload();
    await ready(page);
    await chooseVersion(page, 5);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    expect((await storage(page))[`${NS}versions`]).toBeUndefined();
  });

  test("a sensitive value typed into a draft's preview is never shown or stored", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await choose(page, "hotel-search");
    // D1.1a: v1 is the version that asks for the private member number; v2 leaves it out.
    await chooseVersion(page, 1);
    expect(await createDraft(page)).toBe(3);
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "preview");
    await canvas(page).locator('[data-a2ui-id="destination"] input').fill("Lisbon");
    await canvas(page).locator('[data-a2ui-id="member_number"] input').fill("SYN-LOYAL-7781");
    await canvas(page).getByRole("button", { name: "Search hotels" }).click();
    await expect(page.getByTestId("action-note")).toContainText("member number (private: not shown, never kept)");
    await expect(page.getByTestId("action-note")).not.toContainText("SYN-LOYAL-7781");
    expect(JSON.stringify(await storage(page))).not.toContain("SYN-LOYAL-7781");
  });
});

test.describe("the authoring walkthrough, keyboard, layout and accessibility", () => {
  test("walkthrough: create a draft, break an example, find the failure, fix it, check, approve, reload", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await choose(page, "hotel-search");
    // D1.1a: from v1, which asks for the private member number, so the walkthrough meets the masking rule too.
    await chooseVersion(page, 1);
    expect(await createDraft(page)).toBe(3);
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("example-invalid").click();
    await page.getByTestId("data-errors-0").fill("");
    await expect(page.getByTestId("example-issues")).toContainText("Errors, item 1: is empty; it needs some text");
    await runChecks(page, "fail");
    await page.getByTestId("tab-checks").click();
    await expect(page.getByTestId("check-why-invalid")).toContainText("Its data does not fit: Errors, item 1: is empty");
    await page.getByTestId("edit-example-invalid").click();
    await page.getByTestId("data-errors-0").fill("Choose a check-out date after check-in.");
    await runChecks(page, "pass");
    // The loyalty number is private; a version that takes it is approved only once its field is masked. V4.0 (C3): what
    // is left before approval, with its fix, is where the status opens (it was in the Inspector's foot).
    await openPublish(page);
    await expect(page.getByTestId("approval-blocked")).toContainText("Member number is private");
    await page.getByTestId("mask-fix").click();
    await expect(page.getByTestId("approval-blocked")).toHaveCount(0);
    await runChecks(page, "pass");
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
    await expect(page.getByTestId("version-status")).toHaveText("Approved on this device for A2UI 0.9.1");
    await page.reload();
    await ready(page);
    await choose(page, "hotel-search");
    await chooseVersion(page, 3);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await page.getByTestId("scenario-invalid").click();
    await expect(canvas(page)).toContainText("Choose a check-out date after check-in.");
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
  });

  test("keyboard only: the draft's tabs move with arrows, and Run checks and Approve work from the keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await page.getByTestId("create-draft").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    // The one version picker moves between versions from the keyboard: v4 sits below the draft, newest first.
    // V3.5: the picker is a menu button. Down opens it on the version shown; Down or Up moves; Enter chooses and
    // returns focus to the button (the native select took one Down, then one Up, for the same two changes).
    await page.getByTestId("version-select").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-5")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-4")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
    await expect(page.getByTestId("version-select")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-4")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByTestId("version-option-5")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") {
      await page.getByTestId("toggle-inspector").focus();
      await page.keyboard.press("Enter");
    }
    await page.getByTestId("tab-design").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-examples")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-checks")).toHaveAttribute("aria-selected", "true");
    // D1.1a: the Publish panel follows Checks, and the arrows wrap from it to the first tab.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-publish")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-design")).toBeFocused();
    await page.getByTestId("draft-run-checks").focus();
    await page.keyboard.press("Enter");
    await expect(bar(page)).toHaveAttribute("data-checks", "pass");
    await page.getByTestId("draft-approve").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByTestId("approve-confirm-button")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  });

  test("on a phone the inspector sheet holds the editors and the authoring actions, without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page);
    await openDraft(page);
    await expect(page.getByRole("dialog", { name: "Inspector" })).toBeVisible();
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("example-two").click();
    await page.getByTestId("data-destination").fill("Porto");
    await expect(bar(page)).toHaveAttribute("data-checks", "unchecked");
    // V4.0 (C3): the toolbar is behind the modal sheet, so the sheet carries its one next step.
    const run = page.getByTestId("sheet-primary");
    await expect(run).toHaveAttribute("data-primary-id", "draft-run-checks");
    await expect(run).toBeInViewport();
    expect((await run.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await run.click();
    await expect(bar(page)).toHaveAttribute("data-checks", "pass");
  });

  for (const [w, h] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`axe finds no WCAG 2.2 A or AA violation while authoring at ${w} px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      await openDraft(page);
      const scan = async (label: string) => {
        const results = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(TAGS).analyze();
        expect(results.violations.map((v) => `${label} ${v.id}: ${v.nodes.length} (${v.help})`)).toEqual([]);
      };
      await scan("details");
      await page.getByTestId("tab-examples").click();
      await page.getByTestId("example-two").click();
      await page.getByTestId("data-hotels-1-remove").click();
      await scan("examples with an issue");
      // On a phone the toolbar is behind the modal sheet, which carries its one next step (V4.0, C3).
      await page.getByTestId(w === 390 ? "sheet-primary" : "draft-run-checks").click();
      await expect(bar(page)).toHaveAttribute("data-checks", "fail");
      await page.getByTestId("tab-checks").click();
      await scan("failing checks");
      await page.getByTestId("data-hotels-add").count();
      if (w === 390) await page.keyboard.press("Escape");
      await openVersionMenu(page);
      await page.getByTestId("version-discard").click();
      await scan("discard confirmation");
    });
  }
});
