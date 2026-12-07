/**
 * V2: stage, artboard and hierarchy (docs/repositioning/d1-publication/v1-v3/PLAN.md, section 5). Experimental build
 * only. Agent-free and local: every request to /api is refused except the model list, which offers only the scripted
 * Build.
 *
 * - V2.1 The stage is derived from the workspace's own tokens, with no literal colour in its rules; the artboard keeps
 *   its design system's own ground (composer-appearance.spec.ts holds the canvas's styles under every appearance).
 * - V2.2 Text on the stage meets 4.5:1 in every workspace appearance, measured against its painted background.
 * - V2.3 The selection label never covers the artboard, for an element at its top, middle and bottom edge. The stage's
 *   line takes no room at rest, and while Select is on picking an element moves nothing under the pointer.
 * - V2.4 to V2.7 and V2.9 Rows 24, 52 and 61 of the content inventory: each statement moved is asserted in its new
 *   place, each removed one absent, each limit said once per screen and still reachable on a phone.
 * - V2.8 The Checkbox and Switch insert hints say that nothing sends their values.
 */
import { inflateSync } from "node:zlib";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openFromBlock, openNewProject, openSample, showBuildOptions } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const BLOCKS_ON = { enabled: true, references: ["shadcn", "astryx"], blocks: ["records-table", "auth-form", "guide-steps"] };
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
/** Every workspace appearance Settings offers. */
const APPEARANCES = ["default", "ember", "slate", "neutral-dark", "neutral-light", "custom"] as const;

async function start(page: Page, options: { blocks?: boolean } = {}) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"], ...(options.blocks ? { blocks: BLOCKS_ON } : {}) }) }),
  );
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  if (options.blocks) await page.addInitScript(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
  await page.goto("/");
}

const lib = (page: Page) => page.getByTestId("composition-library");
const pill = (page: Page) => page.getByTestId("check-pill");
const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)');
const settled = (page: Page) => expect(pill(page)).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

async function sample(page: Page, composition = "hotel-results") {
  await openSample(page);
  await settled(page);
  await openList(page);
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await settled(page);
  await closeDrawers(page);
}

