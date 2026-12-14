/**
 * A5 CORRECTIONS REVIEW (reviewer's probes; not part of the candidate). The revised simulation's lifecycle under
 * controlled delays of its real operations, at A2UI 0.9.1 and 1.0, with the reviewer's own gate and recorder (cr-gate.ts).
 * Each probe writes its full record (mutation-level adds and removes, painted frames, live-region texts, reads and held
 * digests) to CR_OUT, and asserts only what the authorized correction promises.
 */
import type { Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./a2ui-version";
import { cr, painted } from "./cr-gate";
import { addTextField, approve, compositionId, convert, openAgents, openScreen, otherTab, restoreIn, SIGNUP, tryIt, twoApproved, version, withdrawIn } from "./a5r-common";
import { newProject, seed, start } from "./v5";

const OUT = process.env.CR_OUT ?? "/tmp/claude-0/s/061037598912/scratchpad/cr/ev/probes";
type Mark = Awaited<ReturnType<typeof cr.mark>>;
const record: Record<string, unknown> = {};
const keep = (k: string, v: unknown) => void (record[k] = v);
const surface = (page: Page) => page.getByTestId("sim-surface");

/** Surfaces added after a mark, from the mutation records themselves. */
async function addedSince(page: Page, m: Mark, id = "sim-surface") {
  return (await cr.since(page, m)).adds.filter((a: any) => a.op === "add" && a.id === id);
}
/** Frames painted after a mark. */
const framesSince = async (page: Page, m: Mark) => (await cr.since(page, m)).frames;

test.describe("A5 corrections review: lifecycle under controlled delays", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await cr.install(page);
    for (const k of Object.keys(record)) delete record[k];
  });
  test.afterEach(async ({ page }, info) => {
    const errors = await cr.errors(page).catch(() => ["(page closed)"]);
    const all = await page.evaluate(() => { const g = (window as any).__cr; return { adds: g.adds, frames: g.frames.map((f: any) => ({ t: f.t, ...f.s })), said: g.said, events: g.events, readLog: g.readLog }; }).catch(() => null);
    const dir = join(OUT, info.project.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${info.title.split(":")[0]}.json`), JSON.stringify({ title: info.title, status: info.status, a2ui: version(), errors, record, log: all }, null, 1));
    expect(errors).toEqual([]);
  });

  test("CR1 (B1): A's showing completes after B was chosen and drawn; then after B chosen but before drawn, out of order; then A again", async ({ page }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "CR1");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    const surfaceA = await surface(page).getAttribute("data-surface");

    // (a) A's Show it held; B chosen and drawn; then A's work completes.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await expect(page.getByTestId("sim-show")).toHaveText("Showing…");
    await cr.mode(page, "pass");
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(surface(page)).toContainText("Open slots");
    const surfaceB = await surface(page).getAttribute("data-surface");
    keep("surfaces", { a: surfaceA, b: surfaceB });
    const m1 = await cr.mark(page);
    keep("a.released", await cr.release(page, "all"));
    await page.waitForTimeout(1500);
    const s1 = await painted(page);
    keep("a.painted", s1);
    keep("a.since", await cr.since(page, m1));
    expect(s1.chosen).toBe(`${b}-1`);
    expect(s1.surface).toContain("Open slots");
    expect(s1.technical).toContain(`${b} v1`);
    expect(s1.technical).not.toContain(`${a} v1`);
    expect(s1.show).toBe("Show it");
    expect(s1.stale).toBe(false);
    expect(await addedSince(page, m1)).toEqual([]);
    expect((await cr.since(page, m1)).said).toEqual([]);
    for (const f of await framesSince(page, m1)) expect(f.surface ?? "").not.toContain("Create account");

    // (b) B's Show it held, then A chosen with its evaluation held: B's showing is released first, A's evaluation after.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    const heldShow = (await cr.queue(page)).length;
    const m2 = await cr.mark(page);
    await page.getByTestId(`sim-choice-${a}-1`).check();
    await cr.waitQueued(page, heldShow + 1);
    // Nothing of B may be painted now that A is chosen, before A is known to be usable.
    const between = await painted(page);
    keep("b.between", between);
    expect(between.chosen).toBe(`${a}-1`);
    expect(between.surface).toBeNull();
    await cr.mode(page, "pass");
    keep("b.releasedShowFirst", await cr.release(page, Array.from({ length: heldShow }, (_, i) => i)));
    await page.waitForTimeout(1200);
    const mid = await painted(page);
    keep("b.afterOldShow", mid);
    expect(mid.surface).toBeNull();
    expect(await addedSince(page, m2)).toEqual([]);
    keep("b.releasedEvaluation", await cr.release(page, "all"));
    await expect(surface(page)).toContainText("Create account", { timeout: 15_000 });
    await page.waitForTimeout(800);
    const s2 = await painted(page);
    keep("b.painted", s2);
    keep("b.since", await cr.since(page, m2));
    expect(s2.chosen).toBe(`${a}-1`);
    expect(s2.description).toBe("Sign up");
    expect(s2.technical).toContain(`${a} v1`);
    // Harness correction: a surface id is fresh for every showing ("<composition>-<random>-1"); compare the composition.
    expect(s2.surfaceId?.startsWith(`${a}-`)).toBe(true);
    const adds = await addedSince(page, m2);
    expect(adds.filter((x: any) => x.id === "sim-surface").every((x: any) => x.surface?.startsWith(`${a}-`) && x.chosen === `${a}-1`)).toBe(true);
    // Harness correction: m2 was taken while B was still chosen; only frames with A chosen are checked.
    for (const f of (await framesSince(page, m2)).filter((x: any) => x.chosen === `${a}-1`)) {
      expect(f.surface ?? "").not.toContain("Open slots");
      if (f.chosen === `${a}-1` && f.technical) expect(f.technical).not.toContain(`${b} v1`);
    }
    expect((await cr.since(page, m2)).said.map((x: any) => x.text)).not.toContainEqual(expect.stringMatching(/^Shown: Open slots/));
  });

  test("CR2 (B1): rapid keyboard choosing while every answer is slow, released newest first: the last choice only", async ({ page }) => {
    test.setTimeout(240_000);
    const { a, b } = await twoApproved(page, "CR2");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await page.getByTestId(`sim-choice-${a}-1`).focus();
    await cr.mode(page, "hold");
    const m = await cr.mark(page);
    for (const k of ["ArrowDown", "ArrowUp", "ArrowDown", "ArrowUp", "ArrowDown"]) await page.keyboard.press(k);
    await expect(page.getByTestId(`sim-choice-${b}-1`)).toBeChecked();
    await cr.waitQueued(page);
    await page.waitForTimeout(500);
    keep("queued", await cr.queue(page));
    // Release newest first, one at a time, holding each next digest again, so earlier choices finish last.
    for (let i = 0; i < 200 && (await cr.state(page)).queued; i++) {
      await cr.release(page, "newest", 1);
      await page.waitForTimeout(30);
    }
    await cr.drain(page);
    await expect(surface(page)).toContainText("Open slots", { timeout: 15_000 });
    await page.waitForTimeout(800);
    const s = await painted(page);
    keep("painted", s);
    keep("since", await cr.since(page, m));
    expect(s.chosen).toBe(`${b}-1`);
    expect(s.technical).toContain(`${b} v1`);
    const adds = await addedSince(page, m);
    expect(adds.filter((x: any) => /Create account/.test(x.text ?? "")).length).toBe(0);
    for (const f of await framesSince(page, m)) expect(f.surface ?? "").not.toContain("Create account");
    expect(adds.length).toBe(1);
  });

  test("CR3 (B2): a showing past its authorization read when the approval is withdrawn elsewhere is never drawn; repeated withdraw and restore", async ({ page, context }) => {
    test.setTimeout(360_000);
    const { a } = await twoApproved(page, "CR3");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // Hold a Show it at its first digest after its one authority read (an independent hold point: the read has completed,
    // so its authorization is decided from the record as it was before the withdrawal).
    await cr.mode(page, "armed", 1, 0);
    const before = await cr.state(page);
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    const atHold = await cr.state(page);
    keep("hold", { readsBefore: before.reads, readsAtHold: atHold.reads, queue: await cr.queue(page) });
    expect(atHold.reads - before.reads).toBe(1);
    await cr.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    const m = await cr.mark(page);
    const readsBeforeDrain = (await cr.state(page)).reads;
    await cr.release(page, "all");
    await page.waitForTimeout(1500);
    const readsDuringDrain = (await cr.state(page)).reads - readsBeforeDrain;
    keep("readsDuringDrain", readsDuringDrain);
    const s = await painted(page);
    keep("afterDrain", s);
    keep("since", await cr.since(page, m));
    expect(readsDuringDrain).toBe(0);
    expect(s.surface).toBeNull();
    expect(s.note).toBeNull();
    expect(s.unavailable).toContain("withdrawn");
    expect(await addedSince(page, m)).toEqual([]);
    expect(await addedSince(page, m, "sim-action-note")).toEqual([]);
    expect((await cr.since(page, m)).said.map((x: any) => x.text)).not.toContainEqual(expect.stringMatching(/^Shown:/));
    for (const f of await framesSince(page, m)) expect(f.surface).toBeNull();

    // Withdraw and restore three more times while the simulation stays open: never drawn, and the restoration needs this
    // tab's own re-check every time.
    const m2 = await cr.mark(page);
    const cycles: unknown[] = [];
    for (let i = 0; i < 3; i++) {
      await restoreIn(other);
      await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
      cycles.push({ restored: await painted(page) });
      await withdrawIn(other);
      await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
      cycles.push({ withdrawn: await painted(page) });
    }
    keep("cycles", cycles);
    keep("cyclesSince", await cr.since(page, m2));
    expect(await addedSince(page, m2)).toEqual([]);
    for (const f of await framesSince(page, m2)) {
      expect(f.surface).toBeNull();
      expect(f.show).toBeNull();
    }
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    keep("focusAfterBack", await page.evaluate(() => ({ id: document.activeElement?.id, testid: document.activeElement?.getAttribute("data-testid"), tag: document.activeElement?.tagName })));
    await other.close();
  });

  test("CR4 (S1): out-of-order evaluations, both orders: the newer revision's answer stands", async ({ page, context }) => {
    test.setTimeout(420_000);
    const { a } = await twoApproved(page, "CR4");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    // Calibrate: the reads and their order while a restoration reaches this tab.
    const c0 = await cr.mark(page);
    await restoreIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    const restoreReads = (await cr.state(page)).reads - c0.reads;
    keep("calibration.restore", { reads: restoreReads, events: (await cr.since(page, c0)).events });
    const c1 = await cr.mark(page);
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    const withdrawReads = (await cr.state(page)).reads - c1.reads;
    keep("calibration.withdraw", { reads: withdrawReads, events: (await cr.since(page, c1)).events });

    // Order 1: the restoration's evaluation is held after every read it makes; a newer withdrawal is then decided and said;
    // the older answer arrives last.
    await cr.mode(page, "armed", restoreReads, 0);
    await restoreIn(other);
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await page.waitForTimeout(800);
    const m1 = await cr.mark(page);
    const r1 = (await cr.state(page)).reads;
    await cr.release(page, "all");
    await page.waitForTimeout(2000);
    const o1 = await painted(page);
    keep("order1", { readsDuringDrain: (await cr.state(page)).reads - r1, painted: o1, since: await cr.since(page, m1) });
    expect((await cr.state(page)).reads - r1).toBe(0);
    expect(o1.unavailable).toContain("Its approval is withdrawn on this device.");
    expect(o1.unavailable).not.toContain("withdrawn and restored");
    for (const f of await framesSince(page, m1)) expect(f.unavailable ?? "").not.toContain("withdrawn and restored");

    // Order 2: the withdrawal's evaluation held after its reads; the newer restoration decided and said; the older
    // withdrawal answer arrives last and must not replace the restoration's reason.
    await restoreIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("Its approval is withdrawn on this device.", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    await restoreIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
    await page.waitForTimeout(1500);
    await cr.mode(page, "armed", withdrawReads, 0);
    await withdrawIn(other);
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await restoreIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn and restored", { timeout: 20_000 });
    await page.waitForTimeout(800);
    const m2 = await cr.mark(page);
    const r2 = (await cr.state(page)).reads;
    await cr.release(page, "all");
    await page.waitForTimeout(2000);
    const o2 = await painted(page);
    keep("order2", { readsDuringDrain: (await cr.state(page)).reads - r2, painted: o2, since: await cr.since(page, m2) });
    expect((await cr.state(page)).reads - r2).toBe(0);
    expect(o2.unavailable).toContain("withdrawn and restored");
    for (const f of await framesSince(page, m2)) expect(f.unavailable ?? "").toContain("withdrawn and restored");
    await other.close();
  });

  test("CRA (advisor A): a withdrawal not yet received, then received but not yet evaluated", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "CRA");
    const other = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // (1) Not received: the other tab's change is held at this tab's BroadcastChannel.
    await cr.bcHold(page, true);
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).bcQueued, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    keep("1.notReceived", await painted(page));
    await surface(page).getByRole("button", { name: "Create account" }).click();
    await page.waitForTimeout(300);
    keep("1.pressWhileNotReceived", await painted(page));
    // (2) Received. Every digest is held, and a Show it is pending first, so the moment revised() has run is visible: the
    // pending showing is then set aside and said (sim-set-aside), while the evaluation it started is still held.
    const m = await cr.mark(page);
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await cr.bcHold(page, false);
    keep("2.delivered", await cr.deliver(page));
    const steps: unknown[] = [];
    let probed = false;
    for (let i = 0; i < 150; i++) {
      const p = await painted(page);
      const st = await cr.state(page);
      steps.push({ i, reads: st.reads, queued: st.queued, surface: !!p.surface, setAside: !!p.setAside, show: p.show, note: p.note, unavailable: p.unavailable });
      if (p.unavailable) break;
      if (p.setAside && !probed) {
        probed = true;
        // Interval (d): revised() has run, the evaluation is pending. What can the designer do with the earlier surface?
        const d: Record<string, unknown> = { painted: p };
        if (p.surface) {
          await surface(page).getByRole("button", { name: "Create account" }).click();
          await page.waitForTimeout(250);
          d.afterPress = await painted(page);
        }
        if (p.show === "Show it") {
          await page.getByTestId("sim-show").click();
          await page.waitForTimeout(250);
          d.afterShowIt = await painted(page);
        }
        keep("2.intervalD", d);
      }
      if (!st.queued) { await page.waitForTimeout(60); continue; }
      await cr.release(page, "oldest", 1);
      await page.waitForTimeout(40);
    }
    keep("2.steps", steps);
    await cr.drain(page);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    await page.waitForTimeout(1000);
    const end = await painted(page);
    keep("2.end", end);
    keep("2.since", await cr.since(page, m));
    expect(end.surface).toBeNull();
    expect(end.note).toBeNull();
    expect((await cr.since(page, m)).said.map((x: any) => x.text)).not.toContainEqual(expect.stringMatching(/^Shown:/));
    await other.close();
  });

  test("CRB (advisor B): an older successful evaluation and a newer showing's refusal or failure, same epoch", async ({ page, context }) => {
    test.setTimeout(420_000);
    const { a, b } = await twoApproved(page, "CRB");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // Calibrate: reads when a change to B (not A) reaches this tab; A stays usable, so it is a revision only.
    const c0 = await cr.mark(page);
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).reads - c0.reads, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    const reads = (await cr.state(page)).reads - c0.reads;
    keep("calibration", { reads, events: (await cr.since(page, c0)).events });
    await restoreIn(other);
    await page.waitForTimeout(1500);

    // Forward, refusal: E (after a revision about B) is held after its reads, with A usable. A is then withdrawn in the
    // other tab while this tab's channel is held (this tab has not been told). Show it reads the authority and is refused.
    // Then E's older answer is released.
    await cr.mode(page, "armed", reads, 0);
    await withdrawIn(other); // B withdrawn again: a revision here; E held after its reads
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    const eQueued = (await cr.queue(page)).length;
    keep("forward.Equeued", eQueued);
    await cr.bcHold(page, true);
    // Withdraw A in the other tab (switched to A through All compositions; harness correction).
    await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await expect(other.getByTestId("version-status")).toBeVisible();
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).bcQueued, { timeout: 10_000 }).toBeGreaterThan(0);
    const beforeShow = await painted(page);
    keep("forward.beforeShow", beforeShow);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 15_000 });
    const afterShow = await painted(page);
    keep("forward.afterShowRefused", afterShow);
    const m = await cr.mark(page);
    await cr.release(page, "all");
    await page.waitForTimeout(1500);
    const afterE = await painted(page);
    keep("forward.afterOlderEvaluation", afterE);
    keep("forward.since", await cr.since(page, m));
    // Then this tab is told.
    await cr.bcHold(page, false);
    await cr.deliver(page);
    await page.waitForTimeout(2000);
    keep("forward.afterDelivered", await painted(page));
    await other.close();
  });

  test("CRB2 (advisor B): an older successful evaluation and a newer showing's operational failure, same epoch", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "CRB2");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    const c0 = await cr.mark(page);
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).reads - c0.reads, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    const reads = (await cr.state(page)).reads - c0.reads;
    await restoreIn(other);
    await page.waitForTimeout(1500);
    await cr.mode(page, "armed", reads, 0);
    await withdrawIn(other);
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await cr.failTx(page, true);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unreadable")).toBeVisible({ timeout: 15_000 });
    keep("afterShowFailed", await painted(page));
    await cr.failTx(page, false);
    const m = await cr.mark(page);
    await cr.release(page, "all");
    await page.waitForTimeout(1500);
    keep("afterOlderEvaluation", await painted(page));
    keep("since", await cr.since(page, m));
    await other.close();
  });

  test("CRC (advisor C): a press on an earlier-data surface whose replacement lands before the zero-delay note", async ({ page }) => {
    test.setTimeout(300_000);
    await start(page);
    const id = await newProject(page, "CRC", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await addTextField(page, "Headline", "Welcome back", "headline");
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const a = await compositionId(page, id);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // Where a Show it's last digest is: measured unheld in this build.
    const m0 = await cr.mark(page);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.waitForTimeout(800);
    const ev = (await cr.since(page, m0)).events as string[];
    const r = ev.findIndex((e) => / read /.test(e));
    const after = ev.slice(r + 1).filter((e) => / digest \d+$/.test(e)).length;
    keep("digestsAfterRead", after);
    const tries: unknown[] = [];
    for (let k = 0; k < 6; k++) {
      await page.getByTestId("data-sim-headline").fill(`Changed ${k}`);
      await cr.mode(page, "armed", 1, after - 1);
      await page.getByTestId("sim-show").click();
      await cr.waitQueued(page);
      const m = await cr.mark(page);
      // One task: press the earlier-data surface's button (no action), then let the held last step go.
      await page.evaluate(() => {
        const btn = [...document.querySelectorAll('[data-testid="sim-surface"] button')].find((b) => /Create account/.test(b.textContent ?? "")) as HTMLElement;
        btn.click();
        (window as any).__cr.mode = "pass";
        (window as any).__crRelease("all");
      });
      await page.waitForTimeout(800);
      const since = await cr.since(page, m);
      tries.push({ k, painted: await painted(page), adds: since.adds, said: since.said, frames: since.frames });
    }
    keep("tries", tries);
  });

  test("CRD (advisor D and S2): failures during checking and showing; stale rejection and stale completion; retry; leaving", async ({ page }) => {
    test.setTimeout(360_000);
    const { a, b } = await twoApproved(page, "CRD");
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");

    // 1. A showing fails: busy ends, nothing earlier drawn, unknown standing said as not a withdrawal; Check again recovers
    // and the designer can Show it by hand (the automatic showing for this selection was already used).
    await cr.failTx(page, true);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unreadable")).toBeVisible({ timeout: 10_000 });
    const f1 = await painted(page);
    keep("1.failedShowing", f1);
    expect(f1.surface).toBeNull();
    expect(f1.unreadable).toContain("not a withdrawal");
    expect(f1.unavailable).toBeNull();
    expect(f1.show).toBeNull();
    await cr.failTx(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.waitForTimeout(800);
    keep("1.afterCheckAgain", await painted(page));
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Create account");

    // 2. Checking fails on choosing B: said, nothing drawn; Check again recovers and shows B once automatically.
    await cr.failTx(page, true);
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(page.getByTestId("sim-unreadable")).toBeVisible({ timeout: 10_000 });
    keep("2.failedChecking", await painted(page));
    await cr.failTx(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(surface(page)).toContainText("Open slots", { timeout: 15_000 });
    keep("2.afterCheckAgain", await painted(page));

    // 3. A stale rejection: B's Show it held before its read; A chosen and drawn; then B's read fails. Nothing changes.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    const heldB = (await cr.queue(page)).length;
    await cr.mode(page, "pass");
    await page.getByTestId(`sim-choice-${a}-1`).check();
    await expect(surface(page)).toContainText("Create account", { timeout: 15_000 });
    await page.waitForTimeout(500);
    const m3 = await cr.mark(page);
    await cr.failTx(page, true);
    await cr.release(page, Array.from({ length: heldB }, (_, i) => i));
    await page.waitForTimeout(1000);
    await cr.failTx(page, false);
    const s3 = await painted(page);
    keep("3.afterStaleRejection", { painted: s3, since: await cr.since(page, m3) });
    expect(s3.unreadable).toBeNull();
    expect(s3.surface).toContain("Create your account");
    expect((await cr.since(page, m3)).said).toEqual([]);

    // 4. A stale completion must not end a newer busy state: A's Show it held; B chosen; B's Show it held; A's released.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    const heldA = (await cr.queue(page)).length;
    await cr.mode(page, "pass");
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(surface(page)).toContainText("Open slots", { timeout: 15_000 });
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page, heldA + 1);
    await expect(page.getByTestId("sim-show")).toHaveText("Showing…");
    await cr.mode(page, "pass");
    await cr.release(page, Array.from({ length: heldA }, (_, i) => i));
    await page.waitForTimeout(1000);
    const s4 = await painted(page);
    keep("4.afterStaleCompletion", s4);
    expect(s4.show).toBe("Showing… (disabled)");
    expect(s4.surface).toContain("Open slots");
    await cr.drain(page);
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    keep("4.end", await painted(page));

    // 5. Leaving while a showing and a checking are pending: nothing is delivered after Back; Try it again starts clean.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await page.getByTestId(`sim-choice-${a}-1`).check();
    await page.waitForTimeout(300);
    const m5 = await cr.mark(page);
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await cr.drain(page);
    await page.waitForTimeout(1000);
    keep("5.afterLeaving", { since: await cr.since(page, m5), sim: await page.getByTestId("agent-simulation").count() });
    expect(await page.getByTestId("agent-simulation").count()).toBe(0);
    expect(await addedSince(page, m5)).toEqual([]);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    keep("5.again", await painted(page));
  });
});
