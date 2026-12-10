/**
 * B1, the compact journey toolbar (docs/repositioning/d1-publication/v6/ACCEPTANCE.md, section 7; the V6b review,
 * section 5.3, revised option B). Experimental build only, agent-free (e2e/v5.ts).
 *
 * Where V5's toolbar would wrap, a journey's toolbar is one row: the name block (the journey's name over its step
 * line) opens the list; a named View menu holds Overview, Storyboard and Screen; the mode switch reads Edit and Walk,
 * with full names; the Inspector toggle is unchanged. The step line moves into the name block and stays a heading
 * that takes focus. Walk through's introduction is shown on first use, then behind its "Nothing is sent" control.
 *
 * Measured acceptance, with a 38-character journey name:
 * - 390 x 844 and 360 x 740, Edit, Storyboard and Screen: the artboard starts at or under 160 px; one row; no
 *   sideways scroll; every toolbar control at least 44 x 44; the step line shows its count and at least 12 characters
 *   of the step's title.
 * - 320 x 568: the row may wrap rather than shrink a control; no sideways scroll; targets at least 44; the figure is
 *   recorded.
 * - 640 x 512 and 844 x 390: one row.
 * - Walk through at 390 x 844: the artboard starts at or under 220 px once the introduction has been shown.
 */
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import { SCREENS, newProject, screen, seed, start, type SeedFlow } from "./v5";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** 38 characters, as the review measured. */
const NAME = "Journey with every customer touchpoint";
const FLOW: SeedFlow = {
  id: "flow.b1",
  name: NAME,
  steps: [
    { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense" },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
    { id: "order", title: "Customer order detail", surfaceId: "ex.kept-order" },
  ],
};

/** The journey on the stage at `size`, in Edit, on its last step ("3/3  Customer order detail"), the page at its top. */
async function phoneJourney(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, `B1 ${size.width}`);
  await seed(page, id, { screens: [...SCREENS(), screen("ex.order-detail-summary", "ex.kept-order", "Customer order detail")], flows: [FLOW] });
  await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${FLOW.id}`).click();
  await expect(page.getByTestId("bw-list")).toBeHidden();
  await expect(page.getByTestId("bw-strip")).toBeVisible();
  await page.getByTestId("bw-strip").focus();
  await page.keyboard.press("End");
  await expect(page.getByTestId("bw-step-line")).toContainText("3 of 3");
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** The toolbar's visible controls, the artboard's top and any sideways scroll, in px from the window's top. */
const chrome = (page: Page) =>
  page.evaluate(() => {
    const toolbar = document.querySelector<HTMLElement>('[data-testid="build-toolbar"]')!;
    const controls = [...toolbar.querySelectorAll<HTMLElement>("button")]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const b = el.getBoundingClientRect();
        return { id: el.dataset.testid ?? el.textContent?.trim() ?? "", width: Math.round(b.width), height: Math.round(b.height), top: Math.round(b.top) };
      });
    const art = [...document.querySelectorAll<HTMLElement>('[data-testid="bw-stage"] [data-testid="bw-artboard"]')].find((el) => el.getClientRects().length > 0);
    return {
      artTop: art ? Math.round(art.getBoundingClientRect().top) : null,
      controls,
      rows: new Set(controls.map((c) => c.top)).size,
      spread: controls.length ? Math.max(...controls.map((c) => c.top)) - Math.min(...controls.map((c) => c.top)) : 0,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

/** Whether IBM Plex Sans, the workspace's face, has loaded. */
const plexLoaded = async () => {
  await document.fonts.ready;
  return [...document.fonts].some((f) => f.family === "plexSans" && f.status === "loaded");
};

/** How much of the step line can be read: its count and the first 12 characters of the step's title, inside its box. */
const stepLineReadable = (page: Page) =>
  page.evaluate(() => {
    const head = document.querySelector<HTMLElement>('[data-testid="bw-step-line"]')!;
    const box = head.getBoundingClientRect();
    // An ellipsis takes the last few px; what is behind it cannot be read.
    const readableRight = box.right - 10;
    const countEl = [...head.querySelectorAll<HTMLElement>(".bw-line__what")].find((el) => /\d+ of \d+/.test(el.textContent ?? "") && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 1);
    const nameText = head.querySelector(".bw-line__name")?.firstChild;
    if (!countEl || !nameText) return { count: false, title: false };
    const range = document.createRange();
    range.setStart(nameText, 0);
    range.setEnd(nameText, Math.min(12, nameText.textContent?.length ?? 0));
    return { count: countEl.getBoundingClientRect().right <= readableRight, title: range.getBoundingClientRect().right <= readableRight };
  });

for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
]) {
  test(`B1: at ${size.width} x ${size.height}, Storyboard and Screen start the artboard at or under 160 px, on one row of 44 px controls, with the step line readable`, async ({ page }) => {
    await phoneJourney(page, size);
    // Measured in the page's own type: the faces are self-hosted with font-display: swap, so the first paint uses the
    // fallback. A face that never loads fails here rather than being measured (as composer-local.spec.ts does).
    await expect.poll(() => page.evaluate(plexLoaded), { message: "IBM Plex Sans is loaded before the step line is measured" }).toBe(true);
    for (const stop of ["Storyboard", "Screen"] as const) {
      if (stop === "Screen") {
        await page.getByRole("button", { name: "View: Storyboard" }).click();
        await page.getByRole("menuitemradio", { name: "Screen" }).click();
        await expect(page.getByRole("button", { name: "View: Screen" })).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      const m = await chrome(page);
      test.info().annotations.push({ type: `${size.width} x ${size.height}, ${stop}`, description: `artboard top ${m.artTop} px; ${m.rows} toolbar row(s)` });
      expect(m.artTop, `${stop}: ${JSON.stringify(m)}`).not.toBeNull();
      expect(m.artTop!, `${stop}: the artboard's top`).toBeLessThanOrEqual(160);
      expect(m.spread, `${stop}: one row`).toBeLessThanOrEqual(4);
      expect(m.sideways).toBeLessThanOrEqual(0);
      for (const c of m.controls) expect(Math.min(c.width, c.height), `${c.id} is at least 44 x 44`).toBeGreaterThanOrEqual(44);
      expect(await stepLineReadable(page), `${stop}: the count and 12 characters of the title`).toEqual({ count: true, title: true });
    }
  });
}