async function appearance(page: Page, base: (typeof APPEARANCES)[number]) {
  await page.getByTestId("nav-settings").click();
  await page.getByTestId(`theme-${base}`).click();
  await expect(page.getByTestId(`theme-${base}`)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
}

async function newProject(page: Page, name: string, source: "shadcn" | "astryx") {
  await page.getByTestId("nav-projects").click();
  await openNewProject(page); // V4: the form is in the New project dialog
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
}

async function compositions(page: Page) {
  await page.getByTestId("nav-compositions").click();
  await expect(lib(page)).toBeVisible();
  await expect(lib(page)).toHaveAttribute("data-context", "project");
}

async function openList(page: Page) {
  if ((await lib(page).getAttribute("data-library")) === "open") return;
  // V4: a project's Compositions opens on its gallery while it has none (or when the gallery was last shown there); the
  // gallery is then the list, and holds New composition.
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

/** On a phone the panels are modal sheets over the canvas: close whichever is open. */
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

/** Turn Select on and click a rendered component where a person would: at the centre of what it draws. */
async function pick(page: Page, componentId: string) {
  const toggle = page.getByTestId("select-mode");
  if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
  await expect(page.getByTestId("select-layer")).toBeVisible();
  const at = await page.locator(`[data-a2ui-id="${componentId}"]`).first().evaluate((el) => {
    // The component's wrapper is `display: contents` and has no box of its own: bring what it draws into view.
    [el, ...el.querySelectorAll("*")].find((e) => e.getClientRects().length)?.scrollIntoView({ block: "center" });
    const r = document.createRange();
    r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  await page.mouse.click(at.x, at.y);
  // The pick landed on that component: its outline is the one drawn strongest.
  await expect(page.locator('.cl-sel--on[data-testid="selection-outline"]').first()).toHaveAttribute("data-component", componentId);
}

/** The rendered component that draws a text: the smallest one containing it. */
const componentWithText = (page: Page, text: string) =>
  canvas(page).evaluate((frame, t) => {
    let best: { id: string; area: number } | null = null;
    for (const el of frame.querySelectorAll<HTMLElement>("[data-a2ui-id]")) {
      if (!el.textContent?.includes(t)) continue;
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      if (!best || b.width * b.height <= best.area) best = { id: el.dataset.a2uiId!, area: b.width * b.height };
    }
    return best?.id ?? null;
  }, text);

/**
 * WCAG contrast of every text on the stage outside the artboard, against the background painted behind it (each
 * ancestor's background composited from the first opaque one), as condition 6 measured the canvas.
 */
const stageContrast = (page: Page) =>
  page.getByTestId("stage").evaluate((stage) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const ctx = cv.getContext("2d", { willReadFrequently: true })!;
    const rgba = (c: string): number[] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0]!, d[1]!, d[2]!, d[3]! / 255];
    };
    const over = (top: number[], under: number[]) => [0, 1, 2].map((i) => top[i]! * top[3]! + under[i]! * (1 - top[3]!)).concat(1);
    const painted = (el: Element) => {
      const layers: number[][] = [];
      for (let n: Element | null = el; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor);
        if (c[3]! > 0) layers.push(c);
        if (c[3]! >= 1) break;
      }
      let base = layers.length && layers.at(-1)![3]! >= 1 ? layers.pop()! : rgba(getComputedStyle(document.body).backgroundColor);
      while (layers.length) base = over(layers.pop()!, base);
      return base;
    };
    const lum = (c: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
    };
    const results: Array<{ text: string; ratio: number }> = [];
    for (const el of stage.querySelectorAll("*")) {
      if (el.closest("[data-project-canvas]") || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim()).map((n) => n.textContent!.trim()).join(" ");
      if (!own) continue;
      const bg = painted(el);
      const fg = over(rgba(cs.color), bg);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      results.push({ text: own.slice(0, 40), ratio: (a! + 0.05) / (b! + 0.05) });
    }
    return results;
  });

