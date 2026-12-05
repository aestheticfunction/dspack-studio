/**
 * D1.1a remediation, after the independent designer-first review (docs/repositioning/d1-publication/d11a-review):
 *
 * - C1: "Create draft" is reachable whenever a composition has no draft and the authoring rules permit one, also
 *   when another next step holds the primary action (a version not approved for the previewed A2UI version, a
 *   withdrawn version). It is offered in the version-actions menu, beside the status on wider screens and in the
 *   inspector's head on a phone. Creating a draft approves, restores and changes nothing else.
 * - C2: at 1280 × 800 the canvas frame starts within 200 px for every sample composition, approved and draft,
 *   checked or not, with either panel, in both A2UI versions and with text wider than this browser draws it.
 *
 * Runs at A2UI 0.9.1 and 1.0 (e2e/a2ui-version.ts). The C1 cases that must not start from the 1.0 fixture's
 * approvals turn them off and choose 1.0 themselves, so they are the same in both projects.
 */
import type { Page } from "@playwright/test";
import { A2UI_VERSION_KEY, expect, test } from "./a2ui-version";
import { chooseVersion } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const lib = (page: Page) => page.getByTestId("composition-library");
const primary = (page: Page) => page.locator('[data-primary="true"]');

async function openLibrary(page: Page, options: { a2ui?: string; firstVisit?: boolean } = {}) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(
    ([d, k, v]) => {
      if (d) localStorage.setItem("composer.experimental.workspace.onboarding", d);
      if (v) sessionStorage.setItem(k, v);
    },
    [options.firstVisit ? "" : DISMISSED, A2UI_VERSION_KEY, options.a2ui ?? ""] as const,
  );
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/** The version menu, where it is at this width: beside the status, or in the inspector's head on a phone. */
async function openVersionMenu(page: Page) {
  if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  const menu = page.getByTestId("version-menu");
  await expect(menu).toBeVisible();
  if ((await menu.getAttribute("open")) === null) await menu.locator("summary").click();
  return menu;
}

/** The drafts stored on this device, as "id@version". */
const storedDrafts = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("composer.experimental.workspace.drafts");
    const drafts = raw ? ((JSON.parse(raw) as { data?: { drafts?: Array<{ id: string; version: number }> } }).data?.drafts ?? []) : [];
    return drafts.map((d) => `${d.id}@${d.version}`);
  });

/**
 * Create a draft from the version menu and prove it is a real, editable draft: it is on screen as a draft, it is
 * stored, and an edit to its name is applied and kept. Returns the draft's number.
 */
async function createFromMenuAndEdit(page: Page, from: number) {
  const menu = await openVersionMenu(page);
  const create = menu.getByTestId("version-create-draft");
  await expect(create).toHaveText(`Create draft from v${from}`);
  await create.click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  const n = Number(await page.getByTestId("version-select").inputValue());
  expect(n).toBeGreaterThan(from);
  expect(await storedDrafts(page)).toContain(`hotel-results@${n}`);
  await page.getByTestId("tab-design").click();
  const name = page.getByTestId("edit-name");
  await expect(name).toBeEditable();
  await name.fill("Hotel results, compact");
  await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results, compact");
  await page.reload();
  await page.getByTestId("nav-library").click();
  await expect(page.getByTestId("version-select")).toHaveValue(String(n));
  await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results, compact");
  return n;
}

