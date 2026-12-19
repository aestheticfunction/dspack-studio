/**
 * L-2 review only (not part of any suite): can the browser still hold an evaluation whose answer is USABLE across a
 * showing's refusal, at the head? (E-7: the adapted L13 holds the evaluation before its authorization's confirming
 * read, so the late answer refuses too and the loss of N1's refusal-branch guard shows nothing.)
 *
 * The lifecycle's evaluate() awaits discover() and authorizeReference() together. discover() evaluates every version in
 * turn; authorizeReference() evaluates one. So an evaluation whose authorization has finished, confirmed and usable,
 * can still be pending while discovery hashes. This probe holds that state with the candidate's own gate
 * (e2e/a5-gate.ts, unchanged): every digest of one revision is held, then released one at a time, oldest first, until
 * the revision has made every authority read it makes when unheld (measured first) and digests are still queued.
 * From there the steps and assertions are L13's own.
 *
 * It records what it measured (REVIEW_OBS) whether or not the state could be reached.
 */
import { appendFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { gate, openAgents, otherTab, restoreIn, tryIt, twoApproved, withdrawIn } from "./a5-gate";

const surface = (page: Page) => page.getByTestId("sim-surface");
const WATCHED = ["sim-unavailable", "sim-unreadable", "sim-show", "sim-surface", "sim-action-note", "sim-technical", "sim-set-aside"];
const say = (line: string) => process.env.REVIEW_OBS && appendFileSync(process.env.REVIEW_OBS, line + "\n");

test.describe("L-2 review: N1's refusal branch, with a pending evaluation whose authorization confirmed", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gate.install(page);
  });

  test("RV-N1: an evaluation pending in discovery, its authorization confirmed usable, when a showing's own authorization refuses the version: delivered later, it changes nothing", async ({ page, context, a2uiVersion }) => {
    test.setTimeout(300_000);
    const tag = `[A2UI ${a2uiVersion}]`;
    const { a, b } = await twoApproved(page, "RV N1");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");

    // 1. One revision (B withdrawn elsewhere; A stays usable), unheld: its reads and digests, in order.
    await page.evaluate(() => ((window as any).__g.events = []));
    await gate.log(page, true);
    await withdrawIn(other);
    await page.waitForTimeout(1500);
    await gate.log(page, false);
    const natural = (await gate.events(page)).filter((e) => / (read|digest) /.test(e)).map((e) => (/ read /.test(e) ? "R" : "d")).join("");
    const reads = natural.split("R").length - 1;
    say(`${tag} one revision, unheld: ${reads} authority reads, ${natural.length - reads} digests, in order ${natural}`);
    await restoreIn(other);
    await page.waitForTimeout(1500);

    // 2. The same revision with every digest held, released one at a time (oldest first).
    const before = (await gate.state(page)).reads;
    await gate.mode(page, "hold");
    await withdrawIn(other);
    await gate.waitQueued(page);
    const trace: string[] = [];
    let reached = false;
    for (let step = 0; step < 600; step++) {
      await page.waitForTimeout(40);
      const st = await gate.state(page);
      trace.push(`${st.reads - before}r/${st.queued}q`);
      if (st.reads - before >= reads && st.queued > 0) {
        reached = true;
        break;
      }
      if (st.queued === 0) {
        await page.waitForTimeout(400);
        if ((await gate.state(page)).queued === 0) break;
        continue;
      }
      await gate.release(page, 1);
    }
    say(`${tag} held, released one at a time (reads so far / digests queued, per step): ${trace.join(" ")}`);
    say(`${tag} state reached (every read of the revision made, digests still queued): ${reached}`);
    expect(reached, "the revision made all its authority reads while digests were still held").toBe(true);
    await gate.mode(page, "pass");
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");

    // 3. L13's steps. A is withdrawn in the other tab, and this tab is not told yet.
    await gate.holdBroadcast(page, true);
    if (await other.getByTestId("gallery-open").isVisible()) await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await expect(other.getByTestId("version-status")).toBeVisible();
    await withdrawIn(other);
    await expect.poll(() => gate.broadcastsHeld(page)).toBeGreaterThan(0);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.");
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await expect(surface(page)).toHaveCount(0);
    const mark = await gate.watch(page);
    await gate.watchNodes(page, WATCHED);
    const held = (await gate.state(page)).queued;
    // The older evaluation arrives.
    await gate.drain(page);
    await page.waitForTimeout(1500);
    const nodes = await gate.nodes(page);
    const said = (await gate.said(page)).slice(mark);
    const usableAgain = await page.getByTestId("sim-show").count();
    say(`${tag} digests still held when the showing was refused: ${held}; after they were released: nodes added or removed ${JSON.stringify(nodes)}; announcements ${JSON.stringify(said)}; "Show it" present ${usableAgain}; surfaces drawn ${await gate.drawnSince(page)}`);
    expect(nodes, "nothing added or removed, even for a moment").toEqual([]);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.");
    await expect(page.getByTestId("sim-step-fill")).toContainText("Nothing to fill: it is not usable now.");
    expect(said, "no announcement").toEqual([]);
    expect(await gate.drawnSince(page)).toBe(0);
    await gate.holdBroadcast(page, false);
    await gate.deliver(page);
    await page.waitForTimeout(1500);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn");
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await expect(surface(page)).toHaveCount(0);
    await other.close();
    expect(await gate.errors(page).catch(() => [])).toEqual([]);
  });
});