test.describe("V2.1: the stage and the artboard", () => {
  test("the stage is the workspace's own ink over its ground, distinct from it; the artboard sits on it with a shadow; no literal colour in its rules", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    const stage = page.getByTestId("stage");
    await expect(stage).toBeVisible();
    await expect(stage.locator('[data-project-canvas="composer"]')).toHaveCount(1);

    let artboard: string | null = null;
    for (const base of APPEARANCES) {
      if (base !== "default") {
        await appearance(page, base);
        await sample(page);
      }
      const seen = await stage.evaluate((el) => {
        // The colour the rule must compute to, worked out by the browser from the same two tokens.
        const probe = document.createElement("div");
        probe.style.background = "color-mix(in oklab, var(--bg) 92%, var(--fg) 8%)";
        document.body.appendChild(probe);
        const expected = getComputedStyle(probe).backgroundColor;
        probe.style.background = "var(--bg)";
        const ground = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const frame = el.querySelector(".cl-frame:not(.cl-frame--kept)")!;
        return { stage: getComputedStyle(el).backgroundColor, expected, ground, shadow: getComputedStyle(frame).boxShadow, frameBg: getComputedStyle(frame).backgroundColor };
      });
      expect(seen.stage, base).toBe(seen.expected);
      expect(seen.stage, base).not.toBe(seen.ground);
      expect(seen.shadow, base).not.toBe("none");
      // The artboard keeps its design system's own ground under every appearance.
      artboard ??= seen.frameBg;
      expect(seen.frameBg, base).toBe(artboard);
    }

    // The canvas surround the designer chose still decides the stage.
    await appearance(page, "neutral-light");
    await page.getByTestId("ws-surround").selectOption("dark");
    await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
    await sample(page);
    await expect(stage).toHaveCSS("background-color", "rgb(18, 18, 17)");

    // No literal colour in the stage's own rules: every colour there is a workspace token, mixed or as it is.
    const literal = await page.evaluate(() => {
      const out: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const r of rules) {
          if (r instanceof CSSMediaRule || r instanceof CSSContainerRule || r instanceof CSSSupportsRule) walk(r.cssRules);
          else if (r instanceof CSSStyleRule && /cl-board/.test(r.selectorText) && /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|\b(?:white|black)\b/i.test(r.style.cssText)) out.push(r.cssText);
        }
      };
      for (const s of document.styleSheets) {
        try {
          walk(s.cssRules);
        } catch {
          /* a stylesheet from elsewhere */
        }
      }
      return out;
    });
    expect(literal).toEqual([]);
  });

  // Where the page flows (a tablet or a phone), the workspace ends where its content ends. Below a short composition
  // the window's bottom edge is still the stage, not the workspace's ground, and the page is no longer for it: the
  // pixel is read from a screenshot, the page's height from the document.
  for (const [width, height, scenario] of [
    [820, 1180, "three"],
    [390, 844, "none"],
  ] as const) {
    test(`${width} px: below a short composition, the stage reaches the bottom of the window and the page is no longer for it`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await start(page);
      await sample(page);
      await page.getByTestId(`scenario-${scenario}`).click();
      await settled(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      const seen = await page.getByTestId("stage").evaluate((stage) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const ctx = cv.getContext("2d", { willReadFrequently: true })!;
        ctx.fillStyle = getComputedStyle(stage).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return { stage: [d[0]!, d[1]!, d[2]!], bottom: stage.getBoundingClientRect().bottom, scroll: document.documentElement.scrollHeight, window: innerHeight };
      });
      // The composition is short: the stage's own box ends above the window's bottom edge, and nothing scrolls.
      expect(seen.bottom).toBeLessThan(height - 40);
      expect(seen.scroll).toBeLessThanOrEqual(seen.window);
      const png = await page.screenshot({ clip: { x: 8, y: height - 8, width: 1, height: 1 } });
      const pixel = firstPixel(png);
      for (const i of [0, 1, 2]) expect(Math.abs(pixel[i]! - seen.stage[i]!), `channel ${i}: ${pixel} against the stage's ${seen.stage}`).toBeLessThanOrEqual(2);
    });
  }
});

/** The first pixel's red, green and blue of a PNG (8 bits per channel, as Playwright writes them). */
function firstPixel(png: Buffer): number[] {
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    const type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") idat.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  // The first row's filter byte, then its first pixel. With no row above and no pixel to its left, every PNG filter
  // leaves the first pixel's bytes as they are.
  const raw = inflateSync(Buffer.concat(idat));
  return [raw[1]!, raw[2]!, raw[3]!];
}

test.describe("V2.2: text on the stage at 4.5:1 in every appearance", () => {
  test("Select's note, a selection's label and an expected refusal, measured on the rendered page in each of the six appearances", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const lowest: string[] = [];
    for (const base of APPEARANCES) {
      if (base !== "default") await appearance(page, base);
      await sample(page);
      for (const state of ["select", "selection", "refusal"]) {
        if (state === "select") {
          await page.getByTestId("scenario-three").click();
          await settled(page);
          await page.getByTestId("select-mode").click();
          await expect(page.getByTestId("select-note")).toBeVisible();
        } else if (state === "selection") {
          await pick(page, "choose_2");
          await expect(page.getByTestId("selection-label")).toBeVisible();
          await page.keyboard.press("Escape");
        } else {
          // An example the rule refuses, as it declares: the refusal and the previous screen are on the stage.
          await page.getByTestId("scenario-one").click();
          await settled(page);
          await expect(page.getByTestId("refusal")).toBeVisible();
        }
        const measured = await stageContrast(page);
        expect(measured.length, `${base} ${state}`).toBeGreaterThan(0);
        expect(measured.filter((m) => m.ratio < 4.5), `${base} ${state}`).toEqual([]);
        lowest.push(`${base} ${state}: ${Math.min(...measured.map((m) => m.ratio)).toFixed(2)}`);
      }
      const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).include('[data-testid="stage"]').exclude('[data-project-canvas="composer"]').analyze();
      expect(axe.violations.flatMap((v) => v.nodes.map((n) => n.target.join(" "))), base).toEqual([]);
    }
    test.info().annotations.push({ type: "lowest contrast on the stage", description: lowest.join("; ") });
  });
});

