/**
 * C5a and C5b (docs/repositioning/d1-publication/c5/C5-RECORD.md; the contract is
 * docs/repositioning/d1-publication/v4/C5.md, as corrected for this increment). Experimental build only.
 *
 * - C5b: the presentation mode, established on the existing Select render. A shadcn/ui Select whose value no action
 *   carries is SHOWN: drawn as shadcn/ui draws it, focusable, announced as read-only, never disabled, and nothing a
 *   person does (a click, a key, a programmatic choice) changes it. Pressing it says why, where the canvas says what a
 *   button would send.
 * - C5a: catalog groups A1 and A2 drawn natively by shadcn/ui in that mode: Separator and Label (display), and
 *   Textarea, Checkbox, Switch and RadioGroup (value entry, shown in the state the design gives them).
 * - What stays: an action's preview is unchanged by anything pressed on a shown control; a thumbnail is a picture,
 *   wholly inert; the reference corpus draws the same controls at A2UI 0.9.1 and 1.0; no axe finding at 1440 and
 *   390 px.
 *
 * Agent-free and local: every request to /api is refused except the model list, which offers only the scripted
 * Build, so no model, authority or server is called.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { buildIsOpen, openCorpus, openNewProject, openSample } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({
  schema: "composer.experimental.workspace/onboarding",
  version: 1,
  data: { dismissed: true },
});

async function start(page: Page, a2uiVersion?: "1.0") {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "unavailable" }),
    }),
  );
  await page.route("**/api/models", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ models: ["scripted"] }),
    }),
  );
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  if (a2uiVersion) await page.addInitScript((v) => sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v), a2uiVersion);
  await page.goto("/");
}

async function newProject(page: Page, name: string) {
  await page.getByTestId("nav-projects").click();
  await openNewProject(page);
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New…
  await page.getByTestId("nav-compositions").click();
  await expect(lib(page)).toBeVisible();
}

const lib = (page: Page) => page.getByTestId("composition-library");
const pill = (page: Page) => page.getByTestId("check-pill");
const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]').first();
const note = (page: Page) => page.getByTestId("action-note");
const settled = (page: Page) =>
  expect(pill(page)).not.toHaveAttribute("data-state", "loading", {
    timeout: 30_000,
  });

async function openList(page: Page) {
  if ((await lib(page).getAttribute("data-library")) === "open") return;
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (await gallery.isVisible()) return;
  if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) === "open") {
    await page.keyboard.press("Escape");
    await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
  }
  const opener = page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library"));
  await opener.click();
  await expect(lib(page)).toHaveAttribute("data-library", "open");
}

async function newComposition(page: Page, name: string) {
  await openList(page);
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

async function insert(page: Page, at: string, component: string, label?: string) {
  await openList(page);
  await page.getByTestId("view-structure").click();
  await page.getByTestId(`structure-${at}`).click();
  await page.getByTestId("tt-add").click();
  await page.getByTestId("tt-pos-inside").check();
  await page.getByTestId(`tt-component-${component}`).check();
  if (label !== undefined) await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
  await expect(page.getByTestId("tt-error")).toHaveCount(0);
}

/**
 * Run the draft's checks and wait for the canvas to draw their result. The pill reads "preview" (never "loading")
 * until the result arrives, and the canvas then draws the checked version afresh, which clears any note: a press
 * made before that redraw would lose its note (an instrumented run measured about 300 ms).
 */
async function runChecks(page: Page) {
  const run = page.getByTestId("draft-run-checks");
  if (await run.count()) {
    await run.first().click();
    await expect(pill(page)).not.toHaveAttribute("data-state", "preview", { timeout: 30_000 });
  }
  await settled(page);
  await expect(pill(page)).not.toContainText("updating");
}

/** The preference form of the catalog plan (D1.3a), with every shadcn/ui control the insert list offers. */
async function preferenceForm(page: Page) {
  await newComposition(page, "Notification settings");
  await insert(page, "start@1", "shadcn-select", "How often");
  await insert(page, "start@1", "shadcn-switch", "Email me a summary");
  await insert(page, "start@1", "shadcn-checkbox", "Include weekends");
  await insert(page, "start@1", "shadcn-textarea", "Anything else");
  await insert(page, "start@1", "separator");
  await insert(page, "start@", "card-footer", "Send a test email");
  await runChecks(page);
  await expect(pill(page)).toHaveAttribute("data-state", "pass");
}

/** Every way a person, or a script acting for one, might try to change a control. None may. */
async function tryToChange(page: Page, control: Locator) {
  await control.click();
  for (const key of ["Space", "Enter", "ArrowDown", "ArrowUp", "End", "Home", "w"]) {
    await control.focus();
    await page.keyboard.press(key);
  }
}

test.describe("C5b: a value no action carries is shown, not operable", () => {
  test("the Select is drawn as shadcn/ui draws it, focusable and read-only, and nothing changes it", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Settings");
    await preferenceForm(page);

    const select = canvas(page).getByRole("combobox", { name: "How often" });
    await expect(select).toBeVisible();
    // Read-only to assistive technology, and not unavailable: never disabled.
    await expect(select).toHaveAttribute("aria-readonly", "true");
    await expect(select).toBeEnabled();
    const before = await select.inputValue();

    await tryToChange(page, select);
    await expect(select).toHaveValue(before);
    await expect(select).toBeFocused();
    // A script choosing for the person, as assistive technology may: the shown value holds.
    await select.selectOption("Weekly");
    await expect(select).toHaveValue(before);

    // Pressing it says why nothing changed, where the canvas says what a button would send.
    await select.click();
    await expect(note(page)).toContainText("Shown as designed");
    await expect(note(page)).toContainText("How often");
    await expect(note(page)).toContainText("not sent");

    // What an action would send is unchanged by anything pressed above: the footer's button sends nothing.
    await canvas(page).getByRole("button", { name: "Send a test email" }).click();
    await expect(note(page)).toContainText("Preview only");
    await expect(note(page)).not.toContainText("Weekly");
  });
});

