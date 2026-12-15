/**
 * A5 INDEPENDENT REVIEW (reviewer's probes; not part of the candidate). The simulation's asynchronous lifecycle:
 * evaluate(), showIt(), choosing, revision changes and the first showing, with controlled delays (a5r-common.ts, the
 * gate). Each probe records what the page shows; the review classifies each as a product defect or a probe condition.
 * Experimental build, A2UI 0.9.1 and 1.0. No model, no request beyond the app's own files.
 */
import { writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { gate, otherTab, restoreIn, simState, SHOTS, tryIt, twoApproved, version, withdrawIn, openAgents, withUnusedField } from "./a5r-common";

const log: string[] = [];
const say = (s: string, v?: unknown) => void log.push(v === undefined ? s : `${s}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/async-${name}-${version()}.png` });
test.afterEach(async ({}, info) => {
  writeFileSync(`${SHOTS}/../async-${info.title.split(":")[0]}-${version()}.log`, `${info.title} [${version()}] ${info.status}\n${log.join("\n")}\n`);
  log.length = 0;
});

test.describe("A5 review: the simulation's asynchronous lifecycle", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gate.install(page);
    page.on("pageerror", (e) => say("PAGEERROR", String(e.message).slice(0, 200)));
  });

  test("C0: calibration: how often discovery is re-asked while the simulation is idle, on a resize, and per Show it", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5R calibration");
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    await page.waitForTimeout(1500);
    const s0 = await gate.state(page);
    await page.waitForTimeout(5000);
    const s1 = await gate.state(page);
    say("idle 5 s: authority reads, digests", { reads: s1.reads - s0.reads, digests: s1.digests - s0.digests });
    for (const w of [1200, 1440, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(400);
    }
    const s2 = await gate.state(page);
    say("four resizes: authority reads, digests", { reads: s2.reads - s1.reads, digests: s2.digests - s1.digests });
    await page.getByTestId("data-sim-nameInput").count();
    const inputs = page.getByTestId("sim-step-fill").locator("input");
    if (await inputs.count()) await inputs.first().fill("x");
    await page.waitForTimeout(800);
    const s3 = await gate.state(page);
    say("typing in step 3 (child state only): authority reads, digests", { reads: s3.reads - s2.reads, digests: s3.digests - s2.digests });
    await gate.logDigests(page, true);
    const mark = (await gate.events(page)).length;
    await page.getByTestId("sim-show").click();
    await page.waitForTimeout(1500);
    await gate.logDigests(page, false);
    say("one Show it, in order", (await gate.events(page)).slice(-40));
    void mark;
    const s4 = await gate.state(page);
    say("one Show it: authority reads, digests", { reads: s4.reads - s3.reads, digests: s4.digests - s3.digests });
    say("events", await gate.events(page));
  });

  test("S1: choose A and begin showing it, choose B before A's showing completes, then let A's complete", async ({ page }) => {
    test.setTimeout(240_000);
    const { a, b } = await twoApproved(page, "A5R choose");
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    say("A shown", await simState(page));
    // A's showing begins and is held at its first step.
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page, 1);
    say("A's Show it held", await gate.state(page));
    // Everything after this passes; A's held step stays held. The designer chooses B.
    await gate.mode(page, "pass");
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(page.getByTestId("sim-surface")).toContainText("Open slots");
    say("B chosen and shown (A still pending)", await simState(page));
    await shot(page, "S1-1-B-shown-A-pending");
    // A's earlier showing completes.
    await gate.release(page);
    await page.waitForTimeout(2500);
    const after = await simState(page);
    say("after A's earlier showing completed", after);
    await shot(page, "S1-2-after-A-completed");
    // A press on what is now drawn: explained against the chosen definition.
    const button = page.getByTestId("sim-surface").getByRole("button").first();
    if (await button.count()) {
      await page.getByTestId("sim-surface").getByRole("textbox").first().fill("Ada").catch(() => {});
      await button.click();
      await page.waitForTimeout(500);
      say("pressed the first button of what is drawn", await simState(page));
      await page.getByTestId("sim-technical").locator("summary").click().catch(() => {});
      say("technical details", await page.getByTestId("sim-technical").innerText().catch(() => null));
      await shot(page, "S1-3-press-on-what-is-drawn");
    }
    say("announcements", await gate.said(page));
  });

  test("S1n: natural timing, no gate: Show it on A then at once choose B, under 6x CPU slowdown, ten times", async ({ page }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "A5R natural");
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    // Watch every DOM change for a drawn surface that is not the chosen composition's.
    await page.evaluate(([ca, cb]) => {
      const w = window as any;
      w.__wrong = [];
      new MutationObserver(() => {
        const sim = document.querySelector('[data-testid="agent-simulation"]');
        const s = document.querySelector('[data-testid="sim-surface"]') as HTMLElement | null;
        if (!sim || !s) return;
        const chosen = sim.getAttribute("data-reference")!;
        const text = s.textContent ?? "";
        const drawnA = text.includes("Create account");
        const drawnB = text.includes("Open slots");
        if ((chosen.startsWith(cb!) && drawnA) || (chosen.startsWith(ca!) && drawnB)) w.__wrong.push(`${Math.round(performance.now())} chosen ${chosen}, drawn ${drawnA ? "A" : "B"}`);
      }).observe(document, { subtree: true, childList: true, characterData: true });
    }, [a, b]);
    let finalWrong = 0;
    for (let i = 0; i < 10; i++) {
      const to = i % 2 === 0 ? b : a;
      const from = i % 2 === 0 ? a : b;
      // From the composition on screen: Show it, then choose the other immediately.
      await page.getByTestId("sim-show").click({ noWaitAfter: true });
      await page.getByTestId(`sim-choice-${to}-1`).check();
      await page.waitForTimeout(4000);
      const s = await simState(page);
      const wrong = (s.chosen?.startsWith(b) && s.surface?.includes("Create account")) || (s.chosen?.startsWith(a) && s.surface?.includes("Open slots"));
      if (wrong) finalWrong++;
      say(`round ${i + 1} (${from} -> ${to}) settled`, { chosen: s.chosen, surface: s.surface?.slice(0, 40), stale: s.stale });
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    say("settled rounds showing another composition's surface", finalWrong);
    say("transient moments a surface did not belong to the chosen composition", await page.evaluate(() => (window as any).__wrong.slice(0, 20)));
  });

  test("S1k: natural timing, no gate: a keyboard user arrows through the two compositions quickly", async ({ page }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "A5R keys");
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    await page.evaluate(([ca, cb]) => {
      const w = window as any;
      w.__wrong = [];
      new MutationObserver(() => {
        const sim = document.querySelector('[data-testid="agent-simulation"]');
        const s = document.querySelector('[data-testid="sim-surface"]') as HTMLElement | null;
        if (!sim || !s) return;
        const chosen = sim.getAttribute("data-reference")!;
        const text = s.textContent ?? "";
        const drawnA = text.includes("Create account");
        const drawnB = text.includes("Open slots");
        const stale = !!document.querySelector('[data-testid="sim-stale"]');
        if ((chosen.startsWith(cb!) && drawnA) || (chosen.startsWith(ca!) && drawnB)) w.__wrong.push(`${Math.round(performance.now())} chosen ${chosen}, drawn ${drawnA ? "A" : "B"}, stale note ${stale}`);
      }).observe(document, { subtree: true, childList: true, characterData: true });
    }, [a, b]);
    const results: Record<string, unknown> = {};
    for (const [rate, gap] of [[1, 0], [1, 20], [4, 0], [4, 30], [6, 60]] as const) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      let wrongSettled = 0;
      for (let round = 0; round < 6; round++) {
        await page.getByTestId(`sim-choice-${a}-1`).focus();
        const n = 3 + round;
        for (let k = 0; k < n; k++) {
          await page.keyboard.press(k % 2 === 0 ? "ArrowDown" : "ArrowUp");
          if (gap) await page.waitForTimeout(gap);
        }
        await page.waitForTimeout(3000);
        const st = await simState(page);
        const wrong = (st.chosen?.startsWith(b) && st.surface?.includes("Create account")) || (st.chosen?.startsWith(a) && st.surface?.includes("Open slots"));
        if (wrong) {
          wrongSettled++;
          await shot(page, `S1k-wrong-${rate}x-${gap}ms-${round}`);
        }
      }
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      results[`${rate}x CPU, ${gap} ms between keys`] = { settledWrong: wrongSettled, transientWrong: await page.evaluate(() => (window as any).__wrong.length), firstTransient: await page.evaluate(() => (window as any).__wrong.slice(0, 4)) };
      await page.evaluate(() => ((window as any).__wrong.length = 0));
    }
    say("settled and transient wrong surfaces per setting (6 rounds each)", results);
    say("final", await simState(page));
  });

  test("S2: begin showing an eligible version, withdraw it in another tab, then let the earlier showing complete", async ({ page, context }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5R withdraw");
    const b = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    // Show it: let its authorization read the authority as it is now and finish its eligibility (the six digests that
    // follow the read, calibrated in C0), then hold the rest of the showing (the host's approval and show).
    await gate.logDigests(page, true);
    await gate.mode(page, "armed", 1, Number(process.env.A5R_S2_DIGESTS ?? 6));
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page, 1);
    say("Show it held after reading the authority", await gate.state(page));
    await gate.mode(page, "pass");
    // Another tab withdraws the approval; this tab re-evaluates and refuses it.
    await withdrawIn(b);
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 20_000 });
    say("after the withdrawal reached this tab", await simState(page));
    await shot(page, "S2-1-refused");
    // The earlier showing completes.
    await gate.release(page);
    await page.waitForTimeout(3000);
    const after = await simState(page);
    say("after the earlier showing completed", after);
    await shot(page, "S2-2-after-earlier-showing");
    if (after.surface) {
      await page.getByTestId("sim-surface").getByRole("textbox").first().fill("Ada");
      await page.getByTestId("sim-surface").getByRole("button", { name: "Create account" }).click();
      await page.waitForTimeout(500);
      say("a press on that surface", (await simState(page)).note);
      await shot(page, "S2-3-press-on-withdrawn");
    }
    say("announcements", await gate.said(page));
    say("events", await gate.events(page));
    await b.close();
  });

  test("S3-S6-S8: data changed while a showing is pending; leaving while pending; returning to an earlier composition", async ({ page }) => {
    test.setTimeout(240_000);
    const { a, b } = await withUnusedField(page, "A5R data");
    say("A (sign-up with an unused Headline field) approved?", !a.startsWith("UNAPPROVED"));
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    say("S3 A's description in words", await page.getByTestId("sim-description").innerText());
    // S3: change the data while a showing is pending.
    const field = page.getByTestId("data-sim-headline");
    say("S3 the field before", await field.inputValue());
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page, 1);
    await field.fill("Changed while pending");
    say("S3 while pending, after the change", await simState(page));
    await gate.mode(page, "pass");
    await gate.release(page);
    await page.waitForTimeout(2000);
    say("S3 after the pending showing completed (data changed meanwhile)", await simState(page));
    await shot(page, "S3-data-changed-while-pending");
    await page.getByTestId("sim-show").click();
    await page.waitForTimeout(1500);
    say("S3 after Show it again", await simState(page));
    // S8: B, then back to A.
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(page.getByTestId("sim-surface")).toContainText("Open slots");
    say("S8 B chosen", await simState(page));
    await page.getByTestId(`sim-choice-${a}-1`).check();
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    say("S8 back to A: the changed data is kept or reset to its example?", await page.getByTestId("data-sim-headline").inputValue());
    const backA = await simState(page);
    say("S8 back to A", backA);
    say("S8 A's made-from line", await page.getByTestId("sim-made-from").innerText().catch(() => null));
    say("S8 A's machine-readable reference", JSON.parse((await page.getByTestId("sim-description-json").locator("pre").textContent())!).reference);
    // S6: leave while a showing is pending, then let it complete.
    await gate.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await gate.waitQueued(page, 1);
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await gate.mode(page, "pass");
    await gate.release(page);
    await page.waitForTimeout(1500);
    say("S6 after leaving and the pending showing completing", { simulation: await page.getByTestId("agent-simulation").count(), agentsCards: await page.locator('[data-testid^="discovery-eligible-"]').count(), focus: await page.evaluate(() => document.activeElement?.getAttribute("data-testid")) });
    // S7: is an A2UI version control reachable while simulating?
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    say("S7 A2UI version controls on screen while simulating", await page.locator('[data-testid="a2ui-version-select"]').evaluateAll((els) => els.map((e) => ({ visible: !!(e as HTMLElement).offsetParent, inSim: !!e.closest('[data-testid="agent-simulation"]') }))));
  });

  test("S4: an older evaluation completes after a newer one (a re-render's evaluation reads before a withdrawal, completes after it)", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "A5R order");
    const b = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    await page.waitForTimeout(1000);
    // A timeline of what the simulation says about A's standing, from every DOM change.
    await page.evaluate(() => {
      const w = window as any;
      w.__timeline = [];
      const t0 = performance.now();
      new MutationObserver(() => {
        const u = !!document.querySelector('[data-testid="sim-unavailable"]');
        const sh = !!document.querySelector('[data-testid="sim-show"]');
        const f = (document.querySelector('[data-testid="sim-step-find"] p') as HTMLElement | null)?.innerText.slice(0, 50) ?? "";
        const k = `unavailable=${u} showIt=${sh} found="${f}"`;
        if (w.__lastK !== k) { w.__lastK = k; w.__timeline.push(`${Math.round(performance.now() - t0)} ${k}`); }
      }).observe(document, { subtree: true, childList: true, characterData: true });
    });
    // An evaluation the parent's re-render starts (a window resize): let its first two authority reads complete,
    // while A is still approved, then hold the rest of it.
    await gate.logDigests(page, true);
    await gate.mode(page, "armed", 2, Number(process.env.A5R_S4_DIGESTS ?? 0));
    say("hold after 2 reads and this many digests", Number(process.env.A5R_S4_DIGESTS ?? 0));
    await page.setViewportSize({ width: 1200, height: 900 });
    await gate.waitQueued(page, 1);
    await page.waitForTimeout(500);
    say("re-render's evaluation held after its reads", await gate.state(page));
    await gate.mode(page, "pass");
    // The newer decision: withdrawn in the other tab. Its evaluation runs and completes.
    await withdrawIn(b);
    const refusedInTime = await page.getByTestId("sim-unavailable").waitFor({ timeout: 20_000 }).then(() => true, () => false);
    say("the newer withdrawal's refusal shown while the older evaluation is held", refusedInTime);
    await page.waitForTimeout(1000);
    say("withdrawn, the newer evaluation done", await simState(page));
    await shot(page, "S4-1-newer-withdrawal-said");
    // The older evaluation (its reads made while A was approved) completes last.
    say("released", await gate.release(page));
    await page.waitForTimeout(3000);
    const after = await simState(page);
    say("after the older evaluation completed last", after);
    await shot(page, "S4-2-older-evaluation-last");
    say("other tab: withdrawn?", await b.getByTestId("approval-withdrawn").count());
    say("timeline", await page.evaluate(() => (window as any).__timeline));
    if (after.show) {
      await page.getByTestId("sim-show").click();
      await page.waitForTimeout(2000);
      say("after pressing Show it", await simState(page));
      await shot(page, "S4-3-show-it-pressed");
    }
    say("announcements", await gate.said(page));
    say("events", await gate.events(page));
    await b.close();
  });

  test("C4: calibration: the order of reads and digests when a restoration, then a withdrawal, reach this tab", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "A5R c4");
    const b = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    await withdrawIn(b);
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1500);
    // Mark the simulation's own evaluation: wrap setState-visible change by watching the DOM for the refusal leaving.
    await page.evaluate(() => {
      const w = window as any;
      new MutationObserver(() => {
        const u = !!document.querySelector('[data-testid="sim-unavailable"]');
        if (w.__lastU !== u) { w.__lastU = u; w.__g.events.push(`${Math.round(performance.now())} DOM sim-unavailable=${u}`); }
      }).observe(document, { subtree: true, childList: true });
    });
    const r0 = (await gate.state(page)).reads;
    await gate.logDigests(page, true);
    await restoreIn(b);
    await expect(page.getByTestId("sim-unavailable")).toHaveCount(0, { timeout: 20_000 });
    await page.waitForTimeout(1500);
    say("restore: reads", (await gate.state(page)).reads - r0);
    say("restore: order", (await gate.events(page)));
    await b.close();
  });

  test("S5: withdraw and restore repeatedly while the simulation is open (natural timing), then the recovery path", async ({ page, context }) => {
    test.setTimeout(400_000);
    const { a } = await twoApproved(page, "A5R repeat");
    const b = await otherTab(context, a);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    const r0 = await gate.state(page);
    for (let i = 0; i < 3; i++) {
      await withdrawIn(b);
      await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
      const w = await simState(page);
      await restoreIn(b);
      await page.waitForTimeout(2500);
      const r = await simState(page);
      say(`cycle ${i + 1}`, { withdrawn: { unavailable: w.unavailable?.slice(0, 140), surface: !!w.surface }, restored: { unavailable: r.unavailable?.slice(0, 160), surface: !!r.surface, show: r.show } });
    }
    const r1 = await gate.state(page);
    say("authority reads during three cycles", r1.reads - r0.reads);
    await shot(page, "S5-1-after-cycles");
    // The recovery path a designer is offered: back on Agents, the card's reason and its link.
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    const card = page.getByTestId(`discovery-excluded-${a}-1`);
    say("Agents: A's card", await card.innerText().catch(() => null));
    say("Agents: A's reason path place", await card.getByTestId("agents-reason-path").getAttribute("data-place").catch(() => null));
    await card.getByTestId(`discovery-open-${a}-1`).click();
    await page.waitForTimeout(1500);
    say("after following the link: selected tab", await page.locator('[role="tab"][aria-selected="true"]').allInnerTexts());
    say("after following the link: version status", { standing: await page.getByTestId("version-status").getAttribute("data-standing").catch(() => null), text: await page.getByTestId("version-status").innerText().catch(() => null) });
    say("after following the link: approval section", (await page.locator("#cl-approval-section").innerText().catch(() => "")).slice(0, 900));
    await shot(page, "S5-2-recovery-landing");
    const run = page.getByRole("button", { name: /run (its |the )?checks/i }).first();
    say("a run-checks control on screen", await run.count());
    if (await run.count()) {
      await run.click();
      await page.waitForTimeout(3000);
      say("after running checks here", { standing: await page.getByTestId("version-status").getAttribute("data-standing").catch(() => null), checks: await page.getByTestId("version-status").getAttribute("data-checks").catch(() => null) });
    }
    await openAgents(page);
    say("Agents after the recovery path: A eligible?", await page.getByTestId(`discovery-eligible-${a}-1`).count());
    if (await page.getByTestId(`discovery-eligible-${a}-1`).count()) {
      await tryIt(page, a);
      await expect(page.getByTestId("sim-surface")).toContainText("Create account", { timeout: 20_000 });
      say("Try it again: drawn", true);
    }
    await shot(page, "S5-3-after-recovery");
    await b.close();
  });

  test("S9: a showing whose authorization read fails (the device store cannot be read)", async ({ page }) => {
    test.setTimeout(240_000);
    const { a } = await twoApproved(page, "A5R failure");
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    // The authority's next transactions fail, as a closing or evicted IndexedDB connection's would.
    await page.evaluate(() => {
      const orig = IDBDatabase.prototype.transaction;
      (window as any).__failTx = true;
      IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...args: any[]) {
        if ((window as any).__failTx && this.name.startsWith("composer.experimental.workspace.project.")) throw new DOMException("The database connection is closing.", "InvalidStateError");
        return (orig as any).apply(this, args);
      };
    });
    await page.getByTestId("sim-show").click();
    await page.waitForTimeout(2500);
    say("while the store cannot be read", await simState(page));
    await shot(page, "S9-1-read-failed");
    const show = page.getByTestId("sim-show");
    say("S9 Show it while the store cannot be read", { text: await show.innerText(), ariaDisabled: await show.getAttribute("aria-disabled") });
    await page.evaluate(() => ((window as any).__failTx = false));
    await page.waitForTimeout(5000);
    say("S9 five seconds after the store can be read again", { text: await show.innerText(), ariaDisabled: await show.getAttribute("aria-disabled") });
    await show.click({ force: true });
    await page.waitForTimeout(2000);
    say("S9 after a forced press on Show it", { text: await show.innerText(), ariaDisabled: await show.getAttribute("aria-disabled") });
    // Recovery paths: choosing the other composition, then leaving and entering again.
    const other = page.locator('[data-testid^="sim-choice-"]').nth(1);
    await other.check();
    await page.waitForTimeout(2000);
    say("S9 after choosing the other composition", await simState(page));
    await page.getByTestId("simulation-back").click();
    await tryIt(page, a);
    await page.waitForTimeout(2000);
    say("S9 after leaving and trying it again", await simState(page));
    await shot(page, "S9-2-after-recovery");
  });
});
