/**
 * V3: creative toolbar, Layers and Inspector (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 6). Experimental
 * build only. Agent-free and local: every request to /api is refused except the model list, which offers only the
 * scripted Build.
 *
 * - V3.1, V3.2 One status and one primary action, in the toolbar, through a draft's states and an approved version's.
 *   (The words of every state are unit-tested in version-status.test.ts.)
 * - V3.3 The toolbar is one row at 1024 px and wider; secondary tools are in a labelled, keyboard-operable More. On the
 *   long-name project the name gives way before the status does (decision 14). On a tablet the examples' line is one
 *   row, and an edge with more examples beyond it says so (decision 17).
 * - V3.4 The approval ledger: a project has no Approval tab, and each of its statements and actions is found in its
 *   new place. The Sample keeps its Publish panel.
 * - V3.5 The version menu is a menu button: arrow keys, Home and End, Escape, focus return, each version's standing.
 * - V3.6 The canvas keeps at least 60% of the width at 1280 px with one panel open, also once the window has narrowed
 *   from 1440 px with both open (decision 15).
 * - V3.7 The artboard's top on the populated long-name project: ≤ 190, ≤ 250 and ≤ 300 px.
 * - V3.8 With both panels open, each resizes within its bounds, by pointer and keyboard, and the canvas keeps its minimum.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { buildIsOpen, chooseVersion, confirmApproval, openNewProject, openSample, openVersionMenu } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";

async function start(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
}

const lib = (page: Page) => page.getByTestId("composition-library");
const pill = (page: Page) => page.getByTestId("check-pill");
const status = (page: Page) => page.getByTestId("version-status");
const toolbar = (page: Page) => page.getByTestId("version-bar");
const settled = (page: Page) => expect(pill(page)).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

async function newProject(page: Page, name: string, source: "shadcn" | "astryx") {
  await page.getByTestId("nav-projects").click();
  await openNewProject(page); // V4: the form is in the New project dialog
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New…
}

async function compositions(page: Page) {
  await page.getByTestId("nav-compositions").click();
  await expect(lib(page)).toHaveAttribute("data-context", "project");
}

async function openList(page: Page) {
  if ((await lib(page).getAttribute("data-library")) === "open") return;
  // V4: a project's Compositions opens on its gallery while it has none; the gallery is then the list, and holds New
  // composition.
  // Wait for whichever the workspace shows once the project's list has loaded: the gallery, or the editor's opener.
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (await gallery.isVisible()) return;
  if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) === "open") {
    await page.keyboard.press("Escape");
    await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
  }
  const opener = page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library"));
  await expect(opener).toBeVisible({ timeout: 30_000 });
  await opener.click();
  await expect(lib(page)).toHaveAttribute("data-library", "open");
}

async function closeDrawers(page: Page) {
  if ((await lib(page).getAttribute("data-layout")) !== "narrow") return;
  for (const panel of ["library", "inspector"] as const) {
    if ((await lib(page).getAttribute(`data-${panel}`)) === "open") {
      await page.keyboard.press("Escape");
      await expect(lib(page)).toHaveAttribute(`data-${panel}`, "closed");
    }
  }
}

async function newComposition(page: Page, name: string, purpose: string) {
  await openList(page);
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

/** Insert `component` labelled `label` inside the element at `at`, through Structure and the insert dialog. */
async function insert(page: Page, at: string, component: string, label: string) {
  await openList(page);
  await page.getByTestId("view-structure").click();
  await page.getByTestId(`structure-${at}`).click();
  await page.getByTestId("tt-add").click();
  await page.getByTestId("tt-pos-inside").check();
  await page.getByTestId(`tt-component-${component}`).check();
  await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
}

