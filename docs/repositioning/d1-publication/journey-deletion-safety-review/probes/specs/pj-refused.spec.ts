/**
 * Review probe 9 (PJS-1, independent): a repository project, whose journeys the local agent writes to project.json and
 * may refuse to. The review's own tests, beside the candidate's one test for PJS-AC9; they use the repository's helpers
 * for a disposable copy of the demo project (a temporary directory) and for connecting to it, and nothing else of the
 * candidate's. Run with the candidate's agent-suite config (zz-review.playwright.config.ts, RV_TESTDIR).
 */
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { connect, demoProject } from "/home/user/dspack-studio/.wt-cand/e2e/support/agent-project";

const flowsIn = (root: string) => (JSON.parse(readFileSync(`${root}/project.json`, "utf8")).flows as Array<{ id: string; name: string }>).map((f) => `${f.id}=${f.name}`);
async function threeJourneys(page: Page) {
  await page.getByTestId("nav-preview").click();
  for (const name of ["First walk", "Second walk", "Third walk"]) {
    await page.getByTestId("new-flow").click();
    await page.getByTestId("flow-name").fill(name);
    await page.getByTestId("flow-step-surface").selectOption("ex.status-report-basic");
    await page.getByTestId("flow-add-step").click();
    await page.getByTestId("flow-save").click();
    await expect(page.getByTestId("flow-editor")).toHaveCount(0);
  }
}
const watch = (page: Page) => page.evaluate(() => {
  const hits: string[] = ((window as unknown as { hits: string[] }).hits = []);
  document.addEventListener("click", (e) => hits.push((e.target as Element).closest("button, a, input, select")?.getAttribute("data-testid") ?? "-"), true);
});
const hits = (page: Page) => page.evaluate(() => (window as unknown as { hits: string[] }).hits.splice(0));
const said = (page: Page) => page.getByTestId("preview-flows").getByRole("status");

for (const refusal of ["status 500", "status 409", "connection lost"] as const) {
  test(`refused (${refusal}): the journey stays and is said to; "Delete it" pressed on reaches nothing; a later question about another journey acts on that one only`, async ({ page }) => {
    const project = demoProject();
    await connect(page, project.root);
    await threeJourneys(page);
    const before = flowsIn(project.root);
    expect(before).toEqual(["flow.flow-1=First walk", "flow.flow-2=Second walk", "flow.flow-3=Third walk"]);
    let sent = 0;
    await page.route("**/project/save-flow", (r) => {
      sent++;
      return refusal === "connection lost" ? r.abort("failed") : r.fulfill({ status: Number(refusal.slice(7)), contentType: "application/json", body: JSON.stringify({ error: "the review refused this save" }) });
    });
    await watch(page);
    // The first journey: asked, then "Delete it" five times at its place, as fast as they are taken.
    await page.getByTestId("flow-flow.flow-1").click();
    await page.getByTestId("flow-delete-flow.flow-1").click();
    const act = (await page.getByTestId("flow-delete-confirm-flow.flow-1").boundingBox())!;
    await hits(page);
    for (let i = 0; i < 5; i++) await page.mouse.click(act.x + act.width / 2, act.y + act.height / 2);
    await expect(said(page)).toContainText("“First walk” is still here.");
    // After five presses the focus is where probe 10 finds it (the page's main region once a press lands on the blank under the words): recorded, not required.
    test.info().annotations.push({ type: "focus after five presses", description: await page.evaluate(() => document.activeElement?.getAttribute("role") ?? document.activeElement?.tagName ?? "?") });
    await expect(page.getByTestId("notice")).toContainText(/not saved/i);
    expect((await hits(page)).filter((h) => h !== "-")).toEqual(["flow-delete-confirm-flow.flow-1"]);
    expect(sent).toBe(1);
    expect(flowsIn(project.root)).toEqual(before);
    await expect(page.getByTestId("flow-flow.flow-1")).toBeVisible();
    // Still refusing: the third journey is asked about. The words about the first are gone, and the new question is the third's.
    await page.getByTestId("flow-flow.flow-3").click();
    await expect(said(page)).toHaveCount(0);
    await page.getByTestId("flow-delete-flow.flow-3").click();
    await expect(page.getByRole("group", { name: "Delete “Third walk”?" })).toBeVisible();
    await expect(page.getByTestId("flow-delete-confirm-flow.flow-1")).toHaveCount(0);
    await page.getByTestId("flow-delete-confirm-flow.flow-3").click();
    await expect(said(page)).toContainText("“Third walk” is still here.");
    expect(flowsIn(project.root)).toEqual(before);
    // The agent answers again: the second journey is deleted on purpose; neither refused question acts later.
    await page.unroute("**/project/save-flow");
    await page.getByTestId("flow-flow.flow-2").click();
    await page.getByTestId("flow-delete-flow.flow-2").click();
    await page.getByTestId("flow-delete-confirm-flow.flow-2").click();
    await expect(said(page)).toHaveText("Deleted “Second walk”. Every surface stays in the project.");
    await page.waitForTimeout(1200);
    expect(flowsIn(project.root)).toEqual([before[0], before[2]]);
    await expect(page.getByTestId("flow-flow.flow-1")).toBeVisible();
    await expect(page.getByTestId("flow-flow.flow-3")).toBeVisible();
  });
}

