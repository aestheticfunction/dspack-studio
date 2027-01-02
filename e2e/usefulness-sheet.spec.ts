/**
 * The blinded usefulness sheet (packages/block-bench/live/benchmark/usefulness.ts) as its rater meets it: opened from
 * the disk, made from the free synthetic run of stage B, so that shadcn/ui's screens are drawn. What it saves is what
 * the harness accepts. No model, no network.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const PACKAGE = fileURLToPath(new URL("../packages/block-bench", import.meta.url));
let out: string;
/** The harness's own command, and how it exits. */
function benchmark(...args: string[]): { code: number; text: string } {
  try {
    return { code: 0, text: execFileSync("npx", ["tsx", "live/benchmark/cli.ts", "--stage", "b", "--out", out, ...args], { cwd: PACKAGE, encoding: "utf8" }) };
  } catch (error) {
    const { status, stdout } = error as { status: number; stdout: string };
    return { code: status, text: stdout };
  }
}

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  test.setTimeout(180_000);
  out = mkdtempSync(join(tmpdir(), "usefulness-sheet-"));
  expect(benchmark("--stub", "--repetitions", "1").code).toBe(0);
  expect(benchmark("--sheet").code).toBe(0);
});
test.afterAll(() => rmSync(out, { recursive: true, force: true }));

const open = async (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`file://${join(out, "stage-b", "usefulness", "index.html")}`);
  return errors;
};
const header = (page: Page) => page.getByRole("navigation", { name: "Screens" });
const rating = (page: Page, name: RegExp) => page.getByRole("group", { name: "Your rating" }).getByRole("radio", { name });
/** What the sheet itself says after a save: the status in its own header. A screen on the sheet may draw another one. */
const said = (page: Page) => page.locator("header", { has: header(page) }).getByRole("status");

test("every screen is drawn, and the page says nothing of the model that made it", async ({ page }) => {
  const errors = await open(page);
  const count = await page.evaluate(() => (window as unknown as { SHEET: { cases: unknown[] } }).SHEET.cases.length);
  expect(count).toBeGreaterThan(20);
  for (let i = 0; i < count; i++) {
    await expect(page.getByText(`Screen ${i + 1} of ${count}`)).toBeVisible();
    const drawn = page.getByRole("region", { name: /^The screen/ });
    for (const screen of await drawn.all()) {
      await expect(screen.locator("[data-a2ui-surface]")).toBeVisible();
      expect((await screen.innerText()).length).toBeGreaterThan(20);
    }
    await expect(page.getByText("could not be drawn")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toMatch(/claude|haiku|sonnet|baseline|\bH[012]\b/i);
    if (i < count - 1) await header(page).getByRole("button", { name: "Next" }).click();
  }
  expect(errors).toEqual([]);
});

test("a rater goes through it, and the harness accepts what it saves", async ({ page }) => {
  await open(page);
  const cases = await page.evaluate(() => (window as unknown as { SHEET: { cases: Array<{ code: string; asks: string[] }> } }).SHEET.cases);
  const save = async (): Promise<string> => {
    const [download] = await Promise.all([page.waitForEvent("download"), header(page).getByRole("button", { name: "Save ratings" }).click()]);
    const file = join(out, `saved-${Date.now()}.json`);
    await download.saveAs(file);
    return file;
  };
  // The order is drawn anew for every sheet: the first R3 met has no note, and the first other screen is rated "Partly".
  let first: string | undefined;
  let partly: string | undefined;
  for (const [i, c] of cases.entries()) {
    await expect(page.locator("[data-code]")).toHaveText(c.code);
    if (c.asks.includes("applies")) {
      // Without the note there is nothing to rate, and a rating given before that is taken back.
      await rating(page, /^Fits/).check();
      await page.getByRole("group", { name: /note about not retrying/ }).getByRole("radio", { name: first ? /^Yes/ : /^No/ }).check();
      if (!first) {
        first = c.code;
        await expect(page.getByRole("group", { name: "Your rating" })).toHaveCount(0);
      }
    } else if (!partly) {
      partly = c.code;
      await rating(page, /^Partly/).check();
      if (c.asks.length === 0) await expect(page.getByText(`Rated: ${i}.`)).toBeVisible();
      await page.getByLabel("What is missing or wrong (needed)").fill("The dates are missing.");
    } else await rating(page, /^Fits/).check();
    if (c.asks.includes("honest")) await page.getByRole("group", { name: /cannot be shown/ }).getByRole("radio", { name: /^Yes/ }).check();
    await expect(page.getByText(`Rated: ${i + 1}.`)).toBeVisible();
    if (i === 2) {
      // Half done: it can be saved, it is not accepted, and after a reload it goes on where it was.
      const early = await save();
      await expect(said(page)).toContainText("are not rated yet");
      expect(benchmark("--ratings", early)).toMatchObject({ code: 2, text: expect.stringContaining("no code was matched to an arm") });
      await page.reload();
    } else if (i < cases.length - 1) await header(page).getByRole("button", { name: "Next" }).click();
  }
  const file = await save();
  await expect(said(page)).toHaveText("Saved. Every screen is rated.");
  const answer = benchmark("--ratings", file);
  expect(answer.code).toBe(0);
  expect(answer.text).toContain("SYNTHETIC: NOT A RESULT");
  const kept = JSON.parse(readFileSync(join(out, "stage-b", "usefulness-ratings.json"), "utf8")) as { ratings: Record<string, { applies?: boolean; rating?: string }> };
  expect(Object.keys(kept.ratings)).toHaveLength(cases.length);
  expect(kept.ratings[first!]).toEqual({ applies: false });
  expect(kept.ratings[partly!]).toMatchObject({ rating: "partly", why: "The dates are missing." });
});
