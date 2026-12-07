/**
 * D1.3a, AC57, in the local-only artifact (docs/repositioning/d1-publication/d13a/DESIGN.md, section 9): the one build
 * that contains the synthetic runner. A project's Compositions never asks the runner anything and keeps no connected
 * record; the connected demonstration stays the sample's, and connects as before once the Sample is opened.
 */
import type { APIRequestContext, Request } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { openNewProject, openSample } from "./workspace";

const HARNESS = "http://127.0.0.1:4518";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function harness(request: APIRequestContext, path: string, body: Record<string, unknown> = {}) {
  const r = await request.post(`${HARNESS}/harness/v1/${path}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  expect(r.status(), `harness ${path}`).toBe(200);
}

test.beforeEach(async ({ request }) => {
  await harness(request, "reset");
});

test("AC57: a project's Compositions asks the runner nothing; the Sample stays the connected demonstration", async ({ page }) => {
  const requests: Request[] = [];
  page.on("request", (r) => requests.push(r));
  const runner = (from: number) => requests.slice(from).filter((r) => new URL(r.url()).pathname.startsWith("/runner/"));
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto("/");

  await page.getByTestId("nav-projects").click();

  await openNewProject(page); // V4: the form is in the New project dialog
  await page.getByTestId("new-project-name").fill("Settings");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("nav-compositions")).toBeVisible();

  const from = requests.length;
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("scope-label")).toHaveAttribute("data-scope", "project");
  // V1: the chip's scope label is the bar's in a project; the workspace says it is the project's, not the Sample's.
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Notification settings");
  await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 30_000 });
  await page.reload();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
  await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 30_000 });
  // Nothing drawn from the connection, and nothing asked of the runner.
  for (const id of ["connected-dialog", "observation", "seg-agents", "seg-playground"]) await expect(page.getByTestId(id)).toHaveCount(0);
  expect(runner(from).map((r) => `${r.method()} ${new URL(r.url()).pathname}`)).toEqual([]);
  const projectKeys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("composer.experimental.workspace.project.")));
  expect(projectKeys.length).toBeGreaterThan(0);
  expect(projectKeys.filter((k) => /connected|runner|authority|observ/i.test(k))).toEqual([]);

  // The Sample is still the connected demonstration.
  const sample = requests.length;
  await openSample(page);
  await expect(page.getByTestId("scope-label")).toHaveAttribute("data-scope", "local-runner");
  await expect.poll(() => runner(sample).length, { timeout: 30_000 }).toBeGreaterThan(0);
});
