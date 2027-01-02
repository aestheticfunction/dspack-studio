/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md): what its page tests share. Two real tabs of one
 * browser, agent-free and local; every value is synthetic. Everything is done through the page's own controls, and storage
 * is read only to show what was written.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { A2UI_VERSION_KEY, expect, test } from "./a2ui-version";
import { newComposition, PROJECTS_KEY, settled, toProjects, WORKSPACE } from "./a6-3b";
import { start } from "./v5";
import { showInspector } from "./workspace";

export type Json = Record<string, any>;
export const WIDE = { width: 1440, height: 900 };

/** What a refusal says: another tab or window changed it, and a reload shows what is saved. */
export const CHANGED = /changed in another tab or window after this page loaded\. Reload the page to see what is saved/;
export const REMOVED = /removed in another tab or window after this page loaded\. Reload the page/;
/** Nothing a tab says of its own failed save may name another tab. */
export const ANOTHER_TAB = /another tab/;

/** Another tab of the same browser, at the A2UI version under test (the fixture sets it for the first tab only). */
export async function newTab(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  const version = (test.info().project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
  if (version !== "0.9.1") await page.addInitScript(([k, v]) => sessionStorage.setItem(k, v), [A2UI_VERSION_KEY, version] as const);
  return page;
}
export async function anotherTab(context: BrowserContext, options: Parameters<typeof start>[1] = {}): Promise<Page> {
  const page = await newTab(context);
  await page.setViewportSize(WIDE);
  await start(page, options);
  return page;
}

/** The notices, and every inline refusal, on screen now. */
export const said = async (page: Page) =>
  (await page.locator('[data-testid="notice"], [data-testid="toast"], [data-testid="authoring-notice"], [data-testid="import-error"], [role="alert"]').allInnerTexts()).join(" | ").replace(/\s+/g, " ");
export const refused = (page: Page, how: RegExp = CHANGED) => expect.poll(() => said(page), { message: "the page says another tab changed it, that this was not saved, and to reload" }).toMatch(how);

/** Dismisses every notice, so that what is said next is said of what is done next. */
export async function dismissAll(page: Page) {
  const dismiss = page.getByTestId("notice").getByRole("button", { name: /^Dismiss/ });
  while (await dismiss.count()) await dismiss.first().click();
  await expect(page.getByTestId("notice")).toHaveCount(0);
}

const AUTHORED = ["versions", "drafts", "promotions", "conversions"];
/** Every record of the project that holds its work, as stored (read in `page`). */
export const work = (page: Page, project: string) =>
  page.evaluate(
    ([id, ns, kinds]) =>
      Object.fromEntries(
        [...["vocab", "examples", "flows", "blocks"].map((k) => `composer.project.${k}.${id}`), ...(kinds as string[]).map((k) => `${ns}project.${id}.${k}`)].map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null),
      ) as Record<string, string>,
    [project, WORKSPACE, AUTHORED] as const,
  );
/** The Sample's own records. */
export const sampleWork = (page: Page) =>
  page.evaluate(([ns, kinds]) => Object.fromEntries((kinds as string[]).map((k) => [k, localStorage.getItem(`${ns}${k}`)]).filter(([, v]) => v !== null)) as Record<string, string>, [WORKSPACE, AUTHORED] as const);
export const draftsOf = async (page: Page, project: string): Promise<Json[]> => {
  const raw = (await work(page, project))[`${WORKSPACE}project.${project}.drafts`];
  return raw ? (JSON.parse(raw).data.drafts as Json[]) : [];
};
export const approvedOf = async (page: Page, project: string): Promise<Json[]> => {
  const raw = (await work(page, project))[`${WORKSPACE}project.${project}.versions`];
  return raw ? (JSON.parse(raw).data.approved as Json[]) : [];
};
export const list = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]") as Json[], PROJECTS_KEY);
export const names = async (page: Page) => (await list(page)).map((p) => p.name as string);

/** Another tab's last write has reached this one: what it reads of `key` is what `from` reads. */
export async function caughtUp(from: Page, to: Page, key: string) {
  const now = await from.evaluate((k) => localStorage.getItem(k), key);
  await expect.poll(() => to.evaluate((k) => localStorage.getItem(k), key)).toBe(now);
}