test("a slow save: another journey chosen and asked about while the first is being deleted; what the file then holds", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  await threeJourneys(page);
  await page.route("**/project/save-flow", async (r) => {
    await new Promise((done) => setTimeout(done, 900));
    await r.continue();
  });
  await page.getByTestId("flow-flow.flow-1").click();
  await page.getByTestId("flow-delete-flow.flow-1").click();
  await page.getByTestId("flow-delete-confirm-flow.flow-1").click();
  await expect(said(page)).toHaveText("Deleting “First walk”…");
  // While that save is on its way: the third journey chosen, and only asked about.
  await page.getByTestId("flow-flow.flow-3").click();
  await page.getByTestId("flow-delete-flow.flow-3").click();
  await expect(page.getByRole("group", { name: "Delete “Third walk”?" })).toBeVisible();
  await page.waitForTimeout(1500);
  // The first is gone from the file and the list; the third is still asked about, not deleted, and still shown.
  expect(flowsIn(project.root)).toEqual(["flow.flow-2=Second walk", "flow.flow-3=Third walk"]);
  await expect(page.getByTestId("flow-flow.flow-1")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Delete “Third walk”?" })).toBeVisible();
  await page.getByTestId("flow-keep-flow.flow-3").click();
  await page.waitForTimeout(300);
  expect(flowsIn(project.root)).toEqual(["flow.flow-2=Second walk", "flow.flow-3=Third walk"]);
});

test("observation, inherited from main's deleteFlow: two deletions confirmed while the first save is still on its way", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  await threeJourneys(page);
  await page.route("**/project/save-flow", async (r) => {
    await new Promise((done) => setTimeout(done, 900));
    await r.continue();
  });
  await page.getByTestId("flow-flow.flow-1").click();
  await page.getByTestId("flow-delete-flow.flow-1").click();
  await page.getByTestId("flow-delete-confirm-flow.flow-1").click();
  await page.getByTestId("flow-flow.flow-3").click();
  await page.getByTestId("flow-delete-flow.flow-3").click();
  await page.getByTestId("flow-delete-confirm-flow.flow-3").click();
  await page.waitForTimeout(3000);
  const held = flowsIn(project.root);
  const shown = await page.locator('[data-testid^="flow-flow."]').evaluateAll((bs) => bs.map((b) => b.getAttribute("data-testid")));
  test.info().annotations.push({ type: "observed", description: `file: ${JSON.stringify(held)}; shown: ${JSON.stringify(shown)}; said: ${await said(page).textContent().catch(() => null)}; notice: ${(await page.getByTestId("notice").textContent().catch(() => null))?.slice(0, 200)}` });
  console.log(`OBSERVED two deletions in flight: file ${JSON.stringify(held)}; shown ${JSON.stringify(shown)}`);
  // Whatever the race does, the journey nobody asked about must be there.
  expect(held).toContain("flow.flow-2=Second walk");
});
