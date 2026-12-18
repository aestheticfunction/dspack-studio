/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md; A6.3-ARCHITECTURE.md sections 11.3 and 11.4): R27 and
 * N28. Save a copy, Restore a copy, What arrived, the rows of restores that did not finish and the Compositions line,
 * by keyboard alone, with their names and roles, an axe scan of each, and at 1440, 390 and 320 pixels: each dialog
 * opens at its top with focus on its title, nothing fixed covers it, nothing scrolls sideways, and every control is at
 * least 24 by 24 pixels. Also the blocked save (no file; the screens-and-journeys file only when chosen) and the
 * qualified save (the qualification above the button). Experimental build only, A2UI 0.9.1; shadcn/ui; synthetic.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, start } from "./v5";
import { FIXTURE, PROJECTS_KEY, WORKSPACE, asUpload, focusedTestId, local, seedProject, seededCopy, tabTo, toProjects } from "./a6-3b";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WIDTHS = [1440, 390, 320] as const;

/** An axe scan of one test id, or of a CSS selector. */
async function axe(page: Page, scope: string) {
  const selector = /^[a-z0-9-]+$/.test(scope) ? `[data-testid="${scope}"]` : scope;
  const result = await new AxeBuilder({ page }).withTags(TAGS).include(selector).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), scope).toEqual([]);
}

/** Enter on the focused Restore a copy… button, with the file chooser awaited first (its interception is set up before the key). */
async function chooserByEnter(page: Page) {
  const chooser = page.waitForEvent("filechooser");
  await page.evaluate(() => 0);
  await page.keyboard.press("Enter");
  return chooser;
}

/** Press a key until an element with this test id has focus. */
async function pressTo(page: Page, key: string, testId: string, max = 10) {
  for (let i = 0; i < max; i++) {
    if ((await focusedTestId(page)) === testId) return;
    await page.keyboard.press(key);
  }
  expect(await focusedTestId(page)).toBe(testId);
}

/** The dialog opened at its top with focus on its title; it fits the width; nothing fixed lies over it. */
async function opensAtTop(page: Page, dialog: Locator) {
  const title = dialog.getByRole("heading", { level: 2 });
  await expect(title).toBeFocused();
  const box = (await title.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  const geometry = await dialog.evaluate((el) => {
    const scroller = [el, ...el.querySelectorAll("*")].find((n) => n.scrollHeight > n.clientHeight && getComputedStyle(n).overflowY !== "visible") ?? el;
    const r = el.getBoundingClientRect();
    return { top: scroller.scrollTop, left: r.left, right: r.right, vw: document.documentElement.clientWidth, own: el.scrollWidth - el.clientWidth };
  });
  expect(geometry.top).toBe(0);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.vw);
  // Nothing in the dialog scrolls sideways. (What lies behind it is the page's own layout, not changed by A6.3b.)
  expect(geometry.own).toBeLessThanOrEqual(0);
  await uncovered(dialog);
}

/** Every visible control in the scope is at least 24 by 24 pixels and is what lies at its own centre. */
async function uncovered(scope: Locator) {
  const problems = await scope.evaluate((root) => {
    const out: string[] = [];
    const controls = "button, summary, a[href], input, select";
    for (const el of [root as HTMLElement, ...root.querySelectorAll<HTMLElement>(controls)].filter((n) => n.matches(controls))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const name = el.getAttribute("data-testid") ?? el.textContent?.trim().slice(0, 30) ?? el.tagName;
      if (r.width < 24 || r.height < 24) out.push(`${name}: ${Math.round(r.width)}x${Math.round(r.height)}`);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
      if (r.top + r.height / 2 < 0 || r.top + r.height / 2 > window.innerHeight) continue;
      const at = document.elementFromPoint(r.left + r.width / 2, y);
      if (at && at !== el && !el.contains(at)) out.push(`${name}: covered by ${at.tagName}.${at.className}`);
    }
    return out;
  });
  expect(problems).toEqual([]);
}

/** Tab from where focus is to the target, recording what is passed; everything passed lies inside the scope. */
async function tabOrder(page: Page, scope: Locator, target: string, max = 25) {
  const seen: string[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return { id: el?.getAttribute("data-testid") ?? (el?.tagName === "SUMMARY" ? "summary" : (el?.tagName ?? "")), inside: false };
    });
    at.inside = await scope.evaluate((root) => root.contains(document.activeElement));
    expect(at.inside, `${at.id} is inside the dialog`).toBe(true);
    seen.push(at.id);
    if (at.id === target) return seen;
  }
  throw new Error(`Tab never reached ${target}: ${seen.join(", ")}`);
}

/** A seeded project whose saver qualifies the copy (the record of which screen each composition came from is unreadable). */
async function qualified(page: Page) {
  await start(page, { blocks: true });
  const id = await newProject(page, "Qualified copy", "shadcn");
  await seedProject(page, "shadcn", id, { ...FIXTURE.shadcn.records, conversions: "{not json" });
  await toProjects(page);
  return id;
}

