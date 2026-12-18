/**
 * A6.3a supplemental correction (R-1; A6-DECISIONS.md, section 13), in the page. Experimental build only, at A2UI 0.9.1
 * and 1.0, on Astryx and shadcn/ui. Agent-free and local; every value is synthetic. Records are the real writers'
 * (e2e/a6-3a-fixture.json, kept equal to them by experimental/workspace/a6-3a-promotion-safety.test.ts).
 *
 * - R-1  New composition from a page that loaded before another tab discarded a block-made draft, with its block
 *        information, through the real Discard: the new composition is refused with reload guidance, nothing is
 *        written, and after a reload the discarded draft stays discarded.
 * - R-1  Convert a screen (Build). Build's own flow reads the project afresh when Make the draft is chosen, so a page
 *        that loaded earlier is not what it stores from; what it is exposed to is a write landing while it prepares,
 *        after that fresh read. A real tab's timing cannot be held at that moment in a page, so the write of another
 *        tab's Discard (the drafts record without the block-made draft, the block information without its entry) is
 *        made in the page the moment Build's flow reads the conversions record, the last record of its fresh read:
 *        Make the draft is refused with reload guidance, nothing else is written, and after a reload the discarded
 *        draft stays discarded. The control: the same project, nothing written meanwhile, is converted as before.
 * - F-4  The empty-project notice. A project with no composition always shows the gallery's empty state
 *        (library.tsx: `galleryOn`), so the canvas's own empty state cannot be reached in a project. Every route that
 *        ends with no composition (a discard from the editor at a wide and at a narrow width, and a reload with the
 *        editor remembered) is shown to land there, with the discard's outcome shown and announced, and never on a
 *        canvas without it.
 */
import { readFileSync } from "node:fs";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { openVersionMenu } from "./workspace";

type Json = Record<string, any>;
type Ref = "astryx" | "shadcn";
const PREFIX = "composer.experimental.workspace.";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number; promoted: string; promotedFinal: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
const UNREADABLE = "{not json";
const keyOf = (id: string, kind: string) => `${PREFIX}project.${id}.${kind}`;

const settled = (page: Page) => expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const put = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);
/** What the polite live regions hold now (what a screen reader is given). */
const announced = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[aria-live="polite"]')].map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim()).filter(Boolean));
const draftIds = async (page: Page, id: string) => (JSON.parse((await stored(page, keyOf(id, "drafts"))) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id as string);
const entryIds = async (page: Page, id: string) => (JSON.parse((await stored(page, keyOf(id, "promotions"))) ?? "{}").data?.promoted ?? []).map((p: Json) => p.composition as string);
/** Every key of this project, and its bytes. */
const projectRecords = (page: Page, id: string) =>
  page.evaluate((prefix) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix)).sort().map((k) => [k, localStorage.getItem(k)])), `${PREFIX}project.${id}.`);

/** A project on `ref` with these records (a null value leaves none), reloaded. */
async function seeded(page: Page, ref: Ref, name: string, records: Record<"versions" | "drafts" | "promotions", string | null>): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  await page.evaluate(
    ([entries]) => {
      for (const [k, v] of entries as Array<[string, string | null]>) {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      }
    },
    [Object.entries(records).map(([kind, v]) => [keyOf(id, kind), v])] as const,
  );
  await page.reload();
  await settled(page);
  return id;
}
const full = (ref: Ref) => Object.fromEntries((["versions", "drafts", "promotions"] as const).map((k) => [k, JSON.stringify(FIXTURE[ref].records[k])])) as Record<"versions" | "drafts" | "promotions", string>;
/** The fixture with the block-made draft as the project's only composition: its draft and its entry, nothing else. */
function single(ref: Ref): Record<"versions" | "drafts" | "promotions", string | null> {
  const r = structuredClone(FIXTURE[ref].records);
  const promoted = FIXTURE[ref].ids.promoted;
  r.drafts.data.drafts = r.drafts.data.drafts.filter((d: Json) => d.id === promoted);
  r.promotions.data.promoted = r.promotions.data.promoted.filter((p: Json) => p.composition === promoted);
  return { versions: null, drafts: JSON.stringify(r.drafts), promotions: JSON.stringify(r.promotions) };
}

