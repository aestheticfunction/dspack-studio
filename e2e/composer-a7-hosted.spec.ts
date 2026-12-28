/**
 * A7, H-5: what a pilot participant reads when hosted AI is not there for them. The experimental page, as Pilot A will
 * serve it, against the replies its Worker gives (worker/pilot/refusals.mjs, imported, not copied). No model is called.
 *
 * The public Worker's `/api/models` has no `hosted`, and every other suite stubs it that way: they are the control that
 * a page without the pilot says what it always has.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { REFUSALS, refusal } from "../apps/composer/worker/pilot/refusals.mjs";
import { expect, test } from "./a2ui-version";
import { openNew } from "./v5";
import { buildIsOpen } from "./workspace";

type Code = keyof typeof REFUSALS;
const contract = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Array<{ id: string; surface: unknown }> };
const EXPENSE = "a form to submit an expense report for approval";
const HAIKU = { available: true, model: "anthropic/claude-haiku-4.5", label: "Claude Haiku 4.5", until: Date.now() + 3_600_000 };
const refuse = (code: Code) => ({ status: REFUSALS[code].status, body: { ...refusal(code), calls: [] } });

/** The pilot's Worker: `hosted` is its answer for this person, `reply` what a request to generate gets. */
async function pilot(page: Page, hosted: object, reply: () => { status: number; body?: object; location?: string } = () => refuse("no-session")) {
  const asked: string[] = [];
  await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: (hosted as { available: boolean }).available ? ["scripted", "hosted-ai"] : ["scripted"], hosted }) }));
  await page.route("**/api/propose", (route) => {
    asked.push(route.request().postData() ?? "");
    const { status, body, location } = reply();
    return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body ?? {}), ...(location ? { headers: { location } } : {}) });
  });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Pilot");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page);
  return asked;
}
async function ask(page: Page) {
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(EXPENSE);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
}

test("outside a session, the page says which it is where the person would start, offers no hosted model and asks for nothing", async ({ page }) => {
  const asked = await pilot(page, { available: false, ...refusal("no-session") });
  await expect(page.getByTestId("bw-home-no-model")).toContainText(REFUSALS["no-session"].message);
  await openNew(page, "screen");
  await expect(page.getByTestId("availability-build")).toContainText(REFUSALS["no-session"].message);
  await expect(page.getByTestId("build-model")).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include('[data-testid="build-new-dialog"]').withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  await page.getByTestId("availability-settings").click();
  await expect(page.getByTestId("hosted-availability")).toHaveText("Unavailable");
  await expect(page.getByTestId("hosted-access")).toHaveText(REFUSALS["no-session"].message);
  expect(asked).toEqual([]);
});

test("in a session, the model has the name the Worker gives it, and Settings says until when", async ({ page }) => {
  await pilot(page, HAIKU);
  await openNew(page, "screen");
  await expect(page.getByTestId("build-model").locator("option:checked")).toHaveText("Claude Haiku 4.5 (hosted)");
  await page.getByTestId("build-new-cancel").click();
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("active-provider")).toContainText("Hosted · Claude Haiku 4.5");
  await expect(page.getByTestId("hosted-access")).toHaveText(/^Claude Haiku 4\.5\. Your session is open until \d{1,2}:\d{2}/);
});

for (const code of ["session-expired", "session-budget", "participant-budget", "day-budget", "pilot-budget", "revoked", "paused", "rate-limited"] as Code[]) {
  test(`refused while working (${code}): the draft says so in the Worker's words, not that the model failed`, async ({ page }) => {
    await pilot(page, HAIKU, () => refuse(code));
    await ask(page);
    const frame = page.getByTestId("bw-draft-unavailable");
    await expect(frame).toContainText(`${REFUSALS[code].message} Your request is kept.`);
    await expect(frame).toContainText(EXPENSE);
    await expect(frame).not.toContainText("could not make a screen");
    await expect(page.getByTestId("bw-draft-what")).toContainText(REFUSALS[code].message);
    await expect(page.getByTestId("bw-draft-todo")).toHaveCount(0);
    expect(await page.getByTestId("bw-stage").innerText()).not.toMatch(/hosted-ai|budget"|calls|\b40[13]\b/);
  });
}

test("a Try again that is refused says why, and the draft it was for is unchanged", async ({ page }) => {
  let spent = false;
  const surface = contract.examples.find((e) => e.id === "ex.expense-report-form")!.surface;
  const call = { inputTokens: 1000, outputTokens: 500, durationMs: 5, outcome: "ok", model: "claude-haiku-4-5" };
  let calls = 0;
  await pilot(page, HAIKU, () => (spent ? refuse("day-budget") : { status: 200, body: { json: calls++ === 0 ? { intent: "structured-input", restated: EXPENSE } : surface, raw: "", model: "claude-haiku-4-5", usage: null, calls: [call] } }));
  await ask(page);
  await expect(page.getByTestId("build-accept-1")).toBeVisible();
  spent = true;
  await page.getByTestId("bw-try-again").click();
  await expect(page.getByTestId("bw-try-failed")).toHaveText(`Trying again made nothing: ${REFUSALS["day-budget"].message} This draft is unchanged.`);
  await expect(page.getByTestId("build-accept-1")).toBeVisible();
});

test("a sign-in that ended says to reload, not that the model failed", async ({ page }) => {
  await pilot(page, HAIKU, () => ({ status: 302, location: "https://synthetic-team.cloudflareaccess.com/cdn-cgi/access/login" }));
  await ask(page);
  await expect(page.getByTestId("bw-draft-unavailable")).toContainText("Your sign-in has expired. Keep any draft you want, then reload this page to sign in again.");
});
