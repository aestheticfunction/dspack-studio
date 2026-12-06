/**
 * The Composition Library in the experimental artifact: the canvas-first workspace, refined designer-first
 * (D0, docs/repositioning/DESIGNER-FIRST-PROPOSAL.md). Agent-free: nothing here calls a model, and the Library
 * makes no request.
 *
 * Covers: real governed instances on Composer's canvas; version coexistence (approved v1 and the newer draft);
 * examples and states; refusals, expected and unexpected; a needs-a-new-check state from a rule try-out; actions
 * previewed and never run, with sensitive values in their recordable form only; the experimental storage
 * namespace (isolation, persistence, recovery); the review corrections R1 to R4; and D0: the first-run guide,
 * plain language with technical details closed, the Design and Checks tabs, the layout targets, the fixed
 * frame, the phone sheet, keyboard use, and axe at both widths.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import type { Page } from "@playwright/test";
import { chooseVersion, createDraft, openPublish, openSample } from "./workspace";

const NS = "composer.experimental.workspace.";
const SECRET = "SYN-LOYAL-7781";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function openLibrary(page: Page, options: { guide?: boolean } = {}) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  // Seeded once per tab, so a test can clear it and reload to see a first run.
  if (options.guide === false)
    await page.addInitScript((v) => {
      if (!sessionStorage.getItem("onboarding-seeded")) {
        localStorage.setItem("composer.experimental.workspace.onboarding", v);
        sessionStorage.setItem("onboarding-seeded", "1");
      }
    }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)');
const pill = (page: Page) => page.getByTestId("check-pill");
const storage = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
const example = (page: Page, id: string) => page.getByTestId(`scenario-${id}`).click();
async function openChecks(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("tab-checks").click();
}
/**
 * Where the composition starts: the top of its white canvas frame (the reference used before and after D0.1). The
 * frame is waited for, not assumed: the checks can report before the canvas mounts it, and under load the gap shows.
 */
const compositionTop = async (page: Page) => {
  await page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').first().waitFor({ state: "visible" });
  return page.evaluate(() => Math.round(document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!.getBoundingClientRect().top));
};
/**
 * A sample version's status sentence in the A2UI version under test: at 0.9.1 the sample's own approval; at 1.0 the
 * person's approval the fixture records on this device (a2ui-version.ts), never the sample's.
 */
const approvedStanding = (v: string) => (v === "0.9.1" ? "Approved in the sample" : `Approved on this device for A2UI ${v}`);
/** Where a sample version's approval for the A2UI version under test was given (AC10). */
const approvedWhere = (v: string) => (v === "0.9.1" ? "in the sample" : "on this device");
/** The sample's approvals, as the Publish panel lists them: each A2UI version under where it was given. */
const approvalsListed = (v: string) => (v === "0.9.1" ? "Approved in the sample for A2UI 0.9.1" : `Approved in the sample for A2UI 0.9.1 · on this device for A2UI ${v}`);

