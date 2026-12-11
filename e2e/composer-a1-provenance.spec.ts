import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

/**
 * A1, structured provenance, in the DEFAULT build (SP-1: the shared reader and writers ship there, with no visible
 * change). Keeping a demo replay stores an `x-source` record instead of the description's sentence; the older Surfaces
 * editor keeps that record when it saves the entry; and a kept replay the designer changed is never replayed under
 * the sample's name (problem 5). Scripted only: no model is called.
 */

const HOTEL =
  "Create a hotel reservation experience where a user can search for hotels by destination, check-in date, check-out date and number of guests, compare available hotels, select a hotel and room, review the reservation details, and confirm the booking.";
const RECORD = { kind: "example-replay", example: { id: "ex.plan-comparison", name: "Plan comparison" }, system: { name: "Astryx", version: "0.1.4" } };
type Example = { id: string; name?: string; prompt?: string; description?: string; surface: unknown; "x-source"?: unknown };

async function newProject(page: Page, name: string) {
  await page.goto("/");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-source-astryx").click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
}

async function exportedExamples(page: Page): Promise<Example[]> {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("project-export").click()]);
  return (JSON.parse(readFileSync((await download.path())!, "utf8")) as { contract: { examples: Example[] } }).contract.examples;
}

/** Replay the hotel request (Astryx's Plan comparison), ask for a change a replay cannot apply, and keep it. */
async function keepReplay(page: Page) {
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-gate-summary-2")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText("Plan comparison (demo replay)");
}

test("A1, test 12: keeping a demo replay stores a source record, and no sentence in the description", async ({ page }) => {
  await newProject(page, "A1 kept replay");
  await keepReplay(page);
  const examples = await exportedExamples(page);
  const sample = examples.find((e) => e.id === "ex.plan-comparison")!;
  const kept = examples.find((e) => e.id === "ex.chat-1")!;
  expect(kept["x-source"]).toEqual(RECORD);
  expect(kept.description).toBeUndefined();
  expect(kept.prompt).toBe(sample.prompt);
  // A replay is kept after a scripted "refinement", which marks the title; the instruction itself was not applied.
  expect(JSON.stringify(kept.surface)).toContain("Choose a plan (refined)");
  // The kept note still names the sample it came from.
  await expect(page.getByTestId("build-accepted-2")).toContainText("Plan comparison (demo replay)");

  // SP-1, no visible change: the scripted marker a replay is kept with is not a change, so a fresh replay of the same
  // purpose, which plays the kept screen, is still named after Astryx's Plan comparison, as before A1…
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-3")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-canvas-3")).toContainText("Choose a plan (refined)");
  await expect(page.getByTestId("build-replay-3")).toContainText("ex.plan-comparison");
  await expect(page.getByTestId("build-replay-3")).not.toContainText("ex.chat-1");
  // …and a second generation, kept in turn, neither stacks the suffix nor records the first kept screen as its source.
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-gate-summary-4")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await page.getByTestId("build-accept-4").click();
  await expect(page.getByTestId("build-accepted-4")).toContainText("Plan comparison (demo replay)");
  await expect(page.getByTestId("build-accepted-4")).not.toContainText("(demo replay) (demo replay)");
  const again = (await exportedExamples(page)).find((e) => e.id === "ex.chat-2")!;
  expect(again["x-source"]).toEqual(RECORD);
  expect(again.name).toBe("Plan comparison (demo replay)");
  expect(JSON.stringify(again.surface)).toContain("Choose a plan (refined 2)");
});

test("A1, problem 5 and test 3: a kept replay changed in Surfaces keeps its record, and is replayed under its own name", async ({ page }) => {
  await newProject(page, "A1 changed replay");
  await keepReplay(page);

  // Change the kept replay's heading in the older Surfaces editor, and save it.
  await page.getByTestId("nav-surfaces").click();
  await page.getByTestId("edit-ex.chat-1").click();
  const texts = page.locator('[data-testid^="node-text-"]');
  const count = await texts.count();
  let edited = false;
  for (let i = 0; i < count && !edited; i++) {
    if ((await texts.nth(i).inputValue()).startsWith("Choose a plan")) {
      await texts.nth(i).fill("Choose your own plan");
      edited = true;
    }
  }
  expect(edited).toBe(true);
  await expect(page.getByTestId("save-scenario")).toBeEnabled();
  await page.getByTestId("save-scenario").click();
  await expect(page.getByTestId("scenario-ex.chat-1")).toBeVisible();

  // Test 3, in a browser: the editor rebuilt the entry from its form and kept where it came from.
  const examples = await exportedExamples(page);
  const kept = examples.find((e) => e.id === "ex.chat-1")!;
  expect(JSON.stringify(kept.surface)).toContain("Choose your own plan");
  // Soft, so a build without the record still reaches the replay below and shows problem 5 itself.
  expect.soft(kept["x-source"]).toEqual(RECORD);

  // Problem 5: a fresh replay of the same purpose plays the latest kept screen, which is now the designer's own
  // changed one. It must be named as that screen, never as Astryx's Plan comparison.
  await page.getByTestId("nav-build").click();
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-3")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  const notice = page.getByTestId("build-replay-3");
  await expect(page.getByTestId("build-canvas-3")).toContainText("Choose your own plan");
  await expect(notice).toContainText("Plan comparison (demo replay)");
  await expect(notice).toContainText("ex.chat-1");
  await expect(notice).not.toContainText("ex.plan-comparison");
});