// The step line's room must not depend on the type's metrics. CI's runner took the last 0.4 px that IBM Plex Sans left
// at 360 px (B1.md, section 6), as it once took 2.5 px from the local scope label (composer-local.spec.ts). The fallback
// faces are wider than any such difference, so the step line is also measured with them.
for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
]) {
  test(`B1: at ${size.width} x ${size.height} with the fallback faces, the step line still shows its count and 12 characters of the title`, async ({ page }) => {
    await page.route(/\.woff2$/, (r) => r.abort());
    await phoneJourney(page, size);
    expect(await page.evaluate(plexLoaded), "measured with the fallback faces").toBe(false);
    expect(await stepLineReadable(page)).toEqual({ count: true, title: true });
    expect((await chrome(page)).spread, "one row").toBeLessThanOrEqual(4);
  });
}

test("B1: the name block is the journey's h1 over its step line, an h2 that takes focus, and pressing it opens the list", async ({ page }) => {
  await phoneJourney(page, { width: 390, height: 844 });
  const toolbar = page.getByTestId("build-toolbar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(NAME);
  // The step line is in the toolbar's name block, and still the heading keyboard progression moves focus to.
  const line = page.getByTestId("bw-step-line");
  await expect(toolbar.getByTestId("bw-step-line")).toHaveCount(1);
  await expect(line).toHaveJSProperty("tagName", "H2");
  await expect(line).toHaveAccessibleName(/^Step 3 of 3,? Customer order detail/);
  await page.getByTestId("bw-strip").focus();
  await page.keyboard.press("Enter");
  await expect(line).toBeFocused();

  // The list's opener covers the whole name block, keeps its test id, and says what it controls.
  const opener = page.getByTestId("bw-toggle-list");
  const [openerBox, titleBox, lineBox] = await Promise.all([opener.boundingBox(), page.getByTestId("bw-title").boundingBox(), line.boundingBox()]);
  for (const inner of [titleBox!, lineBox!]) {
    expect(inner.x).toBeGreaterThanOrEqual(openerBox!.x - 1);
    expect(inner.y).toBeGreaterThanOrEqual(openerBox!.y - 1);
    expect(inner.x + inner.width).toBeLessThanOrEqual(openerBox!.x + openerBox!.width + 1);
    expect(inner.y + inner.height).toBeLessThanOrEqual(openerBox!.y + openerBox!.height + 1);
  }
  await expect(opener).toHaveAttribute("aria-expanded", "false");
  await expect(opener).toHaveAttribute("aria-controls", /.+/);
  // Pressing where the name is drawn, or where the step line is, is pressing the opener: the headings let it through.
  // It opens the list, as a sheet; Escape gives focus back to it.
  const centre = (b: { x: number; y: number; width: number; height: number }) => [b.x + b.width / 2, b.y + b.height / 2] as const;
  const hit = (x: number, y: number) => page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.getAttribute("data-testid") ?? null, [x, y]);
  expect(await hit(...centre(titleBox!))).toBe("bw-toggle-list");
  expect(await hit(...centre(lineBox!))).toBe("bw-toggle-list");
  await page.mouse.click(...centre(titleBox!));
  await expect(page.getByTestId("bw-list")).toBeVisible();
  await expect(opener).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("bw-list")).toBeHidden();
  await expect(opener).toBeFocused();

  // Tab follows what is seen: the name, View, Edit, Walk, the Inspector.
  const order: string[] = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim() ?? ""));
  }
  expect(order).toEqual(["View: Storyboard", "Edit", "Walk through", "Inspector"]);
});

