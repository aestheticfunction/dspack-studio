# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-receipts.spec.ts >> R8 an example (section 7: how long): the workspace left for Projects, another project opened there, and the first again: what was removed has no receipt, and stays removed
- Location: e2e/composer-receipts.spec.ts:1009:1

# Error details

```
Error: another project was opened: no receipt

expect(locator).toHaveCount(expected) failed

Locator:  getByTestId('examples-list').locator('[data-receipt]')
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - another project was opened: no receipt with timeout 5000ms
  - waiting for getByTestId('examples-list').locator('[data-receipt]')
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - link "Skip to content" [ref=e3] [cursor=pointer]:
      - /url: "#main-content"
    - banner [ref=e4]:
      - generic [ref=e5]:
        - button "Aesthetic Function Composer — projects home" [ref=e6] [cursor=pointer]:
          - img [ref=e7]
          - generic [ref=e10]: Composer
        - button "Projects" [ref=e11] [cursor=pointer]
        - generic [ref=e12]: /
        - 'button "First, This device only · Astryx: project details and Save a copy" [ref=e13] [cursor=pointer]':
          - generic [ref=e14]:
            - generic [ref=e15]: First
            - generic [ref=e16]:
              - text: This device only
              - generic [ref=e17]: · Astryx
          - img [ref=e18]
      - navigation "Primary" [ref=e20]:
        - button "Build" [ref=e21] [cursor=pointer]
        - button "Compositions" [ref=e22] [cursor=pointer]
        - button "Design system" [ref=e23] [cursor=pointer]
      - button "Settings" [ref=e27] [cursor=pointer]:
        - generic [ref=e28]: Settings
    - main [ref=e29]:
      - generic [ref=e31]:
        - generic [ref=e32]:
          - generic [ref=e33]:
            - heading "Record manager" [level=1] [ref=e34]
            - button "Version v1, Draft" [ref=e36] [cursor=pointer]:
              - generic [ref=e37]: Version v1, Draft
              - generic [ref=e38]: v1
              - img [ref=e39]
          - button "Draft · checks pass" [ref=e41] [cursor=pointer]:
            - generic [ref=e43]: Draft · checks pass
          - button "Resolve from the block (2)" [ref=e44] [cursor=pointer]
          - generic [ref=e45]:
            - button "More tools" [ref=e47] [cursor=pointer]:
              - img [ref=e48]
              - generic [ref=e49]: More tools
            - button "All compositions" [ref=e50] [cursor=pointer]:
              - img [ref=e51]
            - group "Panels" [ref=e56]:
              - button "Compositions" [ref=e57] [cursor=pointer]:
                - img [ref=e58]
                - generic [ref=e60]: Compositions
              - button "Inspector" [expanded] [ref=e61] [cursor=pointer]:
                - img [ref=e62]
                - generic [ref=e64]: Inspector
        - region "Record manager" [ref=e65]:
          - generic [ref=e66]:
            - generic [ref=e67]:
              - generic [ref=e68]: Example data
              - group "Example data" [ref=e70]:
                - button "Support triage" [pressed] [ref=e71] [cursor=pointer]
            - generic [ref=e72]:
              - generic [ref=e73]:
                - generic [ref=e74]: ✓
                - generic [ref=e75]: Passes the design rules
              - generic [ref=e76]:
                - 'generic "Switching starts new sessions in that version: nothing on screen is carried over" [ref=e77]':
                  - generic [ref=e78]:
                    - generic [ref=e79]: Preview
                    - text: A2UI
                  - 'combobox "Preview A2UI Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for." [ref=e80]':
                    - option "0.9.1 (default)" [selected]
                    - option "1.0 (experimental)"
                  - generic [ref=e81]: "Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for."
                - button "Select" [disabled] [ref=e82]:
                  - img [ref=e83]
                  - generic [ref=e85]: Select
          - generic [ref=e96]:
            - heading "Open support tickets" [level=2] [ref=e100]
            - generic [ref=e104]: Newest first. Statuses update as agents respond.
            - 'group "Table: Ticket, Subject, Status, Priority" [ref=e108]':
              - table [ref=e109]:
                - rowgroup [ref=e110]:
                  - row "Ticket Subject Status Priority" [ref=e111]:
                    - columnheader "Ticket" [ref=e112]
                    - columnheader "Subject" [ref=e113]
                    - columnheader "Status" [ref=e114]
                    - columnheader "Priority" [ref=e115]
                - rowgroup [ref=e116]:
                  - row "#4812 Cannot export session receipts Waiting on support Urgent" [ref=e117]:
                    - cell "#4812" [ref=e118]
                    - cell "Cannot export session receipts" [ref=e119]
                    - cell "Waiting on support" [ref=e120]
                    - cell "Urgent" [ref=e121]
                  - row "#4809 Replay stalls at event 12 Replied High" [ref=e122]:
                    - cell "#4809" [ref=e123]
                    - cell "Replay stalls at event 12" [ref=e124]
                    - cell "Replied" [ref=e125]
                    - cell "High" [ref=e126]
                  - row "#4801 Billing address will not save Waiting on customer Normal" [ref=e127]:
                    - cell "#4801" [ref=e128]
                    - cell "Billing address will not save" [ref=e129]
                    - cell "Waiting on customer" [ref=e130]
                    - cell "Normal" [ref=e131]
        - separator "Inspector width" [ref=e132]
        - complementary "Inspector" [ref=e133]:
          - generic [ref=e134]:
            - heading "Inspector" [level=2] [ref=e135]
            - group "Undo and redo" [ref=e136]:
              - button "Undo" [disabled] [ref=e137]:
                - img [ref=e138]
              - button "Redo" [disabled] [ref=e140]:
                - img [ref=e141]
          - paragraph [ref=e143]: Record manager · v1
          - tablist "Inspector views" [ref=e144]:
            - tab "Details" [ref=e145] [cursor=pointer]
            - tab "Examples" [active] [selected] [ref=e146] [cursor=pointer]
            - tab "Checks" [ref=e147] [cursor=pointer]
          - tabpanel "Examples" [ref=e148]:
            - generic [ref=e149]:
              - heading "Examples" [level=3] [ref=e150]
              - paragraph [ref=e151]: Each example is data an agent might send. The checks show each one and compare what happens with what you expect.
              - list [ref=e152]:
                - listitem [ref=e153]:
                  - button "Support triage Should be shown · ✓ as expected" [ref=e154] [cursor=pointer]:
                    - generic [ref=e155]: Support triage
                    - generic [ref=e156]: Should be shown · ✓ as expected
                  - generic [ref=e157]:
                    - button "Duplicate Support triage" [ref=e158] [cursor=pointer]: Duplicate
                    - button "Remove Support triage" [disabled] [ref=e159]: Remove
                - listitem [ref=e160]:
                  - generic [ref=e161]:
                    - status [ref=e163]: Removed “New example”.
                    - button "Put back New example" [ref=e164] [cursor=pointer]: Put back
              - paragraph [ref=e165]: A composition keeps at least one example, so the last one cannot be removed.
              - button "Add example" [ref=e166] [cursor=pointer]
            - region "Edit “Support triage”" [ref=e167]:
              - heading "Edit “Support triage”" [level=3] [ref=e168]
              - generic [ref=e169]:
                - generic [ref=e170]: Name
                - textbox "Name" [ref=e171]: Support triage
                - paragraph [ref=e172]: How designers will recognise this example.
              - group "What should happen" [ref=e173]:
                - generic [ref=e174]: What should happen
                - generic [ref=e175]:
                  - radio "It is shown" [checked] [ref=e176]
                  - generic [ref=e177]: It is shown
                - generic [ref=e178]:
                  - radio "It is refused by a rule" [ref=e179]
                  - generic [ref=e180]: It is refused by a rule
              - generic [ref=e181]:
                - generic [ref=e182]: State
                - combobox "State" [ref=e183]:
                  - option "Chosen by the data" [selected]
                  - option "Record collection"
              - group "Data" [ref=e184]:
                - generic [ref=e185]: Data
                - generic [ref=e186]:
                  - generic [ref=e187]:
                    - generic [ref=e188]: Title
                    - textbox "Title" [ref=e189]: Open support tickets
                  - generic [ref=e190]:
                    - generic [ref=e191]: Caption
                    - textbox "Caption" [ref=e192]: Newest first. Statuses update as agents respond.
                  - group "Columns (4 items)" [ref=e193]:
                    - generic [ref=e194]:
                      - text: Columns
                      - generic [ref=e195]: (4 items)
                    - list [ref=e196]:
                      - listitem [ref=e197]:
                        - generic [ref=e198]:
                          - generic [ref=e199]: Column 1
                          - button "Remove column 1" [ref=e200] [cursor=pointer]: Remove
                        - generic [ref=e201]:
                          - generic [ref=e202]: Column 1
                          - textbox "Column 1" [ref=e203]: Ticket
                      - listitem [ref=e204]:
                        - generic [ref=e205]:
                          - generic [ref=e206]: Column 2
                          - button "Remove column 2" [ref=e207] [cursor=pointer]: Remove
                        - generic [ref=e208]:
                          - generic [ref=e209]: Column 2
                          - textbox "Column 2" [ref=e210]: Subject
                      - listitem [ref=e211]:
                        - generic [ref=e212]:
                          - generic [ref=e213]: Column 3
                          - button "Remove column 3" [ref=e214] [cursor=pointer]: Remove
                        - generic [ref=e215]:
                          - generic [ref=e216]: Column 3
                          - textbox "Column 3" [ref=e217]: Status
                      - listitem [ref=e218]:
                        - generic [ref=e219]:
                          - generic [ref=e220]: Column 4
                          - button "Remove column 4" [ref=e221] [cursor=pointer]: Remove
                        - generic [ref=e222]:
                          - generic [ref=e223]: Column 4
                          - textbox "Column 4" [ref=e224]: Priority
                    - button "Add column" [ref=e225] [cursor=pointer]
                  - group "Rows (3 items)" [ref=e226]:
                    - generic [ref=e227]:
                      - text: Rows
                      - generic [ref=e228]: (3 items)
                    - list [ref=e229]:
                      - listitem [ref=e230]:
                        - generic [ref=e231]:
                          - generic [ref=e232]: Row 1
                          - button "Remove row 1" [ref=e233] [cursor=pointer]: Remove
                        - generic [ref=e234]:
                          - group "Cells (4 items)" [ref=e235]:
                            - generic [ref=e236]:
                              - text: Cells
                              - generic [ref=e237]: (4 items)
                            - list [ref=e238]:
                              - listitem [ref=e239]:
                                - generic [ref=e240]:
                                  - generic [ref=e241]: Cell 1
                                  - button "Remove cell 1" [ref=e242] [cursor=pointer]: Remove
                                - generic [ref=e243]:
                                  - generic [ref=e244]: Cell 1
                                  - textbox "Cell 1" [ref=e245]: "#4812"
                              - listitem [ref=e246]:
                                - generic [ref=e247]:
                                  - generic [ref=e248]: Cell 2
                                  - button "Remove cell 2" [ref=e249] [cursor=pointer]: Remove
                                - generic [ref=e250]:
                                  - generic [ref=e251]: Cell 2
                                  - textbox "Cell 2" [ref=e252]: Cannot export session receipts
                              - listitem [ref=e253]:
                                - generic [ref=e254]:
                                  - generic [ref=e255]: Cell 3
                                  - button "Remove cell 3" [ref=e256] [cursor=pointer]: Remove
                                - generic [ref=e257]:
                                  - generic [ref=e258]: Cell 3
                                  - textbox "Cell 3" [ref=e259]: Waiting on support
                              - listitem [ref=e260]:
                                - generic [ref=e261]:
                                  - generic [ref=e262]: Cell 4
                                  - button "Remove cell 4" [ref=e263] [cursor=pointer]: Remove
                                - generic [ref=e264]:
                                  - generic [ref=e265]: Cell 4
                                  - textbox "Cell 4" [ref=e266]: Urgent
                            - button "Add cell" [ref=e267] [cursor=pointer]
                          - generic [ref=e268]:
                            - generic [ref=e269]: Tone (optional)
                            - combobox "Tone (optional)" [ref=e270]:
                              - option "Left out"
                              - option "neutral"
                              - option "info"
                              - option "success"
                              - option "warning"
                              - option "critical" [selected]
                      - listitem [ref=e271]:
                        - generic [ref=e272]:
                          - generic [ref=e273]: Row 2
                          - button "Remove row 2" [ref=e274] [cursor=pointer]: Remove
                        - generic [ref=e275]:
                          - group "Cells (4 items)" [ref=e276]:
                            - generic [ref=e277]:
                              - text: Cells
                              - generic [ref=e278]: (4 items)
                            - list [ref=e279]:
                              - listitem [ref=e280]:
                                - generic [ref=e281]:
                                  - generic [ref=e282]: Cell 1
                                  - button "Remove cell 1" [ref=e283] [cursor=pointer]: Remove
                                - generic [ref=e284]:
                                  - generic [ref=e285]: Cell 1
                                  - textbox "Cell 1" [ref=e286]: "#4809"
                              - listitem [ref=e287]:
                                - generic [ref=e288]:
                                  - generic [ref=e289]: Cell 2
                                  - button "Remove cell 2" [ref=e290] [cursor=pointer]: Remove
                                - generic [ref=e291]:
                                  - generic [ref=e292]: Cell 2
                                  - textbox "Cell 2" [ref=e293]: Replay stalls at event 12
                              - listitem [ref=e294]:
                                - generic [ref=e295]:
                                  - generic [ref=e296]: Cell 3
                                  - button "Remove cell 3" [ref=e297] [cursor=pointer]: Remove
                                - generic [ref=e298]:
                                  - generic [ref=e299]: Cell 3
                                  - textbox "Cell 3" [ref=e300]: Replied
                              - listitem [ref=e301]:
                                - generic [ref=e302]:
                                  - generic [ref=e303]: Cell 4
                                  - button "Remove cell 4" [ref=e304] [cursor=pointer]: Remove
                                - generic [ref=e305]:
                                  - generic [ref=e306]: Cell 4
                                  - textbox "Cell 4" [ref=e307]: High
                            - button "Add cell" [ref=e308] [cursor=pointer]
                          - generic [ref=e309]:
                            - generic [ref=e310]: Tone (optional)
                            - combobox "Tone (optional)" [ref=e311]:
                              - option "Left out"
                              - option "neutral"
                              - option "info" [selected]
                              - option "success"
                              - option "warning"
                              - option "critical"
                      - listitem [ref=e312]:
                        - generic [ref=e313]:
                          - generic [ref=e314]: Row 3
                          - button "Remove row 3" [ref=e315] [cursor=pointer]: Remove
                        - generic [ref=e316]:
                          - group "Cells (4 items)" [ref=e317]:
                            - generic [ref=e318]:
                              - text: Cells
                              - generic [ref=e319]: (4 items)
                            - list [ref=e320]:
                              - listitem [ref=e321]:
                                - generic [ref=e322]:
                                  - generic [ref=e323]: Cell 1
                                  - button "Remove cell 1" [ref=e324] [cursor=pointer]: Remove
                                - generic [ref=e325]:
                                  - generic [ref=e326]: Cell 1
                                  - textbox "Cell 1" [ref=e327]: "#4801"
                              - listitem [ref=e328]:
                                - generic [ref=e329]:
                                  - generic [ref=e330]: Cell 2
                                  - button "Remove cell 2" [ref=e331] [cursor=pointer]: Remove
                                - generic [ref=e332]:
                                  - generic [ref=e333]: Cell 2
                                  - textbox "Cell 2" [ref=e334]: Billing address will not save
                              - listitem [ref=e335]:
                                - generic [ref=e336]:
                                  - generic [ref=e337]: Cell 3
                                  - button "Remove cell 3" [ref=e338] [cursor=pointer]: Remove
                                - generic [ref=e339]:
                                  - generic [ref=e340]: Cell 3
                                  - textbox "Cell 3" [ref=e341]: Waiting on customer
                              - listitem [ref=e342]:
                                - generic [ref=e343]:
                                  - generic [ref=e344]: Cell 4
                                  - button "Remove cell 4" [ref=e345] [cursor=pointer]: Remove
                                - generic [ref=e346]:
                                  - generic [ref=e347]: Cell 4
                                  - textbox "Cell 4" [ref=e348]: Normal
                            - button "Add cell" [ref=e349] [cursor=pointer]
                          - generic [ref=e350]:
                            - generic [ref=e351]: Tone (optional)
                            - combobox "Tone (optional)" [ref=e352]:
                              - option "Left out"
                              - option "neutral"
                              - option "info"
                              - option "success"
                              - option "warning" [selected]
                              - option "critical"
                    - button "Add row" [ref=e353] [cursor=pointer]
                  - generic [ref=e354]:
                    - generic [ref=e355]: Status column (optional)
                    - spinbutton "Status column (optional)" [ref=e356]: "3"
                  - generic [ref=e357]:
                    - generic [ref=e358]: Description (optional)
                    - textbox "Description (optional)" [ref=e359]
                  - group "Actions (0 items)" [ref=e360]:
                    - generic [ref=e361]:
                      - text: Actions
                      - generic [ref=e362]: (0 items)
                    - paragraph [ref=e363]: None yet.
                    - list
                    - button "Add action" [ref=e364] [cursor=pointer]
                - group [ref=e365]:
                  - generic "Edit the data as JSON" [ref=e366] [cursor=pointer]
          - group [ref=e367]:
            - generic "Technical details" [ref=e368] [cursor=pointer]
        - generic [ref=e369]: Showing Record manager, version 1, with Support triage.
  - alert [ref=e371]
```

