/**
 * V6a, the shared shell (docs/repositioning/d1-publication/v6/V6.0.md, sections 8, 9 and 11; criteria 14 to 19 and
 * refinements R1 to R3). Experimental build only; agent-free (e2e/v5.ts).
 *
 * - 14 One Thumbnail draws every picture: Build's starting points, list, strip, Overview, picker and Inspector, the
 *      Compositions gallery, and the Projects page's Sample pictures. In every site nothing inside is in the tab order,
 *      nothing announces, no dialog semantics survive, the frame is inert and hidden, pictures are mounted near view
 *      and at most four draw at once. Partly wireframe, Refused now and Unavailable are said in words. Drawing a
 *      thumbnail has no side effect.
 * - 15 A dialog is framed whole: its actions lie inside the thumbnail at every size used.
 * - 16 The Compositions gallery mounts only what is near view, as Build does (the V5 budget is in its own spec).
 * - 17 Opening a project is said once, as a toast that takes no focus and leaves; a failure stays where it was raised.
 * - 18 The project chip holds the project's details and Export, reachable by keyboard, pointer and touch.
 * - 19 One h1 per page, outside rendered content; the place's name is in the bar only.
 * - R1 Back to Build from an older page returns focus to the link that opened it.
 * - R2 A wireframe prints no raw property values.
 * - R3 Edit's scroll region is named for its screen.
 */
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { fixtureProject, longJourney, newProject, screen, seed, start } from "./v5";
import { openSample, projectAction } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const axe = (page: Page) => new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`));

/** Every thumbnail site's frame, by the class or test id it had before V6a. */
const SITES = {
  starters: '[data-testid^="starter-thumb-"]',
  build: ".bw-thumb",
  gallery: '[data-testid^="gallery-thumb-"]',
  showcase: "[data-showcase-frame]",
  sample: '[data-testid="projects-sample-thumb"]',
} as const;

/**
 * Invariants 2 to 6 (section 8), counted over every frame `selector` matches. A descendant counts as focusable when it
 * is in the tab order by its own attributes, whether or not the frame is inert: the frame is inert, and besides that
 * nothing inside is in the tab order.
 */
const audit = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const roots = [...document.querySelectorAll<HTMLElement>(sel)];
    const tabbable = 'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"], audio[controls], video[controls]';
    return {
      frames: roots.length,
      shared: roots.filter((r) => r.hasAttribute("data-thumbnail")).length,
      inTabOrder: roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(tabbable)].filter((el) => el.getAttribute("tabindex") !== "-1").length, 0),
      live: roots.reduce((n, r) => n + r.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]').length, 0),
      dialogs: roots.reduce((n, r) => n + r.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal]').length, 0),
      notInert: roots.filter((r) => !r.hasAttribute("inert")).length,
      notHidden: roots.filter((r) => r.getAttribute("aria-hidden") !== "true").length,
    };
  }, selector);

const QUIET = { inTabOrder: 0, live: 0, dialogs: 0, notInert: 0, notHidden: 0 };

/** Wait until the picture in `frame` has text, the sign that the canvas drew. */
async function drawnIn(page: Page, frame: string) {
  await expect.poll(() => page.locator(frame).first().locator("[data-project-canvas]").first().textContent({ timeout: 1_000 }).catch(() => ""), { timeout: 30_000 }).not.toBe("");
}

/**
 * Side effects, recorded from the first script on the page: focus moving into a thumbnail, scrolling locked, and the
 * page hidden from assistive technology around a picture.
 */
async function recordSideEffects(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __thumbFocus: string[] };
    w.__thumbFocus = [];
    document.addEventListener(
      "focusin",
      (e) => {
        const t = e.target as Element | null;
        if (t?.closest?.('[data-thumbnail], .bs-thumb, .bw-thumb, .cg-thumb, .sc-frame, .sc-thumb')) w.__thumbFocus.push(t.outerHTML.slice(0, 80));
      },
      true,
    );
  });
}
const sideEffects = (page: Page) =>
  page.evaluate(() => ({
    focusInside: (window as unknown as { __thumbFocus: string[] }).__thumbFocus,
    bodyOverflow: document.body.style.overflow,
    rootOverflow: document.documentElement.style.overflow,
    hiddenPage: [...document.body.children].filter((el) => el.getAttribute("aria-hidden") === "true" || el.hasAttribute("inert")).length,
  }));

/** Whether every action of the dialog drawn in each matching frame lies inside its frame (criterion 15). */
const dialogActions = (page: Page, frame: string) =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)].map((f) => {
      const box = f.getBoundingClientRect();
      const dialog = f.querySelector<HTMLElement>('[data-thumb-dialog], [role="dialog"], [role="alertdialog"]');
      const actions = dialog ? [...dialog.querySelectorAll<HTMLElement>("button")].filter((b) => b.offsetParent !== null) : [];
      return {
        frame: f.getAttribute("data-testid") ?? f.className,
        dialog: !!dialog,
        actions: actions.map((b) => {
          const r = b.getBoundingClientRect();
          return { text: (b.textContent ?? "").trim(), inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 };
        }),
      };
    });
  }, frame);

/** A project file whose design system has no native drawing: everything is a wireframe. */
async function importWireframeProject(page: Page, name: string) {
  const json = (file: string) => JSON.parse(readFileSync(new URL(`../packages/contracts/${file}`, import.meta.url), "utf8"));
  const file = { composerProjectExport: "0.1", exportedAt: "2026-12-09T00:00:00.000Z", name, description: "", previewRegistry: "wireframe", contract: json("shadcn-v3.dspack.json"), profile: json("shadcn-v3.profile.json") };
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "wireframe.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  // A6.3b: a restore opens What arrived once; its own button closes it.
  await page.getByTestId("what-arrived-close").click();
  // V6b: Build opens on its workspace; the request box is in New….
  await expect(page.getByTestId("build-frame")).toBeVisible();
  const id = await page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, name);
  if (!id) throw new Error(`no project named ${name}`);
  return id;
}

/* -------------------------------------------- 14, 15: one Thumbnail -------------------------------------------- */

test.describe("V6a, criteria 14 and 15: one Thumbnail, quiet, honest and framed whole", () => {
  test("14: Build's starting points draw through the shared Thumbnail, with nothing focusable, live or dialog-like inside, and no side effect", async ({ page }) => {
    await recordSideEffects(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    for (const source of ["astryx", "shadcn"] as const) {
      await newProject(page, `Starters ${source}`, source);
      await drawnIn(page, SITES.starters);
      await expect.poll(() => page.locator(`${SITES.starters} [data-project-canvas]`).count(), { timeout: 30_000 }).toBeGreaterThan(3);
      const a = await audit(page, SITES.starters);
      expect(a.frames, `${source}: starting points`).toBeGreaterThan(3);
      expect(a.shared, `${source}: every starting point is the shared Thumbnail`).toBe(a.frames);
      expect(a, source).toMatchObject(QUIET);
    }
    const effects = await sideEffects(page);
    expect(effects.focusInside).toEqual([]);
    expect(effects.bodyOverflow).not.toBe("hidden");
    expect(effects.rootOverflow).not.toBe("hidden");
    expect(effects.hiddenPage).toBe(0);
  });

  test("14: Build's list, strip, Overview, picker and Inspector draw through it, quiet everywhere", async ({ page }) => {
    await recordSideEffects(page);
    await fixtureProject(page, "Quiet Build");
    await expect(page.locator('.bw-thumb[data-mounted="true"]').first()).toBeAttached({ timeout: 20_000 });
    await page.getByTestId("bw-journey-flow.onboard").click();
    await drawnIn(page, '[data-testid="bw-strip"] .bw-thumb[data-mounted="true"]');
    let a = await audit(page, SITES.build);
    expect(a.frames).toBeGreaterThan(6);
    expect(a.shared, "every Build thumbnail is the shared Thumbnail").toBe(a.frames);
    expect(a).toMatchObject(QUIET);
    await page.keyboard.press("1");
    await expect(page.getByTestId("bw-overview")).toBeVisible();
    await drawnIn(page, '[data-testid="bw-overview"] .bw-thumb[data-mounted="true"]');
    a = await audit(page, SITES.build);
    expect(a.shared).toBe(a.frames);
    expect(a).toMatchObject(QUIET);
    expect((await sideEffects(page)).focusInside).toEqual([]);
  });

  test("14: the Compositions gallery and the Projects page's pictures draw through it, quiet, with no dialog roles left", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    // A first visit: the Sample's journey as three pictures.
    await expect(page.getByTestId("projects-showcase")).toHaveAttribute("data-state", "shown", { timeout: 30_000 });
    let a = await audit(page, SITES.showcase);
    expect(a.frames).toBe(3);
    expect(a.shared).toBe(3);
    expect(a).toMatchObject(QUIET);
    // With a project, the Sample's card.
    await newProject(page, "Has a project");
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("projects-sample-thumb").locator("[data-project-canvas]")).toHaveCount(1, { timeout: 30_000 });
    a = await audit(page, SITES.sample);
    expect(a.shared).toBe(1);
    expect(a).toMatchObject(QUIET);
    // The Sample's gallery: fifteen live regions counted inside it in the final V5 review, none now.
    await openSample(page);
    if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("gallery-open").click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
    await expect(page.locator(`${SITES.gallery}[data-state="loading"]`)).toHaveCount(0, { timeout: 30_000 });
    for (let y = 0; y < 6; y++) {
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(150);
    }
    await expect(page.locator(`${SITES.gallery}[data-state="loading"]`)).toHaveCount(0, { timeout: 30_000 });
    a = await audit(page, SITES.gallery);
    expect(a.frames).toBeGreaterThan(4);
    expect(a.shared).toBe(a.frames);
    expect(a).toMatchObject(QUIET);
  });

  test("15: a dialog's actions lie inside its thumbnail, on the starting points, the list and the strip, at desktop and phone sizes", async ({ page }) => {
    await recordSideEffects(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Dialogs framed");
    const invite = '[data-testid="starter-thumb-ex.invite-teammates-dialog"]';
    const remove = '[data-testid="starter-thumb-ex.delete-project-confirmation"]';
    await drawnIn(page, invite);
    await drawnIn(page, remove);
    for (const frame of [invite, remove]) {
      await expect.poll(async () => (await dialogActions(page, frame))[0]?.actions.every((x) => x.inside), { timeout: 10_000, message: `${frame}: ${JSON.stringify(await dialogActions(page, frame))}` }).toBe(true);
      const [d] = await dialogActions(page, frame);
      expect(d!.dialog).toBe(true);
      expect(d!.actions.length).toBeGreaterThan(1);
    }
    expect((await dialogActions(page, invite))[0]!.actions.map((x) => x.text)).toContain("Send invitations");
    // The kept invitation, in the list (56 px) and on the strip.
    const id = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).find((p) => p.name === "Dialogs framed")!.id);
    await seed(page, id, {
      screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")],
      flows: [{ id: "flow.invite", name: "Invite", steps: [{ id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite" }] }],
    });
    const listed = '[data-testid="bw-screen-ex.kept-invite"] .bw-thumb';
    await drawnIn(page, listed);
    await expect.poll(async () => (await dialogActions(page, listed))[0]?.actions.every((x) => x.inside)).toBe(true);
    await page.getByTestId("bw-journey-flow.invite").click();
    const card = '[data-testid="bw-card-invite"] .bw-thumb';
    await drawnIn(page, card);
    await expect.poll(async () => (await dialogActions(page, card))[0]?.actions.every((x) => x.inside)).toBe(true);
    // On a phone, the starting point's frame is another size.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId("nav-build").click();
    const effects = await sideEffects(page);
    expect(effects.focusInside).toEqual([]);
    expect(effects.hiddenPage).toBe(0);
    expect(effects.bodyOverflow).not.toBe("hidden");
  });

  test("14: honest states in words: a partly wireframe picture is tagged, a refused one says so, an unavailable one says why", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Honest states");
    // The starting point for shadcn/ui's Tabs screen draws its panels as a wireframe: its picture says so.
    const tabs = page.getByTestId("starter-thumb-ex.project-workspace-panels");
    await drawnIn(page, '[data-testid="starter-thumb-ex.project-workspace-panels"]');
    await expect(tabs.locator("[data-thumbnail-tag]")).toHaveText("Partly a wireframe");
    // A journey with a step on that screen and a step on a refused screen (a breadcrumb).
    await seed(page, id, {
      screens: [screen("ex.project-workspace-panels", "ex.kept-tabs", "Workspace panels"), screen("ex.docs-article-trail", "ex.kept-trail", "Help article")],
      flows: [
        {
          id: "flow.honest",
          name: "Honest",
          steps: [
            { id: "tabs", title: "Panels", surfaceId: "ex.kept-tabs" },
            { id: "help", title: "Help", surfaceId: "ex.kept-trail" },
          ],
        },
      ],
    });
    await page.getByTestId("bw-journey-flow.honest").click();
    const panels = page.getByTestId("bw-card-tabs");
    await drawnIn(page, '[data-testid="bw-card-tabs"] .bw-thumb');
    // Seen, not only present: the strip's card is about 138 px wide, and the tag must show in it.
    await expect(panels.locator("[data-thumbnail-tag]")).toHaveText("Partly a wireframe");
    await expect(panels.locator("[data-thumbnail-tag]")).toBeVisible();
    // Where a picture is too small for the tag, the card says it in words: the Inspector's screen and the picker.
    await expect(page.getByTestId("bw-step-screen").locator(".bw-item__meta").filter({ hasText: "Partly a wireframe" })).toBeVisible();
    await expect(page.getByTestId("bw-step-screen").getByRole("button")).toHaveAccessibleName("Open the screen “Workspace panels”, partly a wireframe");
    await page.getByTestId("bw-choose-screen").click();
    await expect(page.getByTestId("bw-pick-ex.kept-tabs").locator(".bw-item__meta")).toContainText("Partly a wireframe");
    await page.getByTestId("bw-picker-cancel").click();
    const help = page.getByTestId("bw-card-help");
    await expect(help.locator("[data-thumbnail]")).toHaveAttribute("data-thumbnail", "refused");
    await expect(help).toContainText("Doesn’t pass the rules now");
    await expect(help.locator("[data-project-canvas]")).toHaveCount(0);

    // The Sample: a withdrawn approval is unavailable, and says why; nothing is drawn.
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    if (!(await page.getByTestId("version-select").isVisible())) await page.getByTestId("gallery-open-hotel-search").click();
    else {
      if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
      await page.getByTestId("view-compositions").click();
      await page.getByTestId("library-item-hotel-search").click();
    }
    // Withdrawal is in the Inspector's Publish tab (composer-authority.spec.ts).
    if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    await page.getByTestId("tab-publish").click();
    await page.getByTestId("withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await page.getByTestId("gallery-open").click();
    const withdrawn = page.getByTestId("gallery-thumb-hotel-search");
    await expect(withdrawn).toHaveAttribute("data-thumbnail", "unavailable", { timeout: 20_000 });
    await expect(withdrawn.locator("[data-project-canvas]")).toHaveCount(0);
    await expect(page.getByTestId("gallery-card-hotel-search")).toContainText("Not shown");
  });

  test("14: pictures are mounted near view and at most four draw at once, in view order", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __drawing: { max: number; drawn: number } };
      w.__drawing = { max: 0, drawn: 0 };
      const count = () => {
        const now = document.querySelectorAll('[data-thumbnail-phase="drawing"]').length;
        if (now > w.__drawing.max) w.__drawing.max = now;
        w.__drawing.drawn = Math.max(w.__drawing.drawn, document.querySelectorAll('[data-thumbnail-phase="drawn"]').length);
      };
      new MutationObserver(count).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-thumbnail-phase"] });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Twenty", "astryx");
    const twenty = longJourney(20, "astryx");
    await seed(page, id, { screens: twenty.screens, flows: [twenty.flow] });
    await page.getByTestId("bw-journey-flow.long-20").click();
    await page.keyboard.press("1");
    await expect(page.getByTestId("bw-overview")).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __drawing: { drawn: number } }).__drawing.drawn), { timeout: 30_000 }).toBeGreaterThan(8);
    const seen = await page.evaluate(() => (window as unknown as { __drawing: { max: number; drawn: number } }).__drawing);
    expect(seen.max, "never more than four drawing at once").toBeLessThanOrEqual(4);
    expect(seen.max, "drawing does happen").toBeGreaterThan(0);
  });
});

/* -------------------------------------- 16: the gallery's count check -------------------------------------- */

test.describe("V6a, criterion 16: the Compositions gallery mounts what is near view", () => {
  // The Sample has five compositions, all near view at 1440 x 900, so the count is taken in one column, at 390 x 844,
  // where most of them are not.
  test("16: on a phone the Sample's gallery mounts the pictures in and near view, not every card, and the rest as they come near", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await openSample(page);
    if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("gallery-open").click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
    await expect(page.locator(`${SITES.gallery}[data-thumbnail-phase="drawn"]`).first()).toBeAttached({ timeout: 30_000 });
    await page.waitForTimeout(500);
    const counts = await page.evaluate((sel) => {
      const all = [...document.querySelectorAll<HTMLElement>(sel)];
      const near = all.filter((f) => {
        const r = f.getBoundingClientRect();
        return r.bottom > -200 && r.top < innerHeight + 200;
      });
      return { total: all.length, near: near.length, mounted: all.filter((f) => f.querySelector("[data-project-canvas]")).length, far: all.filter((f) => !near.includes(f) && f.querySelector("[data-project-canvas]")).length };
    }, SITES.gallery);
    expect(counts.total, "the Sample has more cards than fit on one screen").toBeGreaterThan(counts.near);
    expect(counts.far, "nothing far from view is mounted").toBe(0);
    expect(counts.mounted).toBeGreaterThan(0);
    expect(counts.mounted).toBeLessThanOrEqual(counts.near);
    // The last card is mounted once it comes near.
    await page.locator(SITES.gallery).last().scrollIntoViewIfNeeded();
    await expect(page.locator(SITES.gallery).last()).toHaveAttribute("data-thumbnail-phase", /drawn|drawing/, { timeout: 20_000 });
  });
});

/* ------------------------------------------ 17: the toast and the notice ------------------------------------------ */

test.describe("V6a, criterion 17: a fact is a toast, a failure stays", () => {
  for (const width of [390, 820])
    test(`17: at ${width} px the toast is as wide as its words need, inside the window, and breaks no word`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await start(page);
      await newProject(page, "Northwind field app");
      const toast = page.getByTestId("toast");
      await expect(toast).toBeVisible();
      const box = (await toast.boundingBox())!;
      expect(box.x, "inside the left gutter").toBeGreaterThanOrEqual(16 - 0.5);
      expect(box.x + box.width, "inside the right gutter").toBeLessThanOrEqual(width - 16 + 0.5);
      // "Opened “Northwind field app”" fits on at most two lines, so no word is broken to fit a narrow column.
      const text = toast.locator(".nt-toast__text");
      const lines = await text.evaluate((p) => Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)));
      expect(lines, "lines of the toast's words").toBeLessThanOrEqual(2);
    });

  test("17: opening a project says so once, as a status toast that takes no focus, leaves, and is not repeated in the session", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Toasted");
    const toast = page.getByTestId("toast");
    await expect(toast).toBeVisible();
    await expect(toast).toHaveAttribute("role", "status");
    await expect(toast).toContainText("Opened “Toasted”");
    await expect(page.getByTestId("notice")).toHaveCount(0);
    expect(await toast.evaluate((t) => t.contains(document.activeElement))).toBe(false);
    // Project details opens the chip's popover.
    await expect(toast.getByRole("button", { name: "Project details" })).toBeVisible();
    await expect(toast).toHaveCount(0, { timeout: 12_000 });
    // Not repeated on a revisit or a reload within the session.
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("nav-build").click();
    await expect(page.getByTestId("toast")).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await page.waitForTimeout(500);
    await expect(page.getByTestId("toast")).toHaveCount(0);
    await expect(page.getByTestId("notice")).toHaveCount(0);
  });

  test("17: Escape dismisses the toast and puts focus back where it was before the toast", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Dismissed");
    const toast = page.getByTestId("toast");
    await expect(toast).toBeVisible();
    // V6b: Build's request box is in New…; New… itself is what was focused before the toast here.
    await page.getByTestId("bw-new").focus();
    await toast.getByRole("button", { name: "Project details" }).focus();
    await page.keyboard.press("Escape");
    await expect(toast).toHaveCount(0);
    await expect(page.getByTestId("bw-new")).toBeFocused();
  });

  test("17: a failure is not a toast: it stays where it was raised, as an alert, until dismissed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await importWireframeProject(page, "Lost data");
    await page.getByTestId("nav-projects").click();
    await page.evaluate((pid) => localStorage.removeItem(`composer.project.vocab.${pid}`), id);
    await page.getByTestId(`project-open-${id}`).click();
    const notice = page.getByTestId("notice");
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("could not be read");
    await expect(notice).toHaveAttribute("role", "alert");
    await expect(page.getByTestId("toast")).toHaveCount(0);
    await page.waitForTimeout(7_500);
    await expect(notice).toBeVisible();
    await notice.getByRole("button", { name: /Dismiss/ }).click();
    await expect(page.getByTestId("notice")).toHaveCount(0);
  });

  test("17: a later confirmation never hides an unresolved failure: the toast shows beside it, and the failure stays until dismissed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const kept = await newProject(page, "Kept");
    const id = await importWireframeProject(page, "Lost data");
    await page.getByTestId("nav-projects").click();
    await page.evaluate((pid) => localStorage.removeItem(`composer.project.vocab.${pid}`), id);
    await page.getByTestId(`project-open-${id}`).click();
    const failure = page.getByTestId("notice").filter({ hasText: "could not be read" });
    await expect(failure).toBeVisible();
    // A confirmation about something else arrives: another project is duplicated.
    await projectAction(page, kept, "duplicate");
    const toast = page.getByTestId("toast");
    await expect(toast).toContainText("Duplicated as");
    await expect(failure).toBeVisible();
    await expect(failure).toHaveAttribute("role", "alert");
    // The toast never covers it: their boxes do not meet.
    const [f, t] = await Promise.all([failure.boundingBox(), toast.boundingBox()]);
    expect(f!.y + f!.height <= t!.y || t!.y + t!.height <= f!.y, "the toast and the failure do not overlap").toBe(true);
    // The toast leaves; the failure does not.
    await expect(toast).toHaveCount(0, { timeout: 12_000 });
    await expect(failure).toBeVisible();
    await failure.getByRole("button", { name: /Dismiss/ }).click();
    await expect(page.getByTestId("notice")).toHaveCount(0);
  });
});

/* ------------------------------------------- 18: the project chip ------------------------------------------- */

test.describe("V6a, criterion 18: the project chip holds the project's details and Export", () => {
  test("18: the chip opens its details, with Export, by pointer and keyboard; Escape returns to the chip; Export is not at the bar's end", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Chip");
    const chip = page.getByTestId("project-context");
    await expect(chip).toHaveJSProperty("tagName", "BUTTON");
    await expect(chip).toHaveAttribute("aria-haspopup", "dialog");
    await expect(chip).toHaveAttribute("aria-expanded", "false");
    // A6.3b: Save a copy… replaces Export in this build (an agent's project keeps Export); the test id is kept.
    await expect(chip).toHaveAccessibleName(/Chip.*Save a copy/);
    // Export is no longer one of the bar's own controls.
    await expect(page.getByTestId("project-export")).toHaveCount(0);

    await chip.click();
    await expect(chip).toHaveAttribute("aria-expanded", "true");
    const details = page.getByTestId("project-details");
    await expect(details).toBeVisible();
    await expect(details).toHaveAttribute("role", "dialog");
    await expect(details).not.toHaveAttribute("aria-modal", "true");
    await expect(details).toContainText("Chip");
    await expect(details).toContainText("shadcn/ui");
    await expect(details).toContainText("Kept on this device only");
    await expect(details).toContainText("This project works in your browser; connect the local agent to work on real files.");
    for (const name of [/Connect the local agent/, /Rename/, /Save a copy/, /All projects/]) await expect(details.getByRole("button", { name })).toBeVisible();
    await details.getByTestId("project-export").click();
    await expect(page.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
    const download = page.waitForEvent("download");
    await page.getByTestId("save-confirm").click();
    expect((await download).suggestedFilename()).toMatch(/\.composerproject\.json$/);

    // By keyboard: the chip, Enter, then Tab reaches Export; Escape closes and returns to the chip.
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(details).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
    await expect(chip).toBeFocused();
    await expect(chip).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    let reached = false;
    for (let i = 0; i < 8 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await page.getByTestId("project-export").evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached, "Tab reaches Export in the details").toBe(true);

    // Rename, in place.
    await page.keyboard.press("Escape");
    await chip.click();
    await details.getByRole("button", { name: /Rename/ }).click();
    const field = details.getByRole("textbox", { name: /name/i });
    await field.fill("Chip renamed");
    await field.press("Enter");
    await expect(chip).toContainText("Chip renamed");
    expect(await axe(page)).toEqual([]);
  });

  test("18: on a phone the chip and Export are at least 44 px tall and reached by touch", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
    const page = await context.newPage();
    await start(page);
    await newProject(page, "Phone chip");
    const chip = page.getByTestId("project-context");
    await expect(chip).toBeVisible();
    expect((await chip.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await chip.tap();
    const exportItem = page.getByTestId("project-details").getByTestId("project-export");
    await expect(exportItem).toBeVisible();
    expect((await exportItem.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await context.close();
  });
});

/* ------------------------------------------------ 19: headings ------------------------------------------------ */

/** The page's h1s outside rendered content and outside anything hidden; and headings that only repeat a place's name. */
const headings = (page: Page) =>
  page.evaluate(() => {
    const outside = (el: Element) => !el.closest("[data-project-canvas]") && !el.closest('[aria-hidden="true"]') && !el.closest("[hidden]");
    const h1 = [...document.querySelectorAll("h1, [role='heading'][aria-level='1']")].filter(outside).map((h) => (h.textContent ?? "").trim());
    const places = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
      .filter((h) => outside(h) && !h.closest('[data-testid="app-bar"]'))
      .map((h) => (h.textContent ?? "").trim())
      .filter((t) => ["Build", "Compositions", "Design system", "Projects"].includes(t));
    return { h1, places };
  });

test.describe("V6a, criterion 19: one h1 per page, and the place's name in the bar only", () => {
  test("19: Build, empty and with a journey, the gallery and Design system each have one h1 outside rendered content, and no heading repeats the place", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Headings");
    let h = await headings(page);
    expect(h.h1, "Build, new project").toHaveLength(1);
    expect(h.places, "Build, new project").toEqual([]);
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
    h = await headings(page);
    expect(h.h1, "Compositions").toHaveLength(1);
    expect(h.places, "Compositions").toEqual([]);
    await page.getByTestId("nav-design-system").click();
    await page.waitForTimeout(300);
    h = await headings(page);
    expect(h.h1, "Design system").toHaveLength(1);
    expect(h.places, "Design system").toEqual([]);

    await fixtureProject(page, "Headings with work");
    await page.getByTestId("bw-journey-flow.onboard").click();
    h = await headings(page);
    expect(h.h1, "Build, a journey").toEqual(["Bring a new customer on board"]);
    expect(h.places, "Build, a journey").toEqual([]);
  });
});

/* ------------------------------------------------ R1 to R3 ------------------------------------------------ */

test.describe("V6a, refinements R1 to R3", () => {
  test("R1: Back to Build from an older page returns focus to the link that opened it", async ({ page }) => {
    await fixtureProject(page, "Older pages");
    const older = page.getByTestId("bw-older-pages");
    await older.locator("summary").click();
    await page.getByTestId("bw-open-preview").click();
    await page.getByTestId("place-older-back").click();
    await expect(page.getByTestId("bw-open-preview")).toBeFocused();
    await expect(older).toHaveAttribute("open", "");
    await older.locator("summary").click().catch(() => undefined);
    if ((await older.getAttribute("open")) === null) await older.locator("summary").click();
    await page.getByTestId("bw-open-surfaces").click();
    await page.getByTestId("place-older-back").click();
    await expect(page.getByTestId("bw-open-surfaces")).toBeFocused();
  });

  test("R2: a wireframe prints no raw property values, only its visible text", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await importWireframeProject(page, "Raw values");
    await seed(page, id, { screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")] });
    await page.getByTestId("bw-screen-ex.kept-invite").click();
    const board = page.getByTestId("bw-stage").getByTestId("bw-artboard");
    await expect(board).toHaveAttribute("data-drawn", "wireframe");
    await expect(board).toContainText("Send invitations");
    // What the sketch prints as a value: a property's value, each on its own.
    const values = (await board.locator('[data-project-canvas] [data-wire="text"], [data-project-canvas] [data-wire="state"]').allTextContents()).map((v) => v.trim());
    // A field's name, its text style, the key of the role chosen, and a row count are not what a person sees.
    for (const raw of ["invitees", "caption", "member", "role"]) expect(values, `"${raw}" is a property's value, not visible text`).not.toContain(raw);
    expect(values.filter((v) => /^\d+$/.test(v)), "no bare numbers").toEqual([]);
    // The visible text stays: the field's placeholder, the help text, the labels.
    await expect(board).toContainText("maya@example.com, sam@example.com");
    await expect(board).toContainText("Separate addresses with a comma. Up to 20 people per invitation.");
    await expect(board).toContainText("Email addresses");
  });

  test("R3: Edit's scroll region is named for its screen", async ({ page }) => {
    // Since S1 the shipped invitation dialog's actions take a line each, so it fits its frame at 320 px and the frame is
    // no region. A copy whose send action has a longer label is still wider than its frame there.
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Named region");
    const wide = screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate") as any;
    const swap = (n: any): void => {
      if (n.component === "button" && n.text === "Send invitations") n.text = "Send invitations to everyone listed above";
      for (const c of n.children ?? []) swap(c);
    };
    swap(wide.surface.root);
    await seed(page, id, { screens: [wide] });
    await page.getByTestId("bw-screen-ex.kept-invite").click();
    await page.setViewportSize({ width: 320, height: 800 });
    const region = page.getByTestId("bw-stage").getByRole("region", { name: /Invite a teammate/ });
    await expect(region).toBeVisible();
    await expect(page.getByTestId("bw-stage").getByRole("region", { name: "Screen canvas" })).toHaveCount(0);
  });
});
