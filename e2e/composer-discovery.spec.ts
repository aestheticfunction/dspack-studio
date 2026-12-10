/**
 * Local agent-facing discovery (experimental, local and synthetic): the eight demonstrations.
 * 1. Hotel results is eligible and discoverable.
 * 2. Hotel search v1 is excluded: it needs a safety update. The sample's corrected v2 is eligible (D1.1a).
 * 3. A person's own corrected Hotel search version becomes discoverable once approved.
 * 4. An unresolved promoted composition is excluded.
 * 5. Resolved and approved, it becomes discoverable.
 * 6. Withdrawing approval removes the exact version from discovery.
 * 7. A reference obtained before the withdrawal is refused.
 * 8. Restoring needs current authorization and passing checks; then it is discoverable again.
 *
 * DISCOVERY_SHOTS=1 writes the screenshots to docs/repositioning/m1/discovery/.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import type { Page } from "@playwright/test";
import { chooseVersion, createDraft, openFromBlock, openSample } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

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
const shot = async (page: Page, name: string) => {
  if (process.env.DISCOVERY_SHOTS) await page.screenshot({ path: `docs/repositioning/m1/discovery/${name}.png` });
};
async function leftPanel(page: Page) {
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
}
/** D1.1a, item 7: the Agents segment replaces the Compositions panel's Agents tab. */
async function agents(page: Page) {
  await page.getByTestId("seg-agents").click();
  await expect(page.getByTestId("discovery")).toBeVisible();
}
async function compositions(page: Page) {
  if ((await page.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await page.getByTestId("seg-compositions").click();
  await leftPanel(page);
  await page.getByTestId("view-compositions").click();
}
async function choose(page: Page, id: string) {
  await compositions(page);
  await page.getByTestId(`library-item-${id}`).click();
  await ready(page);
}
async function inspector(page: Page, tab = "design") {
  if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId(`tab-${tab}`).click();
}
async function structure(page: Page) {
  await leftPanel(page);
  await page.getByTestId("view-structure").click();
  await expect(page.getByTestId("structure-tree")).toBeVisible();
}
async function add(page: Page, position: string, component: string, label: string) {
  await page.getByTestId("tt-add").click();
  await page.getByTestId(`tt-pos-${position}`).check();
  await page.getByTestId(`tt-component-${component}`).check();
  await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
}
const row = (page: Page, id: string) => page.getByTestId(`promotion-row-${id}`);
async function checkAndApprove(page: Page) {
  await inspector(page);
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 20_000 });
  await page.getByTestId("draft-approve").click();
  await page.getByTestId("approve-confirm-button").click();
}
const machine = async (page: Page) => {
  await page.getByTestId("discovery-machine").locator("summary").click();
  const json = JSON.parse((await page.getByTestId("discovery-json").textContent())!);
  await page.getByTestId("discovery-machine").locator("summary").click();
  return json;
};

