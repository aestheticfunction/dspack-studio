# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-a6-3b-corrections.spec.ts >> C2 (F-1): a restored project that lost its promotions record cannot be saved as if it had none >> astryx: held in the project; Save a copy blocked before any download; only the screens-and-journeys file is offered, and it holds nothing to approve
- Location: e2e/composer-a6-3b-corrections.spec.ts:137:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('save-copy-dialog').getByTestId('save-blocked')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByTestId('save-copy-dialog').getByTestId('save-blocked')

```

```yaml
- link "Skip to content":
  - /url: "#main-content"
- banner:
  - button "Aesthetic Function Composer — projects home": Composer
  - button "Projects"
  - 'button "Pilot copy, This device only · Imported: project details and Save a copy"': Pilot copy This device only · Imported
  - dialog "Save a copy of “Pilot copy”":
    - heading "Save a copy of “Pilot copy”" [level=2]
    - paragraph: A file you can keep, or open in another browser. Restoring it makes a new project; it never changes this one.
    - region "In this copy":
      - heading "In this copy" [level=3]
      - list:
        - listitem: 7 screens kept in Build
        - listitem: 1 journey
        - listitem: "3 compositions: 2 finalized versions and 2 drafts"
    - region "Not in this copy":
      - heading "Not in this copy" [level=3]
      - list:
        - listitem: Approvals and check results. They stay on this device; a restored copy is checked and approved again where it is opened.
        - listitem: Anything kept for this session only, such as Build results you have not kept.
    - region "Older builds":
      - heading "Older builds" [level=3]
      - paragraph: Builds of Composer without Compositions open this file without its compositions, and say so.
    - group: Technical details
    - button "Cancel"
    - button "Save a copy"
  - navigation "Primary":
    - button "Build"
    - button "Compositions"
    - button "Design system"
  - button "Settings"
- main:
  - heading "Record manager" [level=1]
  - button "Version v1, Draft"
  - button "Draft · checks pass"
  - button "Show what’s left"
  - button "More tools"
  - button "All compositions"
  - group "Panels":
    - button "Compositions" [expanded]
    - button "Inspector"
  - complementary "All compositions":
    - heading "All compositions" [level=2]
    - group "Show in this panel":
      - button "Compositions" [pressed]
      - button "Structure"
    - text: Find a composition
    - textbox "Find a composition":
      - /placeholder: Name or purpose
    - button "New composition…"
    - button "What agents on this device could use"
    - list:
      - listitem:
        - 'button "Step-by-step guide One guide read in order: what you need, then numbered steps, with optional facts and actions. Recipes, setup, repair, onboarding. v1 · Finalized · not approved on this device"'
      - listitem:
        - button "Hotel results Compares the hotels a search found, lets the person choose one, and confirms the reservation. v1 · Finalized · not approved on this device v2 · Draft"
      - listitem:
        - button "Record manager Many records of one kind, scanned as a captioned table with an optional status column and collection actions. v1 · Draft"
  - separator "Compositions panel width"
  - region "Record manager":
    - text: Example data
    - group "Example data":
      - button "Support triage" [pressed]
    - text: Passes the design rules Preview A2UI
    - 'combobox "Preview A2UI Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for."':
      - option "0.9.1 (default)" [selected]
      - option "1.0 (experimental)"
    - text: "Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for."
    - group "Undo and redo":
      - button "Undo" [disabled]
      - button "Redo" [disabled]
    - button "Select" [disabled]
    - heading "Open support tickets" [level=2]
    - text: Newest first. Statuses update as agents respond.
    - 'group "Table: Ticket, Subject, Status, Priority"':
      - table:
        - rowgroup:
          - row "Ticket Subject Status Priority":
            - columnheader "Ticket"
            - columnheader "Subject"
            - columnheader "Status"
            - columnheader "Priority"
        - rowgroup:
          - row "#4812 Cannot export session receipts Waiting on support Urgent":
            - cell "#4812"
            - cell "Cannot export session receipts"
            - cell "Waiting on support"
            - cell "Urgent"
          - row "#4809 Replay stalls at event 12 Replied High":
            - cell "#4809"
            - cell "Replay stalls at event 12"
            - cell "Replied"
            - cell "High"
          - row "#4801 Billing address will not save Waiting on customer Normal":
            - cell "#4801"
            - cell "Billing address will not save"
            - cell "Waiting on customer"
            - cell "Normal"
  - text: Showing every composition.