test.describe("V2.3: the selection label", () => {
  test("for an element at the artboard's top, middle and bottom edge, the label names it and covers nothing of the artboard; picking moves nothing", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    await page.getByTestId("scenario-three").click();
    await settled(page);
    // Where the artboard sits on the stage (the canvas column scrolls on its own, so the stage is the reference).
    const frameTop = () => canvas(page).evaluate((f) => f.getBoundingClientRect().top - f.closest('[data-testid="stage"]')!.getBoundingClientRect().top);

    // At rest the stage has no line: it starts at the toolbar's edge, and the artboard at the stage's own padding.
    await expect(page.getByTestId("stage-line")).toHaveCount(0);
    const rest = await page.getByTestId("stage").evaluate((st) => ({
      gap: Math.round(st.getBoundingClientRect().top - document.querySelector(".cl-toolbar")!.getBoundingClientRect().bottom),
      frame: Math.round(st.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!.getBoundingClientRect().top - st.getBoundingClientRect().top),
      padding: Math.round(parseFloat(getComputedStyle(st).paddingTop)),
    }));
    expect(rest.gap).toBe(0);
    expect(rest.frame).toBe(rest.padding);

    // Select on: its note is the stage's line, above the artboard. From here, picking moves nothing.
    await page.getByTestId("select-mode").click();
    const note = page.getByTestId("select-note");
    await expect(note).toBeVisible();
    await expect(note).toContainText("click an element to inspect it");
    expect((await note.boundingBox())!.y + (await note.boundingBox())!.height).toBeLessThanOrEqual((await canvas(page).boundingBox())!.y);
    const before = await frameTop();
    await expect(page.getByTestId("selection-label")).toHaveCount(0);

    const heading = await componentWithText(page, "Hotels in Lisbon");
    expect(heading).not.toBeNull();
    for (const id of [heading!, "choose_2", "new_search"]) {
      await pick(page, id);
      await expect(page.getByTestId("element-title")).toBeVisible();
      const name = (await page.getByTestId("element-title").textContent())!.split(":")[0]!.trim();
      const label = page.getByTestId("selection-label");
      await expect(label).toBeVisible();
      await expect(label).toContainText(name);
      const overlap = await label.evaluate((l) => {
        const a = l.getBoundingClientRect();
        const hits = (b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const frame = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!;
        return {
          frame: hits(frame.getBoundingClientRect()),
          inside: [...frame.querySelectorAll("*")].filter((e) => e.getClientRects().length && hits(e.getBoundingClientRect())).length,
          inStage: !!l.closest('[data-testid="stage"]'),
        };
      });
      expect(overlap, id).toEqual({ frame: false, inside: 0, inStage: true });
      expect(await frameTop(), id).toBe(before);
      // The selection takes the note's place, and says how to leave Select.
      await expect(note).toHaveAttribute("data-shown", "false");
      await expect(label).toContainText("Escape turns Select off");
    }
    // A repeated element names the item picked.
    await pick(page, "choose_2");
    await expect(page.getByTestId("selection-label")).toContainText("item 2 of 3");
    // Select off: the selection stays named, without the reminder, and Select's note is gone.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("select-mode")).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("select-note")).toHaveCount(0);
    await expect(page.getByTestId("selection-label")).toContainText("item 2 of 3");
    await expect(page.getByTestId("selection-label")).not.toContainText("Escape");
    // Select on again with that selection kept: its note comes back until the next pick, in the same place.
    await page.getByTestId("select-mode").click();
    await expect(note).toHaveAttribute("data-shown", "true");
    await expect(note).toBeVisible();
    await expect(page.getByTestId("selection-label")).toHaveAttribute("data-shown", "false");
    expect(await frameTop()).toBe(before);
    await pick(page, "new_search");
    await expect(note).toHaveAttribute("data-shown", "false");
    await expect(page.getByTestId("selection-label")).toBeVisible();
    expect(await frameTop()).toBe(before);
  });

  test("390 px: chosen in Structure, the label is on the stage above the artboard once the sheet is closed", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await sample(page);
    await openList(page);
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-#new-search").click();
    await closeDrawers(page);
    const label = page.getByTestId("selection-label");
    await expect(label).toBeVisible();
    await expect(label).toContainText("Button");
    const placed = await label.evaluate((l) => {
      const a = l.getBoundingClientRect();
      const f = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)')!.getBoundingClientRect();
      return { above: a.bottom <= f.top, overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    expect(placed).toEqual({ above: true, overflow: 0 });
  });
});

test.describe("V2.4 to V2.7 and V2.9, row 24: where a project's compositions are kept and what applies to them", () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    // V4: the note moved from under the editor's list to the gallery, which is a project's Compositions list (V4.md,
    // §4). It is still said once wherever it is said: in the gallery, empty or not, and not again in the editor, where
    // the bar's marker says where compositions are kept.
    test(`${w} px: “kept in this browser” is said once, by the bar's marker and the gallery's note; Export and the vocabulary are said once, in the gallery`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: w, height: h });
      await start(page);
      await newProject(page, LONG, "shadcn");
      await compositions(page);
      await openList(page);
      const note = page.getByTestId("project-scope-note");
      const workspaceText = () => lib(page).evaluate((el) => (el as HTMLElement).innerText);
      const count = (text: string, phrase: RegExp) => (text.match(phrase) ?? []).length;
      const EXPORT = "The project’s Export does not include compositions or their approvals.";
      const VOCABULARY = /vocabulary changes made in Catalog or Governance do not apply to them/;

      // Empty: the gallery's note says where they are kept, once; the bar's marker says it of the project.
      await expect(page.getByTestId("scope-label")).toHaveText("This device only");
      await expect(page.getByTestId("scope-label")).toBeVisible();
      // The empty state is drawn once the project's list has loaded: read the text only then.
      await expect(page.getByTestId("project-empty")).toBeVisible();
      let text = await workspaceText();
      expect(count(text, /kept in this browser/gi)).toBe(1);
      await expect(note).toBeVisible();
      await expect(note).toContainText(EXPORT);
      await expect(note).toContainText(VOCABULARY);
      await expect(page.getByTestId("project-empty")).not.toContainText("Kept in this browser");

      // In the editor: none of it is said again; the bar's marker stays.
      await newComposition(page, "Notification settings", "preference-settings");
      await expect(note).toHaveCount(0);
      text = await workspaceText();
      expect(count(text, /kept in this browser/gi)).toBe(0);
      expect(count(text, /Export does not include compositions/g)).toBe(0);
      expect(count(text, VOCABULARY)).toBe(0);
      await expect(page.getByTestId("scope-label")).toBeVisible();

      // Populated: back in the gallery, the note is said once, under its heading, before the cards. On a phone a new
      // draft opens the inspector's sheet on its checks, which is modal: close it before using the toolbar.
      if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) === "open") {
        await page.keyboard.press("Escape");
        await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
      }
      await page.getByTestId("gallery-open").click();
      await expect(page.getByTestId("composition-gallery")).toBeVisible();
      await expect(note).toBeVisible();
      text = await workspaceText();
      expect(count(text, /kept in this browser/gi)).toBe(1);
      expect(count(text, /Export does not include compositions/g)).toBe(1);
      expect(count(text, VOCABULARY)).toBe(1);
      expect(await note.evaluate((n) => n.nextElementSibling?.classList.contains("cg-grid") ?? false)).toBe(true);
      await expect(page.getByTestId("scope-label")).toBeVisible();
    });
  }
});

