/**
 * L-2 (docs/repositioning/d1-publication/functional/L-2.md): in-flight reference authorization and resolution, in the
 * page. Experimental build only, at A2UI 0.9.1 and 1.0, on Astryx and shadcn/ui. Agent-free and local; every value is
 * synthetic. Written to fail first against the build of 59ccf00's code.
 *
 * Each project starts from the records the real writers store (e2e/a6-3a-fixture.json). A person approves the ordinary
 * draft here, so it is usable by agents; the simulation (Agents, Try it) shows it once. Then Show it is pressed and held
 * with the existing gate (a5-gate.ts), which delays only the page's own hashing: the showing has read the authority to
 * authorize it, and its work after that read waits. Where to hold is measured in the build under test (as A5's lifecycle
 * specs do), never assumed. While it waits:
 *
 * - B0  nothing changes: released, the showing is drawn, a surface of its own (the control);
 * - B1  a person withdraws the version in another tab, and this tab is not told (its authority messages are held): the
 *       showing is never drawn and nothing is said as shown; it is refused as withdrawn and said, and stays refused once
 *       this tab is told;
 * - B2  the project's block information is made unreadable, at each moment of the showing's work after its
 *       authorization read in turn: the showing is never drawn and is refused with the gate's words; once the
 *       information reads again, Try it draws it (recovery by the existing rules).
 */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { gate, openAgents, otherTab } from "./a5-gate";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, openPublish, openVersionMenu } from "./workspace";

type Json = Record<string, any>;
type Ref = "astryx" | "shadcn";
const PREFIX = "composer.experimental.workspace.";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
const UNREADABLE = "{not json";
const keyOf = (id: string, kind: string) => `${PREFIX}project.${id}.${kind}`;
const put = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);

async function settled(page: Page) {
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

/** A project on `ref` with the fixture's records, reloaded. */
async function seeded(page: Page, ref: Ref, name: string): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  const r = FIXTURE[ref].records;
  await page.evaluate(
    ([entries]) => {
      for (const [k, v] of entries as Array<[string, string]>) localStorage.setItem(k, v);
    },
    [(["versions", "drafts", "promotions"] as const).map((k) => [keyOf(id, k), JSON.stringify(r[k])])] as const,
  );
  await page.reload();
  await settled(page);
  return id;
}

async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}

/** The ordinary draft approved here (usable by agents), then the simulation open on it, its first showing drawn. */
async function ready(page: Page, ref: Ref, name: string): Promise<{ id: string; c: string; v: number }> {
  const { ordinary: c, ordinaryDraft: v } = FIXTURE[ref].ids;
  const id = await seeded(page, ref, name);
  await openComposition(page, c);
  await chooseVersion(page, v);
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  await openPublish(page);
  await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true", { timeout: 30_000 });
  await tryIt(page, c, v);
  return { id, c, v };
}