- alert
```

# Test source

```ts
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
  96  |   await expect(alert).toHaveText(UNEXPECTED, { timeout: 30_000 });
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
> 162 |       await expect(dialog.getByTestId("save-blocked")).toBeVisible();
      |                                                        ^ Error: expect(locator).toBeVisible() failed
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
  197 |       await toProjects(page);
  198 |       const dialog = await openSave(page, { card: id });
  199 |       await expect(dialog.getByTestId("save-ready")).toBeVisible();
  200 |       await expect(dialog.getByTestId("save-before")).toHaveCount(0);
  201 |       const saved = await download(page);
  202 |       const item = (JSON.parse(saved.text).compositions.items as Array<{ composition: string; promotedFrom?: unknown }>).find((i) => i.composition === promoted);
  203 |       expect(item?.promotedFrom).toBeTruthy();
  204 |       const again = await restore(page, saved.text);
  205 |       await openProject(page, again);
  206 |       await openComposition(page, promoted);
  207 |       await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  208 |       expect(await primaryOf(page)).not.toBe("draft-approve");
  209 | 
  210 |       await put(page, `${WORKSPACE}project.${id}.promotions`, "{not json");
  211 |       await toProjects(page);
  212 |       const stopped = await openSave(page, { card: id });
  213 |       await expect(stopped.getByTestId("save-blocked-alert").locator('[data-code="promotions-unreadable"]')).toHaveText(STOP);
  214 |       await stopped.getByTestId("save-details").locator("summary").click();
  215 |       await expect(stopped.getByTestId("save-details")).toContainText("promotions-unreadable: malformed");
  216 |     });
  217 |   }
  218 | 
  219 |   test("a person approves a restored project's ordinary draft as before (the approval boundary is unchanged)", async ({ page }) => {
  220 |     test.setTimeout(300_000);
  221 |     const { ordinary } = FIXTURE.shadcn.ids;
  222 |     const pilot = await seededCopy(page, NAME, "shadcn");
  223 |     const id = await restore(page, pilot.text);
  224 |     await openProject(page, id);
  225 |     await openComposition(page, ordinary);
  226 |     await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  227 |     expect(await primaryOf(page)).toBe("draft-approve");
  228 |     await page.getByTestId("draft-approve").click();
  229 |     await confirmApproval(page);
  230 |     await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  231 |   });
  232 | });
  233 | 
  234 | /* ------------------------------------------------------------------ F-2 */
  235 | 
  236 | /** "Before you save" is shown, open, before the Save button, and nothing has downloaded. */
  237 | async function before(page: Page, seen: string[]) {
  238 |   const dialog = page.getByTestId("save-copy-dialog");
  239 |   const box = dialog.getByTestId("save-before");
  240 |   await expect(box).toBeVisible();
  241 |   await expect(box).toHaveAttribute("role", "note");
  242 |   await expect(dialog.getByTestId("save-details")).toHaveAttribute("open", "");
  243 |   const first = await page.evaluate(() => !!(document.querySelector('[data-testid="save-before"]')!.compareDocumentPosition(document.querySelector('[data-testid="save-confirm"]')!) & Node.DOCUMENT_POSITION_FOLLOWING));
  244 |   expect(first, "Before you save comes before the Save button").toBe(true);
  245 |   expect(seen, "nothing downloads before the press").toEqual([]);
  246 |   return box;
  247 | }
  248 | 
  249 | test.describe("C8 (F-2): every qualification and every note is visible before the download", () => {
  250 |   for (const ref of REFS) {
  251 |     test(`${ref}: every note (an identical duplicate, a leftover draft copy, provenance without a composition for promotions and for conversions), above the button; the file is as they say`, async ({ page }) => {
  252 |       test.setTimeout(240_000);
  253 |       await start(page, { blocks: true });
  254 |       const id = await newProject(page, NAME, ref);
  255 |       await seedProject(page, ref, id);
  256 |       await toProjects(page);
  257 |       const versions = (await record(page, id, "versions"))!;
  258 |       const drafts = (await record(page, id, "drafts"))!;
  259 |       const promotions = (await record(page, id, "promotions"))!;
  260 |       const finalized = versions.data.approved[0] as { id: string; version: number };
  261 |       versions.data.approved.push(structuredClone(finalized));
  262 |       drafts.data.drafts.push({ ...structuredClone(finalized), status: "draft" });
```