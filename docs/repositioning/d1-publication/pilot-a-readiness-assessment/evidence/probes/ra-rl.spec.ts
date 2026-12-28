/**
 * Pilot A readiness assessment (not part of any suite).
 *   RL1  An approval made on this device, read again after each of N reloads, by the page itself: no saved browser state is restored, so this is
 *        the path a person takes, apart from the fixture RO-1 and IS-RL-15 were seen behind.
 *   CT1  What a text field says about itself in a blank composition, in each design system: the insert list's words, the inspector's, the
 *        canvas, and whether what is typed can be declared and sent.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { settled } from "./a6-3b";
import { openAgents, tryIt } from "./a5-gate";
import { showInspector } from "./workspace";
import { newProject, start } from "./v5";
import { note, openDraft, storedDraft, storedDrafts, type Json, type Opened } from "./ra-lib";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 15_000 });
const N = Number(process.env.RA_RELOADS ?? 40);

test(`RL1 an approval on this device, read after each of ${N} reloads`, async ({ page }, info) => {
  test.setTimeout(900_000);
  const o = await openDraft(page, "project-shadcn", "Kept approval");
  if (await page.getByTestId("draft-run-checks").isVisible()) await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /^(pass|fail)$/, { timeout: 60_000 });
  await page.getByTestId("draft-approve").click();
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("approve-confirm")).toBeHidden();
  const approvedAs = await page.getByTestId("version-status").innerText();
  const seen: Record<string, number> = {};
  const agents: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await page.getByTestId("nav-compositions").click();
    const card = page.getByTestId(`gallery-open-${o.id}`);
    await expect(card.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
    // What the gallery's Agents page says first, on every fifth reload: whether the version is one an agent could use now.
    if (i % 5 === 0 && (await page.getByTestId("project-agents-open").isVisible().catch(() => false))) {
      await page.getByTestId("project-agents-open").click();
      await expect(page.getByTestId("discovery")).toHaveAttribute("data-generation", /\d+/);
      const k = (await page.getByTestId(`discovery-eligible-${o.id}-1`).count()) ? "usable" : "not usable";
      agents[k] = (agents[k] ?? 0) + 1;
      await page.getByTestId("nav-compositions").click();
      await expect(card.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
    }
    if (await card.isVisible()) await card.click();
    await settled(page);
    const words = await page.getByTestId("version-status").innerText();
    seen[words] = (seen[words] ?? 0) + 1;
  }
  note({ p: "RL1", project: info.project.name, reloads: N, approvedAs, standingSeen: seen, agentsPageSaid: agents });
  expect(Object.keys(seen).length).toBeGreaterThan(0);
});


/** A new project on a packaged design system and a blank composition in it, with the first purpose that is not a destructive action. */
async function blank(page: Page, system: "shadcn" | "astryx", name: string, got: Json): Promise<Opened> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const projectId = await newProject(page, `RA ${system}`, system);
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  const options = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].map((o) => ({ value: o.value, label: (o.textContent ?? "").trim(), off: o.disabled })));
  got.purposesOffered = options.filter((o) => o.value).map((o) => `${o.label}${o.off ? " (cannot be chosen)" : ""}`);
  const pick = options.find((o) => o.value && !o.off && !/destruct/i.test(o.value))!;
  got.purposeChosen = pick.label;
  await page.getByTestId("new-composition-purpose").selectOption(pick.value);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  const key = `composer.experimental.workspace.project.${projectId}.drafts`;
  return { key, id: (await storedDrafts(page, key)).at(-1)!.id as string, projectId };
}
const flat = (s: string, n = 600) => s.replace(/\s+/g, " ").trim().slice(0, n);
const step = async (got: Json, name: string, f: () => Promise<unknown>) => {
  try {
    await f();
  } catch (e) {
    got[`${name}: the probe could not`] = String((e as Error).message).split("\n")[0]!.slice(0, 200);
  }
};