test.describe("the Composition Library", () => {
  test("opens from the primary nav and shows a governed instance on Composer's own canvas", async ({ page }) => {
    await openLibrary(page);
    await expect(page.getByTestId("library-item-hotel-results")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("library-item-hotel-search")).toBeVisible();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(pill(page)).toContainText("Passes the design rules");
    await expect(canvas(page).locator("[data-a2ui-surface]")).toHaveCount(1);
    await expect(canvas(page).locator('[data-a2ui-component="SelectableCard"]')).toHaveCount(3);
    await expect(canvas(page)).toContainText("Hotels in Lisbon");
    // The Library's scope sits in the one app header row (D1.1a, item 5): one label, and it does not pretend the
    // Library belongs to a project. Superseded: the "Coming next" note (its content is the Publish panel's now) and
    // the Library, Playground and Corpus destinations (now the segments; Corpus is reference material, item 8).
    // V1: the header is the one application bar; the label is the Sample's chip, the segments its destinations.
    const header = page.locator("header.af-top");
    const scope = header.getByTestId("library-scope");
    await expect(header.getByTestId("scope-label")).toHaveText("Astryx sample · This device only");
    await expect(header.locator(".cl-head__pop")).toHaveCount(0);
    // The only controls there are the segments; nothing is a control for an unavailable capability.
    await expect(scope.locator("button, a")).toHaveText(["Compositions", "Playground", "Agents"]);
    // Nor anywhere else on the bar: the mark and Projects, the segments, and Settings.
    await expect(header.locator("button, a")).toHaveText([/Composer/, "Projects", "Compositions", "Playground", "Agents", /Settings/]);
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("navigation", { name: "Workspace" })).toHaveCount(0);
  });

  test("an approved version and its newer draft coexist; the approved one is unchanged", async ({ page, a2uiVersion }) => {
    // D1.1a (decision 223): the sample world opens on Hotel results v4, and the packaged v2 draft is not loaded;
    // the designer makes a draft from the version on screen.
    await openLibrary(page);
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
    expect(await createDraft(page)).toBe(5);
    await page.getByTestId("edit-name").fill("Hotel choices");
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel choices");
    await openPublish(page);
    await expect(page.getByTestId("publish-this-version")).toContainText(`v5 is a draft on this device, newer than v4. Passing checks does not approve it. v4 stays approved ${approvedWhere(a2uiVersion)} and unchanged.`);
    await expect(page.getByTestId("draft-changes")).toContainText("The name reads “Hotel choices”.");
    await chooseVersion(page, 4);
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results");
    await expect(canvas(page)).toContainText("Compare and choose one.");
    await expect(page.getByTestId("draft-note")).toHaveCount(0);
    await expect(page.getByTestId("version-status")).toHaveText(approvedStanding(a2uiVersion));
  });

  test("examples are named for people; an expected refusal is calm and plain, the last valid instance is kept closed", async ({ page }) => {
    await openLibrary(page);
    await expect(page.getByTestId("scenario-chips").getByRole("button")).toHaveText(["Three hotels", "Two hotels", "One hotel · should be refused", "No hotels found", "Confirm a reservation"]);
    await expect(page.getByTestId("scenario-three")).toHaveAttribute("aria-pressed", "true");
    await example(page, "one");
    const refusal = page.getByTestId("refusal");
    await expect(refusal).toHaveAttribute("data-stage", "lint");
    await expect(refusal).toHaveAttribute("data-expected", "true");
    await expect(pill(page)).toHaveAttribute("data-state", "expected");
    await expect(refusal.locator(".cl-refusal__title")).toHaveText("Not shown, as expected");
    // D0.1: the plain sentence leads; the contract's rationale and the rule id are in Technical details, closed.
    await expect(refusal.locator(".cl-refusal__lead")).toHaveText("A comparison needs at least two options to choose from.");
    await expect(refusal).toContainText("Choose another example to see the composition.");
    const tech = refusal.locator("details.cl-tech");
    await expect(tech).not.toHaveAttribute("open", "");
    expect(await refusal.innerText()).not.toContain("selectable cards");
    await tech.locator("summary").click();
    await expect(tech).toContainText("rule.review-offers-alternatives");
    await expect(page.getByTestId("refusal-rationale")).toContainText("A choice of one is not a comparison: a review's option list carries at least two selectable cards");
    const kept = page.getByTestId("kept-instance");
    await expect(kept).not.toHaveAttribute("open", "");
    await expect(kept.locator("summary")).toHaveText("Previous screen · not interactive");
    await expect(page.locator(".cl-frame--kept")).toHaveAttribute("inert", "");
    await example(page, "none");
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
  });

  test("a state the example cannot reach is marked, and choosing it explains why and offers the way back", async ({ page }) => {
    await openLibrary(page);
    await openChecks(page);
    const select = page.getByTestId("state-select");
    await expect(select.locator('option[value="empty"]')).toHaveText("Empty (not available with this example)");
    await expect(select.locator('option[value="ready"]')).toHaveText("Ready");
    await select.selectOption("empty");
    const refusal = page.getByTestId("refusal");
    await expect(refusal).toHaveAttribute("data-stage", "state");
    await expect(refusal).toHaveAttribute("data-expected", "false");
    await expect(pill(page)).toHaveAttribute("data-state", "refused");
    await expect(refusal).toContainText("The “Empty” state needs no hotels, and the “Three hotels” example does not fit it.");
    await refusal.getByRole("button", { name: "Show the state the example chooses" }).click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
  });

  test("a rule change needs a new check; a failed check approves nothing and stores nothing", async ({ page }) => {
    await openLibrary(page);
    const before = await storage(page);
    await openChecks(page);
    await expect(page.getByTestId("check-status")).toContainText("Checks pass: all 5 examples");
    await page.getByTestId("what-if").click();
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "needs-recheck");
    await page.getByTestId("recheck").click();
    await expect(page.getByTestId("recheck-failed")).toContainText("Three hotels, Two hotels");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "needs-recheck");
    const after = await storage(page);
    expect(after[`${NS}approvals`]).toBe(before[`${NS}approvals`]);
    await page.getByTestId("what-if").click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
  });

  test("actions are previewed in plain words, never run; a sensitive value is never shown or stored", async ({ page }) => {
    await openLibrary(page);
    await canvas(page).getByRole("button", { name: "Choose Hotel Miradouro" }).click();
    const note = page.getByTestId("action-note");
    await expect(note).toContainText("Preview only, not run.");
    await expect(note).toContainText("“Choose Hotel Miradouro” would send hotel id h-102.");
    await expect(note).not.toContainText("{");
    await page.getByTestId("library-item-hotel-search").click();
    // D1.1a: Hotel search opens on v2, which leaves the member number out; v1 asks for it.
    await chooseVersion(page, 1);
    await expect(canvas(page)).toContainText("Find a hotel");
    const field = (id: string) => canvas(page).locator(`[data-a2ui-id="${id}"] input`);
    await field("destination").fill("Lisbon");
    await field("member_number").fill(SECRET);
    await canvas(page).getByRole("button", { name: "Search hotels" }).click();
    await expect(note).toContainText("member number (private: not shown, never kept)");
    await expect(note).not.toContainText(SECRET);
    // The recordable form is in Technical details.
    await expect(page.getByTestId("action-raw")).toContainText('"memberNumber":"[sensitive]"');
    const stored = await storage(page);
    expect(JSON.stringify(stored)).not.toContain(SECRET);
    expect(Object.keys(stored).filter((k) => k.startsWith("composer.") && !k.startsWith(NS) && !["composer.appearance.v1", "composer.providers.v1", "composer.projects.v1", "composer.lastProject.v1", "composer.experimental.v1"].includes(k))).toEqual([]);
  });
});

