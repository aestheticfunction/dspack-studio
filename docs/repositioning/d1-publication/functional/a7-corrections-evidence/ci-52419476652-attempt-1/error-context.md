# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-a6-3b-tabs.spec.ts >> A6.3b: two tabs >> R8, N4: same-name, repeated and simultaneous restores, of the same file and of different files: a project each, with its own scope
- Location: e2e/composer-a6-3b-tabs.spec.ts:121:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('what-arrived')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByTestId('what-arrived')

```

```yaml
- alert
- link "Skip to content":
  - /url: "#main-content"
- banner:
  - button "Aesthetic Function Composer — projects home": Composer
  - button "Projects"
  - 'button "Second copy, This device only · Astryx: project details and Save a copy"': Second copy This device only · Astryx
  - navigation "Primary":
    - button "Build"
    - button "Compositions"
    - button "Design system"
  - button "Settings"
- main:
  - heading "Projects" [level=1]
  - paragraph: Your screens and journeys, each made from one design system’s own components and checked against its rules.
  - button "New project"
  - button "Restore a copy…"
  - status: A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.
  - group "A restore that did not finish":
    - paragraph: A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.
    - button "Finish restoring “Pilot copy”": Finish restoring
    - button "Remove what was copied from “Pilot copy”": Remove what was copied
  - region "Your projects 3":
    - heading "Your projects 3" [level=2]
    - list:
      - listitem:
        - heading "Pilot copy" [level=3]:
          - button "Pilot copy"
        - paragraph: Restored copyOpened just now
        - 'button "Pilot copy: project actions"'
      - listitem:
        - heading "Second copy" [level=3]:
          - button "Second copy"
        - paragraph: AstryxOpened just now
        - 'button "Second copy: project actions"'
      - listitem:
        - heading "Pilot copy" [level=3]:
          - button "Pilot copy"
        - paragraph: shadcn/uiOpened just now
        - 'button "Pilot copy: project actions"'
  - region "Explore":
    - heading "Explore" [level=2]
    - paragraph: Try Composer before, or beside, your own work. Nothing here is kept as one of your projects.
    - list:
      - listitem:
        - paragraph: Sample · this device only
        - heading "Astryx sample" [level=3]
        - paragraph: Screen designs to try with different data, a Playground to walk a journey with a simulated agent, and what agents could use.
        - button "Open the Sample"
        - button "Try a journey in the Playground"
      - listitem:
        - paragraph: Examples · read-only
        - heading "Look around an example project" [level=3]
        - paragraph: An example project for each design system, to open and explore. Duplicate one to keep it as your own.
        - button "Open the shadcn/ui example": shadcn/ui
        - button "Open the Astryx example": Astryx
    - paragraph: Composer designs and checks what people see; it does not run anything. Connecting screens to live data and real actions comes later.
