/**
 * C-A1-2 (the targeted review of #186 at 0256a79, section 4), in the experimental and local-only builds, against the
 * real local agent and real project files.
 *
 * When a connected agent saves a kept screen but does not keep the source record Composer sent, the designer is told
 * so in a notice that stays: the whole sentence, until they dismiss it. The save itself is still said as a save, in
 * the ordinary toast, apart from the warning. The warning takes no focus, covers no control, and is said again for each
 * save that loses the record. A compatible agent gets no warning.
 *
 * The older agent's behaviour is reproduced by removing the record on its way to the real agent, as the default
 * build's tests do (composer-build.spec.ts); the record of the batch (functional/A1.md, section 15) also has the run
 * against the real agent of e3160cf. Visibility is asserted in the viewport, not by the text being somewhere in the page.
 */
import { expect, test, type Page } from "@playwright/test";
import { demoProject, type DemoProject } from "./support/agent-project";
import { openNew } from "./v5";

const NOT_RETAINED = "Screen saved, but the connected agent did not retain its source information. Update the local agent to preserve provenance on future saves.";

async function connected(page: Page, size = { width: 1440, height: 900 }): Promise<DemoProject> {
  const project = demoProject();
  await page.setViewportSize(size);
  await page.goto("/");
  // A scripted (replay) draft: without a model, the workspace drafts through the blocks beta.
  await page.evaluate(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
  await page.reload();
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-source-connect").click();
  await page.getByTestId("new-project-connect").click();
  await page.getByTestId("project-path").fill(project.root);
  await page.getByTestId("connect").click();
  await expect(page.getByTestId("build-frame")).toBeVisible({ timeout: 20_000 });
  return project;
}

/** Draft a screen, ask for a change (a scripted replay must be changed before it can be kept), and wait for it to pass. */
async function refinedDraft(page: Page, prompt: string) {
  // On a phone, New… is in the list, which opens first (the shared helper does that).
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(prompt);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("bw-draft-outcome")).toContainText(/Passed/, { timeout: 30_000 });
  // Ask for a change is in the Inspector, which is a sheet on a phone.
  const inspector = page.getByTestId("bw-toggle-inspector");
  if ((await inspector.getAttribute("aria-expanded")) !== "true") await inspector.click();
  await page.getByTestId("bw-change-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("bw-draft-replay")).toContainText(/change was not applied/, { timeout: 30_000 });
  await expect(page.getByTestId("bw-draft-outcome")).toContainText(/Passed/, { timeout: 30_000 });
  // On a phone the sheet covers the stage; close it so Keep is reached as a designer reaches it.
  if ((page.viewportSize()?.width ?? 1440) < 700 && (await inspector.getAttribute("aria-expanded")) === "true") await inspector.click();
}

async function keep(page: Page) {
  await page.locator("[data-testid^=build-accept-]").last().click();
}

async function dropSourceRecord(page: Page, options: { loseAnswer?: boolean } = {}) {
  await page.route("**/project/save-example", async (route) => {
    const body = route.request().postDataJSON() as Record<string, any>;
    if (body.example) delete body.example["x-source"];
    if (options.loseAnswer) {
      await route.fetch({ postData: JSON.stringify(body) });
      await route.abort("failed");
      return;
    }
    await route.continue({ postData: JSON.stringify(body) });
  });
}

const chatEntries = (project: DemoProject) => project.contract().examples.filter((e: any) => /^ex\.chat-\d+$/.test(e.id));

/** No visible control lies under the warning, except its own Dismiss. */
async function coversNoControl(page: Page) {
  const covered = await page.evaluate(() => {
    const own = document.querySelector('[data-testid="notice-source-warning"]');
    if (!own) return ["(the warning is missing)"];
    const a = own.getBoundingClientRect();
    const out: string[] = [];
    for (const el of document.querySelectorAll("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")) {
      if (own.contains(el) || el.contains(own)) continue;
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      if (b.left < a.right && a.left < b.right && b.top < a.bottom && a.top < b.bottom) out.push((el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40));
    }
    return out;
  });
  expect(covered).toEqual([]);
}

for (const size of [{ width: 1440, height: 900, name: "desktop" }, { width: 390, height: 844, name: "phone" }]) {
  test(`C-A1-2, ${size.name}: an agent that drops the record: the save is a toast, the whole warning stays in view until dismissed`, async ({ page }) => {
    const project = await connected(page, size);
    await refinedDraft(page, "a deployment status screen");
    await dropSourceRecord(page);
    await keep(page);

    // The save, said as a save, in its own toast.
    const toast = page.getByTestId("toast");
    await expect(toast).toContainText(/^Kept “.+”/);
    await expect(toast).not.toContainText("did not retain");

    // The loss, said whole, in a notice of its own that stays.
    const warning = page.getByTestId("notice-source-warning");
    await expect(warning).toBeVisible();
    await expect(warning.getByTestId("notice-source-warning-text")).toHaveText(NOT_RETAINED);
    await expect(warning).toHaveAttribute("role", "status");
    await expect(warning).toBeInViewport({ ratio: 1 });
    await coversNoControl(page);
    // It takes no focus.
    expect(await warning.evaluate((el) => el.contains(document.activeElement))).toBe(false);

    // Still there after the toast has gone (about six seconds).
    await page.waitForTimeout(7_500);
    await expect(toast).toHaveCount(0);
    await expect(warning).toBeVisible();
    await expect(warning.getByTestId("notice-source-warning-text")).toHaveText(NOT_RETAINED);

    // The file: one entry, no record.
    const kept = chatEntries(project);
    expect(kept).toHaveLength(1);
    expect(kept[0]["x-source"]).toBeUndefined();

    // Dismissed with the keyboard.
    const dismiss = warning.getByRole("button", { name: /^Dismiss/ });
    await dismiss.focus();
    await expect(dismiss).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(warning).toHaveCount(0);
  });
}

test("C-A1-2: a compatible agent keeps the record: the ordinary toast, and no warning", async ({ page }) => {
  const project = await connected(page);
  await refinedDraft(page, "a deployment status screen");
  await keep(page);
  await expect(page.getByTestId("toast")).toContainText(/^Kept “.+”/);
  await page.waitForTimeout(1_000);
  await expect(page.getByTestId("notice-source-warning")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("did not retain");
  const kept = chatEntries(project);
  expect(kept).toHaveLength(1);
  expect(kept[0]["x-source"]?.kind).toBe("example-replay");
});

test("C-A1-2: each save that genuinely loses the record is said again, also after the first warning was dismissed", async ({ page }) => {
  const project = await connected(page);
  await dropSourceRecord(page);
  await refinedDraft(page, "a deployment status screen");
  await keep(page);
  const warning = page.getByTestId("notice-source-warning");
  await expect(warning).toBeVisible();
  await warning.getByRole("button", { name: /^Dismiss/ }).click();
  await expect(warning).toHaveCount(0);

  await refinedDraft(page, "an incident summary screen");
  await keep(page);
  await expect(warning).toBeVisible();
  await expect(warning.getByTestId("notice-source-warning-text")).toHaveText(NOT_RETAINED);
  await expect(warning).toBeInViewport({ ratio: 1 });
  expect(chatEntries(project)).toHaveLength(2);
});

test("C-A1-2: Check what was saved confirms the save, and the warning stays beside it", async ({ page }) => {
  const project = await connected(page);
  await refinedDraft(page, "a deployment status screen");
  await dropSourceRecord(page, { loseAnswer: true });
  await page.route("**/project/connect", (route) => route.abort("failed"));
  await keep(page);
  const unconfirmed = page.getByTestId("decision-unconfirmed");
  await expect(unconfirmed).toBeVisible({ timeout: 20_000 });

  await page.unroute("**/project/connect");
  await unconfirmed.getByRole("button", { name: "Check what was saved" }).click();
  await expect(unconfirmed).toHaveCount(0);
  await expect(page.getByTestId("toast")).toContainText(/Checked: .+ was saved/);
  const warning = page.getByTestId("notice-source-warning");
  await expect(warning).toBeVisible();
  await expect(warning.getByTestId("notice-source-warning-text")).toHaveText(NOT_RETAINED);
  await expect(warning).toBeInViewport({ ratio: 1 });
  const kept = chatEntries(project);
  expect(kept).toHaveLength(1);
  expect(kept[0]["x-source"]).toBeUndefined();
});