test.describe("D0: designer-first", () => {
  test("first run: the guide explains what Composer enables, its examples work, and putting it away is remembered", async ({ page, a2uiVersion }) => {
    await openLibrary(page);
    const guide = page.getByTestId("first-run");
    await expect(guide).toBeVisible();
    await expect(guide).toContainText("Composer lets you design screens an AI agent can fill with real data");
    // D0.1: the panel is a library first; the guide follows the list.
    const listTop = (await page.getByTestId("library-list").boundingBox())!.y;
    expect((await guide.boundingBox())!.y).toBeGreaterThan(listTop);
    // D1.1a: the guide no longer says layout editing is unavailable (R16); it points to the Playground's first run,
    // and its examples are the sample world's: no packaged draft, a private value instead (decision 223).
    await expect(guide).not.toContainText("not available yet");
    await expect(page.getByTestId("guide-playground")).toHaveText("reserve a hotel in the Playground");
    await page.getByTestId("guide-rules").click();
    await expect(page.getByTestId("scenario-one")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-expected", "true");
    await page.getByTestId("guide-private").click();
    await expect(page.getByTestId("library-item-hotel-search")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
    // The historical refusal stays visible in every A2UI version: a private value keeps v1 from agents in each.
    await expect(page.getByTestId("version-status")).toHaveText(a2uiVersion === "0.9.1" ? "Approved in the sample · asks for a private value" : "Approved in the sample for A2UI 0.9.1 · asks for a private value");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "private");
    await page.getByTestId("guide-confirm").click();
    await expect(page.getByTestId("scenario-confirm")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("guide-dismiss").click();
    await expect(guide).toHaveCount(0);
    await page.reload();
    await openSample(page);
    await expect(pill(page)).not.toHaveAttribute("data-state", "loading");
    await expect(page.getByTestId("first-run")).toHaveCount(0);
    await page.getByTestId("guide-show").click();
    await expect(page.getByTestId("first-run")).toBeVisible();
  });

  test("what is designed comes first: no hashes, gates, toolchain, rule ids or raw payloads in the primary view", async ({ page }) => {
    await openLibrary(page);
    await page.getByTestId("toggle-inspector").click();
    await canvas(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    for (const tab of ["design", "checks"]) {
      await page.getByTestId(`tab-${tab}`).click();
      const visible = await page.getByTestId("composition-library").innerText();
      expect(visible, tab).not.toMatch(/\b[0-9a-f]{12}\b/);
      expect(visible, tab).not.toMatch(/S1–S3|A1–A3|lint \d|emit \d|rule\.|"hotelId"|surface id/i);
    }
    const tech = page.getByTestId("technical-details");
    await expect(tech).not.toHaveAttribute("open", "");
    await tech.locator("summary").click();
    await expect(tech).toContainText("S1–S3");
    await expect(tech).toContainText(/lint \d/);
    await expect(tech).toContainText("hotel-results");
  });

  test("the Design tab says what it is, its versions, and that nothing is published; tabs work by keyboard", async ({ page, a2uiVersion }) => {
    await openLibrary(page, { guide: false });
    await page.getByTestId("toggle-inspector").click();
    const design = page.getByTestId("tabpanel-design");
    await expect(design).toBeVisible();
    // D1.1a: a version's standing is detailed in one panel, Publish (AC27), never as "a person approved" for a
    // sample version (item 4). The Design tab keeps what the composition is and what its actions do.
    await page.getByTestId("tab-publish").click();
    const versions = page.getByTestId("versions").locator("li");
    await expect(versions).toHaveCount(3);
    await expect(versions.nth(0)).toHaveText(`v4 ${approvalsListed(a2uiVersion)} (shown)`);
    await expect(versions.nth(1)).toContainText(/^v3 Approved in the sample/);
    await expect(versions.nth(2)).toContainText(/^v1 Approved in the sample/);
    await expect(page.getByTestId("tabpanel-publish")).not.toContainText(/a person approved/i);
    await expect(page.getByTestId("publication-note")).toContainText("Not published.");
    await page.getByTestId("tab-design").click();
    // What actions do (slice B): the reservation sends the hotel id and is asked for in its confirmation state.
    await expect(page.getByTestId("action-flow-reserve")).toContainText("hotel id");
    await expect(page.getByTestId("action-flow-reserve")).toContainText("Asked in Confirm");
    await page.getByTestId("tab-design").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-checks")).toBeFocused();
    await expect(page.getByTestId("tab-checks")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("tabpanel-checks")).toBeVisible();
    await expect(design).toBeHidden();
    await page.keyboard.press("Home");
    await expect(page.getByTestId("tab-design")).toHaveAttribute("aria-selected", "true");
  });

  test("layout targets at 1280 × 800: the composition starts within 200 px, approved and draft, normal and first run, in a fixed frame", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    const approved = await compositionTop(page);
    expect(approved).toBeLessThanOrEqual(200);
    // D1.1a: the designer's own draft (the packaged one is not loaded), with the inspector closed.
    await createDraft(page);
    await page.keyboard.press("Escape");
    if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) === "open") await page.getByTestId("toggle-inspector").click();
    const draft = await compositionTop(page);
    expect(draft).toBeLessThanOrEqual(200);
    expect(Math.abs(draft - approved)).toBeLessThanOrEqual(8);
    await chooseVersion(page, 4);
    // One side panel at a time at 1280: the guide is in the Compositions panel.
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("guide-dismiss").click();
    expect(await compositionTop(page)).toBeLessThanOrEqual(200);
    // A fixed frame: the page itself does not scroll; the canvas and the panels scroll on their own.
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
    await page.getByTestId("toggle-inspector").click();
    const scrolled = await page.evaluate(() => {
      const c = document.querySelector<HTMLElement>(".cl-canvas")!;
      c.scrollTop = 400;
      return { canvas: c.scrollTop, header: Math.round(document.querySelector(".af-top")!.getBoundingClientRect().top), inspectorTop: Math.round(document.querySelector("#cl-inspector")!.getBoundingClientRect().top) };
    });
    expect(scrolled.canvas).toBeGreaterThan(0);
    expect(scrolled.header).toBe(0);
    expect(scrolled.inspectorTop).toBeLessThan(80);
    // The toolbar stays in view while the canvas scrolls.
    await expect(page.getByTestId("scenario-chips")).toBeInViewport();
  });

  test("layout at 390 × 844: the composition starts at 340 px or above, approved, draft and first run", async ({ page }) => {
    // D0.1 traded about 60 px for 12 px text and 44 px targets (owner decision), J5 and the P2b review (N2) made the
    // same trade again, and the record stood at 460 px. D1.1a (AC15) improves it toward the earlier ~300 px target,
    // aiming at 340 px or less, with the 44 px targets kept: the A2UI selector leaves the header for the canvas
    // toolbar, and the version, its status and its one action share a compact bar.
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page, { guide: false });
    await expect(page.locator("header.af-top").getByTestId("a2ui-version-select")).toHaveCount(0);
    expect(await compositionTop(page)).toBeLessThanOrEqual(340);
    await createDraft(page);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-inspector", "closed");
    expect(await compositionTop(page)).toBeLessThanOrEqual(340);
    await chooseVersion(page, 4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.evaluate(() => localStorage.removeItem("composer.experimental.workspace.onboarding"));
    await page.reload();
    await openSample(page);
    // The first run's way into the guide shares the header row with the scope label, as a 44 px target (AC31): that
    // row grows to 44 px on a first run only, which is where AC15's "where accessible targets allow" applies.
    await expect(page.getByTestId("first-run-strip")).toBeVisible();
    expect(await compositionTop(page)).toBeLessThanOrEqual(365);
  });

  test("fit width widens the centred composition", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page, { guide: false });
    const width = () => page.evaluate(() => Math.round(document.querySelector('[data-project-canvas="composer"]')!.getBoundingClientRect().width));
    const centred = await width();
    expect(centred).toBeLessThanOrEqual(760);
    // V3.3: Fit width is a secondary tool, in More.
    await page.getByTestId("more-tools").click();
    await page.getByTestId("fit-width").click();
    await expect(page.getByTestId("fit-width")).toHaveAttribute("aria-pressed", "true");
    expect(await width()).toBeGreaterThan(centred + 100);
  });

  test("on a phone the inspector is a bottom sheet", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page, { guide: false });
    await page.getByTestId("toggle-inspector").click();
    const box = await page.locator("#cl-inspector").boundingBox();
    expect(Math.round(box!.y + box!.height)).toBe(844);
    expect(box!.y).toBeGreaterThan(100);
    expect(Math.round(box!.width)).toBe(390);
  });
});

