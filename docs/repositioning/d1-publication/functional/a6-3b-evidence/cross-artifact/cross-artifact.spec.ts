/**
 * A6.3b cross-artifact evidence: what other builds do with an A6.3b copy and an A6.3b restored project (A6.3-D12: the
 * tested behaviour of the current artifacts, not the unverified behaviour of real historical builds). Storage moves
 * between origins only through this page's own localStorage, read in one and written in the other, as a person's
 * profile would carry it from one build to another; nothing in any build is changed. Synthetic values only.
 *
 * - R20  The default build's A6a notice is unchanged for an A6.3b copy.
 * - R23  The default build renames and opens a restored project; back in this build, its binding and records survive.
 * - N25  Main's experimental build removes every key of a restored project. What the default build's Remove leaves is
 *        never offered back by this build.
 */
import { expect, test, type Page } from "@playwright/test";
import { asUpload, closeArrived, local, restoreThroughChooser, seededCopy, toProjects } from "../../../../../../e2e/a6-3b";

const EXP = "http://localhost:3341";
const DEFAULT = "http://localhost:3342";
const BASE_EXP = "http://localhost:3343";
const NOT_KEPT = "This file has compositions; this build does not keep them.";
const A6A_NOTICE = (name: string) =>
  `Opened “${name}”. ${NOT_KEPT} This version of Composer imported the project without them; it works in this browser. The file you imported still has them; an export from this project will not include them.`;
const PROJECTS = "composer.projects.v1";

/** Replace this origin's localStorage with `stored`, and reload. */
async function carry(page: Page, origin: string, stored: Record<string, string>) {
  await page.goto(`${origin}/`);
  await page.evaluate((s) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, stored);
  await page.reload();
  await expect(page.getByTestId("nav-projects")).toBeVisible({ timeout: 30_000 });
}

/** A restored project in this branch's experimental build; returns its id and this origin's storage. */
async function restoredHere(page: Page) {
  await page.goto(`${EXP}/`);
  const { text } = await seededCopy(page, "Pilot copy");
  const was = (JSON.parse((await local(page))[PROJECTS]!) as Array<{ id: string }>).map((p) => p.id);
  await restoreThroughChooser(page, asUpload("Pilot copy", text));
  await closeArrived(page);
  const stored = await local(page);
  const id = (JSON.parse(stored[PROJECTS]!) as Array<{ id: string }>).map((p) => p.id).find((x) => !was.includes(x))!;
  return { id, stored, text };
}

const entryOf = (stored: Record<string, string>, id: string) => (JSON.parse(stored[PROJECTS] ?? "[]") as Array<Record<string, unknown>>).find((p) => p.id === id);
const keysOf = (stored: Record<string, string>, id: string) => Object.keys(stored).filter((k) => k.includes(id)).sort();
const RECORDS = (id: string) => ["promotions", "versions", "drafts", "conversions", "restore"].map((k) => `composer.experimental.workspace.project.${id}.${k}`);

test("R20: the default build's A6a notice is unchanged for an A6.3b copy", async ({ page }) => {
  await page.goto(`${EXP}/`);
  const { text } = await seededCopy(page, "Pilot copy");
  expect(JSON.parse(text).compositions.items.length).toBeGreaterThan(0);
  await page.goto(`${DEFAULT}/`);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles(asUpload("Pilot copy", text));
  await expect(page.getByTestId("notice")).toHaveText(A6A_NOTICE("Pilot copy"));
  await expect(page.getByTestId("what-arrived")).toHaveCount(0);
});

test("R23: the default build renames and opens a restored project; back in this build its binding and records survive", async ({ page }) => {
  const { id, stored } = await restoredHere(page);
  const source = entryOf(stored, id)!.source;
  expect(source).toEqual({ kind: "imported", compositions: { reference: "shadcn" } });

  await carry(page, DEFAULT, stored);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-rename-${id}`).click();
  await page.getByTestId(`project-rename-input-${id}`).fill("Pilot copy, renamed elsewhere");
  await page.getByTestId(`project-rename-input-${id}`).press("Enter");
  await expect(page.getByTestId(`project-open-${id}`)).toContainText("Pilot copy, renamed elsewhere");
  await page.getByTestId(`project-open-${id}`).click();
  await expect(page.getByTestId("project-context")).toContainText("Pilot copy, renamed elsewhere");
  const elsewhere = await local(page);
  const touched = entryOf(elsewhere, id)!;
  expect(touched.name).toBe("Pilot copy, renamed elsewhere");
  expect(touched.source).toEqual(source);
  for (const k of RECORDS(id)) expect(elsewhere[k], k).toBe(stored[k]);

  await carry(page, EXP, elsewhere);
  await toProjects(page);
  await expect(page.getByTestId(`project-${id}`)).toContainText("Pilot copy, renamed elsewhere");
  await expect(page.getByTestId(`project-${id}`)).toContainText("Restored copy");
  await page.getByTestId(`project-open-${id}`).click();
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("compositions-unavailable")).toHaveCount(0);
  await expect(page.getByTestId("composition-gallery").or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  const back = await local(page);
  expect(entryOf(back, id)!.source).toEqual(source);
  for (const k of RECORDS(id)) expect(back[k], k).toBe(stored[k]);
});

test("N25: main's experimental build removes every key of a restored project; what the default build's Remove leaves is never offered back", async ({ page }) => {
  test.skip(!process.env.BASE, "needs main's experimental artifact (BASE)");
  const { id, stored } = await restoredHere(page);
  expect(keysOf(stored, id).length).toBeGreaterThan(5);

  // Main's experimental build: its own Remove, from the card's menu.
  await carry(page, BASE_EXP, stored);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-menu-${id}`).click();
  await page.getByTestId(`project-delete-${id}`).click();
  await page.getByTestId(`project-delete-confirm-${id}`).click();
  await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
  const afterBase = await local(page);
  test.info().annotations.push({ type: "N25: keys left by main's experimental Remove", description: JSON.stringify(keysOf(afterBase, id)) });
  expect(keysOf(afterBase, id)).toEqual([]);

  // The default build's Remove, and what it leaves, carried back here.
  await carry(page, DEFAULT, stored);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-delete-${id}`).click();
  await page.getByTestId(`project-delete-confirm-${id}`).click();
  await expect(page.getByTestId(`project-open-${id}`)).toHaveCount(0);
  const afterDefault = await local(page);
  const left = keysOf(afterDefault, id);
  test.info().annotations.push({ type: "N25: keys left by the default build's Remove", description: JSON.stringify(left) });
  expect(entryOf(afterDefault, id)).toBeUndefined();

  await carry(page, EXP, afterDefault);
  await toProjects(page);
  await expect(page.getByTestId("restore-rows")).toHaveCount(0);
  await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
  // Never offered back, and nothing of it removed on a guess either.
  expect(keysOf(await local(page), id)).toEqual(left);
});
