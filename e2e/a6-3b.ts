/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md): shared helpers for the Save a copy, Restore a copy and
 * What arrived browser specs. Everything goes through the page's own controls and the browser's own file chooser and
 * download, as a person does; storage is read only to show what was written.
 */
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { expect, type Browser, type Page, type TestInfo } from "@playwright/test";
import { newProject, start } from "./v5";

export const PROJECTS_KEY = "composer.projects.v1";
export const WORKSPACE = "composer.experimental.workspace.";

export async function toProjects(page: Page) {
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("import-project")).toBeVisible();
}

export const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

/** A new composition in the open project, through its Compositions gallery. A draft, v1. */
export async function newComposition(page: Page, name: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  // The first purpose this design system's contract offers (each system names its own intents).
  const purpose = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].find((o) => o.value && !o.disabled)?.value ?? "");
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

/** The id of the last project with this name in the stored list. */
export const idOf = (page: Page, name: string) =>
  page.evaluate(([key, n]) => (JSON.parse(localStorage.getItem(key!) ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, [PROJECTS_KEY, name] as const);

/** Open the Save a copy dialog from a card's menu (Projects) or from the chip (inside the project). */
export async function openSave(page: Page, from: { card: string } | "chip") {
  if (from === "chip") {
    await page.getByTestId("project-context").click();
    await page.getByTestId("project-export").click();
  } else {
    await page.getByTestId(`project-menu-${from.card}`).click();
    await page.getByTestId(`project-export-${from.card}`).click();
  }
  const dialog = page.getByTestId("save-copy-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("save-ready").or(dialog.getByTestId("save-blocked")).or(dialog.getByTestId("save-unavailable")).or(dialog.getByTestId("save-unsettled"))).toBeVisible({ timeout: 30_000 });
  return dialog;
}

/** Press the dialog's own action and return the downloaded file's text and name. */
export async function download(page: Page, action: "save-confirm" | "save-fallback-confirm" = "save-confirm") {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId(action).click()]);
  return { text: await readFile((await file.path())!, "utf8"), name: file.suggestedFilename() };
}

export const asUpload = (name: string, body: unknown) => ({
  name: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.composerproject.json`,
  mimeType: "application/json",
  buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body, null, 2)),
});

/** Restore through the page's own button and the browser's file chooser. */
export async function restoreThroughChooser(page: Page, upload: ReturnType<typeof asUpload>) {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles(upload);
}

/** What arrived, open; closed by its own button. */
export async function closeArrived(page: Page) {
  const dialog = page.getByTestId("what-arrived");
  await expect(dialog).toBeVisible();
  await page.getByTestId("what-arrived-close").click();
  await expect(dialog).toHaveCount(0);
}

/** Every localStorage key, and its text. */
export const local = (page: Page) =>
  page.evaluate(() => {
    // A test that patched Storage keeps the original methods here; the test reads around its own fault.
    const get = ((window as unknown as { __orig?: { getItem: Storage["getItem"] } }).__orig?.getItem ?? Storage.prototype.getItem) as Storage["getItem"];
    return Object.fromEntries(Object.keys(localStorage).map((k) => [k, get.call(localStorage, k)!])) as Record<string, string>;
  });

/** The page has no horizontal overflow, and the element is inside the viewport's width. */
export async function fitsWidth(page: Page, testId: string) {
  const r = await page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
    return { left: el.left, right: el.right, vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth };
  }, testId);
  expect(r.sw).toBeLessThanOrEqual(r.vw);
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeLessThanOrEqual(r.vw);
}

/** Press Tab until the element with this test id has focus (at most `max` presses). */
export async function tabTo(page: Page, testId: string, max = 60) {
  for (let i = 0; i < max; i++) {
    if ((await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null)) === testId) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${testId}`);
}

export const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null);

/* ------------------------------------------------------------------ a source project, as the real writers store it */