/**
 * The toolbar's layout in the current state: chips hidden past an edge or under a control; whether the version's
 * standing (picker, status sentence, primary action) left the title's line; whether a panel toggle sits on a row
 * of its own; and the room left after the primary action, since a near-overflow would wrap it on a font with wider
 * metrics.
 */
const toolbarState = (page: Page) =>
  page.evaluate(() => {
    const chips = document.querySelector('[data-testid="scenario-chips"]')!;
    const box = chips.getBoundingClientRect();
    const fit = document.querySelector('[data-testid="fit-width"]')?.getBoundingClientRect();
    // D1.1a remediation (C2): on wider screens too the examples scroll within their row. An example beyond an edge
    // is not hidden when that edge says there is more and the keyboard reaches it; one under a control is.
    const buttons = [...chips.querySelectorAll("button")];
    const beyond = (c: Element) => {
      const r = c.getBoundingClientRect();
      return r.right > box.right + 1 || r.left < box.left - 1;
    };
    const wrap = chips.closest(".cl-chips-wrap")!;
    const unmarked = buttons.filter((c) => {
      const r = c.getBoundingClientRect();
      return (r.right > box.right + 1 && !wrap.hasAttribute("data-more-end")) || (r.left < box.left - 1 && !wrap.hasAttribute("data-more-start"));
    }).length;
    const under = buttons.filter((c) => {
      const r = c.getBoundingClientRect();
      return fit && r.right > fit.left && r.left < fit.right && r.bottom > fit.top && r.top < fit.bottom;
    }).length;
    const selected = buttons.find((c) => c.getAttribute("aria-pressed") === "true");
    const hidden = unmarked + under + (selected && beyond(selected) ? 1 : 0);
    const mid = (r: DOMRect) => r.top + r.height / 2;
    const title = document.querySelector("#cl-canvas-title")!.getBoundingClientRect();
    const standing = ['[data-testid="version-select"]', '[data-testid="version-status"]', "[data-primary]"].map((q) => [q, document.querySelector(q)?.getBoundingClientRect()] as const).filter((x): x is readonly [string, DOMRect] => !!x[1]);
    const bar = document.querySelector<HTMLElement>(".cl-vbar")!;
    const rects = (q: string) => [...bar.querySelectorAll(q)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
    const toggles = rects('[data-testid^="toggle-"]');
    const others = rects("button, select").filter((r) => !toggles.some((t) => t.x === r.x && t.y === r.y));
    const togglesAlone = toggles.some((t) => !others.some((o) => Math.abs(mid(o) - mid(t)) <= 12));
    const primary = document.querySelector("[data-primary]")?.getBoundingClientRect();
    const right = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight);
    const off = standing.filter(([, r]) => Math.abs(mid(r) - mid(title)) > 12).map(([q]) => q);
    return { hidden, standingOffTitle: off.length ? off.join(", ") : false, togglesAlone, share: document.querySelector(".cl-canvas")!.getBoundingClientRect().width / innerWidth, slack: primary ? right - primary.right : null };
  });

