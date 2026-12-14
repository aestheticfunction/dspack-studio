<!-- A5 INDEPENDENT REVIEW: Playwright's error context for the J6 (A2UI 1.0) failure in results/runs/experimental-suite.txt, copied unchanged below. -->

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-a5-agents.spec.ts >> A5: an own project's Agents and its governed simulation >> J6: desktop, tablet and phone, light and dark; by keyboard alone; focus goes where it should; no axe finding
- Location: e2e/composer-a5-agents.spec.ts:673:3

# Error details

```
Error: expect(locator).toBeFocused() failed

Locator:  getByTestId('agents-try-sign-up-1')
Expected: focused
Received: inactive
Timeout:  5000ms

Call log:
  - Expect "toBeFocused" with timeout 5000ms
  - waiting for getByTestId('agents-try-sign-up-1')
    13 × locator resolved to <button class="cl-tool cl-tool--primary" data-testid="agents-try-sign-up-1" aria-label="Try Sign up v1 as an agent would">Try it as an agent would</button>
       - unexpected value "inactive"

```

```yaml
- button "Try Sign up v1 as an agent would": Try it as an agent would
```

# Test source

```ts
  584 |     await expect(page.getByTestId("agents-view")).not.toContainText("Sign up");
  585 |     expect(Object.keys(await records(page, id)).length).toBeGreaterThan(0);
  586 |   });
  587 | 
  588 |   /* --------------------------------------------- J5: the Sample, as it was --------------------------------------------- */
  589 | 
  590 |   test("J5: the Sample's Agents is as it was: its segments, Resolve as a local agent and Test in Playground; nothing of a project's", async ({ page }) => {
  591 |     await page.setViewportSize({ width: 1440, height: 900 });
  592 |     await start(page);
  593 |     await openSample(page);
  594 |     await page.getByTestId("seg-agents").click();
  595 |     await expect(page.getByTestId("agents-view")).toBeVisible();
  596 |     await expect(page.getByRole("heading", { level: 1, name: "Agents on this device" })).toBeVisible();
  597 |     for (const id of ["agents-back", "agent-simulation"]) await expect(page.getByTestId(id)).toHaveCount(0);
  598 |     await expect(page.locator('[data-testid^="agents-try-"]')).toHaveCount(0);
  599 |     const more = page.locator('[data-testid^="agents-more-"]').first();
  600 |     await more.click();
  601 |     await expect(page.getByRole("menuitem", { name: "Resolve as a local agent" })).toBeVisible();
  602 |     await expect(page.getByRole("menuitem", { name: "Test in Playground" })).toBeVisible();
  603 |   });
  604 | 
  605 |   /* ------------------------- J7: several usable compositions, and a private value ------------------------- */
  606 | 
  607 |   test("J7: two usable compositions, the designer chooses between them; a private field is described as private and its value is never said", async ({ page }) => {
  608 |     test.setTimeout(300_000);
  609 |     await page.setViewportSize({ width: 1440, height: 900 });
  610 |     await start(page);
  611 |     const id = await newProject(page, "A5 several", "astryx");
  612 |     await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
  613 |     // The sign-up screen, converted with its email made private (masked on screen), checked and approved.
  614 |     await openScreen(page, "ex.kept-signup");
  615 |     await convert(page);
  616 |     const signup = await compositionId(page, id);
  617 |     await page.getByTestId("inspect-input-emailInput").click();
  618 |     await expect(page.getByTestId("element-inspector")).toBeVisible();
  619 |     await page.getByTestId("input-sensitive").check();
  620 |     await back(page);
  621 |     await page.getByTestId("select-mode").click();
  622 |     const box = (await canvas(page).getByRole("button", { name: "Create account", exact: true }).first().boundingBox())!;
  623 |     await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  624 |     await expect(page.getByTestId("element-inspector")).toBeVisible();
  625 |     await page.getByTestId("carries-nameInput").check();
  626 |     await page.getByTestId("carries-emailInput").check();
  627 |     await back(page);
  628 |     await page.getByTestId("select-mode").click();
  629 |     await runChecks(page, "pass");
  630 |     await approve(page);
  631 |     // The open-slots screen, converted and approved as kept.
  632 |     await page.getByTestId("nav-build").click();
  633 |     await openScreen(page, "ex.kept-slots");
  634 |     await convert(page);
  635 |     await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  636 |     await approve(page);
  637 |     const slots = await compositionId(page, id);
  638 |     expect(slots).not.toBe(signup);
  639 | 
  640 |     await openAgents(page);
  641 |     await expect(page.getByTestId("agents-could")).toContainText("Could use now · 2");
  642 |     await expect(page.getByTestId(`discovery-eligible-${signup}-1`)).toBeVisible();
  643 |     await expect(page.getByTestId(`discovery-eligible-${slots}-1`)).toBeVisible();
  644 |     await tryIt(page, signup, 1);
  645 |     // The private field: described as private, and nothing of its example or typed value is said.
  646 |     await expect(page.getByTestId("sim-description")).toContainText("private: its value is never shown or kept");
  647 |     await expect(surface(page)).toBeVisible();
  648 |     const requests = watchRequests(page);
  649 |     await surface(page).getByRole("textbox").first().fill("Ada Lovelace");
  650 |     await surface(page).getByRole("textbox").nth(1).fill("ada.private@example.com");
  651 |     await surface(page).getByRole("button", { name: "Create account" }).click();
  652 |     const note = page.getByTestId("sim-action-note");
  653 |     await expect(note).toContainText("(private, not shown)");
  654 |     await expect(note).toContainText("Nothing was sent");
  655 |     await page.getByTestId("sim-technical").locator("summary").click();
  656 |     await expect(page.getByTestId("sim-action-raw")).toContainText("[sensitive]");
  657 |     for (const where of [note, page.getByTestId("sim-said"), page.getByTestId("sim-technical")]) await expect(where).not.toContainText("ada.private@example.com");
  658 |     await shot(page, "j7-01-private-value-not-said", step(page, "show"));
  659 |     requests.stop();
  660 |     expect(requests.outside()).toEqual([]);
  661 |     // Choosing the other: its own description and its own surface, by the designer's choice alone.
  662 |     await expect(page.getByTestId(`sim-choice-${signup}-1`)).toBeChecked();
  663 |     await page.getByTestId(`sim-choice-${slots}-1`).check();
  664 |     await expect(page.getByTestId("sim-step-find")).toContainText("Open slots");
  665 |     await expect(surface(page)).toContainText("Tuesday 10:00");
  666 |     await expect(page.getByTestId("sim-action-note")).toHaveCount(0);
  667 |     await shot(page, "j7-02-chosen-the-other", step(page, "choose"));
  668 |     await shot(page, "j7-03-the-other-drawn", step(page, "show"));
  669 |   });
  670 | 
  671 |   /* ---------------------------------------- J6: layout, keyboard and access ---------------------------------------- */
  672 | 
  673 |   test("J6: desktop, tablet and phone, light and dark; by keyboard alone; focus goes where it should; no axe finding", async ({ page }) => {
  674 |     test.setTimeout(300_000);
  675 |     await page.setViewportSize({ width: 1440, height: 900 });
  676 |     const { c } = await approvedSignup(page, "A5 layout");
  677 |     await openAgents(page);
  678 |     // By keyboard: Try it, then back, then focus where it was.
  679 |     await page.getByTestId(`agents-try-${c}-1`).focus();
  680 |     await page.keyboard.press("Enter");
  681 |     await expect(page.getByRole("heading", { level: 1, name: "Try it as an agent would" })).toBeFocused();
  682 |     await page.getByTestId("simulation-back").focus();
  683 |     await page.keyboard.press("Enter");
> 684 |     await expect(page.getByTestId(`agents-try-${c}-1`)).toBeFocused();
      |                                                         ^ Error: expect(locator).toBeFocused() failed
  685 |     for (const scheme of ["dark", "light"] as const) {
  686 |       // Composer's appearance is its own setting (the system's colour scheme alone leaves it dark), as V6d's spec does.
  687 |       await page.setViewportSize({ width: 1440, height: 900 });
  688 |       await page.getByTestId("nav-settings").click();
  689 |       await page.getByTestId(`theme-neutral-${scheme}`).click();
  690 |       await expect(page.getByTestId(`theme-neutral-${scheme}`)).toHaveAttribute("aria-pressed", "true");
  691 |       await page.getByTestId("nav-compositions").click();
  692 |       await openAgents(page);
  693 |       expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain(scheme);
  694 |       for (const [w, h] of [[1440, 900], [1024, 768], [820, 1180], [390, 844], [320, 640]] as const) {
  695 |         await page.setViewportSize({ width: w, height: h });
  696 |         await expect(page.getByTestId("agents-view")).toBeVisible();
  697 |         const wide = await page.getByTestId("agents-view").evaluate((e) => e.scrollWidth - e.clientWidth);
  698 |         expect(wide, `Agents at ${w} px, ${scheme}`).toBeLessThanOrEqual(0);
  699 |         await page.getByTestId(`agents-try-${c}-1`).click();
  700 |         await expect(surface(page)).toBeVisible();
  701 |         const simWide = await page.getByTestId("agent-simulation").evaluate((e) => e.scrollWidth - e.clientWidth);
  702 |         expect(simWide, `Simulation at ${w} px, ${scheme}`).toBeLessThanOrEqual(0);
  703 |         const r = await new AxeBuilder({ page }).include('[data-testid="agent-simulation"]').withTags(TAGS).analyze();
  704 |         expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`), `axe, simulation at ${w} px, ${scheme}`).toEqual([]);
  705 |         if (w === 390 || w === 1440) await shot(page, `j6-simulation-${w}-${scheme}`);
  706 |         await page.getByTestId("simulation-back").click();
  707 |         const a = await new AxeBuilder({ page }).include('[data-testid="agents-view"]').withTags(TAGS).analyze();
  708 |         expect(a.violations.map((v) => `${v.id}: ${v.nodes.length}`), `axe, Agents at ${w} px, ${scheme}`).toEqual([]);
  709 |       }
  710 |     }
  711 |   });
  712 | });
  713 | 
```