/**
 * The stylesheet's cascade-layer order, in the default build (production).
 *
 * Composer's layout imports shadcn/ui's compiled sheet (layers `properties`, `theme`, `utilities`) before Astryx's
 * `reset.css` (`reset`) and `astryx.css` (`astryx-base`). By first declaration that made the order
 * `properties < theme < utilities < reset < astryx-base`, so Astryx's reset (`:where(*){border:0 solid}`, a transparent
 * button background, inherited type and no padding on form controls) beat every shadcn/ui utility on a shadcn/ui
 * canvas. The correction declares `@layer properties, theme, reset, astryx-base, utilities;` before the imports: only
 * `utilities` moves, and `properties` (Tailwind's fallback values for browsers without `@property`) stays first.
 *
 * These tests check the order itself, the computed style shadcn/ui's classes ask for on a text field, a button, a card
 * and a card heading (padding, type size, line height, weight, borders and backgrounds, not only paint), and that the
 * order changes nothing outside shadcn/ui's canvases: not Astryx, not the application's chrome. See
 * docs/repositioning/d1-publication/layer-order/LAYER-ORDER.md.
 */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";
import { CORRECTED_ORDER, PREVIOUS_ORDER, compareWithOrder, computed, emulateFallbackPath, followsCanvas, layerOrder, settle, shadcnStyles } from "./support/layer-order";

const CANVAS = '[data-project-canvas][data-design-system="shadcn"]';
/** The canary's reads when the previous order is emulated (`reset` wins, then `utilities` again), and when it is not. */
const SWAPPED = { pair: ["utilities", "reset"], shipped: "utilities", emulated: "reset", restored: "utilities" };
const HELD = { pair: ["utilities", "reset"], shipped: "utilities", emulated: "utilities", restored: "utilities" };

async function previewReference(page: Page, source: "shadcn" | "astryx", surface: string) {
  await page.goto("/");
  await newProject(page, source, `Layers ${source}`);
  await page.getByTestId("nav-preview").click();
  await page.getByTestId(`registry-${source}`).click();
  await page.getByTestId(`surface-${surface}`).click();
  await expect(page.locator("[data-project-canvas]").first()).toBeVisible();
}

test("the document declares the five layers in the corrected order", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  expect(await layerOrder(page)).toEqual([...CORRECTED_ORDER]);
});

test("shadcn/ui's utilities draw a text field, a button, a card and its heading as shadcn/ui specifies", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  const canvas = page.locator(CANVAS);
  await expect(canvas.locator("input").first()).toBeVisible();

  // TextField, catalog size md: "h-9 px-3 py-1 text-sm border border-input".
  const field = await computed(page, `${CANVAS} input`, ["padding-top", "padding-right", "padding-bottom", "padding-left", "font-size", "line-height", "border-top-width", "border-top-style", "height"]);
  expect(field).toEqual({ "padding-top": "4px", "padding-right": "12px", "padding-bottom": "4px", "padding-left": "12px", "font-size": "14px", "line-height": "20px", "border-top-width": "1px", "border-top-style": "solid", height: "36px" });

  // Button, default size: "h-9 px-4 py-2 text-sm font-medium", and its treatment's own fill and ink. The button is the
  // dialog's confirm, found by what it is. It used to be found as `button.bg-primary`; since F2 this design declares
  // the confirm destructive, so its fill and ink are the destructive pair: "bg-destructive text-destructive-foreground".
  const confirm = canvas.getByRole("alertdialog").getByRole("button", { name: "Delete project and all data", exact: true });
  await expect(confirm).toBeVisible();
  const button = await confirm.evaluate((e, props) => {
    const cs = getComputedStyle(e);
    return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]));
  }, ["padding-top", "padding-left", "font-size", "line-height", "font-weight", "background-color", "color"]);
  // The theme's tokens, as the browser resolves them on this canvas.
  const tokens = await canvas.evaluate((e) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--destructive)";
    probe.style.color = "var(--destructive-foreground)";
    e.appendChild(probe);
    const cs = getComputedStyle(probe);
    const out = { fill: cs.backgroundColor, fg: cs.color };
    probe.remove();
    return out;
  });
  expect(tokens.fill).not.toBe("rgba(0, 0, 0, 0)");
  expect(button).toEqual({ "padding-top": "8px", "padding-left": "16px", "font-size": "14px", "line-height": "20px", "font-weight": "500", "background-color": tokens.fill, color: tokens.fg });

  // Card: "rounded-xl border shadow p-6".
  const card = await computed(page, `${CANVAS} div.rounded-xl.border`, ["border-top-width", "border-top-style", "padding-top"]);
  expect(card).toEqual({ "border-top-width": "1px", "border-top-style": "solid", "padding-top": "24px" });

  // The card's heading, Text h3: "text-lg font-semibold tracking-tight".
  const heading = await computed(page, `${CANVAS} h3`, ["font-size", "line-height", "font-weight"]);
  expect(heading).toEqual({ "font-size": "18px", "line-height": "28px", "font-weight": "600" });
});