for (const system of ["shadcn", "astryx"] as const) {
  test(`CT1 ${system}: a text field in a blank composition, from the insert list to what an agent would use`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const got: Json = { p: "CT1", system, project: info.project.name };
    const o = await blank(page, system, "Typed input", got);
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-structure").click();
    await expect(page.getByTestId("structure-tree")).toBeVisible();
    const keys = await page.getByTestId("structure-tree").locator("[data-testid^='structure-start']").evaluateAll((a) => a.map((e) => `${e.getAttribute("data-testid")}: ${(e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30)}`));
    got.tree = keys;
    // The last element of the starting card (shadcn/ui: its content; Astryx: its title), and the place inside it where that is offered.
    await page.getByTestId(keys.at(-1)!.split(":")[0]!).click();
    await page.getByTestId("tt-add").click();
    const inside = page.getByTestId("tt-pos-inside");
    if ((await inside.count()) && (await inside.isEnabled())) await inside.check();
    got.position = await page.locator("input[name='tt-position']:checked").getAttribute("data-testid");
    got.insertList = await page.locator("label:has([data-testid^='tt-component-'])").evaluateAll((a) => a.map((l) => `${l.querySelector("[data-testid^='tt-component-']")!.getAttribute("data-testid")!.replace("tt-component-", "")}${(l.querySelector("input") as HTMLInputElement).disabled ? " (cannot be chosen)" : ""}: ${(l.textContent ?? "").replace(/\s+/g, " ").trim()}`));
    const field = system === "shadcn" ? "shadcn-text-field" : "text-input";
    await step(got, "add the field", async () => {
      await page.getByTestId(`tt-component-${field}`).check();
      if (await page.getByTestId("tt-label").count()) await page.getByTestId("tt-label").fill("Email");
      got.wordsBeforeAdding = flat((await page.locator("label:has([data-testid='tt-label'])").locator("xpath=..").innerText().catch(() => "")) || "", 400);
      await page.getByTestId("tt-add-confirm").click();
      await settled(page);
    });
    await step(got, "read the inspector", async () => {
      await showInspector(page);
      const words = await page.getByTestId("inspector").innerText();
      got.inspectorHeading = flat(words, 260);
      got.inspectorSaysContentOnly = /Content only/.test(words) ? flat(words.slice(words.indexOf("Content only") - 0), 160) : null;
      got.inspectorOffersWhatAPersonTypes = /What a person types/.test(words);
    });
    const d = await storedDraft(page, o);
    got.inputsDeclared = d.inputs ?? null;
    await step(got, "type on the canvas", async () => {
      const fields = page.locator(".cl-canvas input:not([type=hidden]), .cl-canvas textarea");
      got.canvasFields = await fields.count();
      if (got.canvasFields) {
        got.canvasField = await fields.first().evaluate((e) => ({ readOnly: (e as HTMLInputElement).readOnly, disabled: (e as HTMLInputElement).disabled, type: (e as HTMLInputElement).type }));
        await fields.first().click({ timeout: 5000 });
        await page.keyboard.type("typed here");
        got.canvasAfterTyping = await fields.first().inputValue();
      }
    });
    await step(got, "read Details", async () => {
      await page.getByTestId("tab-design").click();
      const words = await page.getByTestId("inspector").innerText();
      const at = words.search(/person types|typed/i);
      got.detailsOnTyping = at < 0 ? null : flat(words.slice(Math.max(0, at - 160), at + 240), 400);
    });
    await step(got, "check and approve", async () => {
      if (await page.getByTestId("draft-run-checks").isVisible()) await page.getByTestId("draft-run-checks").click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /^(pass|fail)$/, { timeout: 60_000 });
      got.afterChecks = flat(await page.getByTestId("version-status").innerText(), 120);
      got.approveOffered = await page.getByTestId("draft-approve").isVisible();
      if (!got.approveOffered) {
        await page.getByTestId("tab-checks").click();
        got.checksSay = flat(await page.getByTestId("inspector").innerText(), 700);
        return;
      }
      await page.getByTestId("draft-approve").click();
      got.approvalDialog = flat(await page.getByTestId("approve-confirm").innerText(), 500);
      await page.getByTestId("approve-confirm-button").click();
      await expect(page.getByTestId("approve-confirm")).toBeHidden();
      got.afterApproval = flat(await page.getByTestId("version-status").innerText(), 120);
    });
    await step(got, "ask what an agent would use and try it", async () => {
      if (!got.afterApproval) return;
      await openAgents(page);
      got.agentsPage = flat(await page.getByTestId("agents-view").innerText(), 900);
      await tryIt(page, o.id);
      got.simulation = flat(await page.getByTestId("agent-simulation").innerText(), 1200);
      const typed = page.getByTestId("agent-simulation").locator("input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea");
      got.simulationFields = await typed.count();
      if (got.simulationFields) {
        await typed.first().fill("ada@example.com");
        got.simulationAfterTyping = flat(await page.getByTestId("agent-simulation").innerText(), 1200);
      }
    });
    note(got);
  });
}
