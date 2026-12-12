/**
 * V6c: the Design system destination (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criteria 8 to 12, 14 to
 * 16, 19 and 26 to 28; the owner's V6c authorization, ACCEPTANCE.md section 9). Experimental build only, agent-free
 * (e2e/v5.ts).
 *
 * - One place, the workspace's frame: a rail (Find a component, Components and the catalog's own categories, Rules,
 *   Checks, Export catalog), a stage and, on a component's page, an Inspector. No segmented tabs, no second row.
 * - A gallery of specimens, each drawn by the project's renderer through the shared Thumbnail, with every count and
 *   state computed from the project: Drawn (natively, or through its contents), Wireframe, or Gap (nothing drawn, and
 *   the reason the profile declares).
 * - A component's page: one specimen per treatment the profile and renderer actually draw, each naming the source
 *   variants it stands for; Use it for, Not for, Rules that apply, In use; the description editor under Technical
 *   details, working as before.
 * - Rules lead with meaning; Checks with the outcome, and Run checks runs what Validate ran.
 * - Nothing scrolls sideways at 1440, 1024, 820 or 390; one h1; axe in light and dark; thumbnails stay inert and quiet.
 */
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, quietInside, screen, seed, start } from "./v5";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
type Json = Record<string, any>;
const contract = (file: string) => JSON.parse(readFileSync(new URL(`../packages/contracts/${file}`, import.meta.url), "utf8")) as Json;
const SHADCN = contract("shadcn-v3.dspack.json");
const ASTRYX = contract("astryx.dspack.json");

/** A new project on `source`, opened on Design system's Components at `size`. */
async function designSystem(page: Page, source: "shadcn" | "astryx" = "shadcn", size = { width: 1440, height: 900 }, name = `DS ${source} ${size.width}`) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name, source);
  await page.getByTestId("nav-design-system").click();
  await expect(page.getByTestId("ds-frame")).toBeVisible();
  await expect(page.getByTestId("ds-gallery")).toBeVisible();
  return id;
}

/** The rail, opened where it is a panel or a sheet. */
async function rail(page: Page) {
  const r = page.getByTestId("ds-rail");
  if (!(await r.isVisible())) await page.getByTestId("ds-toggle-rail").click();
  await expect(r).toBeVisible();
  return r;
}

/** Open a component's page from the gallery. */
async function openComponent(page: Page, id: string) {
  await page.getByTestId(`inventory-${id}`).click();
  await expect(page.getByTestId("ds-treatments")).toBeVisible();
}

/** Every h1 outside drawn content. */
const ownH1s = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll("h1")].filter((h) => !h.closest("[data-project-canvas], [data-thumbnail]") && h.getClientRects().length > 0).map((h) => h.textContent?.trim() ?? ""));

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** The gallery's cards by state, as drawn. */
const cardStates = (page: Page) =>
  page.evaluate(() => {
    const out: Record<string, string> = {};
    for (const el of document.querySelectorAll<HTMLElement>('[data-testid="ds-gallery"] [data-ds-card]')) if (el.getClientRects().length > 0) out[el.dataset.dsCard!] = el.dataset.state!;
    return out;
  });

