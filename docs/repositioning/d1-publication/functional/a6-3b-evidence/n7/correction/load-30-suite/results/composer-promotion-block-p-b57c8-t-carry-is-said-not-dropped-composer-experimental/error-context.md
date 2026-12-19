# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-promotion.spec.ts >> block promotion >> records-table: what a composition cannot carry is said, not dropped
- Location: e2e/composer-promotion.spec.ts:203:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByTestId('app-bar')
Expected: "true"
Error: element(s) not found

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('app-bar')

```

```yaml
- alert
```

# Test source

```ts
  1   | /**
  2   |  * D1.1a: the experimental Library workspace's own controls, in one place, for the specs written before it.
  3   |  *
  4   |  * - One version picker (`version-select`) replaces the version radios; it lists every version with its standing. V3.5:
  5   |  *   it is a menu button (the same test id), whose menu (`version-menu`) lists each version (`version-option-N`) and
  6   |  *   then the version's actions (`version-create-draft`, `version-withdraw`, `version-restore`); the version shown is
  7   |  *   its `data-version`.
  8   |  * - The segments Compositions, Playground and Agents (`seg-*`) replace the Library, Playground and Corpus
  9   |  *   destinations; the reference corpus is reached from the Compositions panel (`open-corpus`).
  10  |  * - One primary next action (`[data-primary]`) sits beside the status sentence; its test id names the step
  11  |  *   (`create-draft`, `draft-run-checks`, `draft-approve`, `primary-approve-protocol`, `primary-restore`, …).
  12  |  * - Approving opens a dialog that names the A2UI version (`approve-confirm`, `approve-confirm-button`).
  13  |  * - The sample world (decision 223): Hotel results v1, v3 and v4 and Hotel search v1 and v2 are approved in the
  14  |  *   sample; the packaged Hotel results v2 draft is not loaded. A spec that needs a draft makes one from the version
  15  |  *   on screen, as a designer does.
  16  |  */
  17  | import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
  18  | 
  19  | /**
  20  |  * V1 (docs/repositioning/d1-publication/v1-v3/PLAN.md, V1.10): the Sample left the application bar for its own section
  21  |  * on the Projects page, whose "Open the Sample" keeps the test id `nav-library`. This opens the Sample from wherever the
  22  |  * page is: nothing to do when it is already on screen (a reload restores it), otherwise through Projects, as a person
  23  |  * does. The bar says when the reload's restore has run (`data-settled`) and which context it shows (`data-context`).
  24  |  */
  25  | export async function openSample(page: Page | FrameLocator) {
  26  |   const bar = page.getByTestId("app-bar");
> 27  |   await expect(bar).toHaveAttribute("data-settled", "true");
      |                     ^ Error: expect(locator).toHaveAttribute(expected) failed
  28  |   if ((await bar.getAttribute("data-context")) === "sample") return;
  29  |   const entry = page.getByTestId("nav-library");
  30  |   if (!(await entry.isVisible())) await page.getByTestId("nav-projects").click();
  31  |   await entry.click();
  32  |   await expect(bar).toHaveAttribute("data-context", "sample");
  33  | }
  34  | 
  35  | /**
  36  |  * V4 (docs/repositioning/d1-publication/v4/V4.md, §2): a project is started from the New project dialog, which the
  37  |  * Projects page opens from its "New project" button (`new-project-open`); the dialog keeps the form's test ids
  38  |  * (`new-project-name`, `new-source-*`, `new-project-create`). Call it on the Projects page.
  39  |  */
  40  | export async function openNewProject(page: Page) {
  41  |   await page.getByTestId("new-project-open").click();
  42  |   await expect(page.getByTestId("new-project-name")).toBeVisible();
  43  | }
  44  | 
  45  | /**
  46  |  * V4 (V4.md, §2): a project card's actions (Rename…, Duplicate, Export, Remove…) are in its menu (`project-menu-<id>`),
  47  |  * each keeping its test id (`project-duplicate-<id>`, `project-delete-<id>`, …). This runs one of them.
  48  |  */
  49  | export async function projectAction(page: Page, id: string, action: "rename" | "duplicate" | "export" | "delete") {
  50  |   await page.getByTestId(`project-menu-${id}`).click();
  51  |   await page.getByTestId(`project-${action}-${id}`).click();
  52  | }
  53  | 
  54  | /**
  55  |  * V4 (V4.md, §6): a project's bar holds three places, Build, Compositions and Design system. In a default build, Build's
  56  |  * own toolbar (`place-bar`) reaches Create, Surfaces, Preview and Flows; Design system's reaches Catalog, Governance,
  57  |  * Checks and, for an agent project, Repository. Each keeps its test id (`nav-preview`, `nav-inventory`, …). This opens one of those
  58  |  * views from anywhere in a project: through its place first when the place's toolbar is not on screen.
  59  |  */
  60  | const PLACE_OF: Record<string, "build" | "design-system"> = {
  61  |   "nav-create": "build",
  62  |   "nav-surfaces": "build",
  63  |   "nav-preview": "build",
  64  |   "nav-flows": "build",
  65  |   "nav-inventory": "design-system",
  66  |   "nav-governance": "design-system",
  67  |   "nav-validate": "design-system",
  68  |   "nav-repository": "design-system",
  69  | };
  70  | /**
  71  |  * The V5 review, condition V1: an experimental build's Build has no toolbar. Build itself is the place; Preview and the
  72  |  * surface editor open from the Technical details under its list (`bw-older-pages`); Flows has no link. A default build
  73  |  * keeps its toolbar, so a view that is shown is simply clicked.
  74  |  */
  75  | const OLDER_PAGE: Partial<Record<keyof typeof PLACE_OF, string>> = { "nav-preview": "bw-open-preview", "nav-surfaces": "bw-open-surfaces" };
  76  | export async function goToView(page: Page, testId: keyof typeof PLACE_OF) {
  77  |   const view = page.getByTestId(testId);
  78  |   if (await view.isVisible()) return view.click();
  79  |   await page.getByTestId(`nav-${PLACE_OF[testId]}`).click();
  80  |   if (PLACE_OF[testId] === "design-system") {
  81  |     // V6c: an experimental build's Design system holds its views in its own rail (`ds-rail`), a sheet on a narrow
  82  |     // screen; the Repository is under the Technical details at the rail's foot. A default build's toolbar shows them.
  83  |     await expect(view.or(page.getByTestId("ds-frame")).first()).toBeVisible();
  84  |     if (!(await view.isVisible()) && (await page.getByTestId("ds-toggle-rail").isVisible()) && !(await page.getByTestId("ds-rail").isVisible())) await page.getByTestId("ds-toggle-rail").click();
  85  |     const older = page.getByTestId("ds-older-pages");
  86  |     if (!(await view.isVisible()) && (await older.isVisible())) await older.locator("summary").click();
  87  |     return view.click();
  88  |   }
  89  |   if (testId === "nav-create") return;
  90  |   const older = OLDER_PAGE[testId];
  91  |   if (!older) throw new Error(`${testId} has no way in from an experimental build's Build (the V5 review, V1)`);
  92  |   await openOlderPage(page, older);
  93  | }
  94  | 
  95  | /** Show the links to Build's older pages, under the Technical details below its list; the list is shown first if hidden. */
  96  | export async function showOlderPages(page: Page) {
  97  |   const details = page.getByTestId("bw-older-pages");
  98  |   // Build's workspace is drawn: its list toggle, its list, or both (on a wide screen) are in sight.
  99  |   await expect(page.getByTestId("bw-toggle-list").or(details).first()).toBeVisible({ timeout: 30_000 });
  100 |   if (!(await details.isVisible())) await page.getByTestId("bw-toggle-list").click();
  101 |   // The disclosure is closed whenever Build is drawn afresh, as after an older page's Back.
  102 |   if (!(await details.getByTestId("bw-open-preview").isVisible())) await details.locator("summary").click();
  103 |   return details;
  104 | }
  105 | 
  106 | /** Open one of Build's older pages from the Technical details under its list. */
  107 | export async function openOlderPage(page: Page, testId: string) {
  108 |   await (await showOlderPages(page)).getByTestId(testId).click();
  109 | }
  110 | 
  111 | /**
  112 |  * V4 (V4.md, §5): New composition is a dialog, opened from the Compositions gallery (`new-composition-open`); a project's
  113 |  * has two tabs, Start blank and From a block, and the Sample's holds only its blocks (`block-list`). A project's blocks
  114 |  * accepted in Build are its From a block (`accepted-list`), or, before there are any, where blocks come from
  115 |  * (`from-block-empty`). This opens it at From a block, from the gallery or from a composition (through its toolbar's
  116 |  * All compositions, `gallery-open`).
  117 |  */
  118 | export async function openFromBlock(page: Page) {
  119 |   // From the Sample's Playground or Agents, its Compositions first.
  120 |   const segment = page.getByTestId("seg-compositions");
  121 |   if ((await segment.count()) && (await segment.getAttribute("aria-current")) !== "page") await segment.click();
  122 |   const gallery = page.getByTestId("composition-gallery");
  123 |   const toGallery = page.getByTestId("gallery-open");
  124 |   await expect(gallery.or(toGallery)).toBeVisible({ timeout: 30_000 });
  125 |   if (!(await gallery.isVisible())) await toGallery.click();
  126 |   await gallery.getByTestId("new-composition-open").click();
  127 |   await expect(page.getByTestId("new-composition-dialog")).toBeVisible();
```