/** The populated long-name project of PLAN.md section 3: a notification-settings composition, checked. */
async function northwind(page: Page) {
  await newProject(page, LONG, "shadcn");
  await compositions(page);
  await newComposition(page, "Notification settings", "preference-settings");
  await insert(page, "start@1", "shadcn-select", "How often");
  await insert(page, "start@1", "shadcn-switch", "Email me a summary");
  await insert(page, "start@", "card-footer", "Send a test email");
  await expect(status(page)).toContainText("Draft · not checked");
  await page.getByTestId("draft-run-checks").click();
  await expect(status(page)).toHaveAttribute("data-checks", "pass");
  await settled(page);
}

async function sample(page: Page, composition = "hotel-results") {
  await openSample(page);
  await settled(page);
  await openList(page);
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await settled(page);
  await closeDrawers(page);
}

async function setPanels(page: Page, want: "none" | "library" | "inspector" | "both") {
  for (const panel of ["library", "inspector"] as const) {
    const t = page.getByTestId(`toggle-${panel}`);
    const should = want === "both" || want === panel;
    if (((await t.getAttribute("aria-expanded")) === "true") !== should) await t.click();
  }
  for (const panel of ["library", "inspector"] as const) await expect(page.getByTestId(`toggle-${panel}`)).toHaveAttribute("aria-expanded", String(want === "both" || want === panel));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** The toolbar's controls that are drawn, each with the vertical centre of its box. */
const toolbarRow = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>('[data-testid="version-bar"]');
    if (!bar) return null;
    // V6d (criterion 19): the bar's title is the page's h1.
    const drawn = [...bar.querySelectorAll<HTMLElement>("h1, button, select")].filter((e) => e.getClientRects().length && !e.closest("[hidden], [role='menu']"));
    const centre = (e: HTMLElement) => {
      const r = e.getBoundingClientRect();
      return Math.round(r.top + r.height / 2);
    };
    const named = drawn.map((e) => ({ id: e.dataset.testid ?? e.tagName.toLowerCase(), y: centre(e) }));
    const ys = named.map((n) => n.y);
    // The canvas tool stays on the examples' line, beside the examples it acts on (D1.1a's C2).
    const select = document.querySelector<HTMLElement>('[data-testid="select-mode"]');
    const chips = document.querySelector<HTMLElement>('[data-testid="scenario-chips"]');
    const selectOnExamplesLine = !!select && !!chips && !bar.contains(select) && Math.abs(centre(select) - centre(chips)) <= 12;
    // The name gives way first: the status's sentence wraps only once the name is at its minimum, 5em. The sentence is
    // a flex item, a single box, so its lines are counted from its height.
    const sentence = bar.querySelector<HTMLElement>('[data-testid="version-status"] > span:last-child');
    const statusLines = sentence ? Math.round(sentence.getBoundingClientRect().height / parseFloat(getComputedStyle(sentence).lineHeight)) : 0;
    const title = bar.querySelector<HTMLElement>(".cl-title");
    const titleAtMinimum = !!title && title.getBoundingClientRect().width <= 5 * parseFloat(getComputedStyle(title).fontSize) + 1;
    return { named, spread: Math.max(...ys) - Math.min(...ys), overflow: document.documentElement.scrollWidth - innerWidth, selectOnExamplesLine, statusLines, titleAtMinimum };
  });

