/**
 * V1: one application bar (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 4; NAVIGATION.md, alternative A).
 * Experimental build only. Agent-free and local: every request to /api is refused except the model list, which offers
 * only the scripted Build.
 *
 * - V1.1 Fit by measurement: one row when the content fits, two otherwise, never more; never a fixed width.
 * - V1.2 No overlap and no horizontal page overflow, from 320 to 1920 px, with a long and a short name.
 * - V1.3 No vertical stack of destinations.
 * - V1.4 The destination row scrolls well: the current destination in view, a focused one scrolled wholly into view,
 *   an edge marked only when more lies beyond it.
 * - V1.5 44 px targets, 12 px text.
 * - V1.6 Full keyboard access, in visual order, with aria-current on the current destination.
 * - V1.7 A stable height across destinations.
 * - V1.8 Projects and the device-local marker survive at 390 and 320 px, the marker drawn whole at every width; the full
 *   name is in the chip.
 * - V1.9 Three contexts: Projects, a project, the Sample.
 * - V1.10 The Sample leaves the bar for its own section on Projects, in the same change.
 * - V1.11 Sticky only while the bar takes at most a fifth of the viewport's height, with the scroll padding following.
 * - V1.12 No axe finding on the bar in the three contexts.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { buildIsOpen, openNewProject, openOlderPage, openSample } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
const SHORT = "Leave";
// V4: 900 px is where the long name needs a second row and the short one does not (see V1.1 to V1.5 below).
const WIDTHS = [1920, 1440, 1400, 1366, 1360, 1280, 1024, 900, 820, 390, 320] as const;
/**
 * V4 (docs/repositioning/d1-publication/v4/V4.md, §6): the project's places, in the bar's order. Design system's views
 * are reached from its own toolbar in the page (`place-bar`), not from the bar: Catalog, Governance and Checks. The V5
 * review, condition V1: Build has no toolbar; its two older pages open from the Technical details under its list.
 */
const DESTINATIONS = ["build", "compositions", "design-system"] as const;
const VIEWS: Record<(typeof DESTINATIONS)[number], string[]> = {
  build: [],
  compositions: [],
  "design-system": ["inventory", "governance", "validate"],
};
const OLDER_PAGES = ["bw-open-surfaces", "bw-open-preview"] as const;

const bar = (page: Page) => page.getByTestId("app-bar");

async function start(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await expect(bar(page)).toHaveAttribute("data-settled", "true");
}

async function newProject(page: Page, name: string) {
  await page.getByTestId("nav-projects").click();
  await openNewProject(page); // V4: the form is in the New project dialog
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New…
  await expect(bar(page)).toHaveAttribute("data-context", "project");
}

/** The bar has fitted itself to the current width (it says the width it last measured). */
async function fitted(page: Page) {
  await page.waitForFunction(() => {
    const b = document.querySelector<HTMLElement>('[data-testid="app-bar"]');
    return !!b && b.dataset.fitWidth === String(b.clientWidth);
  });
}

/**
 * How far the device-local marker is cut by an ellipsis (V1.8), in px: 0 when it is drawn whole. Its text is measured
 * against every clipping box between it and the chip, so a marker that is in the page but cut to "This device …" fails.
 */
function keptCut(page: Page) {
  return page.getByTestId("scope-label").evaluate((e) => {
    const text = e.querySelector(".ab-chip__scope") ?? e;
    const right = text.getBoundingClientRect().right;
    let cut = 0;
    for (let a = text.parentElement; a && !a.matches(".ab-chip"); a = a.parentElement)
      if (getComputedStyle(a).overflowX !== "visible") cut = Math.max(cut, right - a.getBoundingClientRect().right);
    return Math.round(cut);
  });
}