```

# Test source

```ts
  1   | /**
  2   |  * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md): shared helpers for the Save a copy, Restore a copy and
  3   |  * What arrived browser specs. Everything goes through the page's own controls and the browser's own file chooser and
  4   |  * download, as a person does; storage is read only to show what was written.
  5   |  */
  6   | import { readFileSync } from "node:fs";
  7   | import { readFile } from "node:fs/promises";
  8   | import { expect, type Browser, type Page, type TestInfo } from "@playwright/test";
  9   | import { newProject, start } from "./v5";
  10  | 
  11  | export const PROJECTS_KEY = "composer.projects.v1";
  12  | export const WORKSPACE = "composer.experimental.workspace.";
  13  | 
  14  | export async function toProjects(page: Page) {
  15  |   await page.getByTestId("nav-projects").click();
  16  |   await expect(page.getByTestId("import-project")).toBeVisible();
  17  | }
  18  | 
  19  | export const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  20  | 
  21  | /** A new composition in the open project, through its Compositions gallery. A draft, v1. */
  22  | export async function newComposition(page: Page, name: string) {
  23  |   await page.getByTestId("nav-compositions").click();
  24  |   const gallery = page.getByTestId("composition-gallery");
  25  |   await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  26  |   if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  27  |   await page.getByTestId("new-composition-open").click();
  28  |   await page.getByTestId("new-composition-name").fill(name);
  29  |   // The first purpose this design system's contract offers (each system names its own intents).
  30  |   const purpose = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].find((o) => o.value && !o.disabled)?.value ?? "");
  31  |   await page.getByTestId("new-composition-purpose").selectOption(purpose);
  32  |   await page.getByTestId("new-composition-create").click();
  33  |   await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  34  |   await settled(page);
  35  | }
  36  | 
  37  | /** The id of the last project with this name in the stored list. */
  38  | export const idOf = (page: Page, name: string) =>
  39  |   page.evaluate(([key, n]) => (JSON.parse(localStorage.getItem(key!) ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, [PROJECTS_KEY, name] as const);
  40  | 
  41  | /** Open the Save a copy dialog from a card's menu (Projects) or from the chip (inside the project). */
  42  | export async function openSave(page: Page, from: { card: string } | "chip") {
  43  |   if (from === "chip") {
  44  |     await page.getByTestId("project-context").click();
  45  |     await page.getByTestId("project-export").click();
  46  |   } else {
  47  |     await page.getByTestId(`project-menu-${from.card}`).click();
  48  |     await page.getByTestId(`project-export-${from.card}`).click();
  49  |   }
  50  |   const dialog = page.getByTestId("save-copy-dialog");
  51  |   await expect(dialog).toBeVisible();
  52  |   await expect(dialog.getByTestId("save-ready").or(dialog.getByTestId("save-blocked")).or(dialog.getByTestId("save-unavailable")).or(dialog.getByTestId("save-unsettled"))).toBeVisible({ timeout: 30_000 });
  53  |   return dialog;
  54  | }
  55  | 
  56  | /** Press the dialog's own action and return the downloaded file's text and name. */
  57  | export async function download(page: Page, action: "save-confirm" | "save-fallback-confirm" = "save-confirm") {
  58  |   const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId(action).click()]);
  59  |   return { text: await readFile((await file.path())!, "utf8"), name: file.suggestedFilename() };
  60  | }
  61  | 
  62  | export const asUpload = (name: string, body: unknown) => ({
  63  |   name: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.composerproject.json`,
  64  |   mimeType: "application/json",
  65  |   buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body, null, 2)),
  66  | });
  67  | 
  68  | /** Restore through the page's own button and the browser's file chooser. */
  69  | export async function restoreThroughChooser(page: Page, upload: ReturnType<typeof asUpload>) {
  70  |   const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  71  |   await chooser.setFiles(upload);
  72  | }
  73  | 
  74  | /** What arrived, open; closed by its own button. */
  75  | export async function closeArrived(page: Page) {
  76  |   const dialog = page.getByTestId("what-arrived");
> 77  |   await expect(dialog).toBeVisible();
      |                        ^ Error: expect(locator).toBeVisible() failed
  78  |   await page.getByTestId("what-arrived-close").click();
  79  |   await expect(dialog).toHaveCount(0);
  80  | }
  81  | 
  82  | /** Every localStorage key, and its text. */
  83  | export const local = (page: Page) =>
  84  |   page.evaluate(() => {
  85  |     // A test that patched Storage keeps the original methods here; the test reads around its own fault.
  86  |     const get = ((window as unknown as { __orig?: { getItem: Storage["getItem"] } }).__orig?.getItem ?? Storage.prototype.getItem) as Storage["getItem"];
  87  |     return Object.fromEntries(Object.keys(localStorage).map((k) => [k, get.call(localStorage, k)!])) as Record<string, string>;
  88  |   });
  89  | 
  90  | /** The page has no horizontal overflow, and the element is inside the viewport's width. */
  91  | export async function fitsWidth(page: Page, testId: string) {
  92  |   const r = await page.evaluate((id) => {
  93  |     const el = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
  94  |     return { left: el.left, right: el.right, vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth };
  95  |   }, testId);
  96  |   expect(r.sw).toBeLessThanOrEqual(r.vw);
  97  |   expect(r.left).toBeGreaterThanOrEqual(0);
  98  |   expect(r.right).toBeLessThanOrEqual(r.vw);
  99  | }
  100 | 
  101 | /** Press Tab until the element with this test id has focus (at most `max` presses). */
  102 | export async function tabTo(page: Page, testId: string, max = 60) {
  103 |   for (let i = 0; i < max; i++) {
  104 |     if ((await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null)) === testId) return;
  105 |     await page.keyboard.press("Tab");
  106 |   }
  107 |   throw new Error(`Tab never reached ${testId}`);
  108 | }
  109 | 
  110 | export const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null);
  111 | 
  112 | /* ------------------------------------------------------------------ a source project, as the real writers store it */
  113 | 
  114 | 
  115 | type Json = Record<string, any>;
  116 | export type Ref = "astryx" | "shadcn";
  117 | const CONTRACTS: Record<Ref, string> = { astryx: "../apps/composer/astryx-project/astryx.dspack.json", shadcn: "../apps/composer/shadcn-v3-project/shadcn-ui.dspack.json" };
  118 | export const contractOf = (ref: Ref) => JSON.parse(readFileSync(new URL(CONTRACTS[ref], import.meta.url), "utf8")) as Json;
  119 | /** A6.3a's fixture: the records the real writers store (kept equal to them by its unit test). */
  120 | export const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number; promoted: string; promotedFinal: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
  121 | export const NAMES: Record<Ref, Record<string, string>> = {
  122 |   astryx: { "hotel-results": "Hotel results", "records-table": "Record manager", "guide-steps": "Step-by-step guide" },
  123 |   shadcn: { "notification-settings": "Notification settings", "records-table": "Record manager", "guide-steps": "Step-by-step guide" },
  124 | };
  125 | export const KEPT = { id: "ex.a6-3b-kept", name: "Kept order screen" };
  126 | /** A twelve-step journey over the design system's own examples and the kept screen. */
  127 | export function journeyFor(ref: Ref) {
  128 |   const ids = [KEPT.id, ...(contractOf(ref).examples as Array<{ id: string }>).map((e) => e.id)];
  129 |   return { id: "flow.a6-3b", name: "Twelve steps", steps: Array.from({ length: 12 }, (_, i) => ({ id: `step.${i + 1}`, title: `Step ${i + 1}`, surfaceId: ids[i % ids.length]!, ...(i === 11 ? { terminal: true } : {}) })) };
  130 | }
  131 | export const workspaceKey = (id: string, kind: string) => `${WORKSPACE}project.${id}.${kind}`;
  132 | 
  133 | /**
  134 |  * Write a project's kept screen, journey and composition records where and as the application and the workspace store
  135 |  * them, and reload. The project itself was made through New project.
  136 |  */
  137 | export async function seedProject(page: Page, ref: Ref, id: string, records: Partial<Record<"versions" | "drafts" | "promotions" | "conversions", Json | string | null>> = FIXTURE[ref].records) {
  138 |   const example = (contractOf(ref).examples as Json[])[0]!;
  139 |   const entries: Array<[string, string | null]> = [
  140 |     [`composer.project.examples.${id}`, JSON.stringify([{ ...example, id: KEPT.id, name: KEPT.name }])],
  141 |     [`composer.project.flows.${id}`, JSON.stringify([journeyFor(ref)])],
  142 |     ...Object.entries(records).map(([kind, v]) => [workspaceKey(id, kind), v === null ? null : typeof v === "string" ? v : JSON.stringify(v)] as [string, string | null]),
  143 |   ];
  144 |   await page.evaluate((list) => {
  145 |     for (const [k, v] of list) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  146 |   }, entries);
  147 |   await page.reload();
  148 |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  149 | }
  150 | 
  151 | /** A second, empty browser profile on the same build, at the test's A2UI version: "another browser". */
  152 | export async function freshPage(browser: Browser, info: TestInfo) {
  153 |   const context = await browser.newContext({ ...info.project.use.contextOptions, baseURL: info.project.use.baseURL, acceptDownloads: true });
  154 |   const v = (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
  155 |   if (v !== "0.9.1") await context.addInitScript(([k, x]) => sessionStorage.setItem(k!, x!), ["composer.experimental.workspace.a2uiVersion", v] as const);
  156 |   return { context, page: await context.newPage() };
  157 | }
  158 | 
  159 | /** Every IndexedDB database's name. */
  160 | export const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? "").sort());
  161 | 
  162 | /** A copy of a seeded project, saved through the real Save a copy dialog from its card; the page is left on Projects. */
  163 | export async function seededCopy(page: Page, name: string, ref: Ref = "shadcn", started = false): Promise<{ id: string; text: string }> {
  164 |   if (!started) await start(page, { blocks: true });
  165 |   const id = await newProject(page, name, ref);
  166 |   await seedProject(page, ref, id);
  167 |   await toProjects(page);
  168 |   await openSave(page, { card: id });
  169 |   const { text } = await download(page);
  170 |   return { id, text };
  171 | }
  172 | 
  173 | export const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
  174 | export const storedKeys = async (page: Page) => Object.keys(await local(page)).sort();
  175 | export const listedIds = async (page: Page) => (JSON.parse((await local(page))[PROJECTS_KEY] ?? "[]") as Array<{ id: string }>).map((p) => p.id);
  176 | /** The ids that keys in `after` name and keys in `before` do not. */
  177 | export const newIds = (before: string[], after: string[]) => [...new Set(after.filter((k) => !before.includes(k)).map((k) => k.match(UUID)?.[0]).filter(Boolean) as string[])];
```