test.describe("C5a: groups A1 and A2 drawn by shadcn/ui, in the shown mode", () => {
  test("the preference form has no wireframe: Switch, Checkbox, Long text field and Separator are native, fixed and never disabled", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave");

    // The insert list says how each is drawn, from the canvas's own registry, and still says the value is not sent.
    await newComposition(page, "Leave request");
    await openList(page);
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-start@1").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-inside").check();
    for (const component of ["shadcn-switch", "shadcn-checkbox", "shadcn-textarea", "separator", "shadcn-select"]) {
      await expect(page.getByTestId(`tt-drawn-${component}`)).toHaveAttribute("data-native", "true");
      await expect(page.getByTestId(`tt-drawn-${component}`)).toHaveText("Drawn by shadcn/ui");
    }
    for (const component of ["shadcn-switch", "shadcn-checkbox", "shadcn-textarea", "shadcn-select"])
      await expect(page.getByTestId(`tt-component-${component}`).locator("xpath=..")).toContainText("not sent");
    await page.keyboard.press("Escape");

    await insert(page, "start@1", "shadcn-textarea", "Reason for leave");
    await insert(page, "start@1", "shadcn-checkbox", "I have told my team");
    await insert(page, "start@1", "shadcn-switch", "Half day");
    await insert(page, "start@1", "separator");
    await runChecks(page);
    await expect(canvas(page).locator("[data-wireframe]")).toHaveCount(0);

    // Switch: off, as designed; read-only; pressing or Space does not turn it on.
    const halfDay = canvas(page).getByRole("switch", { name: "Half day" });
    await expect(halfDay).toHaveAttribute("aria-checked", "false");
    await expect(halfDay).toHaveAttribute("aria-readonly", "true");
    await expect(halfDay).toBeEnabled();
    await tryToChange(page, halfDay);
    await expect(halfDay).toHaveAttribute("aria-checked", "false");
    await expect(halfDay).toBeFocused();
    await expect(note(page)).toContainText("Half day");
    await expect(note(page)).toContainText("not sent");

    // Checkbox: unticked (the catalog carries no ticked state); read-only.
    const told = canvas(page).getByRole("checkbox", {
      name: "I have told my team",
    });
    await expect(told).toHaveAttribute("aria-checked", "false");
    await expect(told).toHaveAttribute("aria-readonly", "true");
    await expect(told).toBeEnabled();
    await tryToChange(page, told);
    await expect(told).toHaveAttribute("aria-checked", "false");
    await expect(note(page)).toContainText("I have told my team");

    // Long text field: a read-only text box, never disabled; typing changes nothing.
    const reason = canvas(page).getByRole("textbox", {
      name: "Reason for leave",
    });
    await expect(reason).toBeVisible();
    await expect(reason).toBeEnabled();
    await expect(reason).not.toBeEditable();
    await reason.click();
    await page.keyboard.type("Family visit");
    await expect(reason).toHaveValue("");
    await expect(note(page)).toContainText("Reason for leave");

    // Separator: shadcn/ui's rule; decorative, so assistive technology skips it.
    const rule = canvas(page).locator('[data-slot="separator"]');
    await expect(rule).toHaveCount(1);
    await expect(rule).toHaveAttribute("role", "none");
    await expect(rule).toHaveAttribute("data-orientation", "horizontal");
    expect((await rule.boundingBox())!.height).toBeLessThanOrEqual(1.5);
  });

  for (const version of ["0.9.1", "1.0"] as const) {
    test(`the design system's own examples draw the radio group, switches, separator, checkbox and long text natively, at A2UI ${version}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page, version === "1.0" ? "1.0" : undefined);
      await openSample(page);
      await settled(page);
      await openCorpus(page);
      await expect(page.getByTestId("corpus")).toHaveAttribute("data-version", version);
      await page.getByTestId("corpus-reference").selectOption("shadcn");
      const corpus = page.getByTestId("corpus-canvas");

      await page.getByTestId("corpus-surface").selectOption("ex.notification-preferences");
      for (const name of ["Switch", "Separator", "RadioGroup", "Label"]) await expect(corpus.locator(`[data-wireframe="${name}"]`)).toHaveCount(0);
      const switches = corpus.getByRole("switch");
      await expect(switches).toHaveCount(3);
      // The example turns the first two on and leaves the third off: drawn in that state.
      expect(await switches.evaluateAll((els) => els.map((e) => e.getAttribute("aria-checked")))).toEqual(["true", "true", "false"]);
      const digest = corpus.getByRole("radiogroup");
      await expect(digest).toHaveAttribute("aria-readonly", "true");
      await expect(digest.getByRole("radio")).toHaveCount(3);
      await expect(digest.getByRole("radio", { name: "Monday morning" })).toBeVisible();
      // Arrow keys move focus within the group (canvas-local) and never change what is chosen.
      const chosen = await digest.getByRole("radio").evaluateAll((els) => els.map((e) => e.getAttribute("aria-checked")));
      await digest.getByRole("radio").first().focus();
      await page.keyboard.press("ArrowDown");
      await expect(digest.getByRole("radio").nth(1)).toBeFocused();
      expect(await digest.getByRole("radio").evaluateAll((els) => els.map((e) => e.getAttribute("aria-checked")))).toEqual(chosen);
      await expect(corpus.locator('[data-slot="separator"]')).toHaveCount(1);

      await page.getByTestId("corpus-surface").selectOption("ex.expense-report-form");
      for (const name of ["Textarea", "Checkbox", "RadioGroup"]) await expect(corpus.locator(`[data-wireframe="${name}"]`)).toHaveCount(0);
      await expect(corpus.getByRole("textbox", { name: "Business purpose" })).not.toBeEditable();
      await expect(corpus.getByRole("textbox", { name: "Business purpose" })).toHaveAttribute("placeholder", "Who the expense was for and why it was necessary");
      await expect(corpus.getByRole("checkbox", { name: "Billable to a client" })).toHaveAttribute("aria-checked", "false");
      const method = corpus.getByRole("radiogroup", {
        name: "Reimbursement method",
      });
      await expect(method.getByRole("radio")).toHaveCount(2);
    });
  }
});

test.describe("C5: what does not change", () => {
  // The D1.3a review's condition 6 (wireframes legible on the shadcn/ui canvas) moves here: its form is native now
  // (e2e/composer-d13a.spec.ts), and the wireframes that remain, catalog groups B and later, are checked beside native
  // controls in the design system's own example, under a dark and a light workspace alike.
  test("a wireframe that remains is legible beside native controls, under a dark and a light workspace alike", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const corpusOf = async () => {
      await openSample(page);
      await settled(page);
      await openCorpus(page);
      await page.getByTestId("corpus-reference").selectOption("shadcn");
      await page.getByTestId("corpus-surface").selectOption("ex.import-run-status");
      const corpus = page.getByTestId("corpus-canvas");
      // A Progress bar (group B) is still a wireframe; its separator is shadcn/ui's own (A1).
      await expect(corpus.locator('[data-wireframe="Progress"]')).toHaveCount(1);
      await expect(corpus.locator('[data-slot="separator"]')).toHaveCount(1);
      return corpus;
    };
    const measure = async (corpus: Locator) => {
      const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).include('[data-testid="corpus-canvas"]').analyze();
      const wire = axe.passes.flatMap((v) => v.nodes).filter((n) => n.target.join(" ").includes("wire"));
      return {
        violations: axe.violations.flatMap((v) => v.nodes.map((n) => n.target.join(" "))),
        undetermined: axe.incomplete.flatMap((v) => v.nodes.map((n) => n.target.join(" "))),
        lowest: Math.min(...wire.map((n) => Number((n.any[0]?.data as { contrastRatio?: number } | undefined)?.contrastRatio))),
        wireChecked: wire.length,
        colours: await corpus.evaluate((frame) =>
          [...frame.querySelectorAll("[data-wireframe], [data-wireframe] *, [data-slot]")].map((el) => `${el.getAttribute("data-wireframe") ?? el.getAttribute("data-slot") ?? el.tagName}:${getComputedStyle(el).color}:${getComputedStyle(el).borderTopColor}`),
        ),
      };
    };

    const dark = await measure(await corpusOf());
    expect(dark.violations).toEqual([]);
    expect(dark.undetermined).toEqual([]);
    expect(dark.wireChecked).toBeGreaterThan(0);
    expect(dark.lowest).toBeGreaterThanOrEqual(4.5);
    test.info().annotations.push({ type: "lowest wireframe contrast", description: `${dark.lowest.toFixed(2)} to 1` });

    // The workspace's appearance is Composer's chrome; the canvas, wireframes and native controls alike, is the design system's.
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
    await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
    const light = await measure(await corpusOf());
    expect(light.violations).toEqual([]);
    expect(light.undetermined).toEqual([]);
    expect(light.lowest).toBe(dark.lowest);
    expect(light.colours).toEqual(dark.colours);
  });

  test("a thumbnail is a picture: its native controls take no focus or pointer, and nothing is said from it", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Thumbnails");
    await preferenceForm(page);
    await page.getByTestId("gallery-open").click();
    const thumb = page.getByTestId("gallery-thumb-notification-settings");
    await expect(thumb).toHaveAttribute("data-state", "shown", {
      timeout: 20_000,
    });
    // Drawn natively, as the canvas draws it, so the card no longer says it is partly a wireframe.
    await expect(thumb.getByRole("switch", { includeHidden: true })).toHaveCount(1);
    await expect(page.getByTestId("gallery-wireframe-notification-settings")).toHaveCount(0);
    // Inert and hidden from assistive technology, all of it.
    for (const role of ["switch", "checkbox", "combobox", "textbox", "button"] as const) {
      for (const control of await thumb.getByRole(role, { includeHidden: true }).all()) {
        expect(await control.evaluate((el) => !!el.closest("[inert]") && !!el.closest('[aria-hidden="true"]'))).toBe(true);
      }
    }
    // Keyboard focus never enters it.
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      expect(await thumb.evaluate((el) => el.contains(document.activeElement))).toBe(false);
    }
    await expect(note(page)).toHaveCount(0);
  });

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    test(`no axe finding on a canvas of native shown controls at ${width} px, and no horizontal overflow`, async ({ page }) => {
      test.setTimeout(150_000);
      // Made at 1440 px, where both panels sit beside the canvas, then looked at in the width under test.
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page);
      await newProject(page, `Axe ${width}`);
      await preferenceForm(page);
      await page.setViewportSize({ width, height });
      if (width < 768) {
        await expect(lib(page)).toHaveAttribute("data-layout", "narrow");
        // On a phone the panels are modal sheets: close whichever is open, so the canvas is what is in view.
        for (const panel of ["data-inspector", "data-library"]) if ((await lib(page).getAttribute(panel)) === "open") await page.keyboard.press("Escape");
        await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
        await expect(lib(page)).toHaveAttribute("data-library", "closed");
      }
      await expect(canvas(page).getByRole("switch", { name: "Email me a summary" })).toBeVisible();
      const results = await new AxeBuilder({ page }).include('[data-project-canvas="composer"]').withTags(TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});