test.describe("V3.1 and V3.2: one status and one primary action, in the toolbar", () => {
  test("a project's composition through its states: the toolbar says each one and offers its one next step", async ({ page, a2uiVersion }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    const primary = page.locator('[data-testid="version-bar"] [data-primary="true"]');
    const at = async (sentence: string | RegExp, action: string | null) => {
      await expect(toolbar(page).getByTestId("version-status")).toContainText(sentence);
      if (action) await expect(primary).toHaveAttribute("data-testid", action);
      else await expect(primary).toHaveCount(0);
    };
    await at("Draft · checks pass", "draft-approve");
    await expect(primary).toHaveText(`Approve for A2UI ${a2uiVersion}…`);
    await insert(page, "start@1", "shadcn-switch", "Email me a summary");
    // An edit makes a new definition, which has not been checked (the words D1.1a gave this state).
    await at("Draft · not checked", "draft-run-checks");
    await primary.click();
    await at("Draft · checks pass", "draft-approve");
    await primary.click();
    await confirmApproval(page);
    await at(`Approved on this device for A2UI ${a2uiVersion}`, "create-draft");
    await openVersionMenu(page);
    await page.getByTestId("version-withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await at("Approval withdrawn on this device", "primary-restore");
    await expect(primary).toHaveText("Restore approval…");
  });

  test("an Astryx project's refused draft: the toolbar says how many examples fail and offers to show them", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Onboarding", "astryx");
    await compositions(page);
    await newComposition(page, "Newsletter sign-up", "data-collection");
    await expect(toolbar(page).getByTestId("version-status")).toContainText("Draft · 1 example fails");
    await expect(toolbar(page).locator('[data-primary="true"]')).toHaveAttribute("data-testid", "draft-show-fails");
    // On a phone, where the status wraps, the count stays with its noun: "1 example fails" is never split across lines.
    await page.setViewportSize({ width: 390, height: 844 });
    await closeDrawers(page);
    const lines = await toolbar(page)
      .getByTestId("version-status")
      .evaluate((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const at = n.textContent!.indexOf("1 example fails");
          if (at < 0) continue;
          const range = document.createRange();
          range.setStart(n, at);
          range.setEnd(n, at + "1 example fails".length);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        }
        return -1;
      });
    expect(lines, "the lines \"1 example fails\" takes").toBe(1);
  });
});

