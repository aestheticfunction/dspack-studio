# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-a6-3b-corrections.spec.ts >> C9 to C11 (F-3): a restore that throws says so, stops being busy, and keeps everything it is not certain of >> C11 shadcn: while staging (the digest of what was stored rejects): an alert; only what never reached "staged" is removed; nothing listed; other projects unchanged
- Location: e2e/composer-a6-3b-corrections.spec.ts:359:5

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByTestId('import-error')
Expected: "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected."
Timeout: 30000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 30000ms
  - waiting for getByTestId('import-error')

```

```yaml
- link "Skip to content":
  - /url: "#main-content"
- banner:
  - button "Aesthetic Function Composer — projects home": Composer
  - button "Projects"
  - 'button "Pilot copy, This device only · shadcn/ui: project details and Save a copy"': Pilot copy This device only · shadcn/ui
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
  - status: Restoring “Pilot copy”…
  - region "Your projects 1":
    - heading "Your projects 1" [level=2]
    - list:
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
- alert
```

# Test source

```ts
  1   | /**
  2   |  * A6.3b targeted corrections (docs/repositioning/d1-publication/functional/A6.3b.md section 22; A6-DECISIONS.md
  3   |  * section 16), in the page. Experimental build, at both A2UI versions (the configuration's two projects), for both
  4   |  * packaged design systems. Written before the corrections, against the reviewed head 6c9f2fe (failing first).
  5   |  *
  6   |  * - C2 (F-1)  A restored project that lost its promotions record: held in the project (RD-5); Save a copy is blocked,
  7   |  *             says why before anything downloads, offers no Save button, and offers only the screens-and-journeys file,
  8   |  *             said to have no compositions; that file, restored, holds nothing to approve. The steps are the review's
  9   |  *             (its probe zz-review-rd5-save.spec.ts), asserted.
  10  |  * - C3, C6    The controls: with its record, the restored project is saved as before and the restored copy's
  11  |  *             block-made draft stays held; the record malformed instead of missing stops the save, as before.
  12  |  * - C8 (F-2)  Every qualification and every note the saver can make is visible in "Before you save", before the Save
  13  |  *             button, and nothing downloads before the press; the file is as they say.
  14  |  * - C9 to C11 (F-3) A restore that throws: before anything is written, after "staged", and while staging. The status
  15  |  *             line stops being busy, an alert says what happened and what to do, and only the sweep's own rules decide
  16  |  *             what stays: everything after "staged" is kept and offered; only what never reached "staged" is removed.
  17  |  *
  18  |  * Faults are injected into this page's own browser objects (localStorage, SubtleCrypto, LockManager), never into
  19  |  * Composer's code; each is removed before the step that follows it. Agent-free and local; every value is synthetic.
  20  |  */
  21  | import type { Page } from "@playwright/test";
  22  | import { expect, test } from "./a2ui-version";
  23  | import { chooseVersion, confirmApproval } from "./workspace";
  24  | import { newProject, start } from "./v5";
  25  | import { FIXTURE, WORKSPACE, asUpload, closeArrived, download, listedIds, local, newIds, openSave, restoreThroughChooser, seedProject, seededCopy, storedKeys, toProjects, type Ref } from "./a6-3b";
  26  | 
  27  | const REFS: Ref[] = ["astryx", "shadcn"];
  28  | const NAME = "Pilot copy";
  29  | const UNKNOWN = /block information can’t be read/;
  30  | const STOP = "The record of which compositions came from blocks could not be read on this device.";
  31  | const NOTHING = "Nothing was downloaded. A copy that left this out would be missing work you made, so Composer does not make one.";
  32  | const FALLBACK = "This file will have no compositions at all, not only the one above. It is what Export gave before.";
  33  | const UNEXPECTED = "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected.";
  34  | const UNEXPECTED_NEXT = "Check your projects below. If the project isn’t there and no unfinished restore is shown, choose the file again.";
  35  | const NOT_FINISHED = "A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.";
  36  | const QUALIFICATIONS = {
  37  |   conversions: "Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.",
  38  |   history: "The list of earlier design-system releases this project has passed through is incomplete in this copy.",
  39  | };
  40  | 
  41  | /* ------------------------------------------------------------------ helpers */
  42  | 
  43  | /** Every download this page starts, from now on. */
  44  | function downloads(page: Page) {
  45  |   const seen: string[] = [];
  46  |   page.on("download", (d) => seen.push(d.suggestedFilename()));
  47  |   return seen;
  48  | }
  49  | async function openComposition(page: Page, c: string) {
  50  |   await page.getByTestId("nav-compositions").click();
  51  |   const gallery = page.getByTestId("composition-gallery");
  52  |   await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  53  |   if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  54  |   await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  55  |   await page.getByTestId(`gallery-open-${c}`).click();
  56  |   await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  57  | }
  58  | /** The open version's primary action, once its checks have run. */
  59  | async function primaryOf(page: Page): Promise<string> {
  60  |   const primary = page.locator('.cl-vbar [data-primary="true"]');
  61  |   await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
  62  |   return (await primary.getAttribute("data-testid")) ?? "";
  63  | }
  64  | /** Restore a file through the page's own button; What arrived opens and is closed; the new project's id. */
  65  | async function restore(page: Page, body: unknown) {
  66  |   await toProjects(page);
  67  |   const was = await listedIds(page);
  68  |   await restoreThroughChooser(page, asUpload(NAME, body));
  69  |   await closeArrived(page);
  70  |   const added = (await listedIds(page)).filter((x) => !was.includes(x));
  71  |   expect(added).toHaveLength(1);
  72  |   return added[0]!;
  73  | }
  74  | async function openProject(page: Page, id: string) {
  75  |   await toProjects(page);
  76  |   await page.getByTestId(`project-open-${id}`).click();
  77  |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  78  | }
  79  | const record = async (page: Page, id: string, kind: string) => {
  80  |   const text = (await local(page))[`${WORKSPACE}project.${id}.${kind}`];
  81  |   return text === undefined ? undefined : (JSON.parse(text) as { schema: string; version: number; data: any });
  82  | };
  83  | const put = (page: Page, key: string, value: string | null) => page.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v)), [key, value] as const);
  84  | /** Every key and its text, without the view state a page writes when it is shown. */
  85  | const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
  86  | /** The status line is not busy, and does not say it is reading. */
  87  | async function notBusy(page: Page) {
  88  |   const status = page.getByTestId("restore-status");
  89  |   await expect(status).toHaveAttribute("aria-busy", "false");
  90  |   await expect(status).not.toHaveText("Reading the copy…");
  91  |   await expect(status).not.toHaveText(/^Restoring /);
  92  |   await expect(page.getByTestId("import-project")).toBeEnabled();
  93  | }
  94  | async function saidUnexpected(page: Page) {
  95  |   const alert = page.getByTestId("import-error");
> 96  |   await expect(alert).toHaveText(UNEXPECTED, { timeout: 30_000 });
      |                       ^ Error: expect(locator).toHaveText(expected) failed
  97  |   await expect(alert).toHaveAttribute("role", "alert");
  98  |   await expect(page.locator(".ph__next")).toHaveText(UNEXPECTED_NEXT);
  99  |   await notBusy(page);
  100 |   await expect(page.getByTestId("what-arrived")).toHaveCount(0);
  101 | }
  102 | 
  103 | /** Faults in this page's own browser objects. */
  104 | async function fault(page: Page, kind: "digest-rejects" | "digest-rejects-while-staging" | "registry-lock-rejects") {
  105 |   await page.evaluate((k) => {
  106 |     const w = window as unknown as Record<string, any>;
  107 |     w.__faults ??= { digest: SubtleCrypto.prototype.digest, request: LockManager.prototype.request };
  108 |     const orig = w.__faults;
  109 |     if (k === "digest-rejects") SubtleCrypto.prototype.digest = () => Promise.reject(new TypeError("injected: digest"));
  110 |     if (k === "digest-rejects-while-staging")
  111 |       // Only the restore's own digests of what it stored (workspace record envelopes); the planner's run as usual.
  112 |       SubtleCrypto.prototype.digest = function (this: SubtleCrypto, algorithm: AlgorithmIdentifier, data: BufferSource) {
  113 |         const text = new TextDecoder().decode(data as ArrayBuffer);
  114 |         if (text.startsWith('{"schema":"composer.experimental.workspace/')) return Promise.reject(new TypeError("injected: digest while staging"));
  115 |         return orig.digest.call(this, algorithm, data);
  116 |       } as SubtleCrypto["digest"];
  117 |     if (k === "registry-lock-rejects")
  118 |       LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
  119 |         if (name === "composer.projects.v1") return Promise.reject(new TypeError("injected: registry lock"));
  120 |         return (orig.request as (...a: unknown[]) => Promise<unknown>).call(this, name, ...rest);
  121 |       } as LockManager["request"];
  122 |   }, kind);
  123 | }
  124 | async function unfault(page: Page) {
  125 |   await page.evaluate(() => {
  126 |     const w = window as unknown as Record<string, any>;
  127 |     if (!w.__faults) return;
  128 |     SubtleCrypto.prototype.digest = w.__faults.digest;
  129 |     LockManager.prototype.request = w.__faults.request;
  130 |   });
  131 | }
  132 | 
  133 | /* ------------------------------------------------------------------ F-1 */
  134 | 
  135 | test.describe("C2 (F-1): a restored project that lost its promotions record cannot be saved as if it had none", () => {
  136 |   for (const ref of REFS) {
  137 |     test(`${ref}: held in the project; Save a copy blocked before any download; only the screens-and-journeys file is offered, and it holds nothing to approve`, async ({ page }) => {
  138 |       test.setTimeout(300_000);
  139 |       const { promoted } = FIXTURE[ref].ids;
  140 |       const pilot = await seededCopy(page, NAME, ref);
  141 |       const id = await restore(page, pilot.text);
  142 | 
  143 |       // Control: with its record, the restored project's block-made draft is not offered approval (R12).
  144 |       await openProject(page, id);
  145 |       await openComposition(page, promoted);
  146 |       await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  147 |       expect(await primaryOf(page)).not.toBe("draft-approve");
  148 | 
  149 |       // The promotions record is lost, outside the product. RD-5: held.
  150 |       const key = `${WORKSPACE}project.${id}.promotions`;
  151 |       expect((await local(page))[key]).toBeTruthy();
  152 |       await put(page, key, null);
  153 |       await page.reload();
  154 |       await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  155 |       await openComposition(page, promoted);
  156 |       expect(await primaryOf(page)).not.toBe("draft-approve");
  157 |       await expect.poll(() => page.getByText(UNKNOWN).count()).toBeGreaterThan(0);
  158 | 
  159 |       // Save a copy: blocked, said before anything downloads, no Save button.
  160 |       const seen = downloads(page);
  161 |       const dialog = await openSave(page, "chip");
  162 |       await expect(dialog.getByTestId("save-blocked")).toBeVisible();
  163 |       await expect(dialog.getByTestId("save-ready")).toHaveCount(0);
  164 |       await expect(dialog.getByTestId("save-confirm")).toHaveCount(0);
  165 |       const alert = dialog.getByTestId("save-blocked-alert");
  166 |       await expect(alert).toHaveAttribute("role", "alert");
  167 |       await expect(alert.locator('[data-code="promotions-unreadable"]')).toHaveText(STOP);
  168 |       await expect(alert).toContainText(NOTHING);
  169 |       await expect(dialog.getByTestId("save-fallback")).toContainText(FALLBACK);
  170 |       await dialog.getByTestId("save-details").locator("summary").click();
  171 |       await expect(dialog.getByTestId("save-details")).toContainText("promotions-unreadable: expected-missing");
  172 |       expect(seen, "nothing downloads before a choice").toEqual([]);
  173 |       expect((await local(page))[key], "Save a copy writes no record").toBeUndefined();
  174 | 
  175 |       // The one file offered: screens and journeys, no compositions.
  176 |       const file = await download(page, "save-fallback-confirm");
  177 |       expect(file.name).toMatch(/-screens-and-journeys\.composerproject\.json$/);
  178 |       expect("compositions" in JSON.parse(file.text)).toBe(false);
  179 | 
  180 |       // Restored, it is a project with no compositions: nothing to approve.
  181 |       const again = await restore(page, file.text);
  182 |       const entry = (JSON.parse((await local(page))["composer.projects.v1"]!) as Array<{ id: string; source: { compositions?: unknown } }>).find((e) => e.id === again)!;
  183 |       expect(entry.source.compositions).toBeUndefined();
  184 |       expect((await record(page, again, "drafts"))?.data.drafts ?? []).toEqual([]);
  185 |       expect((await record(page, again, "versions"))?.data.approved ?? []).toEqual([]);
  186 |     });
  187 |   }
  188 | });
  189 | 
  190 | test.describe("C3, C6: the controls in the page, unchanged", () => {
  191 |   for (const ref of REFS) {
  192 |     test(`${ref}: with its record a restored project is saved as before and its copy's block-made draft stays held; the record malformed stops the save, as before`, async ({ page }) => {
  193 |       test.setTimeout(300_000);
  194 |       const { promoted } = FIXTURE[ref].ids;
  195 |       const pilot = await seededCopy(page, NAME, ref);
  196 |       const id = await restore(page, pilot.text);
```