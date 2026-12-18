# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-refinement.spec.ts >> Structure panel >> collapse and expand: chevrons, arrow keys, aria-expanded in step, and a selection made elsewhere is never hidden
- Location: e2e/composer-refinement.spec.ts:84:3

# Error details

```
Error: Channel closed
```

```
Error: expect(locator).not.toHaveAttribute(expected) failed

Locator: getByTestId('check-pill')
Expected: not "loading"
Error: element(s) not found

Call log:
  - Expect "not toHaveAttribute" with timeout 30000ms
  - waiting for getByTestId('check-pill')

```

```yaml
- alert
- link "Skip to content":
  - /url: "#main-content"
- banner:
  - button "Aesthetic Function Composer — projects home": Composer
  - button "Projects"
  - navigation "Primary"
  - button "Settings"
- main
```

# Test source

```ts
  1   | /**
  2   |  * Professional authoring refinement (experimental Library): the Structure panel's room and labels, collapse and
  3   |  * expand, semantic icons, the grouped toolbar and its shortcuts, Undo and Redo with the canvas, the contextual
  4   |  * component picker, Structure, canvas and inspector in step, status and version management, and the opt-in pair
  5   |  * of panels from 1280 px. Agent-free.
  6   |  */
  7   | import AxeBuilder from "@axe-core/playwright";
  8   | import { expect, test, type Page } from "@playwright/test";
  9   | import { chooseVersion, draftFrom, expectVersion, openSample, openVersionMenu } from "./workspace";
  10  | 
  11  | const NS = "composer.experimental.workspace.";
  12  | const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  13  | const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
  14  | const CUSTOM = { scheme: "dark", surfaceHue: "sky", tint: "whisper", depth: "dim", warmth: "neutral", contrast: "standard", accentHue: "teal", chroma: "clear", presence: "balance", weight: "medium", elevation: "soft" };
  15  | const WORKSPACE = { density: "comfortable", textScale: "standard", labelCase: "sentence", display: "brand", surround: "workspace" };
  16  | 
  17  | async function openLibrary(page: Page, appearance?: { base: string; custom?: Record<string, string>; workspace?: Record<string, string> }) {
  18  |   await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  19  |   await page.addInitScript(
  20  |     ([v, a]) => {
  21  |       if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v as string);
  22  |       if (a) localStorage.setItem("composer.experimental.workspace.appearance", a as string);
  23  |     },
  24  |     [DISMISSED, appearance ? JSON.stringify({ schema: "composer.experimental.workspace/appearance", version: 1, data: { base: appearance.base, custom: { ...CUSTOM, ...appearance.custom }, workspace: { ...WORKSPACE, ...appearance.workspace } } }) : null] as const,
  25  |   );
  26  |   await page.goto("/");
  27  |   await openSample(page);
  28  |   await ready(page);
  29  | }
> 30  | const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      |                                                                          ^ Error: expect(locator).not.toHaveAttribute(expected) failed
  31  | const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)');
  32  | const tree = (page: Page, key: string) => page.getByTestId(`structure-${key}`);
  33  | const lib = (page: Page) => page.getByTestId("composition-library");
  34  | /** D1.1a: a draft of Hotel results v1 (v5), as the packaged v2 draft was. */
  35  | async function draft(page: Page) {
  36  |   expect(await draftFrom(page, 1)).toBe(5);
  37  |   await ready(page);
  38  | }
  39  | async function structure(page: Page) {
  40  |   if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  41  |   await page.getByTestId("view-structure").click();
  42  |   await expect(page.getByTestId("structure-tree")).toBeVisible();
  43  | }
  44  | const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  45  | 
  46  | test.describe("Structure panel", () => {
  47  |   test("room for the tree: at 1280 × 800 the first row starts within 210 px of the panel top, all nine rows fit, one line each", async ({ page }) => {
  48  |     await page.setViewportSize({ width: 1280, height: 800 });
  49  |     await openLibrary(page);
  50  |     await draft(page);
  51  |     await structure(page);
  52  |     await tree(page, "#choose").click();
  53  |     const m = await page.evaluate(() => {
  54  |       const panel = document.querySelector("#cl-library")!.getBoundingClientRect();
  55  |       const rows = [...document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]')].map((r) => r.getBoundingClientRect());
  56  |       return { first: rows[0]!.top - panel.top, count: rows.length, lastBottom: rows.at(-1)!.bottom, panelBottom: panel.bottom, tallest: Math.max(...rows.map((r) => r.height)) };
  57  |     });
  58  |     expect(m.first).toBeLessThanOrEqual(210);
  59  |     expect(m.count).toBe(9);
  60  |     expect(m.lastBottom).toBeLessThanOrEqual(m.panelBottom);
  61  |     expect(m.tallest).toBeLessThanOrEqual(30);
  62  |   });
  63  | 
  64  |   test("content-first rows with a type icon; the full name stays in the tooltip and the accessible name; the count once on the repeat", async ({ page }) => {
  65  |     await page.setViewportSize({ width: 1440, height: 900 });
  66  |     await openLibrary(page);
  67  |     await draft(page);
  68  |     await structure(page);
  69  |     const choose = tree(page, "#choose");
  70  |     await expect(choose).toHaveText(/^Choose ‹hotel name›/);
  71  |     await expect(choose).toHaveAttribute("aria-label", "Button, Choose ‹hotel name›, shows data, sends an action");
  72  |     await expect(choose).toHaveAttribute("title", "Button, Choose ‹hotel name›, shows data, sends an action");
  73  |     await expect(choose.locator(".cl-tree__type")).toHaveAttribute("data-icon", "button");
  74  |     await expect(tree(page, "ready@2.0").locator(".cl-tree__type")).toHaveAttribute("data-icon", "repeat");
  75  |     await expect(tree(page, "ready@2.0")).toContainText("×3");
  76  |     await expect(page.getByTestId("structure-tree")).toContainText("×3", { useInnerText: true });
  77  |     expect(await page.getByTestId("structure-tree").locator(".cl-tree__count").count()).toBe(1);
  78  |     // An element that shows no text reads as its component.
  79  |     await expect(tree(page, "ready@2.0.0.0")).toHaveText(/^Details list/);
  80  |     // No legacy text badges.
  81  |     await expect(page.getByTestId("structure-tree").locator(".cl-tree__badge")).toHaveCount(0);
  82  |   });
  83  | 
  84  |   test("collapse and expand: chevrons, arrow keys, aria-expanded in step, and a selection made elsewhere is never hidden", async ({ page }) => {
  85  |     await page.setViewportSize({ width: 1440, height: 900 });
  86  |     await openLibrary(page);
  87  |     await draft(page);
  88  |     await structure(page);
  89  |     const list = tree(page, "#results");
  90  |     await expect(list).toHaveAttribute("aria-expanded", "true");
  91  |     await page.getByTestId("structure-toggle-#results").click();
  92  |     await expect(list).toHaveAttribute("aria-expanded", "false");
  93  |     await expect(tree(page, "#choose")).toHaveCount(0);
  94  |     // ArrowRight opens a closed row first, then moves in; ArrowLeft closes an open row first, then moves out.
  95  |     await list.focus();
  96  |     await page.keyboard.press("ArrowRight");
  97  |     await expect(list).toHaveAttribute("aria-expanded", "true");
  98  |     await page.keyboard.press("ArrowRight");
  99  |     await expect(tree(page, "ready@2.0")).toBeFocused();
  100 |     await page.keyboard.press("ArrowLeft");
  101 |     await expect(tree(page, "ready@2.0")).toHaveAttribute("aria-expanded", "false");
  102 |     await page.keyboard.press("ArrowLeft");
  103 |     await expect(list).toBeFocused();
  104 |     // Picking a hidden element on the canvas opens its rows.
  105 |     await page.getByTestId("select-mode").click();
  106 |     await canvas(page).getByRole("button", { name: "Choose Casa do Rio" }).click({ force: true });
  107 |     await expect(tree(page, "#choose")).toHaveAttribute("aria-selected", "true");
  108 |     await expect(tree(page, "ready@2.0")).toHaveAttribute("aria-expanded", "true");
  109 |   });
  110 | 
  111 |   test("selecting in Structure brings the element into view on the canvas", async ({ page }) => {
  112 |     await page.setViewportSize({ width: 1280, height: 800 });
  113 |     await openLibrary(page);
  114 |     await draft(page);
  115 |     await structure(page);
  116 |     await tree(page, "#new-search").click();
  117 |     await expect(page.locator('.cl-canvas [data-testid="selection-outline"]').first()).toBeInViewport();
  118 |     expect(await page.evaluate(() => document.querySelector(".cl-canvas")!.scrollTop)).toBeGreaterThan(0);
  119 |   });
  120 | });
  121 | 
  122 | test.describe("toolbar, history and shortcuts", () => {
  123 |   test("one grouped toolbar row with names, tooltips and reasons; Undo and Redo undo an inspector edit with no panel change", async ({ page }) => {
  124 |     await page.setViewportSize({ width: 1440, height: 900 });
  125 |     await openLibrary(page);
  126 |     await draft(page);
  127 |     await structure(page);
  128 |     await tree(page, "ready@0").click();
  129 |     const ids = ["tt-add", "tt-up", "tt-down", "tt-move", "tt-remove"];
  130 |     const tops = await Promise.all(ids.map(async (id) => Math.round((await page.getByTestId(id).boundingBox())!.y)));
```