test.describe("V3.3: the toolbar is one row from 1024 px; secondary tools are in More", () => {
  test("one row at 1024, 1280 and 1440 px, approved and draft, in every panel configuration, with nothing overflowing", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    const matrix: Array<[number, number, Array<"none" | "library" | "inspector" | "both">]> = [
      [1440, 900, ["none", "library", "inspector", "both"]],
      [1280, 800, ["none", "library", "inspector"]],
      [1024, 768, ["none", "library", "inspector"]],
    ];
    await page.getByTestId("create-draft").click();
    await expect(status(page)).toHaveAttribute("data-standing", "draft");
    const draft = Number(await page.getByTestId("version-select").getAttribute("data-version"));
    for (const [w, h, configs] of matrix) {
      await page.setViewportSize({ width: w, height: h });
      for (const version of [4, draft]) {
        await chooseVersion(page, version);
        for (const config of configs) {
          await setPanels(page, config);
          const row = await toolbarRow(page);
          const where = `${w} v${version} ${config}`;
          expect(row, where).not.toBeNull();
          const ids = row!.named.map((n) => n.id);
          for (const id of ["cl-canvas-title", "version-select", "version-status", "more-tools", "toggle-library", "toggle-inspector"]) expect(ids.includes(id) || (id === "cl-canvas-title" && ids.includes("h1")), `${where}: ${id}`).toBe(true);
          expect(row!.selectOnExamplesLine, `${where}: Select on the examples' line`).toBe(true);
          expect(row!.statusLines === 1 || row!.titleAtMinimum, `${where}: the status wraps (${row!.statusLines} lines) before the name is at its minimum`).toBe(true);
          expect(row!.spread, `${where}: ${JSON.stringify(row!.named)}`).toBeLessThanOrEqual(8);
          expect(row!.overflow, where).toBe(0);
        }
      }
    }
  });

  test("the long-name project: the name gives way before the status, at 1024 and 1280 px with a panel open, at 1280 px side by side and at 1440 px with both", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await northwind(page);
    // One panel before narrowing, so that this test does not depend on what narrowing does with two (decision 15's test).
    await setPanels(page, "library");
    const check = async (where: string) => {
      const row = await toolbarRow(page);
      expect(row, where).not.toBeNull();
      expect(row!.statusLines === 1 || row!.titleAtMinimum, `${where}: the status wraps (${row!.statusLines} lines) before the name is at its minimum`).toBe(true);
      expect(row!.spread, `${where}: ${JSON.stringify(row!.named)}`).toBeLessThanOrEqual(8);
      expect(row!.overflow, where).toBe(0);
    };
    for (const [w, h] of [[1024, 768], [1280, 800]] as const) {
      await page.setViewportSize({ width: w, height: h });
      for (const config of ["library", "inspector"] as const) {
        await setPanels(page, config);
        await check(`${w} ${config}`);
      }
    }
    // From 1280 px both panels may stay open side by side (J2): the tightest row the toolbar has.
    const pair = page.getByTestId("panels-both");
    await pair.click();
    await expect(pair).toHaveAttribute("aria-pressed", "true");
    await setPanels(page, "both");
    await check("1280 side by side");
    await pair.click();
    await expect(pair).toHaveAttribute("aria-pressed", "false");
    await page.setViewportSize({ width: 1440, height: 900 });
    await setPanels(page, "both");
    await check("1440 both");
  });

  test("More is labelled, opens and closes from the keyboard, holds Fit width, and gives focus back", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    await sample(page);
    const more = page.getByTestId("more-tools");
    await expect(more).toHaveAccessibleName("More tools");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("fit-width")).toBeHidden();
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("more-tools-panel")).toHaveAccessibleName("More tools");
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("fit-width")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("fit-width")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(more).toBeFocused();
    // The A2UI version a composition is previewed in is not hidden: it stays on the examples' line, beside the outcome.
    await expect(page.getByTestId("a2ui-version-select")).toBeVisible();
    const sameLine = await page.evaluate(() => {
      const a = document.querySelector('[data-testid="a2ui-version-select"]')!.getBoundingClientRect();
      const b = document.querySelector('[data-testid="check-pill"]')!.getBoundingClientRect();
      return Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)) <= 12;
    });
    expect(sameLine).toBe(true);
  });

  test("on a tablet the examples' line is one row, and an edge with more examples beyond it says so", async ({ page }) => {
    // V3 put the tablet's examples' line on one row (section 2), so the Sample's five examples scroll within it, as
    // they do on a desktop with a panel open and on a phone. Both of those mark an edge with more beyond it; the first
    // V3 build did not on a tablet, and two of the five examples were out of sight with nothing to say so (decision 17).
    await page.setViewportSize({ width: 820, height: 1180 });
    await start(page);
    await sample(page);
    await closeDrawers(page);
    const line = await page.evaluate(() => {
      const chips = document.querySelector('[data-testid="scenario-chips"]') as HTMLElement;
      const wrap = chips.parentElement!;
      const row = (s: string) => Math.round(document.querySelector(s)!.getBoundingClientRect().top + document.querySelector(s)!.getBoundingClientRect().height / 2);
      return {
        scrolls: chips.scrollWidth > chips.clientWidth + 1,
        oneRow: Math.abs(row('[data-testid="scenario-chips"]') - row('[data-testid="check-pill"]')) <= 12,
        endCue: getComputedStyle(wrap, "::after").content,
        startCue: getComputedStyle(wrap, "::before").content,
      };
    });
    expect(line.oneRow, "the examples, their outcome and the A2UI version share a row").toBe(true);
    expect(line.scrolls, "the Sample's five examples need more room than the row has").toBe(true);
    expect(line.endCue, "the end edge says there are more examples").toBe('"›"');
    expect(line.startCue, "nothing is before the first example").toBe("none");
    // Scrolled to the end, the cue moves to the start edge.
    await page.getByTestId("scenario-chips").evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect.poll(() => page.getByTestId("scenario-chips").evaluate((el) => getComputedStyle(el.parentElement!, "::before").content)).toBe('"‹"');
    await expect.poll(() => page.getByTestId("scenario-chips").evaluate((el) => getComputedStyle(el.parentElement!, "::after").content)).toBe("none");
  });
});