test.describe("V6c: Design system is one place (criterion 8)", () => {
  test("the rail holds Find, Components and the catalog's categories, Rules, Checks and Export catalog; no tabs, no second row", async ({ page }) => {
    await designSystem(page);
    const r = await rail(page);
    await expect(r.getByTestId("ds-find")).toBeVisible();
    await expect(r.getByTestId("nav-inventory")).toContainText("Components");
    await expect(r.getByTestId("ds-count-all")).toHaveText("34");
    // The catalog's own categories, in its order, then Other for components it gives none (Badge, Card, Label, Table).
    const names = await r.locator("[data-ds-category]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.dsCategory));
    expect(names).toEqual([...Object.keys(SHADCN.categories), "other"]);
    await expect(r.getByTestId("ds-category-other")).toContainText("Other");
    await expect(r.getByTestId("nav-governance")).toContainText("Rules");
    await expect(r.getByTestId("nav-validate")).toContainText("Checks");
    await expect(r.getByTestId("export-catalog")).toHaveText("Export catalog");
    // V4's segmented control is gone: the rail is the place's navigation.
    await expect(page.getByTestId("place-bar")).toHaveCount(0);
    expect(await ownH1s(page)).toEqual(["Components"]);
  });

  test("each category's count is the number of the catalog's components in it", async ({ page }) => {
    await designSystem(page);
    const r = await rail(page);
    for (const [id] of Object.entries(SHADCN.categories as Json)) {
      const n = Object.values(SHADCN.components as Json).filter((c: Json) => (c.categories ?? []).includes(id)).length;
      await expect(r.getByTestId(`ds-category-${id}`).locator("[data-ds-count]"), id).toHaveText(String(n));
    }
    await r.getByTestId("ds-category-overlay").click();
    const overlay = Object.entries(SHADCN.components as Json).filter(([, c]: [string, Json]) => (c.categories ?? []).includes("overlay")).map(([id]) => id).sort();
    expect(Object.keys(await cardStates(page)).sort()).toEqual(overlay);
    await expect(page.getByTestId("ds-title")).toHaveText("Overlay");
  });
});

test.describe("V6c: components are specimens (criterion 9)", () => {
  test("shadcn/ui: one card per component, with counts and states computed from the project", async ({ page }) => {
    await designSystem(page);
    await expect(page.getByTestId("catalog-summary")).toHaveText("shadcn/ui 3.2.0 · 34 components in its contract · 22 drawn · 8 wireframe · 4 gaps");
    const states = await cardStates(page);
    expect(Object.keys(states).sort()).toEqual(Object.keys(SHADCN.components).sort());
    const by = (s: string) => Object.entries(states).filter(([, v]) => v === s).map(([k]) => k).sort();
    expect(by("gap")).toEqual(["accordion", "breadcrumb", "pagination", "tooltip"]);
    expect(by("wireframe")).toEqual(["aspect-ratio", "avatar", "dropdown-menu", "popover", "progress", "sheet", "sonner", "tabs"]);
    expect(by("contents")).toEqual(["field", "field-group", "field-set", "form", "scroll-area"]);
    expect(by("drawn")).toHaveLength(17);
    await expect(page.getByTestId("inventory-tabs-state")).toHaveText("Wireframe");
    await expect(page.getByTestId("inventory-field-state")).toHaveText("Drawn through its contents");
    await expect(page.getByTestId("inventory-button-state")).toHaveText("Drawn");
  });

  test("a gap draws nothing and gives the declared reason; a drawn card draws the project's renderer, inert", async ({ page }) => {
    await designSystem(page);
    const tooltip = page.getByTestId("inventory-tooltip");
    await expect(page.getByTestId("inventory-tooltip-state")).toHaveText("Gap");
    const gap = page.getByTestId("ds-specimen-tooltip");
    await expect(gap).toHaveAttribute("data-thumbnail", "unavailable");
    await expect(gap.locator(".th__scale")).toHaveCount(0);
    // The reason is the profile's own, after its "Tooltip:" prefix.
    await expect(tooltip).toContainText("hover");
    const button = page.getByTestId("ds-specimen-button");
    await expect(button).toHaveAttribute("data-thumbnail", "picture");
    await expect(button).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    await expect(button.locator("button")).toHaveCount(1);
    await expect(page.getByTestId("ds-gallery-note")).toContainText("A gap is a component the A2UI catalog cannot represent yet");
  });

  test("a specimen is a reference, not a checked screen; a refused one says no specimen is shown, without denying what the component is", async ({ page }) => {
    await designSystem(page);
    const note = page.getByTestId("ds-gallery-note");
    await expect(note).not.toContainText("as a screen would be");
    await expect(note).toContainText("not a screen");
    // Sonner: the catalog represents it and the renderer would draw it as a wireframe; a rule for every screen forbids it.
    await expect(page.getByTestId("inventory-sonner-state")).toHaveText("Wireframe");
    const sonner = page.getByTestId("inventory-sonner");
    await expect(sonner).toContainText("no specimen is shown");
    await expect(sonner).not.toContainText("not drawn");
    await expect(page.getByTestId("ds-specimen-sonner")).toHaveAttribute("data-thumbnail", "refused");
    await expect(page.getByTestId("ds-specimen-sonner")).toHaveText("No specimen");
    // A gap is still never drawn, and says so.
    await expect(page.getByTestId("ds-specimen-tooltip")).toHaveText("Not drawn");
  });

  test("filters and search: All, Drawn, Wireframe and Gaps; Find narrows by name", async ({ page }) => {
    await designSystem(page);
    for (const [f, n] of [["gap", 4], ["wireframe", 8], ["drawn", 22], ["all", 34]] as const) {
      await page.getByTestId(`ds-filter-${f}`).click();
      await expect(page.getByTestId(`ds-filter-${f}`)).toHaveAttribute("aria-pressed", "true");
      await expect.poll(async () => Object.keys(await cardStates(page)).length, f).toBe(n);
    }
    const r = await rail(page);
    await r.getByTestId("ds-find").fill("dialog");
    await expect.poll(async () => Object.keys(await cardStates(page)).sort()).toEqual(["alert-dialog", "dialog"]);
    await r.getByTestId("ds-find").fill("nothing like this");
    await expect(page.getByTestId("ds-gallery-empty")).toContainText("No component matches");
  });

  test("Astryx: 12 components, 11 drawn and one gap, from its own catalog", async ({ page }) => {
    await designSystem(page, "astryx");
    await expect(page.getByTestId("catalog-summary")).toHaveText("Astryx 0.1.4 · 12 components in its contract · 11 drawn · 0 wireframe · 1 gap");
    const states = await cardStates(page);
    expect(Object.keys(states).sort()).toEqual(Object.keys(ASTRYX.components).sort());
    expect(Object.entries(states).filter(([, v]) => v === "gap").map(([k]) => k)).toEqual(["dropdown-menu"]);
  });

  test("thumbnails are inert and quiet, mount near view only, and draw at most four at once (criteria 14 and 16)", async ({ page }) => {
    await designSystem(page, "shadcn", { width: 1440, height: 900 });
    // Sampled while the gallery draws: never more than four at once.
    const most = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let max = 0;
          const t0 = performance.now();
          const tick = () => {
            max = Math.max(max, document.querySelectorAll('[data-testid="ds-gallery"] [data-thumbnail-phase="drawing"]').length);
            if (performance.now() - t0 < 2500) requestAnimationFrame(tick);
            else resolve(max);
          };
          tick();
        }),
    );
    expect(most).toBeLessThanOrEqual(4);
    const q = await quietInside(page, '[data-testid="ds-gallery"] [data-thumbnail]');
    expect(q.roots).toBe(34);
    expect(q).toMatchObject({ focusable: 0, live: 0, notInert: 0, notHidden: 0 });
    expect(await page.locator('[data-testid="ds-gallery"] [data-thumbnail] :is([role="dialog"], [role="alertdialog"], [aria-modal])').count()).toBe(0);
    // Mounted only near the visible area: the gallery's far end is not drawn until it is near.
    const mounted = await page.locator('[data-testid="ds-gallery"] [data-mounted="true"]').count();
    expect(mounted).toBeLessThan(34);
    // Drawing has no side effect: focus stays where it was and nothing outside the frames is a dialog.
    expect(await page.evaluate(() => document.activeElement?.closest("[data-thumbnail]") === null)).toBe(true);
    expect(await page.locator('body > [role="dialog"], body > [aria-modal="true"]').count()).toBe(0);
  });

  test("a dialog's specimen is framed whole: its actions lie inside the picture, in the gallery and on its page (criterion 15)", async ({ page }) => {
    await designSystem(page, "shadcn", { width: 1440, height: 900 });
    // The buttons inside a picture's dialog (V6a's neutralised `data-thumb-dialog`), each within the picture's bounds.
    const actions = (frame: string) =>
      page.evaluate((sel) => {
        const f = document.querySelector<HTMLElement>(sel)!;
        const box = f.getBoundingClientRect();
        const dialog = f.querySelector<HTMLElement>("[data-thumb-dialog]");
        return (dialog ? [...dialog.querySelectorAll<HTMLElement>("button")].filter((b) => b.offsetParent !== null) : []).map((b) => {
          const r = b.getBoundingClientRect();
          return { text: (b.textContent ?? "").trim(), inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 };
        });
      }, frame);
    for (const [id, action] of [["alert-dialog", "Delete account"], ["dialog", "Send invitations"]] as const) {
      const frame = `[data-testid="ds-specimen-${id}"]`;
      await expect(page.locator(frame)).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
      await expect.poll(async () => JSON.stringify(await actions(frame)), { timeout: 10_000 }).toContain(action);
      const a = await actions(frame);
      expect(a.length, id).toBeGreaterThan(1);
      expect(a.every((x) => x.inside), `${id}: ${JSON.stringify(a)}`).toBe(true);
    }
    await openComponent(page, "alert-dialog");
    const onPage = '[data-testid="ds-treatment-0"]';
    await expect(page.locator(onPage)).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    await expect.poll(async () => JSON.stringify(await actions(onPage)), { timeout: 10_000 }).toContain("Delete account");
    expect((await actions(onPage)).every((x) => x.inside)).toBe(true);
  });

  test("a small control fills its specimen, centred, and is never drawn above its own size", async ({ page }) => {
    await designSystem(page);
    const frame = page.getByTestId("ds-specimen-button");
    await expect(frame).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    await expect(frame).toHaveAttribute("data-thumb-fit", "content");
    const m = await frame.evaluate((f) => {
      const b = f.querySelector("button")!;
      const fr = f.getBoundingClientRect();
      const r = b.getBoundingClientRect();
      // The drawn width against the button's own layout width, unrounded: offsetWidth is rounded to a whole pixel, so a
      // button 112.19 px wide drawn at exactly its size would read 1.0017 against it (CI's fonts, run 48548529660).
      const cs = getComputedStyle(b);
      const edges = cs.boxSizing === "border-box" ? 0 : ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((n, k) => n + parseFloat(cs.getPropertyValue(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))), 0);
      const own = parseFloat(cs.width) + edges;
      return { share: r.width / fr.width, scale: r.width / own, dx: Math.abs(r.left + r.width / 2 - (fr.left + fr.width / 2)), dy: Math.abs(r.top + r.height / 2 - (fr.top + fr.height / 2)) };
    });
    expect(m.share).toBeGreaterThan(0.3);
    expect(m.scale).toBeLessThanOrEqual(1.001);
    expect(m.dx).toBeLessThan(2);
    expect(m.dy).toBeLessThan(2);
  });
});

