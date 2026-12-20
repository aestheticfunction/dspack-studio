/**
 * A5 corrections (A5.md section 13): the simulation's asynchronous lifecycle and arrival focus, in the experimental
 * build, at A2UI 0.9.1 and 1.0. The independent review's findings B1, B2, S1, S2, S7 and O1, reproduced with the gate
 * (a5-gate.ts): a held digest only delays the app's own work, as a slow device would; nothing is answered for it.
 *
 * Deterministic: L1 to L9 order the work with the gate, so each runs the same way every time. Where to hold is measured
 * in the build under test (digestsAfterShowRead, readsWhileRestoring), not assumed. Natural timing: L10's second check
 * depends only on the test focusing a control within the first 60 ms after arriving (the reviewed build's timer),
 * which it does at once; L11 counts what resizing asks.
 *
 * Written before the corrections, and run first against the reviewed candidate's build (69b5c18), where L1 to L6,
 * L8, L10 and L11 fail; see a5-evidence/corrections/.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { gate, openAgents, otherTab, restoreIn, tryIt, twoApproved, withdrawIn } from "./a5-gate";

/**
 * Where to hold, measured in this build rather than assumed: run the same operation once unheld and count. A Show it
 * reads the authority once, then hashes through eligibility and the governed host; holding its last digest holds it
 * after its authorization and before it draws.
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
  return events.slice(read + 1).filter((e) => / digest /.test(e)).length;
}
/** How many authority reads this tab makes while a restoration elsewhere reaches it. */
async function readsWhileRestoring(page: Page, act: () => Promise<void>, settled: () => Promise<void>): Promise<number> {
  const before = (await gate.state(page)).reads;
  await act();
  await settled();
  await page.waitForTimeout(1500);
  return (await gate.state(page)).reads - before;
}
/** L-2: how many of the authority reads `act` brings about come before the last digest it brings about. */
async function readsBeforeLastHashing(page: Page, act: () => Promise<void>): Promise<number> {
  await page.evaluate(() => ((window as any).__g.events = []));
  await gate.log(page, true);
  await act();
  await page.waitForTimeout(1500);
  await gate.log(page, false);
  let reads = 0;
  let before = 0;
  for (const e of await gate.events(page)) {
    if (/ read /.test(e)) reads++;
    else if (/ digest /.test(e)) before = reads;
  }
  expect(before, "it reads the authority, then hashes").toBeGreaterThan(0);
  return before;
}

/**
 * The independent L-2 review's F-1 (R-1): which digests and authority reads are the simulation's evaluation's own, read
 * from each call's stack in the build under test. Its authorization's carry `authorizeReference` (the operation's name,
 * which minification keeps); its discovery's carry the evaluation (`.evaluate`) and not the authorization; anything else
 * is another part of the page. Added after the gate, so it sees each call first. While `hold` is on, the evaluation's
 * discovery digests wait until released: like the gate's holds, that only delays the app's own promise.
 */
const EVALUATION = () => {
  const w = window as any;
  if (w.__ev) return;
  Error.stackTraceLimit = Math.max(Error.stackTraceLimit, 50);
  const ev = { hold: false, held: [] as Array<() => void>, log: [] as string[], stacks: [] as string[] };
  w.__ev = ev;
  const kind = (stack: string) => (/authorizeReference/.test(stack) ? "authorization" : /\.evaluate \(/.test(stack) ? "discovery" : "other");
  const subtle = crypto.subtle;
  const inner = subtle.digest;
  (subtle as any).digest = function (this: unknown, ...args: unknown[]) {
    const k = kind(new Error().stack ?? "");
    ev.log.push(`digest ${k}`);
    ev.stacks.push(`digest ${k}\n${new Error().stack}`);
    if (ev.hold && k === "discovery") return new Promise((res, rej) => ev.held.push(() => (inner as any).apply(subtle, args).then(res, rej)));
    return (inner as any).apply(subtle, args);
  };
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...args: unknown[]) {
    const req = (get as any).apply(this, args) as IDBRequest;
    if (this.name === "authority") {
      const k = kind(new Error().stack ?? "");
      const st = new Error().stack;
      req.addEventListener("success", () => { ev.log.push(`read ${k}`); ev.stacks.push(`read ${k}\n${st}`); });
    }
    return req;
  };
};
const evaluation = {
  install: (page: Page) => page.addInitScript(EVALUATION),
  log: (page: Page) => page.evaluate(() => [...(window as any).__ev.log] as string[]),
  hold: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__ev.hold = v), on),
  held: (page: Page) => page.evaluate(() => (window as any).__ev.held.length as number),
  /** Stop holding and hand over what was held. */
  release: (page: Page) => page.evaluate(() => { const ev = (window as any).__ev; ev.hold = false; const q = ev.held.splice(0); q.forEach((f: () => void) => f()); return q.length as number; }),
};
const count = (log: string[], e: string) => log.filter((x) => x === e).length;