test.describe("V3.4: the approval ledger", () => {
  test("the status opens the Approval section below the inspector's tabs, which stay at the panel's top edge with nothing scrolled showing above them", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await northwind(page);
    for (const [w, h] of [[1440, 900], [390, 844]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await closeDrawers(page);
      await status(page).click();
      await expect(page.locator("#cl-approval-section")).toBeInViewport();
      const at = () =>
        page.evaluate(() => {
          const panel = document.querySelector<HTMLElement>("#cl-inspector")!;
          const p = panel.getBoundingClientRect();
          const t = panel.querySelector<HTMLElement>(".cl-tabs")!.getBoundingClientRect();
          const section = document.querySelector<HTMLElement>("#cl-approval-section")!.getBoundingClientRect();
          return { scrolled: panel.scrollTop > 0, gap: Math.round(t.top - p.top - parseFloat(getComputedStyle(panel).borderTopWidth)), below: Math.round(section.top - t.bottom) };
        });
      await expect.poll(async () => (await at()).scrolled, `${w}: the inspector has scrolled to the Approval section`).toBe(true);
      await expect.poll(async () => (await at()).gap, `${w}: the tabs are at the panel's top edge`).toBeLessThanOrEqual(0);
      expect((await at()).below, `${w}: the section starts below the tabs`).toBeGreaterThanOrEqual(0);
    }
  });

  test("a project has no Approval tab: its standing, its approvals by A2UI version, where approval goes, withdrawal and restoration are each in their new place", async ({ page, a2uiVersion }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    // The tab is gone, for a draft and for an approved version.
    await expect(page.getByTestId("tab-publish")).toHaveCount(0);
    await expect(page.getByRole("tab", { name: /approval/i })).toHaveCount(0);
    // At rest, the standing is read in the toolbar, without opening anything.
    await expect(status(page)).toContainText("Draft · checks pass");
    // The status opens the Checks tab at its Approval section, which says what the Approval tab said.
    await status(page).click();
    await expect(page.getByTestId("tab-checks")).toHaveAttribute("aria-selected", "true");
    const section = page.getByTestId("approval-section");
    await expect(section).toBeVisible();
    await expect(section.getByRole("heading", { name: "Approval", exact: true })).toBeVisible();
    await expect(section.getByTestId("publish-this-version")).toContainText("v1 is a draft on this device. Passing checks does not approve it.");
    await expect(section.getByTestId("approval-scope")).toContainText("Approval here is on this device only: a person’s decision for this project. It is not an authority’s approval.");
    await expect(section.getByTestId("approval-by-version").locator(`[data-a2ui="${a2uiVersion}"]`)).toHaveAttribute("data-approval", "draft");
    await expect(section.getByTestId("project-approval-note")).toContainText("Nowhere. Approving here records a person’s decision in this browser, for this project.");
    await expect(section.getByRole("button", { name: /send for review|publish/i })).toHaveCount(0);
    // Approve: the standing, per A2UI version, follows; the version menu lists it with where it was approved.
    await page.locator('[data-testid="version-bar"] [data-primary="true"]').click();
    await confirmApproval(page);
    await expect(status(page)).toHaveAttribute("data-standing", "device");
    await expect(section.getByTestId("publish-this-version")).toContainText("v1 was approved on this device. It can’t change; a further change needs a new draft.");
    await expect(section.getByTestId("approval-by-version").locator(`[data-a2ui="${a2uiVersion}"]`)).toHaveAttribute("data-approval", "device");
    await openVersionMenu(page);
    await expect(page.getByTestId("version-option-1")).toHaveAccessibleName(/v1.*Approved on this device/);
    // Withdrawal and restoration: started from the version menu, confirmed in the Approval section.
    await page.getByTestId("version-withdraw").click();
    await expect(section.getByTestId("withdraw-confirm")).toBeVisible();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(status(page)).toHaveAttribute("data-standing", "withdrawn");
    await expect(section.getByTestId("publish-this-version")).toContainText("v1's approval is withdrawn on this device.");
    await openVersionMenu(page);
    await page.getByTestId("version-restore").click();
    await expect(section.getByTestId("restore-confirm")).toBeVisible();
  });

  test("the Sample keeps its Publish panel, which says that publication needs a connected authority", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    await status(page).click();
    await expect(page.getByTestId("tab-publish")).toHaveText("Publish");
    await expect(page.getByTestId("tabpanel-publish")).toBeVisible();
    await expect(page.getByTestId("publication-note")).toContainText("Not published.");
  });

  test("at A2UI 1.0, approving an approved version for it is offered in the Approval section and in the toolbar", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    await page.locator('[data-testid="version-bar"] [data-primary="true"]').click();
    await confirmApproval(page);
    const other = (await page.getByTestId("a2ui-version-select").inputValue()) === "1.0" ? "0.9.1" : "1.0";
    await page.getByTestId("a2ui-version-select").selectOption(other);
    await expect(status(page)).toHaveAttribute("data-standing", "not-here");
    await expect(page.locator('[data-testid="version-bar"] [data-primary="true"]')).toHaveText(`Approve for A2UI ${other}…`);
    await status(page).click();
    await expect(page.getByTestId("approval-section").getByTestId("approve-protocol")).toHaveText(`Approve v1 for A2UI ${other}…`);
  });
});

