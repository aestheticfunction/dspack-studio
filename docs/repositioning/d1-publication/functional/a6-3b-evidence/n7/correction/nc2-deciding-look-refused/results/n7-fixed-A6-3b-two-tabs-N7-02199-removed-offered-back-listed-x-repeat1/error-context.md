# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: n7-fixed.spec.ts >> A6.3b: two tabs >> N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed
- Location: ../../../tmp/claude-0/s/011906504873/scratchpad/pw/n7-fixed.spec.ts:355:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByTestId('restore-row-did-not-finish')
Expected: "babb46b1-5eab-45d6-ad8a-2b02f59f37e5"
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
  288 |     await page.getByTestId("new-project-name").fill("Made meanwhile");
  289 |     await page.getByTestId("new-source-shadcn").click();
  290 |     await page.getByTestId("new-project-create").click();
  291 |     await expect(page.getByTestId("build-frame")).toBeVisible();
  292 |     await toProjects(page);
  293 |     await page.getByTestId(`project-menu-${pilot.id}`).click();
  294 |     await page.getByTestId(`project-rename-${pilot.id}`).click();
  295 |     await page.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
  296 |     await page.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
  297 |     await page.getByTestId(`project-menu-${pilot.id}`).click();
  298 |     await page.getByTestId(`project-duplicate-${pilot.id}`).click();
  299 |     await page.getByTestId(`project-menu-${removeId}`).click();
  300 |     await page.getByTestId(`project-delete-${removeId}`).click();
  301 |     await page.getByTestId(`project-delete-confirm-${removeId}`).click();
  302 |     await expect(page.getByTestId(`project-${removeId}`)).toHaveCount(0);
  303 | 
  304 |     await release(b);
  305 |     await closeArrived(b);
  306 |     const list = JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; name: string }>;
  307 |     const names = list.map((p) => p.name);
  308 |     expect(names).toContain("Made meanwhile");
  309 |     expect(names).toContain("Pilot copy, renamed");
  310 |     expect(names.filter((n) => n.startsWith("Pilot copy, renamed")).length).toBe(2);
  311 |     expect(names).not.toContain("To remove");
  312 |     expect(list.find((p) => p.id === id)?.name).toBe(NAME);
  313 |     expect(await keysOf(page, id)).toEqual(contentOf(id));
  314 |     const after = await local(page);
  315 |     for (const [k, v] of Object.entries(pilotContent)) expect(after[k], k).toBe(v);
  316 |   });
  317 | 
  318 |   test("N6: a live restore in another tab is never cleaned; an old journal whose lock is held is left alone, and cleaned once it is free", async ({ page, context }) => {
  319 |     test.setTimeout(240_000);
  320 |     const pilot = await seededCopy(page, NAME);
  321 |     const b = await second(context);
  322 |     await holdBeforeStaged(b);
  323 |     const before = await storedKeys(page);
  324 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  325 |     await held(b);
  326 |     const live = await newJournal(page, before);
  327 |     const staged = await keysOf(page, live);
  328 |     // Projects shown again in this tab looks for restores that did not finish: the live one is not one.
  329 |     await reshow(page);
  330 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  331 |     expect(await keysOf(page, live)).toEqual(staged);
  332 |     await release(b);
  333 |     await closeArrived(b);
  334 |     expect(await listedIds(page)).toContain(live);
  335 | 
  336 |     // A journal dated years ago, "staging", with its lock held by the other tab.
  337 |     const old = "5e1d3c2a-0000-4000-8000-0000000a6b36";
  338 |     await page.evaluate(
  339 |       ([i, k]) => {
  340 |         localStorage.setItem(`composer.project.vocab.${i}`, JSON.stringify({ contract: {}, profile: {}, previewRegistry: "shadcn" }));
  341 |         localStorage.setItem(k!, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: i, name: "Years ago", description: "", startedAt: "2019-03-01T09:00:00.000Z", stage: "staging", keys: [] } }));
  342 |       },
  343 |       [old, `${WORKSPACE}project.${old}.restoring`] as const,
  344 |     );
  345 |     await hold(b, `composer.experimental.restore.${old}`);
  346 |     await reshow(page);
  347 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  348 |     expect(await keysOf(page, old)).toEqual([`composer.project.vocab.${old}`, `${WORKSPACE}project.${old}.restoring`].sort());
  349 |     // Negative control: the lock is what kept it. Freed, the next look removes what never reached "staged".
  350 |     await free(b);
  351 |     await reshow(page);
  352 |     await expect.poll(() => keysOf(page, old)).toEqual([]);
  353 |   });
  354 | 
  355 |   test("N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed", async ({ page, context }) => {
  356 |     test.setTimeout(300_000);
  357 |     await injectStart(page, context);
  358 |     const pilot = await seededCopy(page, NAME);
  359 | 
  360 |     // Before staging finished: the tab closes. What it copied is removed when Projects is next shown.
  361 |     let b = await second(context);
  362 |     await holdBeforeStaged(b);
  363 |     let before = await storedKeys(page);
  364 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  365 |     await held(b);
  366 |     const early = await newJournal(page, before);
  367 |     await b.close();
  368 |     await reshowOnceIdle(page, early);
  369 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  370 |     await expect.poll(() => keysOf(page, early)).toEqual([]);
  371 |     expect(await listedIds(page)).not.toContain(early);
  372 | 
  373 |     // After staging: the restore waits for the project list, and its tab reloads. Preserved and offered back.
  374 |     b = await second(context);
  375 |     await hold(page, PROJECTS_KEY);
  376 |     before = await storedKeys(page);
  377 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  378 |     const staged = await newJournal(page, before);
  379 |     await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
  380 |     await beforeBReload(b);
  381 |     await b.reload();
  382 |     await expect(b.getByTestId("build-frame")).toBeVisible();
  383 |     await free(page);
  384 |     await beforePageShowing(b, page, staged);
  385 |     await reshowOnceIdle(page, staged);
  386 |     await afterPageShowing(page);
  387 |     const row = page.getByTestId("restore-row-did-not-finish");
> 388 |     await expect(row).toHaveAttribute("data-id", staged);
      |                       ^ Error: expect(locator).toHaveAttribute(expected) failed
  389 |     await recordLooks(page, staged);
  390 |     await expect(row).toContainText("A restore of “Pilot copy” did not finish.");
  391 |     await expect(page.getByTestId(`restore-finish-${staged}`)).toBeVisible();
  392 |     expect(await listedIds(page)).not.toContain(staged);
  393 |     expect((await keysOf(page, staged)).filter((k) => !k.endsWith(".restoring"))).toEqual(contentOf(staged));
  394 |     await page.getByTestId(`restore-finish-${staged}`).click();
  395 |     await closeArrived(page);
  396 |     expect(await listedIds(page)).toContain(staged);
  397 | 
  398 |     // After the commit: the tab closes as soon as the project is in the list. Listed, with all of it.
  399 |     await toProjects(page);
  400 |     await toProjects(b);
  401 |     const was = await listedIds(page);
  402 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  403 |     let late = "";
  404 |     await expect
  405 |       .poll(async () => {
  406 |         late = (await listedIds(page)).find((i) => !was.includes(i)) ?? "";
  407 |         return late;
  408 |       }, { timeout: 30_000, intervals: [5] })
  409 |       .not.toBe("");
  410 |     const journalLeft = (await journalOf(page, late)) !== null;
  411 |     await b.close();
  412 |     test.info().annotations.push({ type: "N7, after the commit", description: journalLeft ? "the tab closed with the journal still present" : "the tab closed after it removed the journal" });
  413 |     await reshowOnceIdle(page, late);
  414 |     await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  415 |     await expect.poll(() => keysOf(page, late)).toEqual(contentOf(late));
  416 |   });
  417 | 
  418 |   test("N13: storage cleared by another tab: before the commit, not restored; after it, listed with no content", async ({ page, context }) => {
  419 |     test.setTimeout(240_000);
  420 |     const pilot = await seededCopy(page, NAME);
  421 |     const b = await second(context);
  422 | 
  423 |     // Before the commit: cleared while the restore is held with every key staged.
  424 |     await holdBeforeStaged(b);
  425 |     let before = await storedKeys(page);
  426 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  427 |     await held(b);
  428 |     const early = await newJournal(page, before);
  429 |     await page.evaluate(() => localStorage.clear());
  430 |     await release(b);
  431 |     await expect(b.getByTestId("import-error")).toHaveText("“Pilot copy” was not restored: this browser’s storage for Composer changed while it was being copied. Nothing was added to your projects.");
  432 |     await expect(b.locator(".ph__next")).toHaveText("Restore the file again.");
  433 |     expect(await keysOf(page, early)).toEqual([]);
  434 |     expect(await listedIds(page)).not.toContain(early);
  435 | 
  436 |     // After it: cleared while the restore waits for the project list, staged and read back.
  437 |     await reshow(b);
  438 |     await hold(page, PROJECTS_KEY);
  439 |     before = await storedKeys(page);
  440 |     await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  441 |     const late = await newJournal(page, before);
  442 |     await expect.poll(async () => (await journalOf(page, late))?.stage, { timeout: 30_000 }).toBe("staged");
  443 |     await page.evaluate(() => localStorage.clear());
  444 |     await free(page);
  445 |     const status = b.getByTestId("restore-status");
  446 |     await expect(status.or(b.getByTestId("import-error")).first()).toContainText("“Pilot copy” was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.");
  447 |     const row = b.getByTestId("restore-row-content-missing");
  448 |     await expect(row).toHaveAttribute("data-id", late);
  449 |     await expect(b.getByTestId(`restore-unlist-${late}`)).toBeVisible();
  450 |     await expect(b.getByTestId("what-arrived")).toHaveCount(0);
  451 |     expect(await listedIds(page)).toEqual([late]);
  452 |   });
  453 | 
  454 |   test("D8: another tab changes the project while Save a copy is open: nothing downloads, the dialog says so, and the next press saves it as it is now", async ({ page, context }) => {
  455 |     test.setTimeout(180_000);
  456 |     const pilot = await seededCopy(page, NAME);
  457 |     const b = await second(context);
  458 |     const dialog = await openSave(page, { card: pilot.id });
  459 |     await expect(dialog.getByTestId("save-ready")).toBeVisible();
  460 |     // The other tab renames it.
  461 |     await b.getByTestId(`project-menu-${pilot.id}`).click();
  462 |     await b.getByTestId(`project-rename-${pilot.id}`).click();
  463 |     await b.getByTestId(`project-rename-input-${pilot.id}`).fill("Pilot copy, renamed");
  464 |     await b.getByTestId(`project-rename-input-${pilot.id}`).press("Enter");
  465 |     let downloads = 0;
  466 |     page.on("download", () => downloads++);
  467 |     await page.getByTestId("save-confirm").click();
  468 |     await expect(dialog.getByTestId("save-changed")).toHaveText("This project changed in another tab. This is the copy as it is now.");
  469 |     await expect(dialog.getByTestId("save-ready")).toBeVisible();
  470 |     await page.waitForTimeout(1_500);
  471 |     expect(downloads).toBe(0);
  472 |     await expect(dialog).toBeVisible();
  473 |     const { text, name } = await download(page);
  474 |     expect(name).toBe("pilot-copy-renamed.composerproject.json");
  475 |     expect((JSON.parse(text) as { name: string }).name).toBe("Pilot copy, renamed");
  476 |     // From a card, Projects says it in its own status line.
  477 |     await expect(page.getByTestId("restore-status")).toHaveText("Saved a copy of “Pilot copy, renamed”.");
  478 |   });
  479 | });
  480 | 
```