test("B1: View is a named menu of Overview, Storyboard and Screen; the mode switch reads Edit and Walk with full names", async ({ page }) => {
  await phoneJourney(page, { width: 390, height: 844 });
  // The mode switch: two segments, short words, full names.
  await expect(page.getByTestId("bw-mode-edit")).toHaveText("Edit");
  await expect(page.getByTestId("bw-mode-walk")).toHaveAccessibleName("Walk through");
  expect((await page.getByTestId("bw-mode-walk").innerText()).trim()).toBe("Walk");
  await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");

  const view = page.getByRole("button", { name: "View: Storyboard" });
  await expect(view).toHaveAttribute("aria-haspopup", "menu");
  await expect(view).toHaveAttribute("aria-expanded", "false");
  await view.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "View" });
  await expect(menu).toBeVisible();
  await expect(view).toHaveAttribute("aria-expanded", "true");
  const items = menu.getByRole("menuitemradio");
  await expect(items).toHaveText([/Overview/, /Storyboard/, /Screen/]);
  await expect(menu.getByRole("menuitemradio", { name: /Storyboard/ })).toHaveAttribute("aria-checked", "true");
  // Focus starts on the current stop; arrows move; Escape closes and gives focus back.
  await expect(menu.getByRole("menuitemradio", { name: /Storyboard/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitemradio", { name: /Screen/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(view).toBeFocused();
  await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", "storyboard");
  // Choosing changes the stop, and the button's name says which.
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitemradio", { name: /Storyboard/ })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(menu.getByRole("menuitemradio", { name: /Overview/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(menu).toBeHidden();
  await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", "overview");
  await expect(page.getByRole("button", { name: "View: Overview" })).toBeFocused();
  // Overview has no step line: the name block's second line says what it is.
  await expect(page.getByTestId("bw-title-meta")).toBeVisible();
  // The keys still change the stop.
  await page.locator("body").press("2");
  await expect(page.getByRole("button", { name: "View: Storyboard" })).toBeVisible();
  // One rule is left out here, and only here: this step's screen (an order's detail) has nothing to tab to and is
  // taller than the stage, so the stage is a scroll region the keyboard cannot reach. That is V5's, found by the V6b
  // review (section 8, reproduced at adca753) and carried to the V6 close, which removes this exclusion. The walk test
  // below checks the whole page with every rule.
  expect(
    await new AxeBuilder({ page })
      .withTags(TAGS)
      .disableRules(["scrollable-region-focusable"])
      .analyze()
      .then((r) => r.violations.map((v) => v.id)),
  ).toEqual([]);
  // And the menu itself, open, with every rule.
  await page.getByRole("button", { name: "View: Storyboard" }).click();
  await expect(page.getByRole("menu", { name: "View" })).toBeVisible();
  expect(await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="build-toolbar"]').analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  await page.keyboard.press("Escape");
});

test("B1: at 320 x 568 the row wraps rather than shrinking a control, and nothing scrolls sideways", async ({ page }) => {
  await phoneJourney(page, { width: 320, height: 568 });
  const m = await chrome(page);
  test.info().annotations.push({ type: "320 x 568, Storyboard", description: `artboard top ${m.artTop} px; ${m.rows} toolbar row(s)` });
  expect(m.sideways).toBeLessThanOrEqual(0);
  for (const c of m.controls) expect(Math.min(c.width, c.height), `${c.id} is at least 44 x 44`).toBeGreaterThanOrEqual(44);
  expect(m.artTop!).toBeLessThanOrEqual(230);
  expect(await stepLineReadable(page)).toEqual({ count: true, title: true });
});

for (const size of [
  { width: 640, height: 512, top: 160 },
  { width: 844, height: 390, top: 125 },
]) {
  test(`B1: at ${size.width} x ${size.height} the toolbar is one row`, async ({ page }) => {
    await phoneJourney(page, size);
    const m = await chrome(page);
    test.info().annotations.push({ type: `${size.width} x ${size.height}, Storyboard`, description: `artboard top ${m.artTop} px; ${m.rows} toolbar row(s)` });
    expect(m.spread, JSON.stringify(m.controls)).toBeLessThanOrEqual(4);
    expect(m.artTop!).toBeLessThanOrEqual(size.top);
    expect(m.sideways).toBeLessThanOrEqual(0);
    for (const c of m.controls) expect(Math.min(c.width, c.height), `${c.id} is at least 44 x 44`).toBeGreaterThanOrEqual(44);
  });
}

test("B1: Walk through's introduction shows on first use, then behind Nothing is sent; the artboard starts at or under 220 px", async ({ page }) => {
  await phoneJourney(page, { width: 390, height: 844 });
  const walk = page.getByTestId("bw-mode-walk");
  const label = page.getByTestId("bw-walk-label");
  const intro = page.getByTestId("bw-walk-intro");
  await walk.click();
  await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
  await expect(intro).toBeVisible();
  // The label is a control that shows and hides the introduction; it says nothing is sent, always.
  await expect(label).toHaveText("Nothing is sent");
  await expect(label).toHaveAttribute("aria-expanded", "true");
  await page.getByTestId("bw-mode-edit").click();

  // After first use the introduction waits behind the label, and the artboard comes up.
  await walk.click();
  await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
  await expect(intro).toHaveCount(0);
  await expect(label).toHaveAttribute("aria-expanded", "false");
  await page.evaluate(() => window.scrollTo(0, 0));
  const m = await chrome(page);
  test.info().annotations.push({ type: "390 x 844, Walk through", description: `artboard top ${m.artTop} px` });
  expect(m.artTop!).toBeLessThanOrEqual(220);
  expect(m.spread).toBeLessThanOrEqual(4);
  for (const c of m.controls) expect(Math.min(c.width, c.height), `${c.id} is at least 44 x 44`).toBeGreaterThanOrEqual(44);

  await label.click();
  await expect(intro).toBeVisible();
  await expect(intro).toContainText("Nothing is sent, and nothing is kept between steps.");
  await expect(label).toHaveAttribute("aria-expanded", "true");
  await expect(label).toHaveAttribute("aria-controls", (await intro.getAttribute("id"))!);
  await label.click();
  await expect(intro).toHaveCount(0);
  await expect(label).toBeFocused();
  expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
});

test("B1: from 900 px up the toolbar is V5's, with the stops' words and the step line on the stage", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await start(page);
  const id = await newProject(page, "B1 wide");
  await seed(page, id, { screens: [...SCREENS(), screen("ex.order-detail-summary", "ex.kept-order", "Customer order detail")], flows: [FLOW] });
  await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${FLOW.id}`).click();
  for (const which of ["overview", "storyboard", "screen"]) await expect(page.getByTestId(`bw-stop-${which}`)).toBeVisible();
  await expect(page.getByTestId("bw-mode-walk")).toHaveText("Walk through");
  await expect(page.getByTestId("bw-stage").getByTestId("bw-step-line")).toBeVisible();
  await expect(page.getByRole("button", { name: /^View:/ })).toHaveCount(0);
});