test.describe("C1: Create draft is reachable whenever a composition has no draft", () => {
  test.describe("without the 1.0 fixture's approvals", () => {
    test.use({ packagedApproval: false });

    test("a fresh profile previewing A2UI 1.0 creates a real, editable draft from the version menu, and approves nothing", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page, { a2ui: "1.0" });
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(primary(page)).toHaveAttribute("data-testid", "primary-approve-protocol");
      const n = await createFromMenuAndEdit(page, 4);
      await expect(primary(page)).toHaveCount(1);
      // The source is as it was: still not approved for A2UI 1.0, still approved in the sample for 0.9.1.
      await chooseVersion(page, 4);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(page.getByTestId("version-status")).toHaveText("Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0");
      // One draft per composition: the menu no longer offers another.
      const menu = await openVersionMenu(page);
      await expect(menu.getByTestId("version-create-draft")).toHaveCount(0);
      expect(await storedDrafts(page)).toEqual([`hotel-results@${n}`]);
    });

    test("a withdrawn version without a draft: Create draft from the menu, and the version stays withdrawn", async ({ page, a2uiVersion }) => {
      test.skip(a2uiVersion !== "0.9.1", "Withdrawal applies to a version approved for the A2UI version on screen; at 1.0 without approvals there is none.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page);
      if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
      await page.getByTestId("tab-publish").click();
      await page.getByTestId("withdraw").click();
      await page.getByTestId("withdraw-confirm-button").click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(primary(page)).toHaveAttribute("data-testid", "primary-restore");
      const n = await createFromMenuAndEdit(page, 4);
      await chooseVersion(page, 4);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(page.getByTestId("version-status")).toHaveText("Approval withdrawn on this device");
      expect(await storedDrafts(page)).toEqual([`hotel-results@${n}`]);
    });
  });

  test("an ordinary approved version: the primary action and the menu both create the one draft; then neither offers another", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await expect(primary(page)).toHaveAttribute("data-testid", "create-draft");
    const menu = await openVersionMenu(page);
    await expect(menu.getByTestId("version-create-draft")).toHaveText("Create draft from v4");
    await expect(page.locator("[data-primary]")).toHaveCount(1);
    const n = await createFromMenuAndEdit(page, 4);
    expect(n).toBe(5);
  });

  test("a composition that already has a draft: no Create draft anywhere, on any of its approved versions", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await page.getByTestId("create-draft").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    for (const v of [4, 3, 1]) {
      await chooseVersion(page, v);
      await expect(page.getByTestId("create-draft")).toHaveCount(0);
      const menu = await openVersionMenu(page);
      await expect(menu.getByTestId("version-create-draft")).toHaveCount(0);
      await page.keyboard.press("Escape");
    }
    expect(await storedDrafts(page)).toEqual(["hotel-results@5"]);
  });

  for (const [w, h] of [
    [820, 1180],
    [390, 844],
  ] as const) {
    test(`at ${w} px the version menu, in the inspector's head, creates the draft, by keyboard`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      await expect(lib(page)).toHaveAttribute("data-layout", "narrow");
      const menu = await openVersionMenu(page);
      const create = menu.getByTestId("version-create-draft");
      expect((await create.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await create.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      expect(await storedDrafts(page)).toEqual(["hotel-results@5"]);
      await expect(page.getByTestId("edit-name")).toBeEditable();
    });
  }
});

/**
 * C2: the canvas frame's top and the toolbar's layout at 1280 × 800. The examples may scroll within their own row,
 * but the example's outcome and the canvas tools stay on the examples' line, the selected example is fully visible,
 * and an example beyond an edge is announced by that edge's "more" control.
 */
const canvasLayout = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)');
    const chips = document.querySelector('[data-testid="scenario-chips"]')!;
    const row = chips.getBoundingClientRect();
    const mid = (r: DOMRect) => r.top + r.height / 2;
    const pill = document.querySelector('[data-testid="check-pill"]')!.getBoundingClientRect();
    const select = document.querySelector('[data-testid="select-mode"]')?.getBoundingClientRect();
    const buttons = [...chips.querySelectorAll<HTMLElement>("button")];
    const outside = (c: HTMLElement) => {
      const r = c.getBoundingClientRect();
      return r.right > row.right + 1 || r.left < row.left - 1;
    };
    const on = buttons.find((c) => c.getAttribute("aria-pressed") === "true");
    const wrap = chips.closest(".cl-chips-wrap")!;
    const hiddenEnd = buttons.some((c) => c.getBoundingClientRect().right > row.right + 1);
    const hiddenStart = buttons.some((c) => c.getBoundingClientRect().left < row.left - 1);
    return {
      top: frame ? Math.round(frame.getBoundingClientRect().top) : null,
      toolbar: Math.round(document.querySelector(".cl-toolbar")!.getBoundingClientRect().height),
      examples: buttons.length,
      hidden: buttons.filter(outside).length,
      chipRows: new Set(buttons.map((c) => Math.round(c.getBoundingClientRect().top))).size,
      selectedVisible: !on || !outside(on),
      pillOnLine: Math.abs(mid(pill) - mid(row)) <= 12,
      selectOnLine: !select || Math.abs(mid(select) - mid(row)) <= 12,
      markedEnd: !hiddenEnd || wrap.hasAttribute("data-more-end"),
      markedStart: !hiddenStart || wrap.hasAttribute("data-more-start"),
    };
  });