test("the layer order changes shadcn/ui's canvas and nothing else on a shadcn/ui page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  const { elements, changes, unsettled, canary } = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(elements).toBeGreaterThan(100);
  // The order took effect and was undone, and nothing moved on its own between the two shipped reads.
  expect(canary).toEqual(SWAPPED);
  expect(unsettled).toEqual([]);
  // The comparison is sensitive: the previous order really does change the canvas.
  expect(changes.filter((c) => c.scope === "shadcn").length).toBeGreaterThan(0);
  // Outside the canvas, only what follows its content: a container's height, and the used position of what sits below.
  expect(changes.filter((c) => c.scope !== "shadcn" && !followsCanvas(c))).toEqual([]);

  // The negative control on the same page: emulating the shipped order itself changes nothing.
  const same = await compareWithOrder(page, CORRECTED_ORDER);
  expect(same.canary).toEqual(HELD);
  expect(same.changes).toEqual([]);
  expect(same.unsettled).toEqual([]);
});

test("the layer order changes nothing on Projects or on an Astryx surface in Preview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  const projects = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(projects.elements).toBeGreaterThan(50);
  expect(projects.canary).toEqual(SWAPPED);
  expect(projects.unsettled).toEqual([]);
  expect(projects.changes).toEqual([]);

  await previewReference(page, "astryx", "ex.signup-basic");
  const preview = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(preview.elements).toBeGreaterThan(100);
  expect(preview.canary).toEqual(SWAPPED);
  expect(preview.unsettled).toEqual([]);
  expect(preview.changes).toEqual([]);
});

/**
 * `properties` holds Tailwind's fallback values for browsers without `@property`, inside an `@supports` rule that only
 * those browsers match. It must stay below `utilities`, or its `*` rule would reset the values the utilities set
 * (shadows, rings, border style, type). Only Chromium is available here, so the fallback path is emulated: its rules
 * are applied unconditionally, in their layer, and shadcn/ui's canvas must not change. Under the statement first
 * proposed in C5's record, which moved `properties` above `utilities`, the same emulation does change it; the control
 * here moves only `properties`, so that is the one difference.
 */
test("the @supports fallback path, emulated, leaves shadcn/ui's canvas as drawn: properties stays below utilities", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  await settle(page);
  const drawn = await shadcnStyles(page);
  expect(drawn.length).toBeGreaterThan(10);
  const { moved, matched } = await emulateFallbackPath(page);
  expect(moved).toBeGreaterThan(0);
  expect(matched.every((m) => !m)).toBe(true);
  expect(await shadcnStyles(page)).toEqual(drawn);

  // The negative control: the same five layers with only `properties` moved above `utilities`, as the statement C5's
  // record first proposed did. The fallback values then override what the utilities set.
  await page.evaluate(() => {
    const st = document.createElement("style");
    // With an empty universal rule (L1), so the new order restyles the canvas whether or not the page has @property.
    st.textContent = "@layer theme, reset, astryx-base, utilities, properties;\n* {}";
    document.head.insertBefore(st, document.head.firstChild);
  });
  const rejected = await shadcnStyles(page);
  expect(rejected.filter((s, i) => s !== drawn[i]).length).toBeGreaterThan(0);
});

/*
 * The comparison itself (the V5 checkpoint review, section 2.4, conditions L1 to L4). Each test draws a page of its
 * own: the five layers declared as Composer declares them, and no `@property` rule, so nothing but the comparison's
 * own sheet can restyle it. "both" takes its padding from whichever of `reset` and `utilities` comes last, and, when
 * asked, its height grows on every frame. "still" changes with nothing.
 */
const BOTH = '[data-testid="both"]';