/** Everything V1.1 to V1.5 measure, in one pass over the drawn bar. */
function measure(page: Page) {
  return page.evaluate(() => {
    const b = document.querySelector<HTMLElement>('[data-testid="app-bar"]')!;
    const r = (e: Element) => e.getBoundingClientRect();
    const shown = (e: Element) => r(e).width > 0 && r(e).height > 0 && getComputedStyle(e).visibility !== "hidden";
    const nav = b.querySelector("nav");
    const navBox = nav ? r(nav) : null;
    const dests = nav ? [...nav.querySelectorAll<HTMLElement>("button")] : [];
    // Every item a person sees or presses: the mark, the crumb, the chip, the group label, each destination and each utility.
    const items = [...b.querySelectorAll<HTMLElement>("button, [data-bar-item]")].filter(shown);
    let overlap = 0;
    const pairs: string[] = [];
    for (let i = 0; i < items.length; i++)
      for (let j = i + 1; j < items.length; j++) {
        const A = r(items[i]!), B = r(items[j]!);
        // A destination scrolled out of the row's view is clipped, not overlapping: compare what is drawn.
        const clipA = items[i]!.closest("nav") && navBox ? { left: Math.max(A.left, navBox.left), right: Math.min(A.right, navBox.right) } : A;
        const clipB = items[j]!.closest("nav") && navBox ? { left: Math.max(B.left, navBox.left), right: Math.min(B.right, navBox.right) } : B;
        const ox = Math.min(clipA.right, clipB.right) - Math.max(clipA.left, clipB.left);
        const oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (ox > 1 && oy > 1 && !items[i]!.contains(items[j]!) && !items[j]!.contains(items[i]!)) {
          overlap = Math.max(overlap, Math.round(ox));
          pairs.push(`${items[i]!.textContent?.trim().slice(0, 20)} × ${items[j]!.textContent?.trim().slice(0, 20)}`);
        }
      }
    const texts = [...b.querySelectorAll<HTMLElement>("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && shown(e) && !e.closest(".ab-sr, [aria-live]"));
    const targets = [...b.querySelectorAll<HTMLElement>("button")].filter(shown);
    // On two rows: how far below the first row's lowest item the rule between the destination groups starts, drawn
    // either as the group's border or as its ::before.
    const firstRow = items.filter((e) => !e.closest("nav"));
    const firstBottom = Math.max(...firstRow.map((e) => r(e).bottom));
    const ruleTops = [...b.querySelectorAll<HTMLElement>("nav .ab__group + .ab__group")].filter(shown).map((g) => {
      const before = getComputedStyle(g, "::before");
      if (parseFloat(getComputedStyle(g).borderLeftWidth) > 0) return r(g).top;
      return before.content && before.content !== "none" ? r(g).top + parseFloat(before.top) + parseFloat(before.marginTop) : Infinity;
    });
    return {
      ruleGap: Number(b.dataset.rows) === 2 && ruleTops.length ? Math.round(Math.min(...ruleTops) - firstBottom) : null,
      height: Math.round(r(b).height),
      rows: Number(b.dataset.rows),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overlap,
      pairs,
      destTops: dests.filter(shown).map((d) => Math.round(r(d).top)),
      minText: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
      minTargetHeight: Math.min(...targets.map((e) => r(e).height)),
      minTargetWidth: Math.min(...targets.map((e) => r(e).width)),
    };
  });
}

test.describe("V1: one application bar", () => {
  for (const [label, name] of [
    ["the long name", LONG],
    ["a short name", SHORT],
  ] as const) {
    test(`V1.1 to V1.5 and V1.8 with ${label}: fitted by measurement, no overlap or overflow, one row of destinations, 44 px targets and 12 px text`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page);
      await newProject(page, name);
      const rows: Record<number, number> = {};
      for (const w of WIDTHS) {
        await page.setViewportSize({ width: w, height: 900 });
        await fitted(page);
        const m = await measure(page);
        const where = `${w} px, ${label}`;
        rows[w] = m.rows;
        expect([1, 2], where).toContain(m.rows);
        // One row is one row of 44 px targets; two rows are two. Never a third.
        expect(m.height, where).toBeLessThanOrEqual(m.rows === 1 ? 64 : 112);
        expect(m.overlap, `${where}: ${m.pairs.join(", ")}`).toBe(0);
        expect(m.overflowX, where).toBeLessThanOrEqual(0);
        expect(new Set(m.destTops).size, `${where}: destination tops ${m.destTops.join(", ")}`).toBe(1);
        expect(m.minText, where).toBeGreaterThanOrEqual(12);
        expect(m.minTargetHeight, where).toBeGreaterThanOrEqual(44);
        expect(m.minTargetWidth, where).toBeGreaterThanOrEqual(44);
        // The rule between the screens and the design system stays clear of the row above it (found by inspection at
        // 820 px, where it ran up to the chip).
        if (m.ruleGap !== null) expect(m.ruleGap, `${where}: the groups' rule starts ${m.ruleGap} px below the first row`).toBeGreaterThanOrEqual(8);
        // V1.8: the full name is the chip's text (its accessible name) and its tooltip, wherever it is truncated.
        await expect(page.getByTestId("project-context")).toHaveAttribute("title", new RegExp(name));
        await expect(page.getByTestId("project-context")).toContainText(name);
        // The name truncates; where the work is kept never does (decision 2).
        expect(await keptCut(page), `${where}: "This device only" is cut`).toBeLessThanOrEqual(0);
        if (w <= 390) {
          await expect(page.getByTestId("nav-projects"), where).toBeVisible();
          await expect(page.getByTestId("scope-label"), where).toBeVisible();
          await expect(page.getByTestId("scope-label"), where).toHaveText("This device only");
        }
      }
      // The switch follows the content, not the width. V4: with three places, 1024 px and wider hold both names on one
      // row. V6a (criterion 18): with Export in the chip's details, 900 px holds the long name on one row too.
      expect(rows[1440]).toBe(1);
      expect(rows[1920]).toBe(1);
      expect(rows[1024]).toBe(1);
      expect(rows[900]).toBe(1);
      expect(rows[390]).toBe(2);
    });
  }

  for (const w of [390, 320] as const)
    test(`V1.4 at ${w} px: the current destination is in view, a focused one scrolls wholly into view, and the edges say where more lies`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 844 });
      await start(page);
      await newProject(page, LONG);
      await fitted(page);
      const nav = bar(page).locator("nav");
      const inView = (id: string) =>
        page.evaluate((id) => {
          const n = document.querySelector('[data-testid="app-bar"] nav')!.getBoundingClientRect();
          const d = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
          return d.left >= n.left - 0.5 && d.right <= n.right + 0.5;
        }, id);
      // V4: the three places fit the row even at 320 px, so neither edge says there is more.
      for (const d of DESTINATIONS) expect(await inView(`nav-${d}`), `nav-${d} at ${w} px`).toBe(true);
      await expect(nav).not.toHaveAttribute("data-more-end", "true");
      await expect(nav).not.toHaveAttribute("data-more-start", "true");
      // The last place, opened, is wholly in view, and stays so when it is what the page opens on.
      await page.getByTestId("nav-design-system").click();
      await expect(page.getByTestId("nav-design-system")).toHaveAttribute("aria-current", "page");
      await expect.poll(() => inView("nav-design-system")).toBe(true);
      await expect(nav).not.toHaveAttribute("data-more-start", "true");
      await expect(nav).not.toHaveAttribute("data-more-end", "true");
      await page.getByTestId("nav-compositions").click();
      await expect(page.getByTestId("composition-library")).toBeVisible();
      await page.reload();
      await expect(bar(page)).toHaveAttribute("data-settled", "true");
      await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
      await expect.poll(() => inView("nav-compositions")).toBe(true);
      // Every destination, focused by keyboard, is wholly in view.
      await page.getByTestId("nav-projects").focus();
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Tab");
        const id = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? "");
        if (!id.startsWith("nav-") || id === "nav-settings") continue;
        expect(await inView(id), `${id} focused at ${w} px`).toBe(true);
        if (id === "nav-design-system") break;
      }
    });

  test("V1.6: every control on the bar is reached by Tab in visual order, with a visible focus and aria-current", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, SHORT);
    await fitted(page);
    await page.getByTestId("skip-link").focus();
    const order: string[] = [];
    const outlines: string[] = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      const { id, outline, inBar } = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement;
        const s = getComputedStyle(a);
        return { id: a.getAttribute("data-testid") ?? a.tagName, outline: `${s.outlineStyle} ${s.outlineWidth}`, inBar: !!a.closest('[data-testid="app-bar"]') };
      });
      if (!inBar) break;
      order.push(id);
      outlines.push(outline);
    }
    // V6a (criterion 18): the chip is a button that holds the project's details and Export, so it is in the order and
    // Export is not.
    expect(order).toEqual(["brand-home", "nav-projects", "project-context", ...DESTINATIONS.map((d) => `nav-${d}`), "nav-settings"]);
    for (const [i, o] of outlines.entries()) expect(o, order[i]).not.toMatch(/^none|0px$/);
    // The order is the visual order: each control starts at or after the one before it, row by row.
    const boxes = await page.evaluate((ids) => ids.map((id) => document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect().left), order);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!, order[i]).toBeGreaterThan(boxes[i - 1]!);
    await expect(page.getByTestId("nav-build")).toHaveAttribute("aria-current", "page");
    await expect(bar(page).locator('[aria-current="page"]')).toHaveCount(1);
    // V4: the bar holds the three places, ungrouped; each place's views are its own toolbar's, not the bar's.
    await expect(bar(page).locator("nav").getByRole("button")).toHaveText(["Build", "Compositions", "Design system"]);
    await expect(bar(page).getByRole("group")).toHaveCount(0);
    await expect(bar(page).getByText("Design system", { exact: true })).toBeVisible();
    // The V5 review, V1: Build has one navigation model, its workspace; no toolbar of Create, Surfaces, Preview, Flows.
    await expect(page.getByTestId("place-bar")).toHaveCount(0);
  });

  for (const w of [1440, 1366, 820, 390] as const)
    test(`V1.7 at ${w} px: the bar keeps its height on every destination of a project and of the Sample`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await start(page);
      await newProject(page, LONG);
      const heights: Record<string, number> = {};
      // V4: every place, and every view of it from the place's own toolbar.
      for (const d of DESTINATIONS) {
        await page.getByTestId(`nav-${d}`).click();
        await expect(page.getByTestId(`nav-${d}`)).toHaveAttribute("aria-current", "page");
        if (d === "compositions") await expect(page.getByTestId("composition-library")).toBeVisible();
        await fitted(page);
        heights[d] = (await measure(page)).height;
        for (const v of VIEWS[d]) {
          // V6c (criterion 8): Design system's views are in its own rail, a sheet on a narrow screen.
          const view = page.getByTestId("ds-rail").getByTestId(`nav-${v}`);
          if (!(await view.isVisible())) await page.getByTestId("ds-toggle-rail").click();
          await view.click();
          await expect(page.getByTestId(`nav-${v}`)).toHaveAttribute("aria-current", "page");
          await expect(page.getByTestId(`nav-${d}`)).toHaveAttribute("aria-current", "page");
          await fitted(page);
          heights[`${d}/${v}`] = (await measure(page)).height;
        }
        if (d !== "build") continue;
        for (const link of OLDER_PAGES) {
          await openOlderPage(page, link);
          await expect(page.getByTestId("place-older")).toBeVisible();
          await expect(page.getByTestId("nav-build")).toHaveAttribute("aria-current", "page");
          await fitted(page);
          heights[`build/${link}`] = (await measure(page)).height;
          await page.getByTestId("place-older-back").click();
          // V6a, R1: back in Build, focus is on the link that opened the page, so a narrow layout's list sheet is open
          // again, over the bar. Close it, as a person would, before the bar's next destination.
          if (w < 900) {
            await expect(page.getByTestId(link)).toBeFocused();
            await page.getByTestId("bw-list-close").click();
          }
        }
      }
      expect(new Set(Object.values(heights)).size, JSON.stringify(heights)).toBe(1);
      await openSample(page);
      const sample: Record<string, number> = {};
      for (const s of ["compositions", "playground", "agents"]) {
        await page.getByTestId(`seg-${s}`).click();
        await expect(page.getByTestId(`seg-${s}`)).toHaveAttribute("aria-current", "page");
        await fitted(page);
        sample[s] = (await measure(page)).height;
      }
      expect(new Set(Object.values(sample)).size, JSON.stringify(sample)).toBe(1);
    });

  for (const w of [1440, 390, 320] as const)
    test(`V1.9 and V1.12 at ${w} px: Projects, a project and the Sample, each in the same bar, axe-clean`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await start(page);
      const axe = async (where: string) => {
        const r = await new AxeBuilder({ page }).include('[data-testid="app-bar"]').withTags(TAGS).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), where).toEqual([]);
      };
      // Projects: the mark, Projects (current) and Settings; no chip, no destinations.
      await expect(bar(page)).toHaveAttribute("data-context", "projects");
      await expect(page.getByTestId("nav-projects")).toHaveAttribute("aria-current", "page");
      await expect(bar(page).locator("button")).toHaveCount(3);
      await expect(bar(page).getByTestId("project-context")).toHaveCount(0);
      await axe("Projects");
      // A project: the crumb, the chip with where it is kept and its design system, its three places (V4), Export.
      await newProject(page, LONG);
      await expect(page.getByTestId("project-context")).toContainText("shadcn/ui");
      await expect(page.getByTestId("scope-label")).toHaveAttribute("data-scope", "project");
      expect(await keptCut(page), "the project's marker is cut").toBeLessThanOrEqual(0);
      for (const d of DESTINATIONS) await expect(bar(page).getByTestId(`nav-${d}`)).toHaveCount(1);
      for (const v of Object.values(VIEWS).flat()) await expect(bar(page).getByTestId(`nav-${v}`), `nav-${v} is not the bar's`).toHaveCount(0);
      // V6a (criterion 18): Export is in the chip's details, and the chip's name says so.
      await expect(bar(page).getByTestId("project-export")).toHaveCount(0);
      // A6.3b: Save a copy… replaces Export in this build (an agent's project keeps Export).
      await expect(page.getByTestId("project-context")).toHaveAccessibleName(/Save a copy/);
      const style = (id: string) =>
        page.getByTestId(id).evaluate((e) => {
          const s = getComputedStyle(e);
          return [s.fontFamily, s.fontSize, s.textTransform, Math.round(e.getBoundingClientRect().height)].join(" ");
        });
      const projectDestination = await style("nav-build");
      await axe("a project");
      // The Sample: its own chip, and its own destinations in the bar, drawn as a project's are.
      await openSample(page);
      await expect(page.getByTestId("scope-label")).toHaveText("Astryx sample · This device only");
      await expect(bar(page).getByTestId("scope-label")).toBeVisible();
      expect(await keptCut(page), "the Sample's marker is cut").toBeLessThanOrEqual(0);
      for (const s of ["compositions", "playground", "agents"]) await expect(bar(page).locator("nav").getByTestId(`seg-${s}`)).toBeVisible();
      expect(await style("seg-compositions")).toBe(projectDestination);
      for (const id of ["project-context", "project-export", "nav-build", "nav-library"]) await expect(bar(page).getByTestId(id), id).toHaveCount(0);
      // Every button's own text, whether its word is drawn at this width or gives way to its icon (V1.1).
      await expect(bar(page).locator("button")).toHaveText([/Composer/, /Projects/, /Compositions/, /Playground/, /Agents/, /Settings/]);
      await axe("the Sample");
    });

  // V4 (V4.md, §2): the Sample's entry is the first of Explore, after the designer's own work (Start here on a first
  // visit, Your projects after) and before the read-only examples; it is not one of them.
  test("V1.10: the Sample has its own entry on Projects, between the designer's projects and the examples, and it opens the Sample and the Playground", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const section = page.getByTestId("projects-library-entry");
    await expect(section.getByRole("heading", { name: "Sample" })).toBeVisible();
    await expect(section).toContainText("Astryx sample");
    // Its own section: after the designer's projects, before the read-only examples, and neither of them.
    const placed = async (where: string, own = "your-projects-h") => {
      await expect(section, where).toHaveCount(1);
      const order = await page.evaluate((own) => {
        const ids = [own, "projects-library-entry", "projects-examples"];
        const nodes = ids.map((id) => document.getElementById(id) ?? document.querySelector(`[data-testid="${id}"]`));
        return nodes.slice(1).map((n, i) => !!(nodes[i]!.compareDocumentPosition(n!) & Node.DOCUMENT_POSITION_FOLLOWING));
      }, own);
      expect(order, where).toEqual([true, true]);
    };
    await placed("a first visit", "projects-start");
    await expect(section).toContainText("Sample · this device only");
    await expect(section.locator('[data-testid^="example-open-"]')).toHaveCount(0);
    // The bar has no Sample anywhere, in any context.
    await expect(bar(page).getByText("Sample", { exact: true })).toHaveCount(0);
    await expect(bar(page).getByTestId("nav-library")).toHaveCount(0);
    await expect(section.getByTestId("nav-library")).toHaveText("Open the Sample");
    await section.getByTestId("nav-library").click();
    await expect(bar(page)).toHaveAttribute("data-context", "sample");
    await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
    await page.getByTestId("nav-projects").click();
    await expect(bar(page)).toHaveAttribute("data-context", "projects");
    await page.getByTestId("projects-playground-entry").click();
    await expect(bar(page)).toHaveAttribute("data-context", "sample");
    await expect(page.getByTestId("seg-playground")).toHaveAttribute("aria-current", "page");
    // The section keeps its place whenever the Projects page is drawn again: back from a project, and after a reload.
    await newProject(page, SHORT);
    await page.getByTestId("nav-projects").click();
    await placed("back from a project");
    await page.reload();
    await expect(bar(page)).toHaveAttribute("data-settled", "true");
    await page.getByTestId("nav-projects").click();
    await placed("after a reload");
  });

  for (const [w, h, sticky] of [
    [1440, 900, true],
    [390, 844, true],
    // V4: three places hold one row at 1280 px, a fifth of 400 px or less. V6a (criterion 18): with Export in the chip's
    // details, the long name holds one row at 900 px too; at 390 px its two rows are more than a fifth.
    [1280, 400, true],
    [900, 400, true],
    [390, 400, false],
    [320, 256, false],
  ] as const)
    test(`V1.11 at ${w} × ${h}: the bar is ${sticky ? "sticky, and a focused control is never under it" : "static, taking more than a fifth of the window"}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await start(page);
      await newProject(page, LONG);
      await page.getByTestId("nav-projects").click();
      await fitted(page);
      const state = await page.evaluate(() => {
        const b = document.querySelector<HTMLElement>('[data-testid="app-bar"]')!;
        return { position: getComputedStyle(b).position, height: b.getBoundingClientRect().height, pad: document.documentElement.style.scrollPaddingTop };
      });
      expect(state.height <= h / 5, `bar ${state.height} px in ${h}`).toBe(sticky);
      expect(state.position).toBe(sticky ? "sticky" : "static");
      expect(state.pad).toBe(sticky ? `${Math.round(state.height) + 8}px` : "");
      if (sticky) {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        // V4: the Projects page's first control is its New project button (the form is in a dialog).
        await page.getByTestId("new-project-open").focus();
        const [field, b] = await page.evaluate(() => [document.querySelector('[data-testid="new-project-open"]')!.getBoundingClientRect().top, document.querySelector('[data-testid="app-bar"]')!.getBoundingClientRect().bottom]);
        expect(field, "the focused control starts below the bar").toBeGreaterThanOrEqual(b!);
      }
    });

  // A sticky bar can be pressed from anywhere on a long page. The destination it opens starts at its own top, as a new
  // page would, not at the offset the last one was left at (found by inspection at 390 × 844: Projects opened 1,743 px
  // down, in the examples, when pressed from the foot of Settings).
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ] as const)
    test(`V1.11 at ${w} × ${h}: a destination pressed on the sticky bar, or the Sample opened from Projects, starts at its top`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await start(page);
      await newProject(page, SHORT);
      const top = () => page.evaluate(() => Math.round(window.scrollY));
      // A person swipes the destination row to a destination and taps it where it is drawn; the window does not move.
      // Playwright's click scrolls its target into view first, which for a button in a sticky bar's second row moves the
      // window to the bar's place in the page (seen at 390 px: 235 px to 0 before the press) and would hide what is
      // tested. So the row is swiped, and the pointer pressed at the button's drawn centre.
      const press = async (id: string) => {
        const box = await page.getByTestId(id).evaluate((b) => {
          const row = b.closest<HTMLElement>(".ab__dest");
          if (row) {
            const r = b.getBoundingClientRect(), edge = row.getBoundingClientRect();
            if (r.left < edge.left) row.scrollLeft -= edge.left - r.left + 8;
            else if (r.right > edge.right) row.scrollLeft += r.right - edge.right + 8;
          }
          const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, inView: r.top >= 0 && r.bottom <= innerHeight };
        });
        expect(box.inView, `${id} is drawn in the window`).toBe(true);
        await page.mouse.click(box.x, box.y);
      };
      /** From the foot of the current page, press `id`; the destination it opens (`ready` shown) starts at its top. */
      const fromFoot = async (id: string, ready: string, what: string, scrolls = true) => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        if (scrolls) expect(await top(), `${what}: the page was scrolled before the press`).toBeGreaterThan(0);
        await press(id);
        await expect(page.getByTestId(ready)).toBeVisible();
        // The page's height is still for ten frames, so a later move (the browser anchoring the scroll as the new
        // destination's content grows, found in the Sample's Playground) would show.
        await page.waitForFunction(
          () => {
            const w = window as unknown as { __h?: number; __n?: number };
            const h = document.documentElement.scrollHeight;
            w.__n = w.__h === h ? (w.__n ?? 0) + 1 : 0;
            w.__h = h;
            return w.__n >= 10;
          },
          null,
          { polling: "raf" },
        );
        expect(await top(), `${what}: opens at its top`).toBe(0);
      };
      // Settings and Projects are longer than the window at both sizes; Build may not be, so it is only arrived at.
      await press("nav-settings");
      await fromFoot("nav-projects", "new-project-open", "Projects, from the foot of Settings"); // V4: the form is in a dialog
      await fromFoot("nav-settings", "theme-neutral-light", "Settings, from the foot of Projects");
      await press("nav-projects");
      await fromFoot("nav-build", "build-frame", "Build, from the foot of Projects"); // V6b: Build opens on its workspace
      // The Sample's section is part of the Projects page, below the designer's own projects.
      await press("nav-projects");
      await page.getByTestId("nav-library").scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 200));
      expect(await top(), "the Sample's section was scrolled to").toBeGreaterThan(0);
      await page.getByTestId("nav-library").click();
      await expect(bar(page)).toHaveAttribute("data-context", "sample");
      expect(await top(), "the Sample opens at its top").toBe(0);
      await expect(page.getByTestId("version-select")).toBeVisible();
      // The Sample's own destinations, drawn in the bar by its workspace. On a phone its page scrolls; on a wide window
      // its frame fits the window, so there is no offset to keep and only the arrival is checked.
      const phone = w < 700;
      for (const seg of ["playground", "agents", "compositions"] as const) {
        await fromFoot(`seg-${seg}`, `seg-${seg}`, `the Sample's ${seg}`, phone);
        await expect(page.getByTestId(`seg-${seg}`)).toHaveAttribute("aria-current", "page");
      }
    });
});
