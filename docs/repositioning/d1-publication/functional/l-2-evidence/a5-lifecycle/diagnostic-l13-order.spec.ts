// Diagnostic only (not committed): the reads and digests of one revision's evaluation, as composer-a5-lifecycle's
// evaluationHeldAfterReads measures them, in the build served.
import { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
import { gate, openAgents, otherTab, restoreIn, tryIt, twoApproved, withdrawIn } from "/home/user/dspack-studio/e2e/a5-gate";

test("order of one revision's evaluation", async ({ page, context }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await gate.install(page);
  const { a, b } = await twoApproved(page, "L2 diag");
  const other = await otherTab(context, b);
  await openAgents(page);
  await tryIt(page, a);
  await expect(page.getByTestId("sim-surface")).toContainText("Create account");
  await page.evaluate(() => ((window as any).__g.events = []));
  await gate.log(page, true);
  const before = (await gate.state(page)).reads;
  await withdrawIn(other);
  await page.waitForTimeout(1500);
  const reads = (await gate.state(page)).reads - before;
  await gate.log(page, false);
  const events = await gate.events(page);
  console.log(`MEASURED reads=${reads}`);
  console.log("EVENTS " + JSON.stringify(events));
  const lastRead = events.map((e, i) => (/ read /.test(e) ? i : -1)).filter((i) => i >= 0).at(-1)!;
  console.log(`DIGESTS after the last read: ${events.slice(lastRead + 1).filter((e) => / digest /.test(e)).length}`);
  await restoreIn(other);
  await other.close();
});