# Test source

```ts
  949  |     w.digestDelay = 0;
  950  |     crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
  951  |       if (w.digestDelay) await new Promise((done) => setTimeout(done, w.digestDelay));
  952  |       return real(...a);
  953  |     }) as typeof crypto.subtle.digest;
  954  |   });
  955  | const applyAfter = (page: Page, ms: number) => page.evaluate((d) => void ((window as unknown as { digestDelay: number }).digestDelay = d), ms);
  956  | /** The examples' ids once they have not changed for a second and a half: every edit that was waiting has been applied. */
  957  | async function idsAtRest(page: Page) {
  958  |   const ids = async () => (await EXAMPLES.items(page)).map(EXAMPLES.keyOf);
  959  |   let now = await ids();
  960  |   for (let since = Date.now(); Date.now() - since < 1500; ) {
  961  |     await page.waitForTimeout(100);
  962  |     const next = await ids();
  963  |     if (!same(next, now)) [now, since] = [next, Date.now()];
  964  |   }
  965  |   return now;
  966  | }
  967  | 
  968  | for (const [n, gap] of [[2, 0], [3, 40], [6, 100], [2, 250]] as const)
  969  |   test(`R8 an example (section 7: an edit applied late): Remove pressed ${n} times, ${gap} ms apart, before the first is applied: the one pressed goes, and no other`, async ({ page }) => {
  970  |     await slowEdits(page);
  971  |     await EXAMPLES.ready(page, "1440x900");
  972  |     const before = (await EXAMPLES.items(page)).map(EXAMPLES.keyOf);
  973  |     const at = (await page.getByTestId("remove-two").boundingBox())!;
  974  |     await applyAfter(page, 1500);
  975  |     const seen: Array<{ stored: number; receipt: number; canPutBack: number }> = [];
  976  |     for (let i = 0; i < n; i++) {
  977  |       if (i && gap) await page.waitForTimeout(gap);
  978  |       await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  979  |       seen.push({ stored: (await EXAMPLES.items(page)).length, receipt: await page.getByTestId("receipt-two").count(), canPutBack: await page.locator(`${id("receipt-two-back")}:not([disabled])`).count() });
  980  |     }
  981  |     const after = await idsAtRest(page);
  982  |     await applyAfter(page, 0);
  983  |     expect(seen.at(-1)!.stored, "this is a test of an edit that waits: every press came before the removal was applied").toBe(before.length);
  984  |     expect(after, "one example went, the one pressed").toEqual(before.filter((x) => x !== "two"));
  985  |     expect(seen.map((x) => x.receipt), "its receipt stood from the first press").toEqual(seen.map(() => 1));
  986  |     expect(seen.map((x) => x.canPutBack), "and offered nothing to put back until the removal was applied").toEqual(seen.map(() => 0));
  987  |     await expect(page.getByTestId("receipt-two-back")).toBeEnabled();
  988  |   });
  989  | 
  990  | test("R8 an example (section 7: an edit applied late): two different Removes pressed before either is applied take those two, by what they are and not where they stood; both return whole", async ({ page }) => {
  991  |   await slowEdits(page);
  992  |   await EXAMPLES.ready(page, "1440x900");
  993  |   const before = await EXAMPLES.items(page);
  994  |   await applyAfter(page, 400);
  995  |   // Both are pressed as drawn before either removal is applied.
  996  |   await page.evaluate(() => {
  997  |     const [a, b] = ["remove-two", "remove-one"].map((x) => document.querySelector<HTMLElement>(`[data-testid="${x}"]`)!);
  998  |     a!.click();
  999  |     b!.click();
  1000 |   });
  1001 |   const after = await idsAtRest(page);
  1002 |   await applyAfter(page, 0);
  1003 |   expect(after, "the two pressed went").toEqual(before.map(EXAMPLES.keyOf).filter((x) => x !== "two" && x !== "one"));
  1004 |   await putBack(page, EXAMPLES, "one");
  1005 |   await putBack(page, EXAMPLES, "two");
  1006 |   expect(await itemsWhen(page, EXAMPLES, before), "as before, each where it was and whole").toEqual(before);
  1007 | });
  1008 | 
  1009 | test("R8 an example (section 7: how long): the workspace left for Projects, another project opened there, and the first again: what was removed has no receipt, and stays removed", async ({ page }) => {
  1010 |   await page.setViewportSize({ width: 1440, height: 900 });
  1011 |   await start(page, { blocks: true });
  1012 |   const project = await newProject(page, "First", "astryx");
  1013 |   const { ids, records } = FIXTURE.astryx;
  1014 |   await page.evaluate((entries) => entries.forEach(([k, v]) => localStorage.setItem(k, v)), Object.entries(records).map(([kind, v]) => [`${PREFIX}project.${project}.${kind}`, JSON.stringify(v)] as const));
  1015 |   await page.reload();
  1016 |   await appSettled(page);
  1017 |   const toExamples = async () => {
  1018 |     await showInspector(page);
  1019 |     await page.getByTestId("tab-examples").click();
  1020 |     await expect(page.getByTestId("examples-list")).toBeVisible();
  1021 |   };
  1022 |   const examples = async () => {
  1023 |     const drafts = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), `${PREFIX}project.${project}.drafts`))!).data.drafts as Json[];
  1024 |     return (drafts.find((d) => d.id === ids.promoted)!.scenarios as Json[]).map((s) => s.id as string);
  1025 |   };
  1026 |   await openComposition(page, ids.promoted);
  1027 |   await toExamples();
  1028 |   await page.getByTestId("add-example").click();
  1029 |   await expect(page.getByTestId("example-new-example")).toBeVisible();
  1030 |   const receipt = await removed(page, EXAMPLES, "new-example");
  1031 |   await expect(page.locator(part(receipt, "back"))).toBeEnabled();
  1032 |   // Looked away from within the project, it stays: so what is gone below is gone because of the other project, not of leaving.
  1033 |   await page.getByTestId("nav-build").click();
  1034 |   await page.getByTestId("nav-compositions").click();
  1035 |   if (!(await page.getByTestId("version-status").isVisible())) await openComposition(page, ids.promoted);
  1036 |   await toExamples();
  1037 |   await expect(page.locator(receipt), "kept while only looked away from").toBeVisible();
  1038 |   // Projects first: the workspace is not on screen when the other project opens, so it cannot be what sees it.
  1039 |   await page.getByTestId("nav-projects").click();
  1040 |   await expect(page.getByTestId("composition-library")).toHaveCount(0);
  1041 |   await newProject(page, "Second");
  1042 |   await page.getByTestId("nav-projects").click();
  1043 |   await page.getByTestId(`project-open-${project}`).click();
  1044 |   await appSettled(page);
  1045 |   await page.getByTestId("nav-compositions").click();
  1046 |   await expect(page.getByTestId("version-status").or(page.getByTestId("composition-gallery")).first()).toBeVisible({ timeout: 30_000 });
  1047 |   if (!(await page.getByTestId("version-status").isVisible())) await openComposition(page, ids.promoted);
  1048 |   await toExamples();
> 1049 |   await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "another project was opened: no receipt").toHaveCount(0);
       |                                                                                                                       ^ Error: another project was opened: no receipt
  1050 |   expect(await examples(), "what was removed stays removed").not.toContain("new-example");
  1051 | });
  1052 | 
  1053 | test("CF-N1 a data field (CONFIRMATION-FOUNDATION.md, CF-N1): added or removed, it says the checks need to run again until they run, and then no longer", async ({ page }) => {
  1054 |   test.setTimeout(120_000);
  1055 |   await EXAMPLES.ready(page, "1440x900");
  1056 |   const [status, said] = [page.getByTestId("version-status"), page.getByTestId("data-fields-said")];
  1057 |   const checked = async () => {
  1058 |     await page.getByTestId("draft-run-checks").click();
  1059 |     await expect(status).toHaveAttribute("data-checks", /^(pass|fail)$/);
  1060 |     return status.getAttribute("data-checks");
  1061 |   };
  1062 |   const first = await checked();
  1063 |   await page.getByTestId("tab-design").click();
  1064 |   await page.getByTestId("add-data-field").click();
  1065 |   await page.getByTestId("new-field-name").fill("Room note");
  1066 |   await page.getByTestId("new-field-required").uncheck();
  1067 |   await page.getByTestId("new-field-add").click();
  1068 |   await expect(said).toContainText("“Room note” was added.");
  1069 |   await expect(said).toContainText("The checks need to run again.");
  1070 |   await expect(status, "an edit: not checked").toHaveAttribute("data-checks", "unchecked");
  1071 |   expect(await checked(), "the checks decide what they decided").toBe(first);
  1072 |   await expect(said, "the checks have run: it no longer says they need to").toHaveCount(0);
  1073 |   await page.getByTestId("data-field-roomNote-remove").click();
  1074 |   await page.getByTestId("data-field-roomNote-remove-confirm").click();
  1075 |   await expect(said).toContainText("“Room note” was removed");
  1076 |   await expect(said).toContainText("The checks need to run again.");
  1077 |   await expect(status).toHaveAttribute("data-checks", "unchecked");
  1078 |   expect(await checked()).toBe(first);
  1079 |   await expect(said, "nor after a removal").toHaveCount(0);
  1080 | });
  1081 | 
```