test.describe("local agent-facing discovery", () => {
  test("the eight demonstrations, on the Library's own compositions", async ({ page, a2uiVersion }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);

    // 1. Hotel results v1 is eligible and discoverable; a local agent resolves its exact reference.
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toContainText(`${a2uiVersion === "0.9.1" ? "Approved in the sample" : "Approved on this device"} · not published`);
    const first = await machine(page);
    expect(first).toMatchObject({ schema: "composer.local-discovery/1", scope: "local-synthetic", published: false });
    // The historical Hotel results v1 keeps its exact definition (D1.1a: the sample world adds versions, never edits one).
    const v1 = first.eligible.find((e: any) => e.reference.composition === "hotel-results" && e.reference.version === 1);
    expect(v1.reference).toEqual({ composition: "hotel-results", version: 1, definitionSha256: "232a1fe4fced886cf199eef6fca846cde693cda5071be0b8737e39dfbe0ed913" });
    // V6d: Resolve as a local agent is in the card's More menu.
    await page.getByTestId("agents-more-hotel-results-1").click();
    await page.getByTestId("discovery-resolve-hotel-results-1").click();
    await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
    await expect(page.getByTestId("discovery-resolution")).toContainText("through the governed pipeline");
    await shot(page, "01-discoverable");

    // 2. Hotel search v1 is excluded: it needs a safety update. Its history stays as it is. The sample's corrected v2,
    //    which leaves the member number out, is eligible.
    await expect(page.getByTestId("discovery-excluded-hotel-search-1")).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
    await expect(page.getByTestId("discovery-eligible-hotel-search-2")).toBeVisible();
    await page.getByTestId("discovery-excluded-hotel-search-1").scrollIntoViewIfNeeded();
    await shot(page, "02-excluded-safety");

    // 3. A person's own correction of Hotel search v1: a draft, its private field masked, checked and approved. It
    //    becomes discoverable by simulated agents on this device (decision 53), and the Publish panel says that an
    //    authority never offers a screen that asks for a private value (R22).
    await choose(page, "hotel-search");
    await chooseVersion(page, 1);
    expect(await createDraft(page)).toBe(3);
    await inspector(page);
    // V4.0 (C3): what is left before approval, with its fix, is where the status opens (it was in the Inspector's foot).
    await page.getByTestId("version-status").click();
    await page.getByTestId("mask-fix").click();
    await checkAndApprove(page);
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await inspector(page, "publish");
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true");
    await expect(page.getByTestId("agent-eligibility-private")).toHaveText("It asks for a private value. Simulated agents on this device may use it here; an authority never offers agents a screen that asks for one.");
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-hotel-search-3")).toBeVisible();
    await expect(page.getByTestId("discovery-eligible-hotel-search-2")).toBeVisible();
    await expect(page.getByTestId("discovery-excluded-hotel-search-1")).toBeVisible();
    await shot(page, "03-corrected-discoverable");

    // 4. An unresolved promoted composition is excluded, with what is unresolved.
    await openFromBlock(page); // V4: the Sample's blocks are New composition's
    await page.getByTestId("promote-auth-form").click();
    await page.getByTestId("promote-confirm-button").click();
    await expect(page.getByTestId("promotion-details")).toBeVisible();
    await agents(page);
    const unresolved = page.getByTestId("discovery-excluded-auth-form-1");
    await expect(unresolved).toContainText("Only an approved version can be used by agents; this is a draft.");
    await expect(unresolved).not.toContainText("withdrawn");
    await expect(unresolved.locator('[data-kind="promotion"]').first()).toBeVisible();
    await unresolved.scrollIntoViewIfNeeded();
    await shot(page, "04-promotion-excluded");

    // 5. Resolved as in the promotion walkthrough, checked and approved: discoverable.
    await compositions(page);
    await page.getByTestId("library-item-auth-form").click();
    await ready(page);
    await inspector(page);
    await row(page, "auth_submit").getByTestId("promotion-map-auth_submit").click();
    await row(page, "auth_forgot").getByTestId("promotion-remove-auth_forgot").click();
    await expect(row(page, "auth_forgot")).toHaveCount(0);
    await row(page, "repeat-providers").getByTestId("promotion-remove-repeat-providers").click();
    await expect(row(page, "repeat-providers")).toHaveCount(0);
    await structure(page);
    await inspector(page);
    await page.getByTestId("structure-#auth-submit").click();
    await add(page, "before", "text-input", "Email address");
    await page.getByTestId("structure-#auth-submit").click();
    await add(page, "before", "text-input", "Password");
    await page.getByTestId("input-sensitive").check();
    await inspector(page);
    await page.getByTestId("draft-resolve").or(page.getByTestId("promotion-review")).first().click();
    await row(page, "input-fields").getByTestId("promotion-remove-input-fields").click();
    await expect(page.getByTestId("promotion-summary")).toContainText("Everything from the block is resolved");
    await checkAndApprove(page);
    await expect(page.getByTestId("promotion-summary")).toContainText("resolved before this version was approved");
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-auth-form-1")).toBeVisible();
    const withAuth = await machine(page);
    const auth = withAuth.eligible.find((e: any) => e.reference.composition === "auth-form");
    expect(auth.inputs.find((i: any) => i.name === "password")).toEqual({ name: "password", kind: "text", required: false, private: true });
    await page.getByTestId("discovery-eligible-auth-form-1").scrollIntoViewIfNeeded();
    await shot(page, "05-promotion-discoverable");

    // 6. Withdrawing Hotel results v1 removes exactly that version from discovery.
    await choose(page, "hotel-results");
    await chooseVersion(page, 1);
    await ready(page);
    await inspector(page, "publish");
    await page.getByTestId("withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toHaveCount(0);
    await expect(page.getByTestId("discovery-excluded-hotel-results-1")).toContainText("Its approval is withdrawn on this device.");
    await expect(page.getByTestId("discovery-eligible-hotel-search-2")).toBeVisible();
    await shot(page, "06-withdrawn-removed");

    // 7. The reference obtained in step 1 is refused now.
    await page.getByTestId("discovery-resolve-again").click();
    await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "false");
    await expect(page.getByTestId("discovery-resolution")).toContainText("Refused: Hotel results v1 is not eligible for agents now");
    await expect(page.getByTestId("discovery-resolution")).toContainText("Its approval is withdrawn on this device.");
    await page.getByTestId("discovery-resolution").scrollIntoViewIfNeeded();
    await shot(page, "07-reference-refused");

    // 8. Restoring runs the checks now, under current authorization; then the same reference resolves again.
    await compositions(page);
    await page.getByTestId("refusal-restore").click();
    await expect(page.getByTestId("restore-confirm")).toContainText("Its checks run again now");
    await page.getByTestId("restore-confirm-button").click();
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
    await agents(page);
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
    await page.getByTestId("discovery-resolve-again").click();
    await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
    await shot(page, "08-restored");
  });

  test("a withdrawal in another tab applies to discovery here at the next request, without relying on what this tab showed", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const a = await context.newPage();
    const b = await context.newPage();
    await openLibrary(a);
    await openLibrary(b);
    await agents(b);
    await expect(b.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
    await chooseVersion(a, 1);
    await ready(a);
    await inspector(a, "publish");
    await a.getByTestId("withdraw").click();
    await a.getByTestId("withdraw-confirm-button").click();
    await expect(a.getByTestId("approval-withdrawn")).toBeVisible();
    await b.getByTestId("discovery-refresh").click();
    await expect(b.getByTestId("discovery-eligible-hotel-results-1")).toHaveCount(0);
    await expect(b.getByTestId("discovery-excluded-hotel-results-1")).toContainText("withdrawn");
    await context.close();
  });

  for (const width of [1440, 390]) {
    test(`the Agents view passes axe at ${width} px and is keyboard-reachable`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openLibrary(page);
      await agents(page);
      // V6d: by keyboard, through the card's More menu: Enter opens it, End reaches Resolve as a local agent.
      await page.getByTestId("agents-more-hotel-results-1").focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("End");
      await expect(page.getByTestId("discovery-resolve-hotel-results-1")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
      await page.getByTestId("discovery-machine").locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("discovery-json")).toBeVisible();
      // V6d: on a phone the window scrolls and its sticky application bar stays on top (V1.11). Focusing the details at
      // the page's foot can leave a card's control part-way beneath the bar, which axe's target-size rule reports for
      // whatever happens to be there; with V6d's taller cards, the A2UI 1.0 run left one there. The view is scanned from
      // its top. That every Agents control reached by keyboard is clear of the bar is asserted in composer-v6d.spec.ts.
      await page.evaluate(() => window.scrollTo(0, 0));
      const r = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
      // The Agents segment fits its width: nothing scrolls sideways.
      const overflow = await page.evaluate(() => {
        const view = document.querySelector('[data-testid="agents-view"]')!;
        return view.scrollWidth - view.clientWidth;
      });
      expect(overflow).toBe(0);
    });
  }
});