async function setPanels(page: Page, want: "none" | "library" | "inspector" | "both") {
  for (const panel of ["library", "inspector"] as const) {
    const t = page.getByTestId(`toggle-${panel}`);
    const should = want === "both" || want === panel;
    if (((await t.getAttribute("aria-expanded")) === "true") !== should) await t.click();
  }
  if (want === "library" || want === "inspector") await expect(page.getByTestId(`toggle-${want}`)).toHaveAttribute("aria-expanded", "true");
  if (want === "both") for (const panel of ["library", "inspector"] as const) await expect(page.getByTestId(`toggle-${panel}`)).toHaveAttribute("aria-expanded", "true");
  // Measured once the layout has settled.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** WCAG relative-luminance contrast between two computed rgb() colours. */
const contrast = (fg: string, bg: string) => {
  const lum = (c: string) => {
    const [r, g, b] = c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((v) => {
      const x = Number(v) / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
};

test.describe("D0.1: the independent audit's corrections", () => {
  test("toolbar state matrix: no example is hidden and the version's standing stays on the title's line, approved and draft, every panel configuration", async ({ page }) => {
    // D1.1a remediation (C2, owner's decision): "hidden" now means under a control, beyond an edge that does not
    // say so, or the selected example out of view. Superseded from D0.1: every example drawn inside the row on
    // wider screens; they scroll within it, as on a phone, so the canvas tools keep the examples' line.
    // D1.1a (item 1, AC14, AC28): the title, the version picker, the status sentence and the one primary action
    // share the title's line in every panel configuration, so the next step is visible with the inspector closed.
    // Superseded from D0.1: the panel buttons on the title's line. They close the bar, with the preview controls,
    // and may wrap with them; they never sit on a row of their own.
    await openLibrary(page, { guide: false });
    const draft = await createDraft(page);
    const matrix: Array<[number, number, Array<"none" | "library" | "inspector" | "both">]> = [
      [1440, 900, ["none", "library", "inspector", "both"]],
      [1280, 800, ["none", "library", "inspector"]],
      [1024, 768, ["none", "library", "inspector"]],
    ];
    for (const [w, h, configs] of matrix) {
      await page.setViewportSize({ width: w, height: h });
      for (const version of [4, draft]) {
        await chooseVersion(page, version);
        for (const config of configs) {
          await setPanels(page, config);
          const state = await toolbarState(page);
          const where = `${w} v${version} ${config}`;
          expect(state.hidden, where).toBe(0);
          expect(state.standingOffTitle, where).toBe(false);
          expect(state.togglesAlone, where).toBe(false);
          if (w === 1280 && config !== "none") expect(state.share, where).toBeGreaterThanOrEqual(0.6);
          if (w === 1280) expect(await compositionTop(page), where).toBeLessThanOrEqual(200);
          if (state.slack !== null) expect(state.slack, where).toBeGreaterThanOrEqual(40);
        }
      }
    }
  });

  test("on a phone the examples scroll sideways, say so at their edges, and a focused example is fully visible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page, { guide: false });
    const wrap = page.locator(".cl-chips-wrap");
    await expect(wrap).toHaveAttribute("data-more-end", "true");
    await expect(wrap).not.toHaveAttribute("data-more-start", /.*/);
    const fullyVisible = (id: string) =>
      page.evaluate((testId) => {
        const chip = document.querySelector(`[data-testid="${testId}"]`)!.getBoundingClientRect();
        const row = document.querySelector('[data-testid="scenario-chips"]')!.getBoundingClientRect();
        return chip.left >= row.left - 0.5 && chip.right <= row.right + 0.5;
      }, id);
    expect(await fullyVisible("scenario-confirm")).toBe(false);
    await page.getByTestId("scenario-none").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("scenario-confirm")).toBeFocused();
    await expect.poll(() => fullyVisible("scenario-confirm")).toBe(true);
    await expect(wrap).toHaveAttribute("data-more-start", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("scenario-confirm")).toHaveAttribute("aria-pressed", "true");
  });

  for (const [w, h] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`type floor at ${w} px: no workspace text under 12 px, reading text at least 14 px, no solid accent control`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      if (w === 390) await page.getByTestId("first-run-strip").getByRole("button").click();
      const scan = () =>
        page.evaluate(() => {
          const small: string[] = [];
          const reading: string[] = [];
          const walker = document.createTreeWalker(document.querySelector(".cl")!, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const el = n.parentElement!;
            if (!n.textContent!.trim() || el.closest("[data-project-canvas], .cl-sr, style, [hidden], .cl-tool__text, .cl-draft__status") || !el.getClientRects().length) continue;
            const size = parseFloat(getComputedStyle(el).fontSize);
            if (size < 12) small.push(`${size}px ${n.textContent!.trim().slice(0, 30)}`);
            // Reading text in the guide and the inspector: paragraphs, list items, table cells and definitions.
            if (el.closest(".cl-guide, #cl-inspector") && el.closest("p, li, td, dd") && !el.closest("code, .cl-label, th") && size < 14) reading.push(`${size}px ${n.textContent!.trim().slice(0, 30)}`);
          }
          // V1: the workspace's part of the header is the application bar's chip and destinations.
          for (const el of document.querySelectorAll("header.af-top *")) if (el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < 12) small.push(`header ${el.textContent}`);
          const accent = getComputedStyle(document.documentElement).getPropertyValue("--green").trim().replace("#", "");
          const rgb = `rgb(${parseInt(accent.slice(0, 2), 16)}, ${parseInt(accent.slice(2, 4), 16)}, ${parseInt(accent.slice(4, 6), 16)})`;
          const solid = [...document.querySelectorAll(".cl button, .cl label, .cl summary")].filter((b) => !b.closest("[data-project-canvas]") && b.getClientRects().length && getComputedStyle(b).backgroundColor === rgb).map((b) => b.textContent);
          return { small, reading, solid };
        });
      const first = await scan();
      expect(first.small).toEqual([]);
      expect(first.reading).toEqual([]);
      expect(first.solid).toEqual([]);
      // With the inspector open as well.
      if (w === 390) await page.keyboard.press("Escape");
      await page.getByTestId("toggle-inspector").click();
      await page.getByTestId("tab-checks").click();
      const second = await scan();
      expect(second.small).toEqual([]);
      expect(second.reading).toEqual([]);
      expect(second.solid).toEqual([]);
    });
  }

  test("the status sentence meets 4.5:1, and phone controls are 44 px targets", async ({ page }) => {
    // D1.1a: "Coming next" is removed, its content moved into the Publish panel (item 11); the contrast check moves to
    // the sentence that now says where a version stands. The version radios became one picker (item 1).
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page, { guide: false });
    await expect(page.locator(".cl-head__next")).toHaveCount(0);
    const colours = await page.getByTestId("version-status").evaluate((el) => {
      let bg = "rgba(0, 0, 0, 0)";
      for (let n: Element | null = el; n && /rgba\(0, 0, 0, 0\)|transparent/.test(bg); n = n.parentElement) bg = getComputedStyle(n).backgroundColor;
      return { fg: getComputedStyle(el).color, bg };
    });
    expect(contrast(colours.fg, colours.bg)).toBeGreaterThanOrEqual(4.5);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => localStorage.removeItem("composer.experimental.workspace.onboarding"));
    await page.reload();
    await expect(pill(page)).not.toHaveAttribute("data-state", "loading");
    const heights = await page.evaluate(() =>
      Object.fromEntries(
        (
          [
            ["toggles", '[data-testid^="toggle-"]'],
            ["version picker", '[data-testid="version-select"]'],
            ["status", '[data-testid="version-status"]'],
            ["primary action", "[data-primary]"],
            ["segments", '[data-testid^="seg-"]'],
            ["examples", ".cl-chip"],
            ["guide link", '[data-testid="first-run-strip"] button'],
          ] as const
        ).map(([k, sel]) => [k, Math.min(...[...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect().height))]),
      ),
    );
    for (const [k, v] of Object.entries(heights)) expect(v, k).toBeGreaterThanOrEqual(44);
  });

  test("the draft says what changed from v4 in the Publish panel, without adding a row; the pill reports checks, not approval", async ({ page, a2uiVersion }) => {
    // D1.1a: the draft's popover note is superseded by the one panel that details a version (AC27); the bar keeps one
    // status sentence and adds no row for it.
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page, { guide: false });
    const before = await compositionTop(page);
    await createDraft(page);
    await page.getByTestId("edit-name").fill("Hotel choices");
    await page.getByTestId("edit-summary").fill("Compares the hotels a search found.");
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass");
    await expect(page.getByTestId("version-status")).toHaveText("Draft on this device · checks pass");
    await expect(pill(page)).toHaveText(/^\W*Passes the design rules$/);
    expect(await compositionTop(page)).toBe(before);
    await openPublish(page);
    const note = page.getByTestId("draft-note");
    await expect(note).toContainText("What changed from v4");
    await expect(page.getByTestId("draft-changes")).toContainText("The name reads “Hotel choices”.");
    await expect(page.getByTestId("draft-changes")).toContainText("The summary is reworded.");
    await expect(page.getByTestId("publish-this-version")).toContainText(`v4 stays approved ${approvedWhere(a2uiVersion)} and unchanged`);
  });

  test("first run at 1280: the Compositions panel shows the list first, within the window, with the guide after it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await expect(page.getByTestId("library-item-hotel-search")).toBeInViewport();
    await expect(page.getByTestId("first-run")).toBeVisible();
    await page.getByTestId("guide-rules").click();
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-expected", "true");
    // Putting the guide away does not require finishing it.
    await page.getByTestId("guide-dismiss").click();
    await expect(page.getByTestId("guide-show")).toBeVisible();
  });

  test("a reload stays in the Library, and leaving it is remembered too", async ({ page }) => {
    await openLibrary(page, { guide: false });
    await page.reload();
    await expect(page.getByTestId("composition-library")).toBeVisible();
    // V1: the bar is the Sample's, on its own Compositions.
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-context", "sample");
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
    await page.getByTestId("nav-projects").click();
    await page.reload();
    await expect(page.getByTestId("nav-projects")).toBeVisible();
    await expect(page.getByTestId("composition-library")).toHaveCount(0);
    const keys = Object.keys(await storage(page)).filter((k) => k.includes("view"));
    expect(keys).toEqual([`${NS}view`]);
  });

  test("“Not now” replaces the earlier note: it says it sends nothing, and no Reserve note stays", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page, { guide: false });
    await example(page, "confirm");
    await canvas(page).getByRole("button", { name: /^Reserve / }).click();
    const note = page.getByTestId("action-note");
    await expect(note).toContainText("would send hotel id");
    await expect(note).toContainText("runs only once, and only from this confirmation");
    await canvas(page).getByRole("button", { name: "Not now" }).click();
    await expect(note).toContainText("“Not now” sends nothing.");
    await expect(note).not.toContainText("Reserve");
    await expect(note).not.toContainText("would send");
  });

  test("the Projects page offers one contextual way into the Library", async ({ page }) => {
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
    await page.goto("/");
    const entry = page.getByTestId("projects-library-entry");
    // D1.3a: the Library is the Astryx sample, named so beside a project's own Compositions.
    await expect(entry).toContainText("Astryx sample");
    // V1.10: the Sample has its own section, whose button is the way in.
    await expect(entry.getByRole("heading", { name: "Sample" })).toBeVisible();
    await expect(page.getByTestId("nav-library")).toHaveText("Open the Sample");
    await entry.getByRole("button", { name: "Open the Sample" }).click();
    await expect(pill(page)).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  });
});

