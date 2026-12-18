# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: n7-orig.spec.ts >> A6.3b: two tabs >> N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed
- Location: ../../../tmp/claude-0/s/011906504873/scratchpad/pw/n7-orig.spec.ts:329:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByTestId('restore-row-did-not-finish')
Expected: "6cb3bf6d-543c-4261-985e-0939a16ac7e7"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('restore-row-did-not-finish')

```

```yaml
- alert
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
```

# Test source

```ts
  261 |     await page.getByTestId("new-project-open").click();
  262 |     await page.getByTestId("new-project-name").fill("Made meanwhile");
  263 |     await page.getByTestId("new-source-shadcn").click();
  264 |     await page.getByTestId("new-project-create").click();
  265 |     await expect(page.getByTestId("build-frame")).toBeVisible();
  266 |     await toProjects(page);
  267 |     await page.getByTestId(`project-menu-${pilot.id}`).click();
  268 |     await page.getByTestId(`project-rename-${pilot.id}`).click();
  269 |     await page.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
  270 |     await page.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
  271 |     await page.getByTestId(`project-menu-${pilot.id}`).click();
  272 |     await page.getByTestId(`project-duplicate-${pilot.id}`).click();
  273 |     await page.getByTestId(`project-menu-${removeId}`).click();
  274 |     await page.getByTestId(`project-delete-${removeId}`).click();
  275 |     await page.getByTestId(`project-delete-confirm-${removeId}`).click();
  276 |     await expect(page.getByTestId(`project-${removeId}`)).toHaveCount(0);
  277 | 
  278 |     await release(b);
  279 |     await closeArrived(b);
  280 |     const list = JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; name: string }>;
  281 |     const names = list.map((p) => p.name);
  282 |     expect(names).toContain("Made meanwhile");
  283 |     expect(names).toContain("Pilot copy, renamed");
  284 |     expect(names.filter((n) => n.startsWith("Pilot copy, renamed")).length).toBe(2);
  285 |     expect(names).not.toContain("To remove");
  286 |     expect(list.find((p) => p.id === id)?.name).toBe(NAME);
  287 |     expect(await keysOf(page, id)).toEqual(contentOf(id));
  288 |     const after = await local(page);
  289 |     for (const [k, v] of Object.entries(pilotContent)) expect(after[k], k).toBe(v);
  290 |   });
  291 | 
  292 |   test("N6: a live restore in another tab is never cleaned; an old journal whose lock is held is left alone, and cleaned once it is free", async ({ page, context }) => {
  293 |     test.setTimeout(240_000);
  294 |     const pilot = await seededCopy(page, NAME);
  295 |     const b = await second(context);
  296 |     await holdBeforeStaged(b);
  297 |     const before = await storedKeys(page);
  298 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  299 |     await held(b);
  300 |     const live = await newJournal(page, before);
  301 |     const staged = await keysOf(page, live);
  302 |     // Projects shown again in this tab looks for restores that did not finish: the live one is not one.
  303 |     await reshow(page);
  304 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  305 |     expect(await keysOf(page, live)).toEqual(staged);
  306 |     await release(b);
  307 |     await closeArrived(b);
  308 |     expect(await listedIds(page)).toContain(live);
  309 | 
  310 |     // A journal dated years ago, "staging", with its lock held by the other tab.
  311 |     const old = "5e1d3c2a-0000-4000-8000-0000000a6b36";
  312 |     await page.evaluate(
  313 |       ([i, k]) => {
  314 |         localStorage.setItem(`composer.project.vocab.${i}`, JSON.stringify({ contract: {}, profile: {}, previewRegistry: "shadcn" }));
  315 |         localStorage.setItem(k!, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: i, name: "Years ago", description: "", startedAt: "2019-03-01T09:00:00.000Z", stage: "staging", keys: [] } }));
  316 |       },
  317 |       [old, `${WORKSPACE}project.${old}.restoring`] as const,
  318 |     );
  319 |     await hold(b, `composer.experimental.restore.${old}`);
  320 |     await reshow(page);
  321 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  322 |     expect(await keysOf(page, old)).toEqual([`composer.project.vocab.${old}`, `${WORKSPACE}project.${old}.restoring`].sort());
  323 |     // Negative control: the lock is what kept it. Freed, the next look removes what never reached "staged".
  324 |     await free(b);
  325 |     await reshow(page);
  326 |     await expect.poll(() => keysOf(page, old)).toEqual([]);
  327 |   });
  328 | 
  329 |   test("N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed", async ({ page, context }) => {
  330 |     test.setTimeout(300_000);
  331 |     await injectStart(page, context);
  332 |     const pilot = await seededCopy(page, NAME);
  333 | 
  334 |     // Before staging finished: the tab closes. What it copied is removed when Projects is next shown.
  335 |     let b = await second(context);
  336 |     await holdBeforeStaged(b);
  337 |     let before = await storedKeys(page);
  338 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  339 |     await held(b);
  340 |     const early = await newJournal(page, before);
  341 |     await b.close();
  342 |     await reshow(page);
  343 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  344 |     await expect.poll(() => keysOf(page, early)).toEqual([]);
  345 |     expect(await listedIds(page)).not.toContain(early);
  346 | 
  347 |     // After staging: the restore waits for the project list, and its tab reloads. Preserved and offered back.
  348 |     b = await second(context);
  349 |     await hold(page, PROJECTS_KEY);
  350 |     before = await storedKeys(page);
  351 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  352 |     const staged = await newJournal(page, before);
  353 |     await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
  354 |     await beforeBReload(b);
  355 |     await b.reload();
  356 |     await free(page);
  357 |     await beforePageShowing(b, page, staged);
  358 |     await reshow(page);
  359 |     await afterPageShowing(page);
  360 |     const row = page.getByTestId("restore-row-did-not-finish");
> 361 |     await expect(row).toHaveAttribute("data-id", staged);
      |                       ^ Error: expect(locator).toHaveAttribute(expected) failed
  362 |     await recordLooks(page, staged);
  363 |     await expect(row).toContainText("A restore of “Pilot copy” did not finish.");
  364 |     await expect(page.getByTestId(`restore-finish-${staged}`)).toBeVisible();
  365 |     expect(await listedIds(page)).not.toContain(staged);
  366 |     expect((await keysOf(page, staged)).filter((k) => !k.endsWith(".restoring"))).toEqual(contentOf(staged));
  367 |     await page.getByTestId(`restore-finish-${staged}`).click();
  368 |     await closeArrived(page);
  369 |     expect(await listedIds(page)).toContain(staged);
  370 | 
  371 |     // After the commit: the tab closes as soon as the project is in the list. Listed, with all of it.
  372 |     await toProjects(page);
  373 |     await toProjects(b);
  374 |     const was = await listedIds(page);
  375 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  376 |     let late = "";
  377 |     await expect
  378 |       .poll(async () => {
  379 |         late = (await listedIds(page)).find((i) => !was.includes(i)) ?? "";
  380 |         return late;
  381 |       }, { timeout: 30_000, intervals: [5] })
  382 |       .not.toBe("");
  383 |     const journalLeft = (await journalOf(page, late)) !== null;
  384 |     await b.close();
  385 |     test.info().annotations.push({ type: "N7, after the commit", description: journalLeft ? "the tab closed with the journal still present" : "the tab closed after it removed the journal" });
  386 |     await reshow(page);
  387 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  388 |     await expect.poll(() => keysOf(page, late)).toEqual(contentOf(late));
  389 |   });
  390 | 
  391 |   test("N13: storage cleared by another tab: before the commit, not restored; after it, listed with no content", async ({ page, context }) => {
  392 |     test.setTimeout(240_000);
  393 |     const pilot = await seededCopy(page, NAME);
  394 |     const b = await second(context);
  395 | 
  396 |     // Before the commit: cleared while the restore is held with every key staged.
  397 |     await holdBeforeStaged(b);
  398 |     let before = await storedKeys(page);
  399 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  400 |     await held(b);
  401 |     const early = await newJournal(page, before);
  402 |     await page.evaluate(() => localStorage.clear());
  403 |     await release(b);
  404 |     await expect(b.getByTestId("import-error")).toHaveText("“Pilot copy” was not restored: this browser’s storage for Composer changed while it was being copied. Nothing was added to your projects.");
  405 |     await expect(b.locator(".ph__next")).toHaveText("Restore the file again.");
  406 |     expect(await keysOf(page, early)).toEqual([]);
  407 |     expect(await listedIds(page)).not.toContain(early);
  408 | 
  409 |     // After it: cleared while the restore waits for the project list, staged and read back.
  410 |     await reshow(b);
  411 |     await hold(page, PROJECTS_KEY);
  412 |     before = await storedKeys(page);
  413 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  414 |     const late = await newJournal(page, before);
  415 |     await expect.poll(async () => (await journalOf(page, late))?.stage, { timeout: 30_000 }).toBe("staged");
  416 |     await page.evaluate(() => localStorage.clear());
  417 |     await free(page);
  418 |     const status = b.getByTestId("restore-status");
  419 |     await expect(status.or(b.getByTestId("import-error")).first()).toContainText("“Pilot copy” was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.");
  420 |     const row = b.getByTestId("restore-row-content-missing");
  421 |     await expect(row).toHaveAttribute("data-id", late);
  422 |     await expect(b.getByTestId(`restore-unlist-${late}`)).toBeVisible();
  423 |     await expect(b.getByTestId("what-arrived")).toHaveCount(0);
  424 |     expect(await listedIds(page)).toEqual([late]);
  425 |   });
  426 | 
  427 |   test("D8: another tab changes the project while Save a copy is open: nothing downloads, the dialog says so, and the next press saves it as it is now", async ({ page, context }) => {
  428 |     test.setTimeout(180_000);
  429 |     const pilot = await seededCopy(page, NAME);
  430 |     const b = await second(context);
  431 |     const dialog = await openSave(page, { card: pilot.id });
  432 |     await expect(dialog.getByTestId("save-ready")).toBeVisible();
  433 |     // The other tab renames it.
  434 |     await b.getByTestId(`project-menu-${pilot.id}`).click();
  435 |     await b.getByTestId(`project-rename-${pilot.id}`).click();
  436 |     await b.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
  437 |     await b.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
  438 |     let downloads = 0;
  439 |     page.on("download", () => downloads++);
  440 |     await page.getByTestId("save-confirm").click();
  441 |     await expect(dialog.getByTestId("save-changed")).toHaveText("This project changed in another tab. This is the copy as it is now.");
  442 |     await expect(dialog.getByTestId("save-ready")).toBeVisible();
  443 |     await page.waitForTimeout(1_500);
  444 |     expect(downloads).toBe(0);
  445 |     await expect(dialog).toBeVisible();
  446 |     const { text, name } = await download(page);
  447 |     expect(name).toBe("pilot-copy-renamed.composerproject.json");
  448 |     expect((JSON.parse(text) as { name: string }).name).toBe("Pilot copy, renamed");
  449 |     // From a card, Projects says it in its own status line.
  450 |     await expect(page.getByTestId("restore-status")).toHaveText("Saved a copy of “Pilot copy, renamed”.");
  451 |   });
  452 | });
  453 | 
```