test.describe("V2.4, row 52: content only", () => {
  test("a content element's kind is said in its own heading, once; an element a person presses has no such line", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await sample(page);
    await page.getByTestId("scenario-three").click();
    await settled(page);
    const heading = await componentWithText(page, "Hotels in Lisbon");
    await pick(page, heading!);
    const inspector = page.getByTestId("element-inspector");
    const kind = page.getByTestId("element-kind");
    await expect(kind).toHaveText("Content only: a person can’t type into it or press it");
    // In the heading's own group, beside its title.
    expect(await kind.evaluate((k) => k.parentElement?.tagName === "HGROUP" && !!k.parentElement.querySelector('[data-testid="element-title"]'))).toBe(true);
    await expect(inspector).not.toContainText("This element shows content only");
    expect(((await inspector.innerText()).match(/type into it or press it/g) ?? []).length).toBe(1);
    await pick(page, "new_search");
    await expect(page.getByTestId("element-title")).toContainText("Button");
    await expect(kind).toHaveCount(0);
  });
});

test.describe("V2.4 and V2.5, row 61: From a block you accepted in Build", () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    test(`${w} px: the list's paragraph goes once the confirmation says what the draft opens with and that the surface and the block do not change`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: w, height: h });
      await start(page, { blocks: true });
      await newProject(page, "Account", "shadcn");
      await page.getByTestId("build-model").selectOption("scripted");
      await showBuildOptions(page); // V4: Build's settings are behind Options
      await page.getByTestId("build-intent").selectOption("structured-input");
      await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
      await page.getByTestId("build-run").click();
      await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
      await page.getByTestId("build-accept-1").click();
      await expect(page.getByTestId("build-accepted-1")).toBeVisible();
      await compositions(page);
      await openFromBlock(page); // V4: From a block is New composition's, a dialog over the gallery
      const list = page.getByTestId("accepted-list");
      await expect(list).toBeVisible({ timeout: 20_000 });
      await expect(list.getByRole("heading", { name: "From a block you accepted in Build" })).toBeVisible();
      await expect(list).not.toContainText("Surfaces this project accepted in Build");
      await expect(list).toContainText(/Made with the .+ block, v1\./);
      // Row 24's note applies to the project's compositions: it sits with them (V4: in the gallery), before From a block.
      expect(await page.getByTestId("project-scope-note").evaluate((n, l) => !!(n.compareDocumentPosition(l!) & Node.DOCUMENT_POSITION_FOLLOWING), await list.elementHandle())).toBe(true);
      await list.locator('[data-testid^="promote-accepted-"]').first().click();
      const confirm = page.getByTestId("promote-confirm");
      await expect(confirm).toContainText("with what you accepted in Build as its first example");
      await expect(page.getByTestId("promote-unchanged")).toHaveText("The accepted surface and the block do not change.");
      // Condition 3 holds: the heading and Promote in view where the report opens.
      await expect(confirm.locator(".cl-bar__title")).toBeInViewport();
      await expect(page.getByTestId("promote-confirm-button")).toBeInViewport();
    });
  }
});

test.describe("V2.8: the Checkbox and Switch insert hints", () => {
  test("say that nothing sends their values, and no longer that they are saved or take effect", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave", "shadcn");
    await compositions(page);
    await newComposition(page, "Leave request", "preference-settings");
    await openList(page);
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-start@1").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-inside").check();
    const hint = (component: string) => page.getByTestId(`tt-component-${component}`).locator("xpath=..").locator(".cl-picker__hint");
    await expect(hint("shadcn-checkbox")).toContainText("An option to tick. Whether it is ticked is not sent.");
    await expect(hint("shadcn-switch")).toContainText("A setting to turn on or off. Whether it is on is not sent.");
    // V4 review, K1: the Select and the Long text field say the same of theirs (C5.md, rule 4).
    await expect(hint("shadcn-select")).toContainText("One value from a list of options. Which one is chosen is not sent.");
    await expect(hint("shadcn-textarea")).toContainText("A field for a few lines of text, labelled. Its text is not sent.");
    for (const c of ["shadcn-checkbox", "shadcn-switch", "shadcn-select", "shadcn-textarea"]) {
      await expect(hint(c)).not.toContainText("saved with the form");
      await expect(hint(c)).not.toContainText("takes effect");
    }
  });
});