test.describe("M1 workspace review corrections (R1 to R4)", () => {
  test("R1: passing checks never reads as approval; a draft stays a draft", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await openLibrary(page, { guide: false });
    // D1.1a: the designer's own draft (the packaged one is not loaded); its status sentence says draft and checks in
    // their own clauses, and the Publish panel says passing checks does not approve it.
    await createDraft(page);
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveText("Draft on this device · checks pass");
    await expect(pill(page)).toHaveText(/^\W*Passes the design rules$/);
    await openPublish(page);
    await expect(page.getByTestId("publish-this-version")).toContainText("Passing checks does not approve it.");
    await openChecks(page);
    await expect(page.getByTestId("check-status")).toHaveAttribute("data-check", "pass");
    await expect(page.getByTestId("draft-check-note")).toContainText("passing checks does not approve it");
    await expect(page.getByTestId("device-record")).not.toContainText(/approv/i);
    // Under changed rules, a draft is "last checked", never "approved".
    await page.getByTestId("what-if").click();
    await expect(page.getByTestId("refusal")).toContainText("was last checked");
    // "Approved" appears only as a version's status, or to say something is not approved or not published.
    for (const tab of ["design", "checks"]) {
      await page.getByTestId(`tab-${tab}`).click();
      const text = await page.getByTestId("composition-library").innerText();
      for (const line of text.split("\n").filter((l) => /approv/i.test(l))) {
        expect(line, line).toMatch(/v\d+ (·\s)?approved|approved v\d+|approved in the sample|approved on this device|approve for a2ui \d|not approved|does not approve|being approved does not publish|approving a version is a separate|approved version|it can be approved; it is not approved yet|a2ui version it is approved for/i);
        expect(line, line).not.toMatch(/checks? (pass|passed)[^.]*\bapproved\b(?! for)|first approval|was approved/i);
      }
    }
  });

  test("R2: the canvas and the inspector report one result, through try-out checks that pass and fail, and the restore", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await openLibrary(page, { guide: false });
    const approvalsBefore = (await storage(page))[`${NS}approvals`];
    await openChecks(page);
    const rules = () => page.getByTestId("technical-details").evaluate((el) => /Contract(.*?)Toolchain/.exec(el.textContent ?? "")?.[1]);
    const contract = await rules();
    expect(contract).toContain("Astryx reference");
    const status = () => page.getByTestId("check-status");
    await page.getByTestId("what-if").click();
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "needs-recheck");
    await expect(status()).toHaveAttribute("data-check", "unchecked");
    await expect(pill(page)).toHaveAttribute("data-state", "unchecked");
    // A try-out check that fails: both say so.
    await page.getByTestId("recheck").click();
    await expect(status()).toHaveAttribute("data-check", "fail");
    await expect(status()).toContainText("Three hotels, Two hotels");
    await expect(pill(page)).toHaveAttribute("data-state", "fail");
    await expect(page.getByTestId("recheck-failed")).toContainText("Three hotels, Two hotels");
    // A try-out check that passes (hotel search is unaffected): both say so.
    await page.getByTestId("toggle-library").click();
    await page.getByTestId("library-item-hotel-search").click();
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "needs-recheck");
    await page.getByTestId("recheck").click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await openChecks(page);
    await expect(status()).toHaveAttribute("data-check", "pass");
    await expect(status()).toContainText("the stricter try-out rule");
    // Restore: the packaged checks authorize again, for both compositions, and the inspector agrees with the canvas.
    await page.getByTestId("what-if").click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(status()).toHaveAttribute("data-check", "pass");
    await expect(status()).toContainText("the Astryx design rules");
    await page.getByTestId("toggle-library").click();
    await page.getByTestId("library-item-hotel-results").click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await openChecks(page);
    await expect(status()).toContainText("Checks pass: all 5 examples");
    // The packaged rules are unchanged and nothing from the try-out was stored.
    expect(await rules()).toBe(contract);
    expect((await storage(page))[`${NS}approvals`]).toBe(approvalsBefore);
  });

  test("R3: on a phone an open panel is a modal dialog; focus stays inside, the background is unavailable, Escape returns", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page, { guide: false });
    await page.getByTestId("toggle-inspector").click();
    const drawer = page.getByRole("dialog", { name: "Inspector" });
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute("aria-modal", "true");
    await expect(page.locator(".cl-canvas")).toHaveAttribute("inert", "");
    await expect(page.locator("header.af-top")).toHaveAttribute("inert", "");
    const inside = () => page.evaluate(() => !!document.activeElement?.closest("#cl-inspector"));
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await inside(), `Tab ${i + 1}`).toBe(true);
    }
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await inside(), `Shift+Tab ${i + 1}`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("toggle-inspector")).toBeFocused();
    await expect(page.locator(".cl-canvas")).not.toHaveAttribute("inert", "");
    await expect(page.locator("header.af-top")).not.toHaveAttribute("inert", "");
    await page.getByTestId("toggle-library").click();
    await expect(page.getByRole("dialog", { name: "Compositions" })).toBeVisible();
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("#cl-library"))).toBe(true);
  });

  test("R3: wider screens keep side panels non-modal", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await openLibrary(page);
    await page.getByTestId("toggle-inspector").click();
    await expect(page.locator("#cl-inspector")).not.toHaveAttribute("role", "dialog");
    await expect(page.locator(".cl-canvas")).not.toHaveAttribute("inert", "");
    await expect(page.locator("header.af-top")).not.toHaveAttribute("inert", "");
  });

  test("R4: action feedback appears inside the visible working area, wherever the button was", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page, { guide: false });
    const inView = () => page.getByTestId("action-note").evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    await canvas(page).getByRole("button", { name: "Choose Casa do Rio" }).click();
    await expect(page.getByTestId("action-note")).toContainText("Preview only, not run.");
    expect(await inView()).toBe(true);
    const last = canvas(page).getByRole("button", { name: "Choose Lumen Chiado" });
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await expect(page.getByTestId("action-note")).toContainText("hotel id h-103");
    expect(await inView()).toBe(true);
    await page.getByRole("button", { name: "Dismiss the action preview" }).click();
    await expect(page.getByTestId("action-note")).toHaveCount(0);
  });
});