test.describe("V6c: a component's page (criterion 10)", () => {
  test("shadcn/ui Button: its six source variants are six treatments, in the contract's order (F2)", async ({ page }) => {
    // Before F2 the catalog carried three values for the six, and this page honestly showed three treatments with a
    // note. F2 carries each variant one to one and the renderer draws each, so the page shows six and no note.
    await designSystem(page);
    await openComponent(page, "button");
    expect(await ownH1s(page)).toEqual(["Button"]);
    const treatments = page.getByTestId("ds-treatments");
    await expect(treatments).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
    await expect(treatments.locator("[data-ds-treatment]")).toHaveCount(6);
    const names = ["Default", "Destructive", "Outline", "Secondary", "Ghost", "Link"];
    for (const [i, name] of names.entries()) await expect(page.getByTestId(`ds-treatment-${i}-variants`)).toHaveText(name);
    await expect(page.getByTestId("ds-collapse-note")).toHaveCount(0);
    // Each treatment is the shared Thumbnail: inert and quiet.
    const q = await quietInside(page, '[data-testid="ds-treatments"] [data-thumbnail]');
    expect(q).toMatchObject({ roots: 6, focusable: 0, live: 0, notInert: 0, notHidden: 0 });
  });

  test("shadcn/ui Badge: its four source variants are four treatments, measured from the drawing", async ({ page }) => {
    // Until the Badge rendering correction the renderer drew all four alike, and this page honestly showed one
    // treatment with a collapse note. It now draws each variant's own treatment (see badge-rendering/BADGE.md).
    await designSystem(page);
    await openComponent(page, "badge");
    const treatments = page.getByTestId("ds-treatments");
    await expect(treatments).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
    await expect(treatments.locator("[data-ds-treatment]")).toHaveCount(4);
    // In the contract's own order.
    const order = SHADCN.components.badge.props.variant.values.map((v: Json) => v.value[0].toUpperCase() + v.value.slice(1));
    expect(order).toEqual(["Default", "Secondary", "Outline", "Destructive"]);
    for (const [i, name] of order.entries()) await expect(page.getByTestId(`ds-treatment-${i}-variants`)).toHaveText(name);
    await expect(page.getByTestId("ds-collapse-note")).toHaveCount(0);
    const q = await quietInside(page, '[data-testid="ds-treatments"] [data-thumbnail]');
    expect(q).toMatchObject({ roots: 4, focusable: 0, live: 0, notInert: 0, notHidden: 0 });
  });

  test("Astryx Button: its four variants are four treatments", async ({ page }) => {
    await designSystem(page, "astryx");
    await openComponent(page, "button");
    const treatments = page.getByTestId("ds-treatments");
    await expect(treatments).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
    await expect(treatments.locator("[data-ds-treatment]")).toHaveCount(4);
    await expect(page.getByTestId("ds-collapse-note")).toHaveCount(0);
  });

  test("a gap's page draws nothing and says why", async ({ page }) => {
    await designSystem(page);
    await page.getByTestId("inventory-tooltip").click();
    await expect(page.getByTestId("ds-title")).toHaveText("Tooltip");
    await expect(page.getByTestId("ds-gap-reason")).toContainText("hover");
    await expect(page.getByTestId("ds-treatments").locator('[data-thumbnail="picture"]')).toHaveCount(0);
  });

  test("Sonner's page: representable as a wireframe, and the rule that forbids it inside a screen is named, leading to Rules", async ({ page }) => {
    await designSystem(page);
    await openComponent(page, "sonner");
    await expect(page.getByTestId("ds-toolbar").locator(".bw-toolbar__meta")).toContainText("Wireframe");
    const refusal = page.getByTestId("ds-specimen-refusal");
    await expect(refusal).toContainText("No specimen is shown");
    await expect(refusal).toContainText("would draw it as a wireframe");
    await expect(refusal).not.toContainText("intent");
    const rationale = String(SHADCN.rules.find((r: Json) => r.id === "rule.no-toaster-in-surface").rationale);
    const link = refusal.getByTestId("ds-rule-link-rule.no-toaster-in-surface");
    // Named by its meaning, the rationale's first sentence, as Rules that apply names it.
    await expect(link).toHaveText(rationale.slice(0, rationale.indexOf(".") + 1));
    await expect(page.getByTestId("ds-treatment-0")).toHaveText("No specimen");
    // An empty frame is not captioned "As drawn".
    await expect(page.getByTestId("ds-treatment-0-variants")).toHaveCount(0);
    await link.click();
    await expect(page.getByTestId("ds-title")).toHaveText("Rules");
  });

  test("Astryx Dialog: drawn natively, but no worked example uses it and on its own it fails the catalog's checks", async ({ page }) => {
    await designSystem(page, "astryx");
    await expect(page.getByTestId("inventory-dialog-state")).toHaveText("Drawn");
    const card = page.getByTestId("inventory-dialog");
    await expect(card).toContainText("No worked example uses it");
    await expect(card).not.toContainText("not drawn");
    await openComponent(page, "dialog");
    await expect(page.getByTestId("ds-specimen-refusal")).toContainText("No worked example uses it");
  });

  test("the Inspector: Use it for, Not for, Rules that apply, In use, and what the control does", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "DS in use");
    await seed(page, id, { screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")] });
    await page.getByTestId("nav-design-system").click();
    await openComponent(page, "button");
    const inspector = page.getByTestId("ds-inspector");
    await expect(inspector.getByTestId("ds-use-for")).toHaveText(SHADCN.components.button.whenToUse);
    await expect(inspector.getByTestId("ds-not-for")).toHaveText(SHADCN.components.button.whenNotToUse);
    await expect(inspector.getByTestId("ds-rule-link-rule.button-carries-text")).toBeVisible();
    await expect(inspector.getByTestId("ds-behaviour")).toContainText("Sends an action");
    // In use: the project's own screen, which opens Build on it.
    await inspector.getByTestId("ds-used-screen-ex.kept-invite").click();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("bw-title")).toHaveText("Invite a teammate");
  });

  test("a component with no use-it-for text leaves the section out, and invents nothing", async ({ page }) => {
    await designSystem(page, "astryx");
    await openComponent(page, "dialog");
    const inspector = page.getByTestId("ds-inspector");
    await expect(inspector.getByTestId("ds-not-for")).toBeVisible();
    await expect(inspector.getByTestId("ds-use-for")).toHaveCount(0);
    // Its lifecycle, derived as the catalog table derives it (V6.0 section 6, Technical details): bare, with properties.
    await inspector.getByTestId("ds-technical").locator("summary").click();
    await expect(inspector.getByTestId("ds-lifecycle")).toHaveText("Lifecycle: bare (no “Use it for” yet)");
  });

  test("Technical details hold the properties, the mapping and the description editor, which saves as before", async ({ page }) => {
    await designSystem(page);
    await openComponent(page, "button");
    const inspector = page.getByTestId("ds-inspector");
    await inspector.getByTestId("ds-technical").locator("summary").click();
    await expect(inspector.getByTestId("prop-variant")).toContainText("enum");
    await expect(inspector.getByTestId("ds-mapping")).toContainText("Button");
    await expect(inspector.getByTestId("ds-lifecycle")).toHaveText("Lifecycle: described");
    // The new property's Required box is a checkbox, not a field stretched to the form's width; its label is the 44 px target.
    const required = inspector.getByRole("checkbox", { name: "Required" });
    const box = (await required.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(24);
    expect(box.height).toBeLessThanOrEqual(24);
    expect((await inspector.locator(".ds-add label").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const field = inspector.getByTestId("field-whenToUse");
    await field.fill("Use for the one action a screen asks for.");
    await field.blur();
    await expect(inspector.getByTestId("save-state")).toContainText("saved");
    await expect(inspector.getByTestId("ds-use-for")).toHaveText("Use for the one action a screen asks for.");
  });
});

test.describe("V6c: Rules and Checks lead with meaning (criterion 11)", () => {
  test("Rules: each intent is a card that opens to its prose and its rules; identifiers under Technical details", async ({ page }) => {
    await designSystem(page);
    await (await rail(page)).getByTestId("nav-governance").click();
    expect(await ownH1s(page)).toEqual(["Rules"]);
    await expect(page.getByTestId("governance-summary")).toContainText("11 intents");
    const intent = SHADCN.intents.find((i: Json) => i.id === "destructive-action");
    const card = page.getByTestId("ds-intent-destructive-action");
    await expect(card).toContainText(intent.name);
    const n = SHADCN.rules.filter((r: Json) => (r.appliesTo?.intents ?? []).includes("destructive-action")).length;
    await expect(card.getByTestId("ds-intent-destructive-action-count")).toHaveText(`${n} rule${n === 1 ? "" : "s"}`);
    await card.locator("summary").first().click();
    await expect(card).toContainText(intent.description);
    await expect(card).toContainText("Saving re-checks every surface in the project.");
    // Each rule says what it does to a screen, from the contract's requirement: "must" refuses, "should" warns.
    for (const r of SHADCN.rules.filter((r: Json) => (r.appliesTo?.intents ?? []).includes("destructive-action"))) {
      await expect(card.getByTestId(`ds-rule-${r.id}`)).toContainText(r.severity === "must" ? "Refuses a screen that breaks it" : "Warns, and lets the screen through");
    }
    await expect(page.getByTestId("ds-every-screen")).toContainText("Rules for every screen");
  });

  test("Checks: opens on the outcome; Run checks runs what Validate ran; every finding is under Show every finding", async ({ page }) => {
    await designSystem(page);
    await (await rail(page)).getByTestId("nav-validate").click();
    expect(await ownH1s(page)).toEqual(["Checks"]);
    await expect(page.getByTestId("ds-checks-outcome")).toContainText("not checked yet");
    await expect(page.getByTestId("run-validate")).toHaveText("Run checks");
    await page.getByTestId("run-validate").click();
    await expect(page.getByTestId("ds-checks-outcome")).toContainText(/All \d+ examples pass every check|\d+ to look at/);
    const all = page.getByTestId("ds-show-findings");
    await all.locator("summary").first().click();
    await expect(all.getByTestId("validate-status")).toContainText("contract + surface gates:");
    await expect(all.getByTestId("emit-status")).toContainText("catalog gates (A1/A2/A3, both A2UI versions):");
  });
});

test.describe("V6c: older pages and the frame", () => {
  test("Technical details at the foot of the rail open the catalog table (with interface blocks) and the rule editor, and come back", async ({ page }) => {
    await designSystem(page);
    const r = await rail(page);
    await r.getByTestId("ds-older-pages").locator("summary").click();
    await r.getByTestId("ds-open-catalog-table").click();
    await expect(page.getByTestId("place-older")).toContainText("older page of Design system");
    await expect(page.getByTestId("blocks-catalog")).toBeVisible();
    await page.getByTestId("place-older-back").click();
    await expect(page.getByTestId("ds-open-catalog-table")).toBeFocused();
    await page.getByTestId("ds-open-rule-editor").click();
    await expect(page.getByTestId("governance-summary")).toBeVisible();
    await expect(page.getByTestId("add-intent")).toBeVisible();
  });

  test("at 390 and 320 px the older pages scroll no sideways either: the catalog table's tables scroll in their own named region, the rule editor stacks", async ({ page }) => {
    // The overflow V6.0 section 6 recorded (Catalog 216 px, Governance 334 px at 390) is on these pages now; a wide
    // table may scroll inside its own region, which the keyboard can reach, and the page never does.
    for (const size of [
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      await designSystem(page, "shadcn", size, `DS older ${size.width}`);
      for (const [open, ready] of [
        ["ds-open-catalog-table", "blocks-catalog"],
        ["ds-open-rule-editor", "governance-summary"],
        ["ds-open-mapping", null],
      ] as const) {
        const r = await rail(page);
        const older = r.getByTestId("ds-older-pages");
        if (!(await older.evaluate((d) => (d as HTMLDetailsElement).open))) await older.locator("summary").click();
        await r.getByTestId(open).click();
        await expect(page.getByTestId("place-older")).toBeVisible();
        if (ready) await expect(page.getByTestId(ready)).toBeVisible();
        expect(await sideways(page), `${open} at ${size.width}`).toBe(0);
        const body = page.getByTestId("place-older-body");
        const scrolls = await body.evaluate((b) => b.scrollWidth > b.clientWidth + 1);
        if (scrolls) {
          // A region that scrolls is named and in the tab order, so the keyboard can scroll it.
          await expect(body).toHaveAttribute("tabindex", "0");
          await expect(body).toHaveAttribute("role", "region");
          await expect(body).toHaveAttribute("aria-label", /scrolls sideways/);
        } else await expect(body).not.toHaveAttribute("tabindex", "0");
        if (open === "ds-open-rule-editor") expect(scrolls, "the rule editor stacks rather than scrolling").toBe(false);
        await page.getByTestId("place-older-back").click();
        await expect(page.getByTestId("ds-frame")).toBeVisible();
        // Back returns to the rail with its Technical details open and focus on the link that opened the page, as the
        // test above checks at 1440. Technical details opens with that focus move, a frame or two after the rail is
        // drawn: reading it in between and then pressing its summary closes it again (CI on deafe80).
        await expect(page.getByTestId(open)).toBeFocused();
      }
    }
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    test(`nothing scrolls sideways at ${size.width} px, on every view (criterion 12); one h1 (criterion 19)`, async ({ page }) => {
      await designSystem(page, "shadcn", size);
      expect(await sideways(page), "gallery").toBe(0);
      await openComponent(page, "alert-dialog");
      expect(await sideways(page), "component").toBe(0);
      expect(await ownH1s(page)).toHaveLength(1);
      await (await rail(page)).getByTestId("nav-governance").click();
      await page.getByTestId("ds-intent-destructive-action").locator("summary").first().click();
      expect(await sideways(page), "rules").toBe(0);
      await (await rail(page)).getByTestId("nav-validate").click();
      await page.getByTestId("run-validate").click();
      await page.getByTestId("ds-show-findings").locator("summary").first().click();
      expect(await sideways(page), "checks").toBe(0);
      expect(await ownH1s(page)).toHaveLength(1);
    });
  }

  test("at 390 px the rail is a modal sheet opened from the toolbar; Escape closes it and returns focus", async ({ page }) => {
    await designSystem(page, "shadcn", { width: 390, height: 844 });
    await expect(page.getByTestId("ds-rail")).toBeHidden();
    await page.getByTestId("ds-toggle-rail").click();
    await expect(page.getByTestId("ds-rail")).toHaveAttribute("aria-modal", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("ds-rail")).toBeHidden();
    await expect(page.getByTestId("ds-toggle-rail")).toBeFocused();
  });

  test("the gallery is a list of links: Tab moves from card to card, Enter opens one", async ({ page }) => {
    await designSystem(page);
    const first = page.locator('[data-testid="ds-gallery"] [data-ds-card]').first();
    await first.focus();
    await page.keyboard.press("Tab");
    const second = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.dsCard ?? null);
    expect(second).not.toBeNull();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("ds-treatments")).toBeVisible();
  });

  test("a component page too tall for the window, with nothing on it to tab to, is a named tab stop the keys scroll (F2: Button has six treatments)", async ({ page }) => {
    await designSystem(page);
    // The gallery has cards to tab to, so its stage is not a tab stop of its own: the tab order there is unchanged.
    await expect(page.getByTestId("ds-stage")).not.toHaveAttribute("tabindex");
    await openComponent(page, "button");
    await expect(page.getByTestId("ds-treatments")).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
    const stage = page.getByRole("region", { name: "Button" });
    await expect(stage).toHaveAttribute("data-testid", "ds-stage");
    await expect(stage).toHaveAttribute("tabindex", "0");
    const before = await stage.evaluate((el) => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
    expect(before.max, "the stage scrolls").toBeGreaterThan(0);
    // Reached by the keyboard, it shows where focus is, and the keys scroll it to the end and back.
    // The rail comes first in the tab order, with a row for each category.
    await page.getByTestId("ds-title").focus();
    for (let i = 0; i < 60 && !(await stage.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(stage).toBeFocused();
    const ring = await stage.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { visible: el.matches(":focus-visible"), style: cs.outlineStyle, width: Number.parseFloat(cs.outlineWidth) };
    });
    expect(ring).toEqual({ visible: true, style: "solid", width: 2 });
    await page.keyboard.press("End");
    await expect.poll(() => stage.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
    await page.keyboard.press("Home");
    await expect.poll(() => stage.evaluate((el) => el.scrollTop)).toBe(0);
  });

  for (const scheme of ["dark", "light"] as const) {
    test(`axe passes on every view in ${scheme} (criterion 26)`, async ({ page }) => {
      // Composer's appearance is its own setting (the system's colour scheme alone leaves it dark).
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page);
      if (scheme === "light") {
        await page.getByTestId("nav-settings").click();
        await page.getByTestId("theme-neutral-light").click();
        await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
      }
      await newProject(page, `DS axe ${scheme}`);
      await page.getByTestId("nav-design-system").click();
      await expect(page.getByTestId("ds-gallery")).toBeVisible();
      const scan = async (what: string) => expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations, what).toEqual([]);
      await expect(page.getByTestId("ds-specimen-button")).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
      await scan("gallery");
      await openComponent(page, "button");
      await expect(page.getByTestId("ds-treatments")).toHaveAttribute("data-compared", "true", { timeout: 20_000 });
      await page.getByTestId("ds-technical").locator("summary").click();
      await scan("component");
      await (await rail(page)).getByTestId("nav-governance").click();
      await page.getByTestId("ds-intent-destructive-action").locator("summary").first().click();
      await scan("rules");
      await (await rail(page)).getByTestId("nav-validate").click();
      await page.getByTestId("run-validate").click();
      await page.getByTestId("ds-show-findings").locator("summary").first().click();
      await scan("checks");
    });
  }

  test("at A2UI 1.0 the destination shows the same catalog: counts and specimens do not change with the protocol", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", "1.0"));
    await designSystem(page);
    await expect(page.getByTestId("catalog-summary")).toHaveText("shadcn/ui 3.2.0 · 34 components in its contract · 22 drawn · 8 wireframe · 4 gaps");
    await openComponent(page, "button");
    await page.getByTestId("ds-technical").locator("summary").click();
    await expect(page.getByTestId("ds-mapping")).toContainText("A2UI 0.9.1 and 1.0");
  });
});
