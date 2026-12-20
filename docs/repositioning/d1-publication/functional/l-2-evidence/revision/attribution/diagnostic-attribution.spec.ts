// Diagnostic only (not committed): who makes each authority read and each digest of one revision, in the build served.
import { writeFileSync } from "node:fs";
import { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
import { gate, openAgents, otherTab, restoreIn, tryIt, twoApproved, withdrawIn } from "/home/user/dspack-studio/e2e/a5-gate";

const STACKS = () => {
  const w = window as any;
  w.__stacks = [] as string[];
  w.__stackOn = false;
  const subtle = crypto.subtle;
  const inner = subtle.digest;
  (subtle as any).digest = function (this: any, ...a: any[]) {
    if (w.__stackOn) w.__stacks.push("DIGEST\n" + new Error().stack);
    return (inner as any).apply(this, a);
  };
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: any[]) {
    if (w.__stackOn && this.name === "authority") w.__stacks.push("READ\n" + new Error().stack);
    return (get as any).apply(this, a);
  };
};

test("attribution of one revision", async ({ page, context, a2uiVersion }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await gate.install(page);
  await page.addInitScript(STACKS);
  const { a, b } = await twoApproved(page, "L2 attrib");
  const other = await otherTab(context, b);
  await openAgents(page);
  await tryIt(page, a);
  await expect(page.getByTestId("sim-surface")).toContainText("Create account");
  await page.evaluate(() => { (window as any).__stacks = []; (window as any).__stackOn = true; });
  await withdrawIn(other);
  await page.waitForTimeout(1500);
  const stacks = await page.evaluate(() => { (window as any).__stackOn = false; return (window as any).__stacks as string[]; });
  writeFileSync(`/tmp/claude-0/s/688853027030/scratchpad/diag2/stacks-${a2uiVersion}.json`, JSON.stringify(stacks, null, 1));
  console.log(`EVENTS ${stacks.length}: ${stacks.map((s) => s[0]).join("")}`);
  await restoreIn(other);
  await other.close();
});