test.describe("experimental storage", () => {
  test("only the workspace namespace is written, production data is untouched, and the selection survives a reload", async ({ page }) => {
    const projects = JSON.stringify([]);
    await page.addInitScript((p) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("composer.projects.v1", p);
        sessionStorage.setItem("seeded", "1");
      }
    }, projects);
    await openLibrary(page);
    const before = await storage(page);
    await page.getByTestId("library-item-hotel-search").click();
    await expect(canvas(page)).toContainText("Find a hotel");
    await page.getByTestId("guide-dismiss").click();
    const after = await storage(page);
    const changed = Object.keys(after).filter((k) => after[k] !== before[k]);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed.every((k) => k.startsWith(NS))).toBe(true);
    expect(after["composer.projects.v1"]).toBe(projects);
    expect(JSON.parse(after[`${NS}library`]!)).toMatchObject({ schema: "composer.experimental.workspace/library", version: 1, data: { composition: "hotel-search", version: 2 } });
    expect(JSON.parse(after[`${NS}onboarding`]!)).toEqual({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
    await page.reload();
    await openSample(page);
    await expect(page.getByTestId("library-item-hotel-search")).toHaveAttribute("aria-current", "true");
  });

  test("a malformed record gives the defaults, says so, and is kept aside before it is overwritten", async ({ page }) => {
    await page.addInitScript((key) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(key, "{not a record");
        sessionStorage.setItem("seeded", "1");
      }
    }, `${NS}library`);
    await openLibrary(page);
    await page.getByTestId("toggle-inspector").click();
    await expect(page.getByTestId("storage-note")).toContainText("could not be read");
    await page.getByTestId("toggle-library").click();
    await page.getByTestId("library-item-hotel-search").click();
    await expect(canvas(page)).toContainText("Find a hotel");
    const stored = await storage(page);
    expect(stored[`${NS}library.preserved`]).toBe("{not a record");
    expect(JSON.parse(stored[`${NS}library`]!).data.composition).toBe("hotel-search");
  });
});

