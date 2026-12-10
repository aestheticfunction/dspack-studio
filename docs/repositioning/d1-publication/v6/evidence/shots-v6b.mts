/**
 * V6b's screens (docs/repositioning/d1-publication/v6/V6b.md, section 10): the experimental build, agent-free, at 1440,
 * 1024, 820 and 390 px, in the default (dark) appearance and in Neutral light. Taken at device scale 2 into SHOTS_OUT as
 * PNG; the record keeps them at one CSS pixel per pixel, JPEG quality 82 (../../v5/evidence/shots-v5-jpeg.py).
 *
 * No model is called. "With a model" means the deployed origin's hosted model, stubbed as composer-v6b.spec.ts stubs it:
 * /api/propose answers with a plan, then with one of the design system's own worked examples.
 *
 * Run from the repository root against a built experimental artifact, with a Playwright config whose testDir is this
 * folder, whose testMatch is "shots-v6b.mts", with one worker and reduced motion, and whose web server is
 * `COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs`.
 */
import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { FLOWS, SCREENS, newProject, openNew, seed, start } from "../../../../../e2e/v5.ts";

const OUT = process.env.SHOTS_OUT ?? "shots-v6b";
test.use({ deviceScaleFactor: 2 });

const WIDE = { width: 1440, height: 900 };
const MEDIUM = { width: 1024, height: 768 };
const TABLET = { width: 820, height: 1180 };
const PHONE = { width: 390, height: 844 };
const FOUR = [WIDE, MEDIUM, TABLET, PHONE];
type Look = "dark" | "light";
const LOOKS: Look[] = ["dark", "light"];
type Size = { width: number; height: number };
const named = (base: string, size: { width: number }, look: Look) => `${base}-${size.width}${look === "light" ? "-light" : ""}`;

const shot = async (page: Page, name: string, settle = 600) => {
  await page.waitForTimeout(settle);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

type Json = Record<string, unknown>;
const SHADCN = JSON.parse(readFileSync(new URL("../../../../../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Json[] };
const surfaceOf = (id: string) => SHADCN.examples.find((e) => e.id === id)!.surface;
const ok = (json: unknown) => ({ status: 200, body: { json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] } });
const down = () => ({ status: 502, body: { error: "provider-unavailable", cause: "provider", message: "The shared generation gateway is busy right now.", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 45000 }] } });
const EXPENSE = "a form to submit an expense report for approval";
const TRAIL = "a documentation page header showing where the article sits";

/** Choose Neutral light in Settings; it is kept on the device, so every later view keeps it. */
async function appearance(page: Page, look: Look) {
  if (look === "dark") return;
  await page.getByTestId("nav-settings").click();
  await page.getByTestId("theme-neutral-light").click();
  await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
}

/** Start with no model (only the scripted test provider), or with the stubbed hosted model answering `reply()`. */
async function begin(page: Page, size: Size, look: Look, model?: { intent: () => string; reply: () => { status: number; body: unknown } }) {
  await page.setViewportSize(size);
  await start(page, model ? { models: ["scripted", "hosted-ai"] } : {});
  if (model)
    await page.route("**/api/propose", (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Json;
      const generation = "$defs" in ((body.jsonSchema ?? {}) as Json);
      const r = generation ? model.reply() : ok({ intent: model.intent(), feasible: true, restated: "A surface.", reason: "it fits", block: null, blockReason: "nothing fits" });
      return route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.body) });
    });
  await appearance(page, look);
}

/** Wait for the toast of opening a project to leave, so it is not in a screen that is not about it. */
async function quiet(page: Page) {
  await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 15_000 });
}

async function ask(page: Page, request: string) {
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(request);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
}

async function openExample(page: Page, id: string) {
  if (!(await page.getByTestId("bw-examples").isVisible())) await page.getByTestId("bw-toggle-list").click();
  if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
  await page.getByTestId(`bw-example-${id}`).click();
  await expect(page.getByTestId("bw-example-band")).toBeVisible();
}

/** Close the list's sheet on narrow layouts, so the stage is what the screen shows. */
async function closeSheet(page: Page) {
  const toggle = page.getByTestId("bw-toggle-list");
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "true" && (page.viewportSize()?.width ?? 1440) < 900) await toggle.click();
}