test.describe("A6.3b: keyboard, names, roles and narrow screens", () => {
  for (const width of WIDTHS) {
    test(`R27, N28, N21 at ${width} px: Save a copy by keyboard from a card; the qualification is a note above the button; Escape saves nothing; focus comes back`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 780 });
      const id = await qualified(page);
      const menu = `project-menu-${id}`;
      await tabTo(page, menu, 120);
      await page.keyboard.press("Enter");
      await pressTo(page, "ArrowDown", `project-export-${id}`);
      await expect(page.getByTestId(`project-export-${id}`)).toHaveAccessibleName("Save a copy…");
      await page.keyboard.press("Enter");
      const dialog = page.getByTestId("save-copy-dialog");
      await expect(dialog.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
      await expect(dialog).toHaveRole("dialog");
      await expect(dialog).toHaveAccessibleName("Save a copy of “Qualified copy”");
      await opensAtTop(page, dialog);
      const before = dialog.getByTestId("save-before");
      await expect(before).toHaveAttribute("role", "note");
      await expect(before).toContainText("Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.");
      expect(await before.evaluate((note, button) => !!(note.compareDocumentPosition(button!) & Node.DOCUMENT_POSITION_FOLLOWING), await dialog.getByTestId("save-confirm").elementHandle())).toBe(true);
      await expect(dialog.getByTestId("save-details")).toHaveAttribute("open", "");
      // From the title: the disclosure, then Cancel, then the primary, all inside the dialog.
      const order = await tabOrder(page, dialog, "save-confirm");
      expect(order.indexOf("summary")).toBeGreaterThanOrEqual(0);
      expect(order.slice(-2)).toEqual(["save-cancel", "save-confirm"]);
      expect(order.indexOf("summary")).toBeLessThan(order.indexOf("save-cancel"));
      await axe(page, "save-copy-dialog");
      let downloads = 0;
      page.on("download", () => downloads++);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId(menu)).toBeFocused();
      await page.waitForTimeout(500);
      expect(downloads).toBe(0);
      // And by keyboard to the download: the status says so; focus is back on the menu button.
      await page.keyboard.press("Enter");
      await pressTo(page, "ArrowDown", `project-export-${id}`);
      await page.keyboard.press("Enter");
      await expect(dialog.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
      await tabOrder(page, dialog, "save-confirm");
      const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
      expect(file.suggestedFilename()).toBe("qualified-copy.composerproject.json");
      await expect(page.getByTestId("restore-status")).toHaveText("Saved a copy of “Qualified copy”.");
      await expect(page.getByTestId("restore-status")).toHaveAttribute("role", "status");
      await expect(page.getByTestId(menu)).toBeFocused();
    });
  }

  test("N22, R25 at 390 px: a save that cannot be faithful downloads nothing; the alert says why first; the screens-and-journeys file only when chosen, and without compositions", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 780 });
    await start(page, { blocks: true });
    const id = await newProject(page, "Blocked copy", "shadcn");
    await seedProject(page, "shadcn", id, { ...FIXTURE.shadcn.records, promotions: "{not json" });
    await toProjects(page);
    let downloads = 0;
    page.on("download", () => downloads++);
    await page.getByTestId(`project-menu-${id}`).click();
    await page.getByTestId(`project-export-${id}`).click();
    const dialog = page.getByTestId("save-copy-dialog");
    await expect(dialog.getByTestId("save-blocked")).toBeVisible({ timeout: 30_000 });
    await opensAtTop(page, dialog);
    const alert = dialog.getByTestId("save-blocked-alert");
    await expect(alert).toHaveAttribute("role", "alert");
    await expect(alert).toContainText("This project cannot be saved yet");
    await expect(alert).toContainText("The record of which compositions came from blocks could not be read on this device.");
    await expect(alert).toContainText("Nothing was downloaded.");
    await expect(dialog.getByTestId("save-confirm")).toHaveCount(0);
    await expect(dialog.getByTestId("save-fallback")).toContainText("This file will have no compositions at all, not only the one above. It is what Export gave before.");
    expect(await alert.evaluate((a, f) => !!(a.compareDocumentPosition(f!) & Node.DOCUMENT_POSITION_FOLLOWING), await dialog.getByTestId("save-fallback").elementHandle())).toBe(true);
    await axe(page, "save-copy-dialog");
    expect(downloads).toBe(0);
    const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByTestId("save-fallback-confirm").click()]);
    expect(file.suggestedFilename()).toBe("blocked-copy-screens-and-journeys.composerproject.json");
    const text = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
    const parsed = JSON.parse(text) as Record<string, unknown>;
    expect("compositions" in parsed).toBe(false);
    expect(parsed.name).toBe("Blocked copy");
  });

  test("R27, N28 at 320 px: Restore a copy by keyboard; What arrived opens at its top with focus on its title; Escape returns focus to the chip; a refused file is an alert whose Dismiss returns focus", async ({ page }) => {
    test.setTimeout(240_000);
    const { text } = await seededCopy(page, "Pilot copy");
    await page.setViewportSize({ width: 320, height: 720 });
    await toProjects(page);
    // A6.3b's controls on Projects. (The cards and examples around them are earlier work, not changed here.)
    await uncovered(page.getByTestId("import-project"));
    // A refused file first.
    await tabTo(page, "import-project", 120);
    await expect(page.getByTestId("import-project")).toHaveAccessibleName("Restore a copy…");
    const refused = await chooserByEnter(page);
    await refused.setFiles({ name: "notes.composerproject.json", mimeType: "application/json", buffer: Buffer.from("not json") });
    const error = page.getByTestId("import-error");
    await expect(error).toHaveText("That file isn’t a Composer project copy. Nothing was added to your projects.");
    await expect(error).toHaveAttribute("role", "alert");
    await uncovered(page.locator(".ph__alert"));
    await axe(page, ".ph__alert");
    await axe(page, "import-project");
    await page.getByTestId("import-error-dismiss").focus();
    await page.keyboard.press("Enter");
    await expect(error).toHaveCount(0);
    await expect(page.getByTestId("import-project")).toBeFocused();
    // Then the copy.
    const chooser = await chooserByEnter(page);
    await chooser.setFiles(asUpload("Pilot copy", text));
    const arrived = page.getByTestId("what-arrived");
    await expect(arrived).toBeVisible({ timeout: 30_000 });
    await expect(arrived).toHaveRole("dialog");
    await expect(arrived).toHaveAccessibleName("What arrived in “Pilot copy”");
    await opensAtTop(page, arrived);
    for (const section of ["Arrived", "Before an agent can use them"]) await expect(arrived.getByRole("region", { name: section })).toBeVisible();
    await axe(page, "what-arrived");
    await tabOrder(page, arrived, "what-arrived-close");
    await page.keyboard.press("Escape");
    await expect(arrived).toHaveCount(0);
    await expect(page.getByTestId("project-context")).toBeFocused();
    const behind = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
    test.info().annotations.push({ type: "the page behind the dialogs at 320 px (Build, not changed by A6.3b)", description: `${behind.page} px wide in a ${behind.viewport} px viewport` });
    // The chip's item reopens it; its description says where it came from.
    // The chip opens a small dialog of details; its items are reached with Tab.
    await page.keyboard.press("Enter");
    await pressTo(page, "Tab", "project-what-arrived", 25);
    await expect(page.getByTestId("project-what-arrived")).toHaveAccessibleName("What arrived…");
    await page.keyboard.press("Enter");
    await opensAtTop(page, arrived);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("project-context")).toBeFocused();
    // The Compositions line, by keyboard.
    await page.getByTestId("nav-compositions").click();
    const line = page.getByTestId("restore-line");
    await expect(line).toBeVisible({ timeout: 30_000 });
    await uncovered(line);
    await axe(page, "restore-line");
    await page.getByTestId("restore-line-report").focus();
    await page.keyboard.press("Enter");
    await opensAtTop(page, arrived);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("restore-line-report")).toBeFocused();
  });

  test("R27, N28 at 390 px: the rows of restores that did not finish are named groups; Remove asks first with Keep it focused; Escape keeps everything and returns focus", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 780 });
    await start(page, { blocks: true });
    await toProjects(page);
    const id = "7a9e2f10-0000-4000-8000-0000000a6b3a";
    await page.evaluate(
      ([i, k]) => {
        localStorage.setItem(`composer.project.vocab.${i}`, JSON.stringify({ contract: {}, profile: {}, previewRegistry: "shadcn" }));
        localStorage.setItem(k!, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: i, name: "Left behind", description: "", startedAt: "2026-12-01T10:00:00.000Z", stage: "staged", keys: [] } }));
      },
      [id, `${WORKSPACE}project.${id}.restoring`] as const,
    );
    await page.reload();
    await toProjects(page);
    const rows = page.getByTestId("restore-rows");
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toHaveAttribute("role", "group");
    await expect(row).toHaveAccessibleName("A restore that did not finish");
    await expect(page.getByTestId(`restore-finish-${id}`)).toHaveAccessibleName("Finish restoring “Left behind”");
    await expect(page.getByTestId(`restore-remove-${id}`)).toHaveAccessibleName("Remove what was copied from “Left behind”");
    await uncovered(rows);
    await axe(page, "restore-rows");
    const stored = await local(page);
    await tabTo(page, `restore-remove-${id}`, 120);
    await page.keyboard.press("Enter");
    const confirm = page.getByTestId("restore-remove-dialog");
    await expect(confirm).toHaveRole("dialog");
    await expect(confirm.getByRole("button", { name: "Keep it" })).toBeFocused();
    await uncovered(confirm);
    await axe(page, "restore-remove-dialog");
    await page.keyboard.press("Escape");
    await expect(confirm).toHaveCount(0);
    await expect(page.getByTestId(`restore-remove-${id}`)).toBeFocused();
    expect(await local(page)).toEqual(stored);
    expect(JSON.parse(stored[PROJECTS_KEY] ?? "[]")).not.toContainEqual(expect.objectContaining({ id }));
  });
});