test.describe("V3.5: the version menu", () => {
  test("a menu button: arrow keys, Home and End move; Escape closes and gives focus back; each version is named with its standing", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    const button = page.getByTestId("version-select");
    await expect(button).toHaveAttribute("aria-haspopup", "menu");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toHaveAccessibleName(/Version v4, Approved in the sample/);
    await button.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", { name: "Versions of Hotel results" });
    await expect(menu).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    // Focus starts on the version shown, which is checked.
    await expect(page.getByTestId("version-option-4")).toBeFocused();
    await expect(page.getByTestId("version-option-4")).toHaveAttribute("aria-checked", "true");
    const names = await menu.getByRole("menuitemradio").evaluateAll((items) => items.map((i) => i.textContent?.replace(/\s+/g, " ").trim()));
    expect(names).toEqual(["v4 Approved in the sample", "v3 Approved in the sample", "v1 Approved in the sample"]);
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("version-option-3")).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu.locator('[role^="menuitem"]').last()).toBeFocused();
    await page.keyboard.press("Home");
    await expect(page.getByTestId("version-option-4")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(menu.locator('[role^="menuitem"]').last()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    // Choosing a version: Enter opens, Down moves, Enter chooses; the menu closes and focus is back on the button.
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute("data-version", "3");
    await expect(button).toBeFocused();
    // Version actions are in the same menu, after the versions.
    await openVersionMenu(page);
    await expect(menu.getByRole("menuitem", { name: "Create draft from v3" })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Withdraw approval of v3…" })).toBeVisible();
    await page.keyboard.press("Escape");
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).include('[data-testid="version-bar"]').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });

  test("a pointer press outside closes it; on a phone it is the same control", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await sample(page, "hotel-search");
    await openVersionMenu(page);
    await expect(page.getByTestId("version-menu")).toBeVisible();
    await page.mouse.click(200, 820);
    await expect(page.getByTestId("version-menu")).toBeHidden();
    await chooseVersion(page, 1);
    await expect(status(page)).toHaveAttribute("data-standing", "private");
    await expect(status(page)).toContainText("asks for a private value");
  });
});