async function controls(page: Page, opts: { moving?: boolean; sabotage?: "emulation" | "restoration"; movingColour?: boolean; adding?: boolean } = {}) {
  await page.setContent(`<style>@layer ${CORRECTED_ORDER.join(", ")};
    @layer reset { ${BOTH} { padding: 3px } }
    @layer utilities { ${BOTH} { padding: 7px } }</style>
    <div data-testid="both" style="box-sizing: border-box; width: 100px; height: 40px">Both</div>
    <p data-testid="still">Still</p>`);
  await page.evaluate((opts) => {
    const both = document.querySelector<HTMLElement>('[data-testid="both"]')!;
    const still = document.querySelector<HTMLElement>('[data-testid="still"]')!;
    let n = 0;
    const tick = () => {
      n++;
      if (opts.moving) both.style.height = `${40 + n}px`;
      if (opts.movingColour) still.style.color = `rgb(${n % 250}, 0, 0)`;
      if (opts.adding) document.body.appendChild(document.createElement("span")).textContent = `Late ${n}`;
      requestAnimationFrame(tick);
    };
    if (opts.moving || opts.movingColour || opts.adding) requestAnimationFrame(tick);
    // A page that undoes the comparison's own sheet: at once (the emulation never takes effect), or by putting it back
    // when it is removed (the shipped order is never restored).
    if (opts.sabotage)
      new MutationObserver((records) => {
        for (const r of records) {
          if (opts.sabotage === "emulation") r.addedNodes.forEach((n) => (n as Element).id === "lo-order" && (n as Element).remove());
          if (opts.sabotage === "restoration") r.removedNodes.forEach((n) => (n as Element).id === "lo-order" && document.head.prepend(n));
        }
      }).observe(document.head, { childList: true });
  }, opts);
}

test("L1: the comparison restyles a page that nothing else restyles", async ({ page }) => {
  await controls(page);
  const { changes } = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(changes.map((c) => c.path)).toEqual(["div#both"]);
  expect(changes[0]!.changed).toContain("padding-top: 7px -> 3px");
});

test("L2: every comparison proves, with a canary, that the order took effect and was undone", async ({ page }) => {
  await controls(page);
  const { canary } = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(canary).toEqual(SWAPPED);
});

test("L2: the comparison fails, and says why, when its order never takes effect", async ({ page }) => {
  await controls(page, { sabotage: "emulation" });
  await expect(compareWithOrder(page, PREVIOUS_ORDER)).rejects.toThrow(/did not take effect/);
});

test("L2: the comparison fails, and says why, when the shipped order is not restored", async ({ page }) => {
  await controls(page, { sabotage: "restoration" });
  await expect(compareWithOrder(page, PREVIOUS_ORDER)).rejects.toThrow(/not restored/);
});

test("L3 and L4: a value that moves on its own is reported, not counted, and the cascade's change on the same element still is", async ({ page }) => {
  await controls(page, { moving: true });
  const { changes, unsettled } = await compareWithOrder(page, PREVIOUS_ORDER, { moving: [BOTH] });
  // Counted: the padding the order decides, and nothing that moved on its own.
  expect(changes.map((c) => c.path)).toEqual(["div#both"]);
  expect(changes[0]!.props.every((p) => p.startsWith("padding"))).toBe(true);
  expect(changes[0]!.changed).toContain("padding-top: 7px -> 3px");
  // Reported: the height that grew between the reads, on the element named as moving, with what it would have counted.
  expect(unsettled.map((u) => u.path)).toEqual(["div#both"]);
  expect(unsettled[0]!.props).toContain("height");
  expect(unsettled[0]!.excluded).toContain("height");
  expect(unsettled[0]!.props.every((p) => p === "height" || p === "block-size" || p.endsWith("-origin"))).toBe(true);
});

test("L4: emulating the shipped order itself counts nothing", async ({ page }) => {
  await controls(page, { moving: true });
  const { changes, unsettled, canary } = await compareWithOrder(page, CORRECTED_ORDER, { moving: [BOTH] });
  expect(changes).toEqual([]);
  expect(unsettled.map((u) => u.path)).toEqual(["div#both"]);
  expect(canary).toEqual(HELD);
});

test("L3: a value that moves on its own fails the comparison unless its element is named as moving, and only for its size", async ({ page }) => {
  await controls(page, { moving: true });
  await expect(compareWithOrder(page, PREVIOUS_ORDER)).rejects.toThrow(/moved on its own/);
  await controls(page, { movingColour: true });
  await expect(compareWithOrder(page, PREVIOUS_ORDER, { moving: ['[data-testid="still"]'] })).rejects.toThrow(/moved on its own/);
});

test("the comparison fails, and says what, when the page adds or removes elements while it is read", async ({ page }) => {
  await controls(page, { adding: true });
  await expect(compareWithOrder(page, PREVIOUS_ORDER)).rejects.toThrow(/page changed while it was compared[^]*added span/);
});
