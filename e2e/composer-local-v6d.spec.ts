/**
 * V6d against the local demonstration runner (docs/repositioning/d1-publication/v6/V6.0.md, section 7): the connected
 * Publish tab takes the same grammar as the Inspector's other sections, facts first as labelled lines, then actions.
 * Every fact, confirmation and word established by D1.1b and D1.2 stays; only arrangement and spacing change.
 *
 * The local-only artifact, connected to the local test authority on loopback, with synthetic people, groups and keys
 * seeded fresh before every test. Nothing here reaches a deployed authority, a model or any other host.
 */
import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext, Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { chooseVersion, openSample } from "./workspace";

const HARNESS = "http://127.0.0.1:4518";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function harness(request: APIRequestContext, path: string) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: {} });
  expect(r.status(), `harness ${path}`).toBe(200);
}

const status = (page: Page) => page.getByTestId("version-status");

/** Every connected answer is in, and nothing is being sent. */
async function settle(page: Page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60_000 });
}

/** Hotel results v4: stored on the authority, approved for A2UI 0.9.1 only, and published to concierge-test. */
async function openV4(page: Page) {
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto("/");
  await openSample(page);
  await expect(status(page)).toBeVisible();
  await settle(page);
  const lib = page.getByTestId("composition-library");
  const item = page.getByTestId("library-item-hotel-results");
  if ((await lib.getAttribute("data-library")) !== "open" || !(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await settle(page);
  await chooseVersion(page, 4);
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
  await settle(page);
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await status(page).click();
  await expect(page.getByTestId("connected-panel")).toBeVisible();
}

/**
 * The Approved for facts as labelled lines: each A2UI version's label and words share one row, the rows are stacked, and
 * the words of every row have the same width (found in V6d's own screens: the two lines sat side by side, the second
 * squeezed to a few characters a line). Returns what differs from that, empty when it holds.
 */
const unlined = (facts: Locator) =>
  facts.evaluate((dl) => {
    const rows = [...dl.querySelectorAll(":scope > div")].map((d) => {
      const t = d.querySelector("dt")!.getBoundingClientRect();
      const v = d.querySelector("dd")!.getBoundingClientRect();
      return { line: d.getAttribute("data-a2ui"), t, v };
    });
    const wrong: string[] = [];
    if (rows.length !== 2) wrong.push(`${rows.length} lines`);
    for (const r of rows) {
      if (Math.abs(r.t.top - r.v.top) > 2) wrong.push(`${r.line}: words not beside the label`);
      if (r.v.left < r.t.right) wrong.push(`${r.line}: words not after the label`);
    }
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].t.top < Math.max(rows[i - 1].t.bottom, rows[i - 1].v.bottom) - 0.5) wrong.push(`${rows[i].line}: beside ${rows[i - 1].line}, not below it`);
      if (Math.abs(rows[i].v.width - rows[0].v.width) > 1) wrong.push(`${rows[i].line}: words ${Math.round(rows[i].v.width)} px wide, ${rows[0].line}'s ${Math.round(rows[0].v.width)} px`);
    }
    return wrong;
  });

/** Whether `later` comes after `earlier` in reading order. */
const follows = async (earlier: Locator, later: Locator) => {
  const other = await later.elementHandle();
  return earlier.evaluate((el, o) => !!(el.compareDocumentPosition(o as Node) & Node.DOCUMENT_POSITION_FOLLOWING), other);
};

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("V6d: Approved for is its facts, as labelled lines, then its actions; every word and step stays", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openV4(page);

  // The sections, in their order and with their words.
  const panel = page.getByTestId("connected-panel");
  await expect(panel.locator(":scope .cl-section > h3")).toHaveText(["This version", "Approved for", "Published to", "Confirmation step", "What agents get"]);

  const section = page.getByTestId("connected-approved-for");
  const facts = page.getByTestId("authority-approval-by-version");
  await expect(facts.locator('[data-a2ui="0.9.1"]')).toHaveAttribute("data-approval", "approved");
  await expect(facts.locator('[data-a2ui="1.0"]')).toHaveAttribute("data-approval", "none");
  await expect(facts.locator('[data-a2ui="0.9.1"] dd')).toContainText("Approved on the authority");
  await expect(facts.locator('[data-a2ui="1.0"] dd')).toContainText("Not approved");
  await expect(facts.getByTestId("authority-checks-1.0")).toContainText("the authority’s checks");
  // Facts only: nothing among the labelled lines is a control.
  await expect(facts.locator("button, a[href], input, select, textarea, summary")).toHaveCount(0);
  expect(await unlined(facts), "labelled lines").toEqual([]);

  // Then the actions, with the same words and steps.
  const approve = section.getByTestId("authority-approve-1.0");
  await expect(approve).toHaveText("Approve for A2UI 1.0…");
  await expect(section.getByTestId("authority-withdraw")).toHaveText("Withdraw approval…");
  expect(await follows(facts, approve), "Approve follows the facts").toBe(true);
  expect(await follows(facts, section.getByTestId("authority-withdraw")), "Withdraw follows the facts").toBe(true);
  await expect(section).toContainText("Each A2UI version is approved separately. An approval on this device is not shown while connected: it is not the authority’s.");

  // The approve step still opens its confirmation on Cancel, and closes back to its opener.
  await approve.click();
  await expect(page.getByTestId("connected-dialog")).toBeVisible();
  await expect(page.getByTestId("connected-cancel")).toBeFocused();
  await expect(page.getByTestId("connected-dialog")).toContainText("Approve v4 for A2UI 1.0 on the authority?");
  await page.getByTestId("connected-cancel").click();
  await expect(page.getByTestId("connected-dialog")).toBeHidden();
  await expect(approve).toBeFocused();

  // Published to: each record is a labelled line that keeps its own Stop publishing…; then Publish.
  const published = page.getByTestId("connected-published-to");
  const records = page.getByTestId("publication-records");
  const live = records.locator('[data-group="concierge-test"][data-a2ui="0.9.1"]');
  await expect(live).toHaveAttribute("data-record", "live");
  await expect(live).toContainText("Record Published to concierge-test for A2UI 0.9.1");
  await expect(live.getByTestId("stop-concierge-test-0.9.1")).toHaveText("Stop publishing…");
  await expect(records.locator('[data-group="concierge-staging"][data-a2ui="0.9.1"]')).toContainText("Record Not published to concierge-staging for A2UI 0.9.1");
  const publish = published.getByTestId("authority-publish");
  await expect(publish).toHaveText("Publish to an agent group for A2UI 0.9.1…");
  expect(await follows(records, publish), "Publish follows the records").toBe(true);
  await expect(published).toContainText("A record says what is published, not what an agent is offered.");
});

for (const width of [1440, 390]) {
  test(`V6d: the Publish tab at ${width} px passes axe, scrolls no sideways, and its actions are 44 px on a phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openV4(page);
    const r = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="connected-panel"]').analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const panel = page.getByTestId("connected-panel");
    const over = await panel.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    expect(await unlined(page.getByTestId("authority-approval-by-version")), "labelled lines").toEqual([]);
    if (width === 390) {
      const small = await page.getByTestId("connected-approved-for").locator("button:visible").evaluateAll((els) =>
        els.map((b) => ({ t: (b.textContent ?? "").trim(), r: b.getBoundingClientRect() })).filter((x) => x.r.height < 44 || x.r.width < 44).map((x) => `${x.t} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`),
      );
      expect(small).toEqual([]);
    }
  });
}