test.describe("keyboard, focus and layout", () => {
  test("keyboard only: reach the list, choose a composition, change version and example; focus is visible", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await openLibrary(page, { guide: false });
    await page.locator("#cl-filter").focus();
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      seen.push(await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.id ?? document.activeElement?.tagName ?? ""));
      if (seen.at(-1) === "library-item-hotel-search") break;
    }
    expect(seen).toContain("library-item-hotel-search");
    expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("library-item-hotel-search")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("library-item-hotel-search")).toBeFocused();
    await expect(canvas(page)).toContainText("Find a hotel");
    await page.getByTestId("library-item-hotel-results").click();
    // D1.1a: one version picker, changed from the keyboard; v3 shows the reviewed confirmation's wording, v4 is the
    // sample's newest. V3.5: the picker is a menu button. Down opens it on the version shown (v4), Down moves to v3,
    // and Enter chooses it and returns focus to the button (the native select took one Down for the same change).
    await page.getByTestId("version-select").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-4")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-3")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-menu")).toHaveCount(0);
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "3");
    await expect(page.getByTestId("version-select")).toBeFocused();
    await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results");
    await page.getByTestId("scenario-two").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("scenario-two")).toHaveAttribute("aria-pressed", "true");
    await expect(canvas(page).locator('[data-a2ui-component="SelectableCard"]')).toHaveCount(2);
  });

  test("1280 px: one side panel at a time, and the canvas keeps at least 60% of the width", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await openLibrary(page);
    const share = () => page.evaluate(() => document.querySelector(".cl-canvas")!.getBoundingClientRect().width / window.innerWidth);
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-library", "open");
    expect(await share()).toBeGreaterThanOrEqual(0.6);
    await page.getByTestId("toggle-inspector").click();
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-inspector", "open");
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-library", "closed");
    expect(await share()).toBeGreaterThanOrEqual(0.6);
    await expect(page.getByTestId("toggle-inspector")).toHaveAttribute("aria-expanded", "true");
  });

  test("390 px: canvas first; panels are sheets with focus moved in, Escape returns it, a choice lands on the canvas", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page);
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-library", "closed");
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-inspector", "closed");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => document.querySelector(".cl-canvas")!.getBoundingClientRect().width)).toBeGreaterThanOrEqual(380);
    await page.getByTestId("toggle-library").click();
    await expect(page.locator("#cl-library")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-library", "closed");
    await expect(page.getByTestId("toggle-library")).toBeFocused();
    await page.getByTestId("toggle-library").click();
    await expect(page.getByTestId("coming-next-narrow")).toHaveCount(0);
    await expect(page.getByTestId("open-corpus")).toBeVisible();
    await page.getByTestId("library-item-hotel-search").click();
    await expect(page.getByTestId("composition-library")).toHaveAttribute("data-library", "closed");
    await expect(page.locator("#cl-canvas-title")).toBeFocused();
    await expect(canvas(page)).toContainText("Find a hotel");
  });

  for (const [w, h] of [
    [1280, 860],
    [390, 844],
  ] as const) {
    test(`axe finds no WCAG 2.2 A or AA violation at ${w} px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      if (w === 1280) await page.getByTestId("toggle-inspector").click();
      // No exception: the Astryx list-item violation that used to be excepted here is fixed in the List adapter
      // (#128, docs/repositioning/list-semantics/).
      const results = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.help})`)).toEqual([]);
      if (w === 1280) {
        await page.getByTestId("tab-checks").click();
        await example(page, "one");
        const refused = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(TAGS).analyze();
        expect(refused.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.help})`)).toEqual([]);
      }
    });
  }
});