/** Open a composition of the open project, from its gallery, or from the library panel when one is open. */
export async function openComposition(page: Page, id: string) {
  await page.getByTestId("nav-compositions").click();
  const card = page.getByTestId(`gallery-open-${id}`);
  await expect(card.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
  if (await card.isVisible()) await card.click();
  else {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId(`library-item-${id}`).click();
  }
  await settled(page);
  await expect(page.getByTestId("version-status")).toBeVisible();
}
/** The first example's editor of the composition on screen. */
export async function toExample(page: Page) {
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("example-example").click();
  await expect(page.getByTestId("example-editor")).toBeVisible();
}
export async function editExample(page: Page, title: string) {
  await page.getByTestId("edit-example-title").fill(title);
  await page.getByTestId("edit-example-title").blur();
}
export const exampleTitle = (drafts: Json[], id: string) => drafts.find((d) => d.id === id)?.scenarios?.[0]?.title ?? null;

/** Two drafts in the open project; returns their ids. */
export async function twoDrafts(page: Page, project: string): Promise<[string, string]> {
  await newComposition(page, "Alpha");
  // With a composition open, New composition… is on the gallery.
  await page.getByTestId("gallery-open").first().click();
  await newComposition(page, "Beta");
  const ids = (await draftsOf(page, project)).map((d) => d.id as string);
  expect(ids).toHaveLength(2);
  return [ids[0]!, ids[1]!];
}

/** A journey of Build's list, shown with its Inspector. */
export async function openJourney(page: Page, id: string) {
  const row = page.getByTestId(`bw-journey-${id}`);
  if (!(await row.isVisible())) await page.getByTestId("bw-toggle-list").click();
  await row.click();
  if (!(await page.getByTestId("bw-journey-name").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(page.getByTestId("bw-journey-name")).toBeVisible();
}
export async function renameJourney(page: Page, id: string, to: string) {
  await openJourney(page, id);
  await page.getByTestId("bw-journey-name").fill(to);
  await page.getByTestId("bw-journey-name").press("Enter");
}
export async function openScreen(page: Page, id: string) {
  const row = page.getByTestId(`bw-screen-${id}`);
  if (!(await row.isVisible())) await page.getByTestId("bw-toggle-list").click();
  await row.click();
  await expect(row).toHaveAttribute("aria-current", "true");
}

/** Makes one of the design system's examples a screen of the project's own, as far as its confirmation. */
export async function copyExample(page: Page, id: string) {
  const examples = page.getByTestId("bw-examples");
  if (!(await examples.isVisible())) await page.getByTestId("bw-toggle-list").click();
  if (!(await examples.evaluate((d) => (d as HTMLDetailsElement).open))) await examples.locator("summary").click();
  await page.getByTestId(`bw-example-${id}`).click();
  await page.getByTestId("bw-make-mine").click();
  await page.getByTestId("bw-make-mine-confirm").click();
}

export { PROJECTS_KEY, settled, toProjects, WORKSPACE };

/* ------------------------------------------------------------------ the project list's lock, held by a third tab */

export async function holdList(page: Page) {
  await page.evaluate((name) => {
    const w = window as unknown as { __free?: () => void };
    void navigator.locks.request(name, () => new Promise<void>((free) => (w.__free = free)));
  }, PROJECTS_KEY);
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __free?: unknown }).__free)).toBe(true);
}
export const freeList = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __free?: () => void };
    w.__free?.();
    w.__free = undefined;
  });
/** No tab holds or waits for the list's lock. */
export const listIdle = (page: Page) =>
  expect.poll(() => page.evaluate(async (name) => { const q = await navigator.locks.query(); return [...(q.held ?? []), ...(q.pending ?? [])].filter((l) => l.name === name).length; }, PROJECTS_KEY)).toBe(0);

/* ------------------------------------------------------------------ two writes at the same moment, arranged */

/**
 * In every page, before the application: the page's next write of `key` is stopped after the application decided to make
 * it and before the browser does it, until the test lets it go. The page is stopped as a whole (a synchronous request), so
 * nothing the other tab writes meanwhile can reach it: this is two tabs writing at the same moment, with no race to win.
 */
export async function stoppable(context: BrowserContext) {
  await context.addInitScript(() => {
    const w = window as unknown as { __stopAt?: string };
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (this === localStorage && w.__stopAt === key) {
        w.__stopAt = undefined;
        const held = new XMLHttpRequest();
        held.open("GET", "/__held", false);
        held.send();
      }
      return setItem.call(this, key, value);
    };
  });
}
/** Arm `page`; `meanwhile` runs while its next write of `key` is stopped. Resolves once that write has been let go. */
export async function atTheSameMoment(page: Page, key: string, begin: () => Promise<unknown>, meanwhile: () => Promise<unknown>) {
  let done!: () => void;
  let failed!: (e: unknown) => void;
  const ran = new Promise<void>((resolve, reject) => ((done = resolve), (failed = reject)));
  await page.route("**/__held", async (route) => {
    try {
      await meanwhile();
      done();
    } catch (e) {
      failed(e);
    }
    await route.fulfill({ status: 200, body: "" });
  });
  await page.evaluate((k) => void ((window as unknown as { __stopAt?: string }).__stopAt = k), key);
  await Promise.all([begin(), ran]);
  await page.unroute("**/__held");
}