type Json = Record<string, any>;
export type Ref = "astryx" | "shadcn";
const CONTRACTS: Record<Ref, string> = { astryx: "../apps/composer/astryx-project/astryx.dspack.json", shadcn: "../apps/composer/shadcn-v3-project/shadcn-ui.dspack.json" };
export const contractOf = (ref: Ref) => JSON.parse(readFileSync(new URL(CONTRACTS[ref], import.meta.url), "utf8")) as Json;
/** A6.3a's fixture: the records the real writers store (kept equal to them by its unit test). */
export const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number; promoted: string; promotedFinal: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
export const NAMES: Record<Ref, Record<string, string>> = {
  astryx: { "hotel-results": "Hotel results", "records-table": "Record manager", "guide-steps": "Step-by-step guide" },
  shadcn: { "notification-settings": "Notification settings", "records-table": "Record manager", "guide-steps": "Step-by-step guide" },
};
export const KEPT = { id: "ex.a6-3b-kept", name: "Kept order screen" };
/** A twelve-step journey over the design system's own examples and the kept screen. */
export function journeyFor(ref: Ref) {
  const ids = [KEPT.id, ...(contractOf(ref).examples as Array<{ id: string }>).map((e) => e.id)];
  return { id: "flow.a6-3b", name: "Twelve steps", steps: Array.from({ length: 12 }, (_, i) => ({ id: `step.${i + 1}`, title: `Step ${i + 1}`, surfaceId: ids[i % ids.length]!, ...(i === 11 ? { terminal: true } : {}) })) };
}
export const workspaceKey = (id: string, kind: string) => `${WORKSPACE}project.${id}.${kind}`;

/**
 * Write a project's kept screen, journey and composition records where and as the application and the workspace store
 * them, and reload. The project itself was made through New project.
 */
export async function seedProject(page: Page, ref: Ref, id: string, records: Partial<Record<"versions" | "drafts" | "promotions" | "conversions", Json | string | null>> = FIXTURE[ref].records) {
  const example = (contractOf(ref).examples as Json[])[0]!;
  const entries: Array<[string, string | null]> = [
    [`composer.project.examples.${id}`, JSON.stringify([{ ...example, id: KEPT.id, name: KEPT.name }])],
    [`composer.project.flows.${id}`, JSON.stringify([journeyFor(ref)])],
    ...Object.entries(records).map(([kind, v]) => [workspaceKey(id, kind), v === null ? null : typeof v === "string" ? v : JSON.stringify(v)] as [string, string | null]),
  ];
  await page.evaluate((list) => {
    for (const [k, v] of list) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  }, entries);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

/** A second, empty browser profile on the same build, at the test's A2UI version: "another browser". */
export async function freshPage(browser: Browser, info: TestInfo) {
  const context = await browser.newContext({ ...info.project.use.contextOptions, baseURL: info.project.use.baseURL, acceptDownloads: true });
  const v = (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
  if (v !== "0.9.1") await context.addInitScript(([k, x]) => sessionStorage.setItem(k!, x!), ["composer.experimental.workspace.a2uiVersion", v] as const);
  return { context, page: await context.newPage() };
}

/** Every IndexedDB database's name. */
export const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? "").sort());

/** A copy of a seeded project, saved through the real Save a copy dialog from its card; the page is left on Projects. */
export async function seededCopy(page: Page, name: string, ref: Ref = "shadcn", started = false): Promise<{ id: string; text: string }> {
  if (!started) await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  await seedProject(page, ref, id);
  await toProjects(page);
  await openSave(page, { card: id });
  const { text } = await download(page);
  return { id, text };
}

export const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
export const storedKeys = async (page: Page) => Object.keys(await local(page)).sort();
export const listedIds = async (page: Page) => (JSON.parse((await local(page))[PROJECTS_KEY] ?? "[]") as Array<{ id: string }>).map((p) => p.id);
/** The ids that keys in `after` name and keys in `before` do not. */
export const newIds = (before: string[], after: string[]) => [...new Set(after.filter((k) => !before.includes(k)).map((k) => k.match(UUID)?.[0]).filter(Boolean) as string[])];
/** Every key of one project id, without the view state a page writes when it is shown. */
export const keysOf = async (page: Page, id: string) => Object.keys(await local(page)).filter((k) => k.includes(id) && !/\.(view|library|context)$/.test(k)).sort();
