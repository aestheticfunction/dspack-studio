# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-a6-3b-corrections.spec.ts >> C3, C6: the controls in the page, unchanged >> a person approves a restored project's ordinary draft as before (the approval boundary is unchanged)
- Location: e2e/composer-a6-3b-corrections.spec.ts:219:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('version-status')
Expected: "draft"
Received: "not-here"
Timeout:  5000ms

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('version-status')
    14 × locator resolved to <button data-standing="not-here" data-testid="version-status" class="cl-status cl-status--not-here" title="Details in Checks, under Approval">…</button>
       - unexpected value "not-here"

```

```yaml
- button "Finalized · not approved on this device"
```

# Test source

```ts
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
> 226 |     await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      |                                                      ^ Error: expect(locator).toHaveAttribute(expected) failed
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
  263 |       promotions.data.promoted.push({ ...promotions.data.promoted[0], composition: "ghost-promoted" });
  264 |       const conversions = { schema: "composer.experimental.workspace/conversions", version: 1, data: { converted: [{ composition: "ghost-converted", screen: { id: "ex.gone", name: "A screen that was converted" }, project: id, at: "2026-12-19T09:00:00.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] } };
  265 |       for (const [kind, value] of [["versions", versions], ["drafts", drafts], ["promotions", promotions], ["conversions", conversions]] as const) await put(page, `${WORKSPACE}project.${id}.${kind}`, JSON.stringify(value));
  266 | 
  267 |       const seen = downloads(page);
  268 |       await openSave(page, { card: id });
  269 |       const box = await before(page, seen);
  270 |       await expect(box.locator("li")).toHaveCount(4);
  271 |       await expect(box).toContainText(`v${finalized.version} is stored twice on this device in the same form. This copy has it once.`);
  272 |       await expect(box).toContainText(`v${finalized.version} is finalized, and a draft of it was also left on this device. This copy has the finalized version only.`);
  273 |       await expect(box).toContainText("This device records that a composition “ghost-promoted” came from a block, but that composition is no longer here. This copy leaves the record out.");
  274 |       await expect(box).toContainText("This device records which screen a composition “ghost-converted” was made from, but that composition is no longer here. This copy leaves the record out.");
  275 | 
  276 |       const file = await download(page);
  277 |       expect(seen).toHaveLength(1);
  278 |       expect(file.text).not.toContain("ghost-promoted");
  279 |       expect(file.text).not.toContain("ghost-converted");
  280 |       const item = (JSON.parse(file.text).compositions.items as Array<{ composition: string; versions: Array<{ definition: { version: number } }>; finalized: number[] }>).find((i) => i.composition === finalized.id)!;
  281 |       expect(item.versions.filter((v) => v.definition.version === finalized.version)).toHaveLength(1);
  282 |       expect(item.finalized).toContain(finalized.version);
  283 |     });
  284 | 
  285 |     test(`${ref}: every qualification (conversions not included; history incomplete), above the button; the file is as they say`, async ({ page }) => {
  286 |       test.setTimeout(240_000);
  287 |       const pilot = await seededCopy(page, NAME, ref);
  288 |       const id = await restore(page, pilot.text);
  289 |       await toProjects(page);
  290 |       const restoreRecord = (await record(page, id, "restore"))!;
  291 |       restoreRecord.data.base.incomplete = true;
  292 |       await put(page, `${WORKSPACE}project.${id}.restore`, JSON.stringify(restoreRecord));
  293 |       await put(page, `${WORKSPACE}project.${id}.conversions`, "{cut");
  294 | 
  295 |       const seen = downloads(page);
  296 |       await openSave(page, { card: id });
  297 |       const box = await before(page, seen);
  298 |       await expect(box.locator("li")).toHaveCount(2);
  299 |       await expect(box).toContainText(QUALIFICATIONS.conversions);
  300 |       await expect(box).toContainText(QUALIFICATIONS.history);
  301 | 
  302 |       const file = await download(page);
  303 |       const section = JSON.parse(file.text).compositions as { previousBasesIncomplete?: boolean; items: Array<{ convertedFrom?: unknown }> };
  304 |       expect(section.previousBasesIncomplete).toBe(true);
  305 |       expect(section.items.some((i) => i.convertedFrom)).toBe(false);
  306 |     });
  307 |   }
  308 | });
  309 | 
  310 | /* ------------------------------------------------------------------ F-3 */
  311 | 
  312 | test.describe("C9 to C11 (F-3): a restore that throws says so, stops being busy, and keeps everything it is not certain of", () => {
  313 |   for (const ref of REFS) {
  314 |     test(`C9 ${ref}: before anything is written (the digest rejects): an alert and what to do; not busy; nothing listed or stored; without the fault, the same file restores`, async ({ page }) => {
  315 |       test.setTimeout(240_000);
  316 |       const { text } = await seededCopy(page, NAME, ref);
  317 |       const was = await stored(page);
  318 |       await fault(page, "digest-rejects");
  319 |       await restoreThroughChooser(page, asUpload(NAME, text));
  320 |       await saidUnexpected(page);
  321 |       await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  322 |       await unfault(page);
  323 |       expect(await stored(page)).toEqual(was);
  324 | 
  325 |       await page.getByTestId("import-error-dismiss").click();
  326 |       await restoreThroughChooser(page, asUpload(NAME, text));
```