const surface = (page: Page) => page.getByTestId("sim-surface");
/** The simulation's state as the page shows it. */
const shows = (page: Page) =>
  page.evaluate(() => {
    const q = (t: string) => document.querySelector(`[data-testid="${t}"]`) as HTMLElement | null;
    return {
      chosen: q("agent-simulation")?.getAttribute("data-reference") ?? null,
      surface: q("sim-surface")?.innerText.replace(/\s+/g, " ").trim() ?? null,
      stale: !!q("sim-stale"),
      unavailable: q("sim-unavailable")?.innerText.replace(/\s+/g, " ").trim() ?? null,
      show: q("sim-show")?.textContent ?? null,
    };
  });

test.describe("REVIEW attribution diagnostic (the revision's lifecycle spec, instrumented)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gate.install(page);
  });
  test.afterEach(async ({ page }) => {
    // No uncaught error and no unhandled rejection, in any of these journeys.
    expect(await gate.errors(page).catch(() => [])).toEqual([]);
  });

  test("L1 (B1): A's showing completes after B was chosen and drawn: B's surface, words and technical details stay", async ({ page }) => {
    test.setTimeout(240_000);
    const { a, b } = await twoApproved(page, "A5C L1");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(surface(page)).toContainText("Open slots");
    const mark = await gate.watch(page);
    await gate.drain(page);
    await page.waitForTimeout(1500);
    const s = await shows(page);
    expect(s.chosen).toBe(`${b}-1`);
    expect(s.surface).toContain("Open slots");
    expect(s.surface).not.toContain("Create account");
    expect(s.stale).toBe(false);
    await page.getByTestId("sim-technical").locator("summary").click();
    await expect(page.getByTestId("sim-technical")).toContainText(`${b} v1`);
    expect((await gate.said(page)).slice(mark)).not.toContainEqual(expect.stringMatching(/^Shown: Sign up/));
  });

  test("L2 (B2): a showing authorized before a withdrawal elsewhere is never drawn after it; Back finds no Try button and focuses the heading", async ({ page, context }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L2");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // Show it: its authorization reads the authority and finishes its eligibility; the host's last step is then held.
    const after = await digestsAfterShowRead(page);
    await gate.mode(page, "armed", 1, after - 1);
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    // From the refusal on, nothing may be drawn, even for a moment, and nothing may be announced as shown.
    const mark = await gate.watch(page);
    await gate.drain(page);
    await page.waitForTimeout(1500);
    const s = await shows(page);
    expect(s.surface).toBeNull();
    expect(s.unavailable).toContain("withdrawn");
    expect(await gate.drawnSince(page)).toBe(0);
    expect((await gate.said(page)).slice(mark)).not.toContainEqual(expect.stringMatching(/^Shown:/));
    // Back on Agents, A is no longer usable: its Try button is gone, so focus goes to the page's heading.
    await page.getByTestId("simulation-back").click();
    await expect(page.locator("#cl-agents-title")).toBeFocused();
    await other.close();
  });

  test("L3 (S1): an older evaluation delivered after a newer withdrawal never replaces the withdrawal's reason", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "A5C L3");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    await page.waitForTimeout(1000);
    // Measured once: the reads this tab makes while a restoration reaches it, the last two being the simulation's own
    // evaluation (discovery and the reference's authorization). Then withdrawn again, as before.
    const reads = await readsWhileRestoring(page, () => restoreIn(other), () => expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 }));
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    // The restoration again: the simulation's last evaluation has read the authority (restored) and is then held.
    await gate.mode(page, "armed", reads, 0);
    await restoreIn(other);
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    // The newer decision: withdrawn again, and said.
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await gate.drain(page);
    await page.waitForTimeout(2000);
    const s = await shows(page);
    expect(s.unavailable).toContain("Its approval is withdrawn on this device.");
    expect(s.unavailable).not.toContain("withdrawn and restored");
    await other.close();
  });

  test("L4 (S2): a showing whose authority read fails ends, says so as not a withdrawal, leaves nothing drawn, and can be retried", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L4");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.failTransactions(page, true);
    await page.getByTestId("sim-show").click();
    const failed = page.getByTestId("sim-unreadable");
    await expect(failed).toBeVisible({ timeout: 10_000 });
    await expect(failed).toContainText("not a withdrawal or a refusal");
    await expect(surface(page)).toHaveCount(0);
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await gate.failTransactions(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Create account");
  });

  test("L5 (S2): checking fails when another composition is chosen; it is said, nothing is drawn, and checking again recovers", async ({ page }) => {
    test.setTimeout(240_000);
    const { a, b } = await twoApproved(page, "A5C L5");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.failTransactions(page, true);
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(page.getByTestId("sim-unreadable")).toContainText("approvals could not be read", { timeout: 10_000 });
    await expect(surface(page)).toHaveCount(0);
    await gate.failTransactions(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toBeVisible();
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Open slots");
  });

  test("L6 (B1, case 11): by keyboard to B and back to A while answers are slow: A is chosen and drawn, once", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L6");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await page.getByTestId(`sim-choice-${a}-1`).focus();
    await gate.mode(page, "hold");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await gate.drain(page);
    await expect(surface(page)).toContainText("Create account", { timeout: 15_000 });
    const s = await shows(page);
    expect(s.chosen).toBe(`${a}-1`);
    expect(s.stale).toBe(false);
  });

  test("L7 (case 12, case 13): leaving while a showing is pending, then switching A2UI version: nothing earlier is delivered, and Try it starts fresh", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L7");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await expect(page.getByTestId(`agents-try-${a}-1`)).toBeFocused();
    const versions = await page.getByTestId("a2ui-version-select").first().locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    const here = await page.getByTestId("a2ui-version-select").first().inputValue();
    const there = versions.find((v) => v !== here)!;
    await page.getByTestId("a2ui-version-select").first().selectOption(there);
    await expect(page.getByTestId("version-switch-announce")).toContainText(`Now showing A2UI ${there}`);
    await gate.drain(page);
    await page.waitForTimeout(1000);
    await expect(page.getByTestId("agent-simulation")).toHaveCount(0);
    await page.getByTestId("a2ui-version-select").first().selectOption(here);
    await expect(page.getByTestId("version-switch-announce")).toContainText(`Now showing A2UI ${here}`);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
  });

  test("L8 (case 10): data changed while its showing is pending: the earlier data's surface is said to be, and a press on it says so", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L8", { headline: true });
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await page.getByTestId("data-sim-headline").fill("Changed while showing");
    await gate.drain(page);
    await expect(page.getByTestId("sim-stale")).toBeVisible();
    await surface(page).getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("sim-action-note")).toContainText("earlier data");
  });

  test("L9 (case 4): withdrawn and restored elsewhere while a showing is pending: the earlier showing is not revived, and a re-check here is still needed", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "A5C L9");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    const after = await digestsAfterShowRead(page);
    await gate.mode(page, "armed", 1, after - 1);
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    await restoreIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
    const mark = await gate.watch(page);
    await gate.drain(page);
    await page.waitForTimeout(1500);
    const s = await shows(page);
    expect(s.surface).toBeNull();
    expect(await gate.drawnSince(page)).toBe(0);
    expect((await gate.said(page)).slice(mark)).not.toContainEqual(expect.stringMatching(/^Shown:/));
    expect(s.unavailable).toContain("Run its checks here");
    await other.close();
  });

  test("L12 (B2): a showing pending when approvals change elsewhere is set aside and said, with an earlier surface still drawn; Show it draws again", async ({ page, context }) => {
    test.setTimeout(240_000);
    const { a, b } = await twoApproved(page, "A5C L12");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
    // B is withdrawn in another tab: a revision of this workspace, while A stays usable.
    await withdrawIn(other);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await gate.drain(page);
    await page.waitForTimeout(1000);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible();
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-set-aside")).toHaveCount(0);
    await expect(surface(page)).toContainText("Create account");
    await other.close();
  });

  /**
   * A5 N1 (the corrections review's CRB and CRB2): an evaluation pending when a showing's own authorization refuses it,
   * or fails to read the authority, must not restore a usable standing when it arrives. Hold points measured in the
   * build under test; transient states read from the mutation records (gate.watchNodes), not only the settled page.
   */
  async function evaluationHeldAfterReads(page: Page, other: Page) {
    // Measured: the reads this tab makes while a withdrawal of B (not the chosen A) reaches it, a revision only, up to
    // the last one after which it still hashes. L-2: the evaluation's authorization now ends with a confirming read of
    // its own, after which nothing is hashed, so it is held after every other read (where it was held before L-2).
    const reads = await readsBeforeLastHashing(page, () => withdrawIn(other));
    await restoreIn(other);
    await page.waitForTimeout(1500);
    // The same revision again: its evaluation reads the authority (A still approved) and is then held.
    await gate.mode(page, "armed", reads, 0);
    await withdrawIn(other);
    await gate.waitQueued(page);
    await gate.mode(page, "pass");
  }
  /**
   * L13, restored after L-2 (the independent review's F-1, R-1): an evaluation whose authorization has confirmed the chosen
   * version usable, still pending because its discovery has not finished. Measured in this build first, one revision
   * unheld: how many authority reads the evaluation's authorization makes, and that its discovery hashes. Then the same
   * revision with the discovery held: the authorization runs to its last read, confirms, and answers; the evaluation waits.
   */
  async function evaluationHeldAfterItsAuthorization(page: Page, other: Page) {
    const from = (await evaluation.log(page)).length;
    await withdrawIn(other);
    await page.waitForTimeout(1500);
    const unheld = (await evaluation.log(page)).slice(from);
    const unheldStacks = (await page.evaluate(() => [...(window as any).__ev.stacks] as string[])).slice(from);
    const authorizationReads = count(unheld, "read authorization");
    expect(authorizationReads, "the evaluation's authorization reads the authority").toBeGreaterThan(0);
    expect(count(unheld, "digest discovery"), "the evaluation's discovery hashes").toBeGreaterThan(0);
    await restoreIn(other);
    await page.waitForTimeout(1500);
    const at = (await evaluation.log(page)).length;
    await evaluation.hold(page, true);
    await withdrawIn(other);
    await expect.poll(() => evaluation.held(page), { timeout: 15_000 }).toBeGreaterThan(0);
    await expect.poll(async () => count((await evaluation.log(page)).slice(at), "read authorization"), { timeout: 15_000 }).toBe(authorizationReads);
    // Its last read has answered; nothing of the authorization is left to run, and the discovery is still held.
    await page.waitForTimeout(500);
    const held = (await evaluation.log(page)).slice(at);
    expect(count(held, "read authorization"), "the authorization made its confirming read and no other").toBe(authorizationReads);
    expect(await evaluation.held(page), "the evaluation's discovery is still held").toBeGreaterThan(0);
    // review only: what was seen, written out
    const fs = await import("node:fs");
    fs.writeFileSync(`${process.env.REVIEW_OBS}-${test.info().project.name}.json`, JSON.stringify({ unheld, unheldStacks, heldLog: held, heldCount: await evaluation.held(page), authorizationReads }, null, 1));
  }
  const WATCHED = ["sim-unavailable", "sim-unreadable", "sim-show", "sim-surface", "sim-action-note", "sim-technical", "sim-set-aside"];

  test("L13 (N1): an evaluation pending when a showing's own authorization refuses the version: delivered later, it changes nothing", async ({ page, context }) => {
    test.setTimeout(300_000);
    await evaluation.install(page);
    const { a, b } = await twoApproved(page, "A5N L13");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await evaluationHeldAfterItsAuthorization(page, other);
    // A is withdrawn in the other tab, and this tab is not told yet.
    await gate.holdBroadcast(page, true);
    if (await other.getByTestId("gallery-open").isVisible()) await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await expect(other.getByTestId("version-status")).toBeVisible();
    await withdrawIn(other);
    await expect.poll(() => gate.broadcastsHeld(page)).toBeGreaterThan(0);
    // Show it: the showing's own authorization reads the record and refuses A.
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.");
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await expect(surface(page)).toHaveCount(0);
    const mark = await gate.watch(page);
    await gate.watchNodes(page, WATCHED);
    // The older evaluation, its authorization confirmed usable before the withdrawal, arrives once its discovery finishes.
    expect(await evaluation.release(page), "the evaluation's discovery was still held").toBeGreaterThan(0);
    await gate.drain(page);
    await page.waitForTimeout(1500);
    expect(await gate.nodes(page), "nothing added or removed, even for a moment").toEqual([]);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.");
    await expect(page.getByTestId("sim-step-fill")).toContainText("Nothing to fill: it is not usable now.");
    expect((await gate.said(page)).slice(mark), "no announcement").toEqual([]);
    expect(await gate.drawnSince(page)).toBe(0);
    // This tab is told now: it stays refused, with no other version used.
    await gate.holdBroadcast(page, false);
    await gate.deliver(page);
    await page.waitForTimeout(1500);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn");
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await expect(surface(page)).toHaveCount(0);
    await other.close();
  });

  test("L14 (N1): an evaluation pending when a showing cannot read the authority: delivered later, the standing stays unknown; Check again recovers", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "A5N L14");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await evaluationHeldAfterReads(page, other);
    await gate.failTransactions(page, true);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unreadable")).toContainText("Couldn’t show it just now");
    await gate.failTransactions(page, false);
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    const mark = await gate.watch(page);
    await gate.watchNodes(page, WATCHED);
    await gate.drain(page);
    await page.waitForTimeout(1500);
    expect(await gate.nodes(page), "nothing added or removed, even for a moment").toEqual([]);
    await expect(page.getByTestId("sim-unreadable")).toContainText("not a withdrawal or a refusal");
    expect((await gate.said(page)).slice(mark), "no announcement").toEqual([]);
    // Checking again is a fresh evaluation: it decides the standing, and Show it draws.
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Create account");
    await other.close();
  });

  test("L10 (S7): arrival focus goes to the Agents heading, and never takes focus the designer has already moved", async ({ page }) => {
    test.setTimeout(240_000);
    await twoApproved(page, "A5C L10");
    // The editor is showing: Agents is entered from the Compositions panel beside the list.
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId("project-agents-open-panel").click();
    await expect(page.locator("#cl-agents-title")).toBeFocused();
    await page.getByTestId("agents-back").click();
    await expect(page.getByTestId("agents-view")).toHaveCount(0);
    // Arriving again, the designer moves at once to a control of the page; nothing pulls focus back.
    await expect(page.getByTestId("project-agents-open-panel").or(page.getByTestId("project-agents-open")).first()).toBeVisible();
    await page.getByTestId("project-agents-open-panel").or(page.getByTestId("project-agents-open")).first().click();
    await page.getByTestId("agents-back").focus();
    await page.waitForTimeout(400);
    await expect(page.getByTestId("agents-back")).toBeFocused();
  });

  test("L11 (O1): resizing the window while the simulation is open asks the authority nothing", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5C L11");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await page.waitForTimeout(1500);
    const before = await gate.state(page);
    for (const w of [1200, 1440, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(400);
    }
    const after = await gate.state(page);
    expect({ reads: after.reads - before.reads, digests: after.digests - before.digests }).toEqual({ reads: 0, digests: 0 });
    // A Show it still asks, once, as it should.
    await page.getByTestId("sim-show").click();
    await expect.poll(async () => (await gate.state(page)).reads - after.reads).toBeGreaterThan(0);
  });
});