async function gallery(page: Page) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const g = page.getByTestId("composition-gallery");
  await expect(g.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await g.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(g).toBeVisible({ timeout: 30_000 });
}
async function openComposition(page: Page, c: string) {
  await gallery(page);
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
async function discardShown(page: Page) {
  await openVersionMenu(page);
  await page.getByTestId("version-discard").click();
  await page.getByTestId("discard-confirm-button").click();
}

/** Another tab of the same browser: the same storage, its own page, set up as `start` sets up the first. */
async function anotherTab(context: BrowserContext): Promise<Page> {
  const other = await context.newPage();
  await other.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await other.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"], blocks: true }) }));
  await other.goto("/");
  await settled(other);
  return other;
}

/** A screen kept in Build that Convert makes a draft from, on each design system (as in the R-1 unit tests). */
const KEPT: Record<Ref, { from: string; id: string; name: string }> = {
  astryx: { from: "ex.signup-basic", id: "ex.kept-r1", name: "Sign up" },
  shadcn: { from: "ex.order-detail-summary", id: "ex.kept-r1", name: "Order detail" },
};
/**
 * Before the page's own scripts: once armed (`__r1`), the first read of the armed key writes the armed records first,
 * as another tab's writes landing at that moment would, and counts that it did (`__r1Fired`).
 */
const LANDING = () => {
  const w = window as unknown as { __r1: { key: string; writes: Array<[string, string]> } | null; __r1Fired: number };
  w.__r1 = null;
  w.__r1Fired = 0;
  const read = Storage.prototype.getItem;
  Storage.prototype.getItem = function (this: Storage, key: string) {
    const armed = w.__r1;
    if (armed && this === window.localStorage && key === armed.key) {
      w.__r1 = null;
      for (const [k, v] of armed.writes) Storage.prototype.setItem.call(this, k, v);
      w.__r1Fired += 1;
    }
    return read.call(this, key);
  };
};
/** The records another tab's Discard of `composition` leaves: its draft and its block information entry gone. */
async function discardedRecords(page: Page, id: string, composition: string): Promise<Array<[string, string]>> {
  const drafts = JSON.parse((await stored(page, keyOf(id, "drafts")))!);
  const promotions = JSON.parse((await stored(page, keyOf(id, "promotions")))!);
  drafts.data.drafts = drafts.data.drafts.filter((d: Json) => d.id !== composition);
  promotions.data.promoted = promotions.data.promoted.filter((p: Json) => p.composition !== composition);
  return [
    [keyOf(id, "drafts"), JSON.stringify(drafts)],
    [keyOf(id, "promotions"), JSON.stringify(promotions)],
  ];
}
/** A project with the fixture's records and one kept screen, in Build, on that screen, its conversion dialog read. */
async function convertible(page: Page, ref: Ref, name: string): Promise<string> {
  // Wide enough for Build's list of screens to show beside the screen (as the A3 conversion tests run it).
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(LANDING);
  const id = await seeded(page, ref, name, full(ref));
  await seed(page, id, { screens: [screen(KEPT[ref].from, KEPT[ref].id, KEPT[ref].name, ref)] });
  await page.getByTestId(`bw-screen-${KEPT[ref].id}`).click();
  await expect(page.getByTestId(`bw-screen-${KEPT[ref].id}`)).toHaveAttribute("aria-current", "true");
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert")).toBeVisible();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  return id;
}

for (const ref of ["astryx", "shadcn"] as const) {
  const { promoted } = FIXTURE[ref].ids;

  test.describe(`A6.3a R-1 (${ref})`, () => {
    test(`R-1 (${ref}): New composition from a page that loaded before another tab's Discard: refused with reload guidance, nothing written, the discarded draft stays discarded`, async ({ page, context }) => {
      test.setTimeout(300_000);
      const id = await seeded(page, ref, `A6.3a R-1 ${ref}`, full(ref));
      await gallery(page);
      // Another tab discards the block-made draft through the real Discard, which removes its block information too.
      const other = await anotherTab(context);
      await openComposition(other, promoted);
      await discardShown(other);
      await expect.poll(() => draftIds(page, id), { timeout: 30_000 }).not.toContain(promoted);
      expect(await entryIds(page, id), "the other tab's Discard removed its block information").not.toContain(promoted);
      await other.close();
      const before = await projectRecords(page, id);
      // This page still holds the draft it loaded. New composition:
      await page.getByTestId("new-composition-open").click();
      await page.getByTestId("new-composition-name").fill("Made in a stale tab");
      const purpose = page.getByTestId("new-composition-purpose");
      const first = await purpose.evaluate((s: HTMLSelectElement) => [...s.options].find((o) => o.value && !o.disabled)?.value ?? "");
      await purpose.selectOption(first);
      await page.getByTestId("new-composition-create").click();
      const problem = page.getByTestId("new-composition-problem");
      const form = page.getByTestId("new-composition-form");
      await expect.poll(async () => (await problem.count()) > 0 || (await form.count()) === 0, { timeout: 30_000 }).toBe(true);
      expect(await draftIds(page, id), "the discarded block-made draft is not stored again").not.toContain(promoted);
      expect(await projectRecords(page, id), "nothing written").toEqual(before);
      await expect(problem, "refused, in the dialog").toBeVisible();
      await expect(problem).toContainText("block information changed in another tab or window");
      await expect(problem).toContainText("Reload the page");
      await expect(problem).toContainText("No composition was made");
      await page.getByTestId("new-composition-cancel").click();
      await page.reload();
      await settled(page);
      await gallery(page);
      await expect(page.getByTestId(`gallery-card-${FIXTURE[ref].ids.ordinary}`)).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId(`gallery-card-${promoted}`), "after a reload, the discarded draft stays discarded").toHaveCount(0);
    });

    test(`R-1 control (${ref}): New composition in a current page is made and opened, as before`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await seeded(page, ref, `A6.3a R-1 control ${ref}`, full(ref));
      await gallery(page);
      await page.getByTestId("new-composition-open").click();
      await page.getByTestId("new-composition-name").fill("Made in a current tab");
      const purpose = page.getByTestId("new-composition-purpose");
      const first = await purpose.evaluate((s: HTMLSelectElement) => [...s.options].find((o) => o.value && !o.disabled)?.value ?? "");
      await purpose.selectOption(first);
      await page.getByTestId("new-composition-create").click();
      await expect(page.getByTestId("new-composition-form")).toHaveCount(0, { timeout: 30_000 });
      await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
      await expect.poll(() => draftIds(page, id), { timeout: 30_000 }).toContain("made-in-a-current-tab");
      expect(await draftIds(page, id), "the block-made draft is kept").toContain(promoted);
      expect(await entryIds(page, id), "and its block information").toContain(promoted);
    });

    test(`R-1 (${ref}): Convert a screen: another tab's Discard lands while Build's flow prepares, after its fresh read: refused with reload guidance, nothing else written, the discarded draft stays discarded`, async ({ page }) => {
      test.setTimeout(300_000);
      const id = await convertible(page, ref, `A6.3a R-1 convert ${ref}`);
      const writes = await discardedRecords(page, id, promoted);
      const before = await projectRecords(page, id);
      const landed = { ...before, ...Object.fromEntries(writes) };
      await page.evaluate(([key, w]) => ((window as unknown as { __r1: unknown }).__r1 = { key, writes: w }), [keyOf(id, "conversions"), writes] as const);
      await page.getByTestId("bw-convert-make").click();
      const failed = page.getByTestId("bw-convert-failed");
      await expect.poll(async () => (await failed.count()) > 0 || (await page.getByTestId("bw-convert").count()) === 0, { timeout: 30_000 }).toBe(true);
      expect(await page.evaluate(() => (window as unknown as { __r1Fired: number }).__r1Fired), "the other tab's Discard landed once, during Build's fresh read").toBe(1);
      expect(await draftIds(page, id), "the discarded block-made draft is not stored again").not.toContain(promoted);
      expect(await projectRecords(page, id), "nothing written but the other tab's Discard").toEqual(landed);
      await expect(failed, "refused, in the dialog").toBeVisible();
      await expect(failed).toContainText("The draft was not made: this project’s block information changed in another tab or window");
      await expect(failed).toContainText("Reload the page");
      await expect(failed).toContainText("Nothing was changed.");
      await page.getByTestId("bw-convert-cancel").click();
      await page.reload();
      await settled(page);
      await gallery(page);
      await expect(page.getByTestId(`gallery-card-${FIXTURE[ref].ids.ordinary}`)).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId(`gallery-card-${promoted}`), "after a reload, the discarded draft stays discarded").toHaveCount(0);
    });

    test(`R-1 control (${ref}): Convert a screen with nothing written meanwhile: the draft is made and opened, as before`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await convertible(page, ref, `A6.3a R-1 convert control ${ref}`);
      const before = await draftIds(page, id);
      await page.getByTestId("bw-convert-make").click();
      await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
      await expect.poll(async () => (await draftIds(page, id)).length, { timeout: 30_000 }).toBe(before.length + 1);
      expect(await draftIds(page, id), "the block-made draft is kept").toContain(promoted);
      expect(await entryIds(page, id), "and its block information").toContain(promoted);
      const conversions = JSON.parse((await stored(page, keyOf(id, "conversions"))) ?? "null");
      expect(conversions?.data?.converted?.length, "the conversion is recorded").toBe(1);
    });

    for (const width of ["wide", "narrow"] as const) {
      test(`F-4 (${ref}, ${width}): the only composition discarded from the editor: the gallery's empty state, with the outcome shown and announced; never a canvas without it`, async ({ page }) => {
        test.setTimeout(240_000);
        if (width === "narrow") await page.setViewportSize({ width: 390, height: 844 });
        const id = await seeded(page, ref, `A6.3a F-4 ${ref} ${width}`, single(ref));
        await openComposition(page, promoted);
        await put(page, keyOf(id, "promotions"), UNREADABLE);
        await discardShown(page);
        await expect.poll(() => draftIds(page, id), { timeout: 30_000 }).not.toContain(promoted);
        await expect(page.getByTestId("project-empty"), "the gallery's empty state").toBeVisible();
        await expect(page.locator(".cl-canvas"), "no canvas is drawn for a project with no composition").toHaveCount(0);
        await expect(page.getByTestId("empty-open-list"), "the canvas's empty state is not drawn").toHaveCount(0);
        const notice = page.getByTestId("project-empty").getByTestId("authoring-notice");
        await expect(notice, "the discard's outcome, with no composition left").toBeVisible();
        await expect(notice).toContainText("block information");
        await expect(notice).toContainText("left as it is");
        await expect.poll(async () => (await announced(page)).join(" | "), { timeout: 10_000 }).toMatch(/discarded.*block information/);
        expect(await stored(page, keyOf(id, "promotions")), "the record is kept").toBe(UNREADABLE);
        // Reloaded with the editor remembered (written so, whatever the discard left): still the gallery's empty state,
        // with nothing to report (a notice belongs to the session that made it).
        const prefs = JSON.parse((await stored(page, keyOf(id, "library"))) ?? "null");
        expect(prefs?.data, "this project's Compositions preferences are stored").toBeTruthy();
        prefs.data.opened = "editor";
        await put(page, keyOf(id, "library"), JSON.stringify(prefs));
        await page.reload();
        await settled(page);
        await page.getByTestId("nav-compositions").click();
        await expect(page.getByTestId("project-empty")).toBeVisible({ timeout: 30_000 });
        await expect(page.locator(".cl-canvas")).toHaveCount(0);
        await expect(page.getByTestId("empty-open-list")).toHaveCount(0);
      });
    }
  });
}
