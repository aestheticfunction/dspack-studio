/**
 * REVIEW-ONLY probe (not part of PR #196). The "one-showing" recovery visibility limitation, observed in two real
 * pages of one browser context against the experimental artifact built from 6c9f2fe.
 *
 * P1  A restore left "staged" (its tab reloaded while it waited for the project list). While another page HOLDS that
 *     restore's Web Lock, Projects shown here offers no row and changes nothing; once the lock is free, the next
 *     showing offers the row, and Finish restoring lists the project with all of its content.
 * P2  Natural collisions: both pages reload at the same moment and this page shows Projects at once (no wait for
 *     idleness). How often is the row missing on that showing, and is it always there on the next one?
 * P3  With no row on the showing, what does the page offer the designer? (Is there any "Check again" without a row?)
 */
import type { BrowserContext, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { start } from "./v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, keysOf, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "./a6-3b";

const OUT = process.env.REVIEW_OBS ?? "/tmp/zz-review-one-showing.txt";
const note = (line: string) => appendFileSync(OUT, line + "\n");
const NAME = "Pilot copy";
const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
const contentOf = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();

async function second(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await start(page, { blocks: true });
  await toProjects(page);
  return page;
}
const hold = (page: Page, name: string) =>
  page.evaluate(
    (n) =>
      new Promise<void>((granted) => {
        void navigator.locks.request(n, () => {
          granted();
          return new Promise<void>((free) => ((window as unknown as Record<string, unknown>).__free = free));
        });
      }),
    name,
  );
const free = (page: Page) => page.evaluate(() => (window as unknown as { __free: () => void }).__free());
const journalOf = async (page: Page, id: string) => {
  const text = (await local(page))[`${WORKSPACE}project.${id}.restoring`];
  return text ? (JSON.parse(text) as { data: { stage: string } }).data : null;
};
const lockIdle = (page: Page, name: string) =>
  expect
    .poll(() => page.evaluate(async (n) => { const q = await navigator.locks.query(); return [...(q.held ?? []), ...(q.pending ?? [])].filter((l) => l.name === n).length; }, name), { timeout: 30_000 })
    .toBe(0);

/** Leave one restore "staged" and unlisted: page b starts it while `page` holds the project list's lock, then reloads. */
async function leaveStaged(page: Page, b: Page, text: unknown): Promise<string> {
  await hold(page, PROJECTS_KEY);
  const before = await storedKeys(page);
  await restoreThroughChooser(b, asUpload(NAME, text));
  let id = "";
  await expect.poll(async () => (id = newIds(before, (await storedKeys(page)).filter((k) => k.endsWith(".restoring")))[0] ?? ""), { timeout: 30_000 }).not.toBe("");
  await expect.poll(async () => (await journalOf(page, id))?.stage, { timeout: 30_000 }).toBe("staged");
  await b.reload();
  await expect(b.getByTestId("build-frame")).toBeVisible();
  await free(page);
  await lockIdle(page, `composer.experimental.restore.${id}`);
  return id;
}

test.describe("REVIEW: one-showing recovery visibility", () => {
  test("P1, P3: lock held elsewhere: no row and nothing changed; free: the row on the next showing; Finish restoring lists it", async ({ page, context }) => {
    test.setTimeout(300_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);
    const id = await leaveStaged(page, b, pilot.text);
    const lock = `composer.experimental.restore.${id}`;
    const snapshot = await local(page);
    /** Keys whose value differs from the snapshot; and whether any of them is this restore's. */
    const changedKeys = async () => {
      const now = await local(page);
      return [...new Set([...Object.keys(snapshot), ...Object.keys(now)])].filter((k) => snapshot[k] !== now[k]).sort();
    };

    // Held by the other page: this page's showing leaves it alone.
    await hold(b, lock);
    await page.getByTestId("nav-compositions").click();
    await toProjects(page);
    await page.waitForTimeout(3000);
    const rowsHeld = await page.getByTestId("restore-rows").count();
    const checkAgainButtons = await page.getByRole("button", { name: /Check again/ }).count();
    const said = await page.getByText(/did not finish/).count();
    const changed = await changedKeys();
    const unchanged = changed.filter((k) => k.includes(id)).length === 0;
    note(`P1 held: restore-rows=${rowsHeld} "did not finish" texts=${said} this restore's keys unchanged=${unchanged} listed=${(await listedIds(page)).includes(id)}`);
    note(`P1 held: other keys that changed while navigating (none is the restore's)=${JSON.stringify(changed.map((k) => k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, "<id>")))}`);
    note(`P3 held: "Check again" buttons on the page with no row=${checkAgainButtons}`);
    expect(rowsHeld).toBe(0);
    expect(unchanged).toBe(true);

    // Still held, the page reloaded: still nothing, still unchanged (however long it is held).
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await toProjects(page);
    await page.waitForTimeout(2000);
    note(`P1 held, after reload: restore-rows=${await page.getByTestId("restore-rows").count()} content keys kept=${JSON.stringify((await keysOf(page, id)).filter((k) => !k.endsWith(".restoring"))) === JSON.stringify(contentOf(id))}`);
    expect(await page.getByTestId("restore-rows").count()).toBe(0);

    // Free: the SAME showing does not update by itself...
    await free(b);
    await lockIdle(page, lock);
    await page.waitForTimeout(3000);
    const sameShowing = await page.getByTestId("restore-rows").count();
    note(`P1 freed, same showing after 3 s (no navigation): restore-rows=${sameShowing}`);
    // ...the next showing offers it.
    await page.getByTestId("nav-compositions").click();
    await toProjects(page);
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toHaveAttribute("data-id", id);
    note(`P1 freed, next showing: row text="${(await row.innerText()).replace(/\s+/g, " ")}"`);
    await page.getByTestId(`restore-finish-${id}`).click();
    await closeArrived(page);
    expect(await listedIds(page)).toContain(id);
    expect(await keysOf(page, id)).toEqual(contentOf(id));
    note(`P1 Finish restoring: listed=true keys=${(await keysOf(page, id)).length}`);
  });

  test("P2: natural collisions when both pages reload together and Projects is shown at once", async ({ page, context }) => {
    test.setTimeout(600_000);
    const pilot = await seededCopy(page, NAME);
    const b = await second(context);
    const id = await leaveStaged(page, b, pilot.text);
    const lock = `composer.experimental.restore.${id}`;
    const N = Number(process.env.REVIEW_REPS ?? 25);
    let missing = 0;
    let recovered = 0;
    for (let i = 0; i < N; i++) {
      // Both documents reload at once; this page goes to Projects the moment its bar has settled.
      await Promise.all([b.reload(), page.reload()]);
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await page.getByTestId("nav-projects").click();
      await expect(page.getByTestId("import-project")).toBeVisible();
      let shown = true;
      try {
        await expect(page.getByTestId("restore-row-did-not-finish")).toHaveAttribute("data-id", id, { timeout: 5000 });
      } catch {
        shown = false;
      }
      if (!shown) {
        missing++;
        await lockIdle(page, lock);
        await page.getByTestId("nav-compositions").click();
        await toProjects(page);
        try {
          await expect(page.getByTestId("restore-row-did-not-finish")).toHaveAttribute("data-id", id, { timeout: 5000 });
          recovered++;
        } catch {
          /* counted below */
        }
      }
      expect((await keysOf(page, id)).filter((k) => !k.endsWith(".restoring"))).toEqual(contentOf(id));
      expect(await listedIds(page)).not.toContain(id);
      expect((await journalOf(page, id))?.stage).toBe("staged");
    }
    note(`P2 ${N} simultaneous reloads + immediate Projects: row missing on that showing=${missing}; of those, offered on the next showing=${recovered}; content kept and unlisted every time`);
    expect(recovered).toBe(missing);
  });
});