test.describe("the first visit (section 3.1)", () => {
  for (const look of LOOKS)
    for (const size of FOUR)
      test(`Home with no model, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look);
        await newProject(page, "Northwind field app");
        await quiet(page);
        await expect(page.getByTestId("bw-home")).toBeVisible();
        await shot(page, named("01-build-first", size, look), 1200);
      });

  test("Home with a model, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark", { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await shot(page, "01-build-first-model-1440", 1200);
  });
});

test.describe("New… (criterion 4)", () => {
  for (const look of LOOKS)
    for (const size of [WIDE, PHONE])
      test(`New… for a screen and a journey, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look, { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
        await newProject(page, "Northwind field app");
        await quiet(page);
        await openNew(page, "screen");
        await page.getByTestId("build-prompt").fill(EXPENSE);
        await shot(page, named("05-new-screen", size, look));
        await page.getByTestId("build-kind-flow").click();
        await shot(page, named("05-new-journey", size, look));
      });
});

test.describe("a draft (criteria 1, 2, 6 and 25)", () => {
  for (const look of LOOKS)
    for (const size of FOUR)
      test(`a draft that passed, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look, { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
        await newProject(page, "Northwind field app");
        await quiet(page);
        await ask(page, EXPENSE);
        await expect(page.getByTestId("build-accept-1")).toBeVisible();
        await closeSheet(page);
        await shot(page, named("02-build-draft", size, look), 1200);
      });

  for (const look of LOOKS)
    for (const size of [WIDE, PHONE])
      test(`a refused draft, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look, { intent: () => "wayfinding", reply: () => ok(surfaceOf("ex.docs-article-trail")) });
        await newProject(page, "Northwind field app");
        await quiet(page);
        await ask(page, TRAIL);
        await expect(page.getByTestId("bw-draft-refused")).toBeVisible();
        await closeSheet(page);
        await shot(page, named("03-build-draft-refused", size, look));
      });

  // Criterion 3: a draft one of shadcn/ui's rules refuses leads with the rule's name and its rationale.
  test("a draft a named rule refuses, 1440, light", async ({ page }) => {
    const broken = structuredClone(surfaceOf("ex.expense-report-form")) as { root: { children: Json[] } };
    delete broken.root.children[broken.root.children.length - 1].text;
    await begin(page, WIDE, "light", { intent: () => "structured-input", reply: () => ok(broken) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-rule-1")).toBeVisible();
    await shot(page, "03-build-draft-rule-1440-light");
  });

  // Criterion 25: a window at most 600 px tall (here 200% zoom of 1280 x 1024) keeps the Keep bar under the artboard.
  test("a draft on a short window, 640 x 512, dark", async ({ page }) => {
    await begin(page, { width: 640, height: 512 }, "dark", { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await page.getByTestId("build-canvas-1").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await shot(page, "02-build-draft-short-640", 1200);
    await page.getByTestId("bw-keep-bar").evaluate((el) => el.scrollIntoView({ block: "end" }));
    await shot(page, "02-build-draft-short-640-end", 300);
  });

  test("a request the provider could not draft, with the request kept, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark", { intent: () => "structured-input", reply: down });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    // The title says what happened; the toolbar's note says what is kept (composer-v6b.spec.ts, criterion 29).
    await expect(page.getByTestId("bw-draft-unavailable")).toBeVisible();
    await expect(page.getByTestId("bw-title")).toHaveText("Not drafted");
    await shot(page, "06-build-not-drafted-1440");
  });

  test("a failed Try again leaves the draft as it was and says so beside the bar, 1440, dark", async ({ page }) => {
    let fail = false;
    await begin(page, WIDE, "dark", { intent: () => "structured-input", reply: () => (fail ? down() : ok(surfaceOf("ex.expense-report-form"))) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    fail = true;
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("bw-try-failed")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("bw-keep-bar").scrollIntoViewIfNeeded();
    await shot(page, "06-build-try-again-failed-1440");
  });

  test("M1: a changed draft tried again, beside the drafts before it and told apart, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark", { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await page.getByTestId("bw-change-prompt").fill("add a field for the cost centre");
    await page.getByTestId("build-refine").click();
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("build-accept-3")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("bw-unkept-3")).toContainText("Try 2");
    await shot(page, "06-build-try-again-both-1440");
  });

  test("on a phone, Keep's toast above the bar, 390, dark", async ({ page }) => {
    await begin(page, PHONE, "dark", { intent: () => "structured-input", reply: () => ok(surfaceOf("ex.expense-report-form")) });
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, EXPENSE);
    await ask(page, "a form to claim travel expenses");
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("toast")).toBeVisible();
    await shot(page, "02-build-kept-toast-390", 300);
  });
});

