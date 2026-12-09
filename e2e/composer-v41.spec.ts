/**
 * V4.1: the V4 review's conditions K2 to K5 (docs/repositioning/d1-publication/v4.1/V4.1.md). Experimental build only.
 * Agent-free and local, as composer-v4.spec.ts: every request to /api is refused except the model list, which offers
 * only the scripted Build, so Build here is what a visitor gets while live generation is off.
 *
 * - K2  Projects says what Composer is and why, and shows something made: a live, inert picture of the Sample's
 *       screens drawn by the canvas's own pipeline, and how exploring becomes reusable, approved work.
 * - K3  With no model connected, Build's first screen leads with what works: its starting points, at 1440, 820 and
 *       390 px, a constructive one first, each with a plain subtitle; the notice says what works, not only what is off.
 * - K4  Build and Compositions are connected: a sentence and a link in Build's results, the walkthrough's last step
 *       and the Compositions empty state; From a block says how blocks come to exist.
 * - K5  A new result is brought into view and takes focus, from the prompt, the Build button and Starting points;
 *       focus never falls to the page.
 * - Refinements: Build's place toolbar is a named landmark, its controls are 44 px on a phone, and "Asks for a private
 *   value" is drawn as a caution, not in the approved green.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openSample } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function start(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

async function newProject(page: Page, name: string, source: "shadcn" | "astryx" = "shadcn") {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
}

/** No element inside `selector` can take focus, and every match is inside an inert subtree. */
const focusableInside = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const roots = [...document.querySelectorAll(sel)];
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
    return roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(focusable)].filter((el) => !el.closest("[inert]")).length + (r.closest("[inert]") ? 0 : 1000), 0);
  }, selector);

const noSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const axe = (page: Page) => new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`));

/** The element that has focus, by test id or tag; "BODY" when focus fell to the page. */
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "none");

/** Whether an element's top edge is inside the window, with some of it showing. */
const inView = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.top < window.innerHeight - 40;
  });

test.describe("K2: Projects says what Composer is, and shows something made", () => {
  test("coming back to Projects draws its pictures again from the same build: the page's custom elements do not grow", async ({ page }) => {
    // `@a2ui/react` defines a custom element per component per catalog build, and an element can never be undefined; a
    // picture that built its catalog on every visit would grow the page's element registry without bound.
    await page.addInitScript(() => {
      const defined: string[] = [];
      const define = customElements.define.bind(customElements);
      customElements.define = (name, ctor, options) => {
        if (name.startsWith("a2ui-react-")) defined.push(name);
        return define(name, ctor, options);
      };
      (window as any).__a2uiDefined = defined;
    });
    const defined = () => page.evaluate(() => [...((window as any).__a2uiDefined as string[])]);
    // V6a (criterion 14): "shown" says the journey is ready; each picture then draws as it comes near view. Read the
    // registry once every frame has drawn.
    const drawn = () =>
      expect
        .poll(
          () =>
            page.evaluate(() => {
              const frames = [...document.querySelectorAll('[data-testid="projects-showcase"] [data-showcase-frame]')];
              return frames.length > 0 && frames.every((f) => f.getAttribute("data-thumbnail-phase") === "drawn");
            }),
          { timeout: 30_000 },
        )
        .toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const showcase = page.getByTestId("projects-showcase");
    await expect(showcase).toHaveAttribute("data-state", "shown", { timeout: 30_000 });
    await drawn();
    const first = await defined();
    expect(first.length, "the journey's pictures define the components they draw").toBeGreaterThan(0);
    for (let i = 0; i < 2; i++) {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("nav-projects").click();
      await expect(showcase).toHaveAttribute("data-state", "shown", { timeout: 30_000 });
      await drawn();
    }
    expect(await defined()).toEqual(first);
    // With a project, the Sample's card draws one screen with the same registry and catalog: what it adds, once.
    await newProject(page, "Returning");
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("projects-sample-thumb").locator("[data-project-canvas]")).toHaveCount(1, { timeout: 30_000 });
    const withCard = await defined();
    for (let i = 0; i < 2; i++) {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("nav-projects").click();
      await expect(page.getByTestId("projects-sample-thumb").locator("[data-project-canvas]")).toHaveCount(1, { timeout: 30_000 });
    }
    expect(await defined()).toEqual(withCard);
    expect(new Set(withCard).size, "no element is defined twice").toBe(withCard.length);
  });

  test("a first visit opens on what Composer is for, a live picture of screens made with it, and how exploring becomes reusable work", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const home = page.getByTestId("projects-home");
    const intro = home.getByTestId("projects-intro");
    await expect(intro).toBeVisible();
    // What Composer is, for whom, in the page's one heading.
    await expect(home.getByRole("heading", { level: 1 })).toHaveText(/agent/i);
    await expect(intro.getByTestId("projects-intro-lead")).toContainText("real components");
    // Its first step is the page's primary, in the introduction.
    await expect(intro.getByTestId("new-project-open")).toBeVisible();

    // A picture, not a description: three screens from the Sample, drawn now by the canvas's own pipeline, inert and
    // hidden from assistive technology, all on the first screen.
    const show = page.getByTestId("projects-showcase");
    await expect(show.locator("[data-project-canvas]")).toHaveCount(3, { timeout: 30_000 });
    for (const frame of await show.locator("[data-showcase-frame]").all()) {
      await expect(frame).toHaveAttribute("aria-hidden", "true");
      await expect(frame).toHaveAttribute("inert", "");
    }
    await expect.poll(() => show.locator("[data-project-canvas]").first().innerText(), { timeout: 20_000 }).not.toBe("");
    expect(await focusableInside(page, "[data-showcase-frame]")).toBe(0);
    await expect(show.getByTestId("projects-showcase-caption")).toContainText("Sample");
    const box = await show.boundingBox();
    expect(box!.y, "the picture starts on the first screen").toBeLessThan(900 - 120);

    // How Composer works: explore in Build, make it reusable in Compositions, approve it for agents.
    const how = page.getByTestId("projects-how");
    await expect(how.getByRole("listitem")).toHaveCount(3);
    await expect(how.getByRole("listitem").nth(0)).toContainText("Build");
    await expect(how.getByRole("listitem").nth(1)).toContainText("Compositions");
    await expect(how.getByRole("listitem").nth(2)).toContainText("Approve");

    // The starting tiles say what is true of each design system here.
    await expect(page.getByTestId("start-shadcn")).not.toContainText("native React visuals");
    await expect(page.getByTestId("start-shadcn")).toContainText("wireframe");
    // Explore: the Sample, and one card for the read-only examples.
    const explore = page.getByTestId("explore-section");
    await expect(explore.locator(":scope > ul > li")).toHaveCount(2);
    await expect(explore.getByTestId("example-open-shadcn")).toBeVisible();
    await expect(explore.getByTestId("example-open-astryx")).toBeVisible();
    expect(await noSideways(page)).toBe(true);
    expect(await axe(page)).toEqual([]);
  });

  test("on a phone, the introduction and its picture come first, without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await expect(page.getByTestId("projects-home").getByRole("heading", { level: 1 })).toBeInViewport();
    const show = page.getByTestId("projects-showcase");
    await expect(show.locator("[data-project-canvas]")).toHaveCount(3, { timeout: 30_000 });
    expect(await noSideways(page)).toBe(true);
    expect(await axe(page)).toEqual([]);
  });

  test("once there are projects, the page leads with them, and the Sample's card still shows something made", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Returning");
    await page.getByTestId("nav-projects").click();
    const home = page.getByTestId("projects-home");
    await expect(home.getByRole("heading", { level: 1 })).toHaveText("Projects");
    await expect(page.getByTestId("projects-intro")).toHaveCount(0);
    await expect(page.getByTestId("projects-grid")).toBeInViewport();
    const thumb = page.getByTestId("projects-sample-thumb");
    await expect(thumb.locator("[data-project-canvas]")).toHaveCount(1, { timeout: 30_000 });
    await expect(thumb).toHaveAttribute("aria-hidden", "true");
    expect(await axe(page)).toEqual([]);
  });
});

test.describe("K3: with no model connected, Build leads with what works", () => {
  for (const [width, height] of [
    [1440, 900],
    [820, 1180],
    [390, 844],
  ] as const) {
    test(`at ${width} px, the first starting point is on the first screen, constructive, and described in plain words`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await start(page);
      await newProject(page, `First screen ${width}`);
      const first = page.getByTestId("build-starters").locator("[data-starter]").first();
      await expect(first.locator("[data-project-canvas]")).toBeVisible({ timeout: 20_000 });
      const box = await first.locator(".bs-card__go").boundingBox();
      expect(box!.y + box!.height, "the first starter's name is on the first screen").toBeLessThan(height);
      await expect(first).not.toContainText(/delete|remove/i);
      // Plain subtitles, not the contract's purpose names.
      const subtitles = await page.getByTestId("build-starters").locator(".bs-card__meta").allInnerTexts();
      for (const s of subtitles) expect(["Destructive action", "Overlay task", "Supplementary detail", "Record collection", "Structured input"]).not.toContain(s.trim());
      // The notice says what works here, not only what is off.
      await expect(page.getByTestId("availability-build")).toContainText("starting point");
      if (width === 390) {
        expect(await noSideways(page)).toBe(true);
        expect(await axe(page)).toEqual([]);
      }
    });
  }
});

test.describe("K4: Build and Compositions are connected", () => {
  test("a Build result says where reusable work goes, and the link takes the designer there", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Bridge");
    await page.getByTestId("build-starters").locator("[data-starter] .bs-card__go").first().click();
    await expect(page.getByTestId("build-turn-1")).toBeVisible({ timeout: 30_000 });
    const bridge = page.getByTestId("build-bridge");
    await expect(bridge).toContainText("Compositions");
    expect(await axe(page)).toEqual([]);
    await bridge.getByRole("button", { name: "Open Compositions" }).click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
    // The empty gallery says how exploring relates to it, and leads back to Build.
    const empty = page.getByTestId("project-empty");
    await expect(empty).toContainText("Build");
    expect(await axe(page)).toEqual([]);
    await empty.getByTestId("project-empty-build").click();
    await expect(page.getByTestId("build-prompt")).toBeVisible();
  });

  test("the walkthrough ends in Compositions, not in a list nothing can be kept in", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Walkthrough");
    await page.getByTestId("build-tour-start").click();
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-tour")).toHaveAttribute("data-step", "2", { timeout: 30_000 });
    // The V5 review, V1: the card names the result's button by its own words, never the older "Accept".
    const tour = page.getByTestId("build-tour");
    await expect(tour).toContainText("Look at the result", { timeout: 30_000 });
    await expect(tour).not.toContainText(/accept/i);
    const keep = page.getByTestId("build-accept-1");
    if (await keep.isVisible()) await expect(tour).toContainText(`press “${(await keep.textContent())!.trim()}”`);
    const next = page.getByTestId("build-tour-next");
    if (await next.isVisible()) await next.click();
    else await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("build-tour")).toHaveAttribute("data-step", "3");
    await expect(page.getByTestId("build-tour")).toContainText("Compositions");
    // The walkthrough's last step says what the bridge says, so the two are not shown together.
    await expect(page.getByTestId("build-bridge")).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    await page.getByTestId("build-tour-compositions").click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
  });

  test("From a block, in a project with none, says how a block comes to be offered", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Blocks");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("new-composition-open").click();
    await page.getByRole("tab", { name: "From a block" }).click();
    await expect(page.getByTestId("from-block-empty")).not.toContainText(/model/i); // V5 (criterion 16): it says when blocks are offered instead
    await expect(page.getByTestId("from-block-empty")).toContainText("interface blocks beta");
  });
});

/**
 * Where a result sits once its picture is drawn: its top, and its picture's top, against the window. A result brought
 * into view starts in the upper part of the window, and its picture begins on screen, not only its heading.
 */
async function resultPlacement(page: Page, testId: string) {
  await expect(page.getByTestId(testId).locator('[data-project-canvas="build"]')).toBeVisible({ timeout: 30_000 });
  return page.evaluate((id) => {
    const turn = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
    const picture = document.querySelector(`[data-testid="${id}"] [data-project-canvas="build"]`)!.getBoundingClientRect();
    return { turnTop: Math.round(turn.top), pictureTop: Math.round(picture.top), height: innerHeight };
  }, testId);
}

test.describe("K5: a new result comes into view and takes focus", () => {
  test("from a starter, the Build button and Starting points, the result is on screen and focused; focus never falls to the page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Focus");
    // A starter, from the first visit.
    await page.getByTestId("build-starters").locator("[data-starter] .bs-card__go").first().click();
    await expect(page.getByTestId("build-turn-1")).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => focused(page)).toBe("build-turn-1");
    expect(await inView(page, "build-turn-1")).toBe(true);
    await expect(page.getByTestId("build-status")).toContainText("1 result");
    // The first result is the only one, and drawn after it arrives: it still starts near the top, picture on screen.
    const first = await resultPlacement(page, "build-turn-1");
    expect(first.turnTop, JSON.stringify(first)).toBeLessThan(first.height * 0.35);
    expect(first.pictureTop, JSON.stringify(first)).toBeLessThan(first.height);

    // The Build button.
    await page.getByTestId("build-prompt").fill("a queue of open support tickets");
    await page.getByTestId("build-run").click();
    await expect.poll(() => focused(page)).not.toBe("BODY");
    await expect(page.getByTestId("build-turn-2")).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => focused(page)).toBe("build-turn-2");
    expect(await inView(page, "build-turn-2")).toBe(true);

    // Starting points: choosing one closes them and brings its result into view.
    await page.getByTestId("build-show-starters").click();
    await expect(page.getByTestId("build-more")).toBeVisible();
    await page.getByTestId("build-more").locator("[data-starter] .bs-card__go").nth(1).click();
    await expect(page.getByTestId("build-more")).toHaveCount(0);
    await expect(page.getByTestId("build-turn-3")).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => focused(page)).toBe("build-turn-3");
    expect(await inView(page, "build-turn-3")).toBe(true);
  });

  test("on a phone, the first result is brought into view", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await newProject(page, "Phone focus", "astryx");
    await page.getByTestId("build-starters").locator("[data-starter] .bs-card__go").first().click();
    await expect(page.getByTestId("build-turn-1")).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => focused(page)).toBe("build-turn-1");
    expect(await inView(page, "build-turn-1")).toBe(true);
    const placed = await resultPlacement(page, "build-turn-1");
    expect(placed.turnTop, JSON.stringify(placed)).toBeLessThan(placed.height * 0.35);
    expect(placed.pictureTop, JSON.stringify(placed)).toBeLessThan(placed.height);
  });
});

test.describe("Refinements", () => {
  test("Build's controls are 44 px on a phone, and it has no toolbar of older views (the V5 review, V1)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await newProject(page, "Targets");
    await expect(page.getByRole("navigation", { name: "Build views" })).toHaveCount(0);
    for (const id of ["build-kind-screen", "build-kind-flow", "build-model", "build-settings", "availability-settings"]) {
      const box = await page.getByTestId(id).boundingBox();
      expect(box!.height, `${id} is at least 44 px tall`).toBeGreaterThanOrEqual(44);
    }
  });

  test("a version that asks for a private value is marked as a caution, not in the approved green", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await page.getByTestId("gallery-open").click();
    const card = page.getByTestId("gallery-card-hotel-search");
    await expect(card).toBeVisible({ timeout: 20_000 });
    const chip = card.locator(".cl-badge", { hasText: "private value" });
    await expect(chip).toHaveCount(1);
    await expect(chip).not.toHaveClass(/cl-badge--ok/);
    await expect(chip).toHaveClass(/cl-badge--caution/);
    // The mark is drawn, not read: its alternative text is empty, and the words beside it say what the caution is.
    expect(await chip.evaluate((el) => getComputedStyle(el, "::before").content)).toContain("!");
    const read = await chip.ariaSnapshot();
    expect(read).toContain("private value");
    expect(read, "the drawn mark is not read").not.toContain("!");
  });
});