async function tryIt(page: Page, c: string, v: number) {
  if (!(await page.getByTestId("agents-view").isVisible())) await openAgents(page);
  await expect(page.getByTestId(`discovery-eligible-${c}-${v}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`agents-try-${c}-${v}`).click();
  await expect(page.getByTestId("agent-simulation")).toBeVisible();
  await expect(surface(page)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("sim-show")).toHaveText("Show it");
}

const surface = (page: Page) => page.getByTestId("sim-surface");
/** The drawn surface's own id (a new one for every resolution), or null when nothing is drawn. */
const surfaceId = async (page: Page) => ((await surface(page).count()) ? await surface(page).getAttribute("data-surface") : null);

/**
 * How many digests a Show it makes after its first authority read, in this build: run it once unheld, with the gate's
 * log on, and count (A5's lifecycle specs measure the same way).
 */
async function digestsAfterShowRead(page: Page): Promise<number> {
  await page.evaluate(() => ((window as any).__g.events = []));
  await gate.log(page, true);
  await page.getByTestId("sim-show").click();
  await expect(page.getByTestId("sim-show")).toHaveText("Show it");
  await page.waitForTimeout(800);
  await gate.log(page, false);
  const events = await gate.events(page);
  const read = events.findIndex((e) => / read /.test(e));
  expect(read, "Show it read the authority").toBeGreaterThanOrEqual(0);
  return events.slice(read + 1).filter((e) => / digest /.test(e)).length;
}

/** Press Show it and hold its `k`th digest after its first authority read (1-based). */
async function holdShowAt(page: Page, k: number) {
  await gate.mode(page, "armed", 1, k - 1);
  await page.getByTestId("sim-show").click();
  await gate.waitQueued(page);
  await gate.mode(page, "pass");
}

/**
 * What the simulation says and shows once its work has finished. `drawn`: a surface from this showing is on the page
 * (its surface id is not the one drawn before it). The page does not repeat an unchanged "Shown: …", so what is said is
 * read for anything new, and the surface id decides whether this showing was drawn.
 */
async function outcome(page: Page, mark: number, before: string | null) {
  await expect(page.getByTestId("sim-show").or(page.getByTestId("sim-unavailable")).first()).toBeVisible();
  await page.waitForTimeout(1000);
  const said = (await gate.said(page)).slice(mark);
  const now = await surfaceId(page);
  return {
    said,
    drawn: now !== null && now !== before,
    surface: await surface(page).count(),
    unavailable: (await page.getByTestId("sim-unavailable").count()) ? ((await page.getByTestId("sim-unavailable").innerText()) ?? "").replace(/\s+/g, " ").trim() : null,
  };
}

async function withdrawVersion(b: Page, v: number) {
  await openVersionMenu(b);
  await b.getByTestId(`version-option-${v}`).click();
  await openPublish(b);
  await b.getByTestId("withdraw").click();
  await b.getByTestId("withdraw-confirm-button").click();
  await expect(b.getByTestId("approval-withdrawn")).toBeVisible({ timeout: 20_000 });
}

for (const ref of ["astryx", "shadcn"] as const)
  test.describe(`L-2 (${ref}): a showing held after its authorization`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await gate.install(page);
    });
    test.afterEach(async ({ page }) => {
      expect(await gate.errors(page).catch(() => [])).toEqual([]);
    });

    test(`B0 (${ref}) control: with nothing changed while it waits, the showing is drawn and said`, async ({ page }) => {
      test.setTimeout(240_000);
      await ready(page, ref, `L-2 B0 ${ref}`);
      const after = await digestsAfterShowRead(page);
      expect(after).toBeGreaterThan(0);
      const before = await surfaceId(page);
      expect(before).not.toBeNull();
      await holdShowAt(page, after);
      const mark = await gate.watch(page);
      await gate.drain(page);
      const o = await outcome(page, mark, before);
      expect(o.drawn, "this showing is drawn").toBe(true);
      expect(o.surface).toBe(1);
      expect(o.unavailable).toBeNull();
    });

    test(`B1 (${ref}): a withdrawal in another tab while the showing waits, this tab not yet told: never drawn; refused as withdrawn and said`, async ({ page, context }) => {
      test.setTimeout(300_000);
      const { c, v } = await ready(page, ref, `L-2 B1 ${ref}`);
      const other = await otherTab(context, c);
      const after = await digestsAfterShowRead(page);
      // This tab is not told of the other tab's change: only its own reads can see it.
      await gate.holdBroadcast(page, true);
      const before = await surfaceId(page);
      await holdShowAt(page, after);
      await withdrawVersion(other, v);
      const mark = await gate.watch(page);
      await gate.drain(page);
      const o = await outcome(page, mark, before);
      expect(o.drawn, `drawn after the withdrawal; said: ${JSON.stringify(o.said)}`).toBe(false);
      expect(o.said.some((x) => /^Shown:/.test(x)), "nothing is said as shown").toBe(false);
      expect(o.surface, "nothing is left drawn").toBe(0);
      expect(o.unavailable ?? "").toContain("withdrawn");
      expect(o.said.at(-1) ?? "").toMatch(/No other version is used in its place\.$/);
      // Told now: it stays refused.
      expect(await gate.deliver(page)).toBeGreaterThan(0);
      await page.waitForTimeout(1500);
      await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn");
      await expect(surface(page)).toHaveCount(0);
      await other.close();
    });

    test(`B2 (${ref}): the block information becomes unreadable at each moment of the showing's work after its authorization read: never drawn; refused; drawn again once it reads`, async ({ page }) => {
      test.setTimeout(600_000);
      const { id, c, v } = await ready(page, ref, `L-2 B2 ${ref}`);
      const good = (await page.evaluate((k) => localStorage.getItem(k), keyOf(id, "promotions")))!;
      const after = await digestsAfterShowRead(page);
      const results: Json[] = [];
      for (let k = 1; k <= after; k++) {
        const before = await surfaceId(page);
        await holdShowAt(page, k);
        await put(page, keyOf(id, "promotions"), UNREADABLE);
        const mark = await gate.watch(page);
        await gate.drain(page);
        const o = await outcome(page, mark, before);
        results.push({ k, of: after, drawn: o.drawn, surface: o.surface, unavailable: o.unavailable, said: o.said.at(-1) ?? null });
        // Readable again; from Agents, Try it decides by the existing rules and draws it.
        await put(page, keyOf(id, "promotions"), good);
        await page.getByTestId("simulation-back").click();
        await tryIt(page, c, v);
      }
      test.info().annotations.push({ type: "positions", description: JSON.stringify(results) });
      for (const r of results) {
        expect(r.drawn, `held at digest ${r.k} of ${r.of}: drawn across the change`).toBe(false);
        expect(r.surface, `held at digest ${r.k} of ${r.of}`).toBe(0);
        expect(r.unavailable ?? "", `held at digest ${r.k} of ${r.of}`).toContain("block information");
      }
    });
  });