test.describe("no model (criterion 5)", () => {
  for (const look of LOOKS)
    for (const size of [WIDE, PHONE])
      test(`an example, read-only, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look);
        await newProject(page, "Northwind field app");
        await quiet(page);
        await openExample(page, "ex.notification-preferences");
        await closeSheet(page);
        await shot(page, named("04-build-example", size, look), 1200);
      });

  test("a request with no model opens the closest example, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark");
    await newProject(page, "Northwind field app");
    await quiet(page);
    await ask(page, "Delete my account");
    await expect(page.getByTestId("bw-example-asked")).toBeVisible();
    await shot(page, "04-build-closest-example-1440", 1200);
  });

  test("a request no example is close to, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark");
    await newProject(page, "Northwind field app");
    await quiet(page);
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a map of nearby stores");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-none-close")).toBeVisible();
    await shot(page, "04-build-none-close-1440");
  });

  for (const look of LOOKS)
    test(`an outline: suggested examples, and a step that waits, 1440, ${look}`, async ({ page }) => {
      await begin(page, WIDE, look);
      await newProject(page, "Northwind field app");
      await quiet(page);
      await openNew(page, "journey");
      await page.getByTestId("journey-teammate-onboarding").click();
      await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
      await page.getByTestId("flow-plan-goal-2").fill("play a video");
      await expect(page.getByTestId("flow-plan-waiting-2")).toBeVisible();
      await shot(page, named("05-outline-suggested", WIDE, look), 1200);
      await page.getByTestId("flow-plan-accept").click();
      await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
      await shot(page, named("05-journey-suggested", WIDE, look), 1500);
    });

  test("an outline on a phone, 390, dark", async ({ page }) => {
    await begin(page, PHONE, "dark");
    await newProject(page, "Northwind field app");
    await quiet(page);
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    await shot(page, "05-outline-suggested-390", 1200);
  });

  for (const look of LOOKS)
    test(`Make it my screen: the copy and its source, 1440, ${look}`, async ({ page }) => {
      await begin(page, WIDE, look);
      await newProject(page, "Northwind field app");
      await quiet(page);
      await openExample(page, "ex.notification-preferences");
      await page.getByTestId("bw-make-mine").click();
      await expect(page.getByTestId("bw-make-mine-name")).toBeFocused();
      await shot(page, named("06-make-mine-name", WIDE, look), 300);
      await page.getByTestId("bw-make-mine-confirm").click();
      await expect(page.getByTestId("bw-screen-source")).toBeVisible();
      await quiet(page);
      await shot(page, named("06-make-mine-copy", WIDE, look), 1200);
    });

  test("Use in a journey…, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark");
    const id = await newProject(page, "Northwind field app");
    await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
    await openExample(page, "ex.delete-account-confirmation");
    await page.getByTestId("bw-use-in-journey").click();
    await page.getByTestId("bw-use-journey").selectOption("flow.teammate-1");
    await page.getByTestId("bw-use-position").selectOption("2");
    await shot(page, "06-use-in-journey-1440", 300);
  });
});

test.describe("a kept screen (criterion 7) and R4, R7", () => {
  for (const look of LOOKS)
    for (const size of [WIDE, PHONE])
      test(`a kept screen's Used in and Reuse, ${size.width}, ${look}`, async ({ page }) => {
        await begin(page, size, look);
        const id = await newProject(page, "Northwind field app");
        await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
        await quiet(page);
        if (!(await page.getByTestId("bw-screen-ex.kept-notify").isVisible())) await page.getByTestId("bw-toggle-list").click();
        await page.getByTestId("bw-screen-ex.kept-notify").click();
        await closeSheet(page);
        if (size.width < 900 && (await page.getByTestId("bw-toggle-inspector").count())) await page.getByTestId("bw-toggle-inspector").click();
        await page.getByTestId("bw-reuse").scrollIntoViewIfNeeded();
        await shot(page, named("07-build-screen-reuse", size, look), 1200);
      });

  test("R7: Walk through's last step, 1440, dark", async ({ page }) => {
    await begin(page, WIDE, "dark");
    const id = await newProject(page, "Northwind field app");
    await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
    await page.getByTestId("bw-journey-flow.teammate-1").click();
    await page.getByTestId("bw-mode-walk").click();
    await page.getByTestId("bw-walk-next").click();
    await expect(page.getByTestId("bw-walk-next")).toHaveText("Finish the journey");
    await shot(page, "10-walk-last-step-1440", 1200);
  });

  // Criterion 25's first clause, which V6b does not meet (V6b.md, section 11): a journey on a phone, as it opens.
  test("a journey on a phone, the chrome above its artboard, 390, dark", async ({ page }) => {
    await begin(page, PHONE, "dark");
    const id = await newProject(page, "Northwind field app");
    await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
    await quiet(page);
    if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(page.getByTestId("bw-artboard")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, "11-phone-journey-chrome-390", 1200);
  });
});