test.describe("V3.6 and V3.7: canvas share and the artboard's top", () => {
  test("1280 px with one panel open: the canvas keeps at least 60% of the width", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    await sample(page);
    for (const config of ["library", "inspector"] as const) {
      await setPanels(page, config);
      const share = await page.evaluate(() => document.querySelector(".cl-canvas")!.getBoundingClientRect().width / innerWidth);
      expect(share, config).toBeGreaterThanOrEqual(0.6);
    }
  });

  test("narrowing the window from 1440 px with both panels open keeps the one opened last: the canvas keeps its share and the toggles stay reachable", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    const expanded = async (library: boolean, inspector: boolean) => {
      await expect(page.getByTestId("toggle-library")).toHaveAttribute("aria-expanded", String(library));
      await expect(page.getByTestId("toggle-inspector")).toHaveAttribute("aria-expanded", String(inspector));
    };
    const share = () => page.evaluate(() => document.querySelector(".cl-canvas")!.getBoundingClientRect().width / innerWidth);
    await setPanels(page, "library");
    await page.getByTestId("toggle-inspector").click();
    await expanded(true, true);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expanded(false, true);
    expect(await share(), "1280, the inspector kept").toBeGreaterThanOrEqual(0.6);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByTestId("toggle-library").click();
    await expanded(true, true);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expanded(true, false);
    expect(await share(), "1024, the library kept").toBeGreaterThanOrEqual(0.6);
    for (const panel of ["library", "inspector"]) await page.getByTestId(`toggle-${panel}`).click({ trial: true, timeout: 2000 });
  });

  for (const [w, h, limit] of [
    [1440, 900, 190],
    [820, 1180, 250],
    [390, 844, 300],
  ] as const) {
    test(`${w} × ${h}: on the populated long-name project, the artboard starts within ${limit} px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page);
      await northwind(page);
      await page.setViewportSize({ width: w, height: h });
      await closeDrawers(page);
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        document.querySelector(".cl-canvas")?.scrollTo(0, 0);
      });
      const top = await page.evaluate(() => Math.round(document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!.getBoundingClientRect().top));
      expect(top).toBeLessThanOrEqual(limit);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
});

test.describe("V3.8: both panels, and resizing", () => {
  test("1440 px, both open: each panel resizes by pointer and keyboard within its bounds, and the canvas keeps its minimum", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    await setPanels(page, "both");
    const width = (id: string) => page.evaluate((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().width), id);
    for (const [panel, selector, sign] of [
      ["library", "#cl-library", 1],
      ["inspector", "#cl-inspector", -1],
    ] as const) {
      const handle = page.getByTestId(`resize-${panel}`);
      await expect(handle).toHaveAttribute("role", "separator");
      await expect(handle).toHaveAttribute("aria-orientation", "vertical");
      await expect(handle).toHaveAccessibleName(panel === "library" ? /Compositions panel width/ : /Inspector width/);
      const min = Number(await handle.getAttribute("aria-valuemin"));
      const max = Number(await handle.getAttribute("aria-valuemax"));
      const before = await width(selector);
      expect(Number(await handle.getAttribute("aria-valuenow"))).toBe(before);
      // Keyboard: one step wider, then Home and End go to the bounds.
      await handle.focus();
      await page.keyboard.press(sign > 0 ? "ArrowRight" : "ArrowLeft");
      await expect.poll(() => width(selector)).toBe(before + 16);
      await page.keyboard.press("End");
      await expect.poll(() => width(selector)).toBe(max);
      await page.keyboard.press("Home");
      await expect.poll(() => width(selector)).toBe(min);
      // Pointer: dragged 60 px wider, then far past the bound, which holds.
      const box = (await handle.boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + sign * 60, y, { steps: 4 });
      await page.mouse.up();
      await expect.poll(() => width(selector)).toBe(min + 60);
      await page.mouse.move(x + sign * 60, y);
      await page.mouse.down();
      await page.mouse.move(x + sign * 900, y, { steps: 6 });
      await page.mouse.up();
      await expect.poll(() => width(selector)).toBe(max);
      expect(await width(".cl-canvas")).toBeGreaterThanOrEqual(480);
    }
    // Both at their widest still leave the canvas its minimum.
    expect(await width(".cl-canvas")).toBeGreaterThanOrEqual(480);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
});