type Panels = "none" | "library" | "inspector";
async function setPanels(page: Page, want: Panels) {
  for (const panel of ["library", "inspector"] as const) {
    const t = page.getByTestId(`toggle-${panel}`);
    if (((await t.getAttribute("aria-expanded")) === "true") !== (want === panel)) await t.click();
    await expect(t).toHaveAttribute("aria-expanded", String(want === panel));
  }
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** Text wider than this browser draws it: the examples, the outcome and the status, by a sixth of an em per letter. */
const WIDEN = ".cl-chip, .cl-pill, [data-testid='version-status'] { letter-spacing: 0.16em !important; }";

const SAMPLES = ["hotel-search", "hotel-results", "estimate-review", "project-setup", "conversion-review"] as const;

async function chooseComposition(page: Page, id: string) {
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId(`library-item-${id}`).click();
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/** Run the draft's checks to their end, as a designer would before approving. */
async function runChecks(page: Page) {
  const run = page.getByTestId("draft-run-checks");
  if (await run.count()) await run.click();
  await expect(page.getByTestId("draft-run-checks")).toHaveCount(0, { timeout: 30_000 });
  await expect(primary(page).or(page.getByTestId("version-status"))).not.toHaveCount(0);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/**
 * Every sample composition, approved (where it has an approved version) and draft, unchecked and checked, with no
 * panel, Compositions or the inspector open, at the browser's own text widths and widened. Returns each case.
 */
async function layoutMatrix(page: Page) {
  const cases: Array<Record<string, unknown>> = [];
  const measure = async (composition: string, state: string) => {
    for (const panels of ["none", "library", "inspector"] as const) {
      await setPanels(page, panels);
      for (const widened of [false, true]) {
        const style = widened ? await page.addStyleTag({ content: WIDEN }) : null;
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        cases.push({ composition, state, panels, widened, ...(await canvasLayout(page)) });
        if (style) await style.evaluate((s) => s.remove());
      }
    }
  };
  for (const id of SAMPLES) {
    await chooseComposition(page, id);
    const status = page.getByTestId("version-status");
    if ((await status.getAttribute("data-standing")) !== "draft") {
      await measure(id, "approved");
      const menu = await openVersionMenu(page);
      const create = menu.getByTestId("version-create-draft");
      if (await create.count()) {
        await create.click();
        await expect(status).toHaveAttribute("data-standing", "draft");
      } else await page.keyboard.press("Escape");
    }
    if ((await status.getAttribute("data-standing")) === "draft") {
      await measure(id, "draft");
      await runChecks(page);
      await measure(id, "draft, checked");
    }
  }
  return cases;
}

function expectWithinBound(cases: Array<Record<string, unknown>>, label: string) {
  const bad = cases.filter((c) => c.top === null || (c.top as number) > 200 || !c.pillOnLine || !c.selectOnLine || !c.selectedVisible || !c.markedEnd || !c.markedStart || c.chipRows !== 1);
  expect(SAMPLES.every((id) => cases.some((c) => c.composition === id && String(c.state).startsWith("draft")))).toBe(true);
  expect(cases.some((c) => c.state === "draft, checked")).toBe(true);
  expect(bad, `${label}: ${JSON.stringify(bad, null, 1)}`).toEqual([]);
}

test.describe("C2: the canvas starts within 200 px at 1280 × 800", () => {
  test.describe.configure({ timeout: 300_000 });

  test("every sample composition, approved and draft, checked or not, with either panel, at this browser's text widths and wider", async ({ page, a2uiVersion }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    const cases = await layoutMatrix(page);
    await testInfo.attach(`layout-default-${a2uiVersion}.json`, { body: JSON.stringify(cases, null, 1), contentType: "application/json" });
    expectWithinBound(cases, `default hinting, A2UI ${a2uiVersion}`);
  });

  test("the same, with full font hinting, as text is drawn on CI", async ({ playwright, baseURL, storageState, a2uiVersion }, testInfo) => {
    const browser = await playwright.chromium.launch({ args: ["--font-render-hinting=full"] });
    try {
      const context = await browser.newContext({ baseURL, storageState, viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await openLibrary(page, { a2ui: a2uiVersion === "0.9.1" ? undefined : a2uiVersion });
      const cases = await layoutMatrix(page);
      await testInfo.attach(`layout-full-${a2uiVersion}.json`, { body: JSON.stringify(cases, null, 1), contentType: "application/json" });
      expectWithinBound(cases, `full hinting, A2UI ${a2uiVersion}`);
    } finally {
      await browser.close();
    }
  });

  test("the review's 214 px cases: Estimate review with Compositions open, and a checked Hotel results draft", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await chooseComposition(page, "estimate-review");
    await setPanels(page, "library");
    expect((await canvasLayout(page)).top).toBeLessThanOrEqual(200);
    await chooseComposition(page, "hotel-results");
    await page.getByTestId("create-draft").click();
    await runChecks(page);
    await setPanels(page, "library");
    await page.addStyleTag({ content: ".cl-chip, .cl-pill { letter-spacing: 0.02em !important; }" });
    const state = await canvasLayout(page);
    expect(state.top).toBeLessThanOrEqual(200);
    expect(state.pillOnLine && state.selectOnLine).toBe(true);
  });

  test("scrolling examples stay usable by keyboard: a focused example scrolls fully into view, and the selected one is shown", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await chooseComposition(page, "hotel-results");
    await setPanels(page, "inspector");
    await page.addStyleTag({ content: WIDEN });
    const chips = page.getByTestId("scenario-chips").getByRole("button");
    await expect(page.locator(".cl-chips-wrap")).toHaveAttribute("data-more-end", "true");
    const fullyVisible = (n: number) =>
      chips.nth(n).evaluate((c) => {
        const r = c.getBoundingClientRect();
        const row = c.parentElement!.getBoundingClientRect();
        return r.left >= row.left - 0.5 && r.right <= row.right + 0.5;
      });
    const last = (await chips.count()) - 1;
    expect(await fullyVisible(last)).toBe(false);
    await chips.first().focus();
    for (let i = 0; i < last; i++) await page.keyboard.press("Tab");
    await expect(chips.nth(last)).toBeFocused();
    await expect.poll(() => fullyVisible(last)).toBe(true);
    await page.keyboard.press("Enter");
    await expect(chips.nth(last)).toHaveAttribute("aria-pressed", "true");
    // The selected example stays in view when the row changes width, and after a reload.
    await setPanels(page, "library");
    await expect.poll(() => fullyVisible(last)).toBe(true);
    await page.reload();
    await page.getByTestId("nav-library").click();
    await page.addStyleTag({ content: WIDEN });
    await expect(chips.nth(last)).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => fullyVisible(last)).toBe(true);
  });
});

/**
 * The authorized copy refinements (review, minor refinements 1-4 and 7). Wording only: no eligibility or private-
 * input rule changed, and nothing suggests that publication exists here.
 */
test.describe("copy refinements", () => {
  test("Publish: eligibility without a contradiction or a promise, and the authority glossed", async ({ page, a2uiVersion }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    await page.getByTestId("tab-publish").click();
    const gate = page.getByTestId("agent-eligibility");
    await expect(gate).toHaveAttribute("data-eligible", "true");
    await expect(gate).toContainText("Simulated agents on this device: They can use this version. Not published: no agent outside this page can find it.");
    await expect(gate).not.toContainText("yet");
    await expect(page.getByTestId("publication-note")).toContainText("Publishing needs a connected authority: the server that approves and publishes versions for agents. This workspace isn’t connected to one.");
    // The Agents view says where each approval was given.
    await page.getByTestId("seg-agents").click();
    await expect(page.getByTestId("discovery-eligible-hotel-results-4")).toContainText(`${a2uiVersion === "0.9.1" ? "Approved in the sample" : "Approved on this device"} · not published`);
    await expect(page.getByTestId("discovery")).not.toContainText("Exact approved version available");
  });

  test("Agents view: a version approved on this device says so", async ({ page, a2uiVersion }) => {
    test.skip(a2uiVersion !== "0.9.1", "At 1.0 every eligible version is approved on this device; the case above covers it.");
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await page.getByTestId("create-draft").click();
    await runChecks(page);
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await page.getByTestId("seg-agents").click();
    await expect(page.getByTestId("discovery-eligible-hotel-results-5")).toContainText("Approved on this device · not published");
    await expect(page.getByTestId("discovery-eligible-hotel-results-4")).toContainText("Approved in the sample · not published");
  });

  test.describe("private input", () => {
    test.use({ packagedApproval: false });

    test("at A2UI 1.0 the Publish panel names the approval in one clause, not spliced with the private note", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page, { a2ui: "1.0" });
      await chooseComposition(page, "hotel-search");
      await chooseVersion(page, 1);
      if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
      await page.getByTestId("tab-publish").click();
      const approval = page.getByTestId("protocol-approval");
      await expect(approval).toContainText("v1 is approved in the sample for A2UI 0.9.1; that approval does not carry over.");
      await expect(approval).not.toContainText("· asks for a private value;");
    });

    test("the masking blocker says how far masking goes: device approval and simulation, not publication", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page);
      await chooseComposition(page, "hotel-search");
      await chooseVersion(page, 1);
      const menu = await openVersionMenu(page);
      await menu.getByTestId("version-create-draft").click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      await runChecks(page);
      if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
      await page.getByTestId("tab-publish").click();
      await expect(page.getByTestId("approval-blocked")).toContainText(
        "Member number is private, but its field shows what is typed. Mask it before this version can be approved. Masking lets it be approved and tried by simulated agents on this device; it does not make it eligible for publication to agents.",
      );
    });
  });
});

/**
 * The owner accepted these as bounded, observed deviations, not revised targets (REMEDIATION.md, section 4). AD1
 * and AD2 are held in composer-d11a and composer-library; these hold AD3 and AD4 at their observed values, with the
 * longest status sentence, which only a profile without the 1.0 fixture's approvals shows.
 */
test.describe("accepted deviations at 390 × 844, with the longest status sentence", () => {
  test.use({ packagedApproval: false });
  const frameTop = (page: Page) =>
    page.evaluate(() => Math.round(document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!.getBoundingClientRect().top));

  for (const [label, firstVisit, bound] of [
    ["AD3, a returning profile", false, 350],
    ["AD4, a first visit", true, 373],
  ] as const) {
    test(`${label}: the frame starts at ${bound} px or above`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openLibrary(page, { a2ui: "1.0", firstVisit });
      await expect(page.getByTestId("version-status")).toHaveText("Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0");
      await expect(page.getByTestId("first-run-strip")).toHaveCount(firstVisit ? 1 : 0);
      await page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').first().waitFor();
      expect(await frameTop(page)).toBeLessThanOrEqual(bound);
    });
  }
});
