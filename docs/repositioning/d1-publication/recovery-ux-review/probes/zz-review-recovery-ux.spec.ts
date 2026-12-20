/**
 * Recovery UX review only (not part of any suite; copy into e2e/ and run through zz-review.playwright.config.ts with
 * REVIEW_EXTRA=zz-review-recovery-ux.spec.ts). Independent of the candidate's spec: its own faults, its own observer,
 * its own assertions. Experimental artifact, both A2UI versions (the configuration's two projects), both design systems.
 *
 * P1  Finish restoring, six faults, reached and pressed by keyboard (Tab from the top of the page, Enter): the digest
 *     rejects; the registry lock rejects; the restore's lock rejects; every Web Locks request rejects; the settling
 *     timer fails after the add; the restore lock's request rejects after its work ran. What is said, the busy state,
 *     focus, storage, locks left held, page errors; a second press under the fault; the retry.
 * P1b The same for an orphan row (restored content with no journal and no entry), which the candidate does not exercise.
 * P2  Remove what was copied, three faults, by keyboard: the alert, focus, nothing removed; chosen again it asks again
 *     and Keep it keeps everything; confirmed without the fault it removes only that restore.
 * P2b A row whose journal cannot be read (no name): the unnamed sentence, in the page.
 * P3  At 320 pixels: no horizontal overflow; the tab order; Dismiss.
 * P4  RU-RL-1, observed, not asserted: Check again, and the sweep after a returned outcome of Finish restoring and of
 *     Remove what was copied, when Web Locks rejects; and Projects loading while it rejects.
 * P5  RU-RL-1a, measured, not asserted: where focus is after Finish restoring returns an outcome that is not "restored"
 *     (A6.3b's existing one-frame move), against the corrected path's two-frame move, press after press.
 *
 * Faults go into the page's own SubtleCrypto, LockManager and setTimeout, never into Composer's code. Observations are
 * appended to REVIEW_OBS as JSON lines (REVIEW_N presses each in P5; REVIEW_P5=existing measures the existing path
 * alone; REVIEW_P5_ORDER=enter-first runs the Enter series before the click series). Every value is synthetic.
 */
import type { Page, TestInfo } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { asUpload, closeArrived, fitsWidth, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, tabTo, toProjects, type Ref } from "./a6-3b";

const REFS: Ref[] = ["astryx", "shadcn"];
const NAME = "Pilot copy";
const FINISH = "Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.";
const FINISH_NEXT = "Check your projects below. If “Pilot copy” isn’t there and its restore is still shown, use Finish restoring again.";
const REMOVE = "Removing what was copied from “Pilot copy” stopped because of a problem Composer didn’t expect. The file you chose is not affected.";
const REMOVE_UNNAMED = "Removing what this restore copied stopped because of a problem Composer didn’t expect. The file you chose is not affected.";
const REMOVE_NEXT = "If the restore is still shown below, use Remove what was copied again.";

const OBS = process.env.REVIEW_OBS;
const N = Number(process.env.REVIEW_N ?? 25);
const SHOTS = process.env.REVIEW_SHOTS;
const note = (info: TestInfo, o: Record<string, unknown>) => {
  if (OBS) appendFileSync(OBS, JSON.stringify({ project: info.project.name, test: info.title, ...o }) + "\n");
};

/* ------------------------------------------------------------------ faults, in the page's own objects */

type FaultSpec = { kind: "digest" | "registry-lock" | "restore-lock" | "all-locks" | "after-work" | "timer"; from?: number; once?: boolean } | null;
async function arm(page: Page, spec: FaultSpec) {
  await page.evaluate((spec) => {
    const w = window as unknown as Record<string, any>;
    w.__rv ??= { digest: SubtleCrypto.prototype.digest, request: LockManager.prototype.request, setTimeout: window.setTimeout };
    const o = w.__rv;
    o.seen = 0;
    o.fired = 0;
    SubtleCrypto.prototype.digest = o.digest;
    LockManager.prototype.request = o.request;
    window.setTimeout = o.setTimeout;
    if (!spec) return;
    if (spec.kind === "digest")
      SubtleCrypto.prototype.digest = () => {
        o.fired++;
        return Promise.reject(new TypeError("review: digest"));
      };
    else if (spec.kind === "timer")
      (window as any).setTimeout = function (h: TimerHandler, ms?: number, ...rest: unknown[]) {
        if (ms === 50 && o.fired === 0) {
          o.fired++;
          throw new TypeError("review: timer");
        }
        return o.setTimeout.call(window, h, ms, ...rest);
      };
    else
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        const match = spec.kind === "all-locks" ? true : spec.kind === "registry-lock" ? name === "composer.projects.v1" : name.startsWith("composer.experimental.restore.");
        if (!match) return o.request.call(this, name, ...rest);
        o.seen++;
        if (o.seen < (spec.from ?? 1) || (spec.once && o.fired > 0)) return o.request.call(this, name, ...rest);
        o.fired++;
        if (spec.kind === "after-work")
          return o.request.call(this, name, ...rest).then(() => {
            throw new TypeError("review: the request rejected after its work");
          });
        return Promise.reject(new TypeError(`review: ${spec.kind}`));
      } as LockManager["request"];
  }, spec);
}
const fired = (page: Page) => page.evaluate(() => (window as unknown as Record<string, any>).__rv?.fired ?? 0);

/* ------------------------------------------------------------------ what the page did, as the page saw it */

async function watch(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (w.__rvLog) return;
    const log: Array<Record<string, unknown>> = (w.__rvLog = []);
    const t0 = performance.now();
    const push = (e: Record<string, unknown>) => log.push({ t: Math.round(performance.now() - t0), ...e });
    let serial = 0;
    const tag = (el: any) => (el.__rvId ??= ++serial);
    const alertsIn = (n: Node) => (n.nodeType === 1 ? [n as Element, ...(n as Element).querySelectorAll("*")].filter((a) => a.getAttribute("role") === "alert") : []);
    new MutationObserver((ms) => {
      for (const m of ms) {
        const added = new Set<Element>();
        for (const n of m.addedNodes) for (const a of alertsIn(n)) (added.add(a), push({ ev: "alert+", node: tag(a), text: a.textContent }));
        for (const n of m.removedNodes) for (const a of alertsIn(n)) push({ ev: "alert-", node: tag(a) });
        const el = m.target.nodeType === 1 ? (m.target as Element) : m.target.parentElement;
        if (m.type === "attributes" && el?.getAttribute("data-testid") === "restore-status") push({ ev: "busy", value: el.getAttribute("aria-busy") });
        if (m.type !== "attributes") {
          const status = el?.closest('[data-testid="restore-status"]');
          if (status) push({ ev: "status", text: status.textContent });
          const within = el?.closest('[role="alert"]');
          if (within && !added.has(within)) push({ ev: "alert~", node: tag(within), text: within.textContent });
        }
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-busy"] });
    const name = (t: EventTarget | null) => (t as Element | null)?.getAttribute?.("data-testid") ?? (t as Element | null)?.tagName ?? null;
    document.addEventListener("focusin", (e) => push({ ev: "focus", on: name(e.target) }), true);
    document.addEventListener("focusout", (e) => push({ ev: "blur", from: name(e.target) }), true);
    window.addEventListener("unhandledrejection", (e) => push({ ev: "unhandledrejection", reason: String(e.reason) }));
    window.addEventListener("error", (e) => push({ ev: "error", message: e.message }));
  });
}
type Entry = { t: number; ev: string; node?: number; text?: string; value?: string; on?: string; from?: string; reason?: string; message?: string };
const takeLog = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    return (w.__rvLog as unknown[]).splice(0);
  }) as Promise<Entry[]>;
const peekLog = (page: Page) => page.evaluate(() => [...((window as unknown as Record<string, any>).__rvLog as unknown[])]) as Promise<Entry[]>;
function pageErrors(page: Page) {
  const seen: string[] = [];
  page.on("pageerror", (e) => seen.push(String(e)));
  return seen;
}

const state = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const q = (t: string) => document.querySelector<HTMLElement>(`[data-testid="${t}"]`);
    const alert = q("import-error");
    const status = q("restore-status");
    const locks = await navigator.locks.query();
    return {
      alert: alert?.textContent ?? null,
      alertRole: alert?.getAttribute("role") ?? null,
      next: document.querySelector(".ph__next")?.textContent ?? null,
      status: status?.textContent ?? null,
      busy: status?.getAttribute("aria-busy") ?? null,
      focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null,
      finishDisabled: (q(`restore-finish-${id}`) as HTMLButtonElement | null)?.disabled ?? null,
      removeDisabled: (q(`restore-remove-${id}`) as HTMLButtonElement | null)?.disabled ?? null,
      restoreAriaDisabled: q("import-project")?.getAttribute("aria-disabled") ?? null,
      rows: [...document.querySelectorAll('[data-testid^="restore-row-"]')].map((r) => `${r.getAttribute("data-testid")!.slice(12)}:${r.getAttribute("data-id") === id ? "this" : (r.getAttribute("data-id") ?? "")}`),
      dialog: !!q("restore-remove-dialog"),
      arrived: !!q("what-arrived"),
      card: !!q(`project-${id}`),
      held: (locks.held ?? []).map((l) => l.name ?? ""),
      pending: (locks.pending ?? []).map((l) => l.name ?? ""),
    };
  }, id);

/** Every key and its text, without the view state a page writes when it is shown. */
const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
const ofId = (s: Record<string, string>, id: string, journal = false) => Object.fromEntries(Object.entries(s).filter(([k]) => k.includes(id) && (journal || !k.endsWith(".restoring"))));
const notOfId = (s: Record<string, string>, id: string) => Object.fromEntries(Object.entries(s).filter(([k]) => !k.includes(id)));

async function showProjects(page: Page) {
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  if (!(await page.getByTestId("import-project").isVisible())) await toProjects(page);
}

/** A restore stopped after "staged" and not listed (the registry lock rejects during the restore), its row shown. */
async function stage(page: Page, ref: Ref, text?: string) {
  if (!text) text = (await seededCopy(page, NAME, ref)).text;
  const before = await storedKeys(page);
  await arm(page, { kind: "registry-lock" });
  await restoreThroughChooser(page, asUpload(NAME, text));
  await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
  await arm(page, null);
  const [id] = newIds(before, await storedKeys(page));
  expect(id).toBeTruthy();
  await expect(page.locator(`[data-testid="restore-row-did-not-finish"][data-id="${id}"]`)).toBeVisible();
  await page.getByTestId("import-error-dismiss").click();
  await expect(page.getByTestId("import-error")).toHaveCount(0);
  return { id: id!, text };
}
/** Focus on the document itself (so Tab starts at its first control), then Tab to the control. */
async function fromTheTop(page: Page) {
  await page.evaluate(() => {
    document.body.setAttribute("tabindex", "-1");
    document.body.focus();
    document.body.removeAttribute("tabindex");
    window.scrollTo(0, 0);
  });
}
async function reachByTab(page: Page, testId: string) {
  await fromTheTop(page);
  await tabTo(page, testId, 80);
}
const waitFor = async (page: Page, what: (log: Entry[]) => boolean, timeout = 30_000) => {
  await expect.poll(async () => what(await peekLog(page)), { timeout }).toBe(true);
};

/* ------------------------------------------------------------------ P1: Finish restoring */

const FINISH_FAULTS = [
  ["digest", { kind: "digest" }, false],
  ["registry-lock", { kind: "registry-lock" }, false],
  ["restore-lock", { kind: "restore-lock" }, false],
  ["all-locks", { kind: "all-locks" }, false],
  ["timer-after-the-add", { kind: "timer" }, true],
  ["request-rejects-after-its-work", { kind: "after-work", once: true }, true],
] as const;

test.describe("P1: Finish restoring, each fault, by keyboard", () => {
  for (const ref of REFS) {
    for (const [label, spec, lists] of FINISH_FAULTS) {
      test(`P1 ${ref} ${label}`, async ({ page }, info) => {
        test.setTimeout(300_000);
        const { id } = await stage(page, ref);
        const errors = pageErrors(page);
        await watch(page);
        const was = await stored(page);
        await reachByTab(page, `restore-finish-${id}`);
        await takeLog(page);
        await arm(page, spec as FaultSpec);
        await page.keyboard.press("Enter");

        const alert = page.getByTestId("import-error");
        await expect(alert).toHaveText(FINISH, { timeout: 30_000 });
        await expect(page.locator(".ph__next")).toHaveText(FINISH_NEXT);
        await expect(page.getByTestId(lists ? "import-project" : `restore-finish-${id}`)).toBeFocused();
        const s = await state(page, id);
        const log = await takeLog(page);
        expect(s.alertRole).toBe("alert");
        expect(s.status, "the status line says nothing").toBe("");
        expect(s.busy).toBe("false");
        expect(s.restoreAriaDisabled).toBeNull();
        expect(s.dialog).toBe(false);
        expect(s.arrived).toBe(false);
        expect(s.held.filter((n) => n.startsWith("composer.")), "no lock left held").toEqual([]);
        expect(s.pending.filter((n) => n.startsWith("composer."))).toEqual([]);
        expect(errors, "no page error").toEqual([]);
        expect(log.filter((e) => e.ev === "unhandledrejection" || e.ev === "error")).toEqual([]);
        expect(log.filter((e) => e.ev === "alert+").map((e) => e.text), "one alert, inserted once").toEqual([FINISH]);
        expect(log.filter((e) => e.ev === "busy").map((e) => e.value), "busy, then not").toEqual(["true", "false"]);
        expect(await fired(page), "the fault was met").toBeGreaterThan(0);
        const now = await stored(page);
        if (lists) {
          expect(s.card, "the project's card").toBe(true);
          expect(s.rows).toEqual([]);
          expect((await listedIds(page)).filter((x) => x === id)).toHaveLength(1);
          expect(ofId(now, id), "every copied key as it was").toEqual(ofId(was, id));
          expect(Object.keys(ofId(now, id, true)).filter((k) => k.endsWith(".restoring")), "the journal is dropped").toEqual([]);
          const { ["composer.projects.v1"]: _a, ...restNow } = notOfId(now, id);
          const { ["composer.projects.v1"]: _b, ...restWas } = notOfId(was, id);
          expect(restNow).toEqual(restWas);
        } else {
          expect(s.rows).toEqual(["did-not-finish:this"]);
          expect(s.finishDisabled).toBe(false);
          expect(s.removeDisabled).toBe(false);
          expect(now, "nothing removed, nothing changed").toEqual(was);
          expect(await listedIds(page)).not.toContain(id);
        }
        const at = (ev: string) => log.find((e) => e.ev === ev)?.t ?? null;
        note(info, { p: "P1", ref, fault: label, state: s, msFromFirstEvent: { alert: at("alert+"), notBusy: log.find((e) => e.ev === "busy" && e.value === "false")?.t ?? null }, focusEvents: log.filter((e) => e.ev === "focus" || e.ev === "blur").map((e) => `${e.t}:${e.ev}:${e.on ?? e.from}`) });

        if (lists) {
          // The project it listed opens from its card.
          await page.getByTestId(`project-open-${id}`).click();
          await expect(page.getByTestId("projects-home")).toHaveCount(0, { timeout: 30_000 });
          await page.waitForTimeout(1500);
          note(info, { p: "P1-listed-opens", ref, fault: label, whatArrivedOpenedByItself: await page.getByTestId("what-arrived").count(), errors });
          expect(errors).toEqual([]);
          return;
        }

        // Again, the fault still present: the old alert leaves and a new one is inserted.
        await page.keyboard.press("Enter");
        await waitFor(page, (l) => l.some((e) => e.ev === "alert+"));
        await expect(page.getByTestId(`restore-finish-${id}`)).toBeFocused();
        const log2 = await takeLog(page);
        const gone = log2.find((e) => e.ev === "alert-");
        const come = log2.find((e) => e.ev === "alert+");
        expect(gone, "the earlier alert left the page").toBeTruthy();
        expect(come!.node, "a new element").not.toBe(gone!.node);
        expect(log2.indexOf(gone!)).toBeLessThan(log2.indexOf(come!));
        expect(come!.text).toBe(FINISH);
        expect(log2.filter((e) => e.ev === "alert~"), "never the same element with its text changed").toEqual([]);
        const s2 = await state(page, id);
        expect([s2.status, s2.busy, s2.rows, s2.finishDisabled]).toEqual(["", "false", ["did-not-finish:this"], false]);
        expect(await stored(page)).toEqual(was);
        expect(errors).toEqual([]);

        // Without the fault, no reload: listed, every copied key as it was.
        await arm(page, null);
        await page.keyboard.press("Enter");
        await closeArrived(page);
        expect((await listedIds(page)).filter((x) => x === id)).toHaveLength(1);
        expect(ofId(await stored(page), id)).toEqual(ofId(was, id));
        expect(errors).toEqual([]);
      });
    }
  }
});

test.describe("P1b: an orphan row (no journal, no entry)", () => {
  for (const ref of REFS) {
    test(`P1b ${ref} orphan: Finish restoring and Remove what was copied under the restore lock's rejection`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { text } = await seededCopy(page, NAME, ref);
      const before = await storedKeys(page);
      await restoreThroughChooser(page, asUpload(NAME, text));
      await closeArrived(page);
      const [id] = newIds(before, await storedKeys(page));
      expect(id).toBeTruthy();
      // The entry leaves the list (as another tab's write could make it); the content stays, with no journal.
      await page.evaluate((id) => {
        const list = JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string }>;
        localStorage.setItem("composer.projects.v1", JSON.stringify(list.filter((p) => p.id !== id)));
        if (localStorage.getItem("composer.lastProject.v1") === id) localStorage.removeItem("composer.lastProject.v1");
      }, id!);
      await page.reload();
      await showProjects(page);
      await expect(page.locator(`[data-testid="restore-row-orphan"][data-id="${id}"]`)).toBeVisible({ timeout: 30_000 });
      const errors = pageErrors(page);
      await watch(page);
      const was = await stored(page);

      await reachByTab(page, `restore-finish-${id}`);
      await arm(page, { kind: "restore-lock" });
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("import-error")).toHaveText(FINISH, { timeout: 30_000 });
      await expect(page.getByTestId(`restore-finish-${id}`)).toBeFocused();
      let s = await state(page, id!);
      expect([s.status, s.busy, s.rows, s.alertRole]).toEqual(["", "false", ["orphan:this"], "alert"]);
      expect(await stored(page)).toEqual(was);

      await page.keyboard.press("Tab");
      await expect(page.getByTestId(`restore-remove-${id}`)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("restore-remove-dialog")).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("import-error")).toHaveText(REMOVE, { timeout: 30_000 });
      await expect(page.locator(".ph__next")).toHaveText(REMOVE_NEXT);
      await expect(page.getByTestId(`restore-remove-${id}`)).toBeFocused();
      s = await state(page, id!);
      expect([s.status, s.busy, s.rows, s.dialog]).toEqual(["", "false", ["orphan:this"], false]);
      expect(await stored(page)).toEqual(was);
      expect(errors).toEqual([]);

      await arm(page, null);
      await reachByTab(page, `restore-finish-${id}`);
      await page.keyboard.press("Enter");
      await closeArrived(page);
      expect((await listedIds(page)).filter((x) => x === id)).toHaveLength(1);
      expect(errors).toEqual([]);
      note(info, { p: "P1b", ref, ok: true });
    });
  }
});

/* ------------------------------------------------------------------ P2: Remove what was copied */

const REMOVE_FAULTS = [
  ["restore-lock", { kind: "restore-lock" }, false],
  ["all-locks", { kind: "all-locks" }, false],
  ["request-rejects-after-its-work", { kind: "after-work", once: true }, true],
] as const;

test.describe("P2: Remove what was copied, each fault, by keyboard", () => {
  for (const ref of REFS) {
    for (const [label, spec, removes] of REMOVE_FAULTS) {
      test(`P2 ${ref} ${label}`, async ({ page }, info) => {
        test.setTimeout(300_000);
        const { id } = await stage(page, ref);
        const errors = pageErrors(page);
        await watch(page);
        const was = await stored(page);
        const dialog = page.getByTestId("restore-remove-dialog");
        const askAndConfirm = async () => {
          await page.keyboard.press("Enter");
          await expect(dialog).toBeVisible();
          await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
          await page.keyboard.press("Tab");
          await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
          await page.keyboard.press("Enter");
        };
        await reachByTab(page, `restore-remove-${id}`);
        await takeLog(page);
        await arm(page, spec as FaultSpec);
        await askAndConfirm();

        await expect(page.getByTestId("import-error")).toHaveText(REMOVE, { timeout: 30_000 });
        await expect(page.locator(".ph__next")).toHaveText(REMOVE_NEXT);
        await expect(page.getByTestId(removes ? "import-project" : `restore-remove-${id}`)).toBeFocused();
        const s = await state(page, id);
        const log = await takeLog(page);
        expect([s.alertRole, s.status, s.busy, s.dialog, s.restoreAriaDisabled]).toEqual(["alert", "", "false", false, null]);
        expect(s.held.filter((n) => n.startsWith("composer."))).toEqual([]);
        expect(errors).toEqual([]);
        expect(log.filter((e) => e.ev === "unhandledrejection" || e.ev === "error")).toEqual([]);
        expect(log.filter((e) => e.ev === "alert+").map((e) => e.text)).toEqual([REMOVE]);
        expect(await fired(page)).toBeGreaterThan(0);
        const now = await stored(page);
        note(info, { p: "P2", ref, fault: label, state: s, keysOfTheRestoreLeft: Object.keys(ofId(now, id, true)).length, keysBefore: Object.keys(ofId(was, id, true)).length });
        if (removes) {
          // The removal had been done when the request rejected: the sentence claims nothing about it, and the row is gone.
          expect(Object.keys(ofId(now, id, true))).toEqual([]);
          expect(s.rows).toEqual([]);
          expect(notOfId(now, id), "nothing else, and the project list's text").toEqual(notOfId(was, id));
          return;
        }
        expect(s.rows).toEqual(["did-not-finish:this"]);
        expect([s.finishDisabled, s.removeDisabled]).toEqual([false, false]);
        expect(now, "nothing removed, nothing changed").toEqual(was);

        // An exception is not a confirmation: chosen again, it asks again, and Keep it keeps everything.
        const metBefore = await fired(page);
        await page.keyboard.press("Enter");
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
        await expect(dialog).toContainText("Remove what was copied from “Pilot copy”? The file you chose is not affected.");
        await page.keyboard.press("Enter");
        await expect(dialog).toHaveCount(0);
        await page.waitForTimeout(500);
        expect(await stored(page)).toEqual(was);
        expect(await fired(page), "Keep it reaches no recovery call").toBe(metBefore);

        // Again under the fault: asked again, and alerted with a new element.
        await reachByTab(page, `restore-remove-${id}`);
        await takeLog(page);
        await askAndConfirm();
        await waitFor(page, (l) => l.some((e) => e.ev === "alert+"));
        await expect(page.getByTestId(`restore-remove-${id}`)).toBeFocused();
        const log2 = await takeLog(page);
        const gone = log2.find((e) => e.ev === "alert-");
        const come = log2.find((e) => e.ev === "alert+");
        expect(gone).toBeTruthy();
        expect(come!.node).not.toBe(gone!.node);
        expect(log2.filter((e) => e.ev === "alert~")).toEqual([]);
        expect(await stored(page)).toEqual(was);

        // Without the fault: asked again, confirmed, only that restore's keys go.
        await arm(page, null);
        await askAndConfirm();
        await expect(page.getByTestId("restore-rows")).toHaveCount(0, { timeout: 30_000 });
        await expect(page.getByTestId("restore-status")).toHaveText("Removed what was copied from “Pilot copy”.");
        await expect(page.getByTestId("import-error")).toHaveCount(0);
        await expect(page.getByTestId("import-project")).toBeFocused();
        const after = await stored(page);
        expect(Object.keys(ofId(after, id, true))).toEqual([]);
        expect(notOfId(after, id)).toEqual(notOfId(was, id));
        expect(errors).toEqual([]);
      });
    }
  }
});

test.describe("P2b: a row with no name (its journal cannot be read)", () => {
  for (const ref of REFS) {
    test(`P2b ${ref} unreadable journal: the unnamed sentence, focus on the row's Remove what was copied, nothing removed`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { id } = await stage(page, ref);
      const key = Object.keys(await local(page)).find((k) => k.includes(id) && k.endsWith(".restoring"))!;
      await page.evaluate((k) => localStorage.setItem(k, "{"), key);
      await page.reload();
      await showProjects(page);
      await expect(page.locator(`[data-testid="restore-row-unreadable-journal"][data-id="${id}"]`)).toBeVisible({ timeout: 30_000 });
      const errors = pageErrors(page);
      const was = await stored(page);
      await arm(page, { kind: "restore-lock" });
      await page.getByTestId(`restore-remove-${id}`).click();
      await page.getByTestId("restore-remove-confirm").click();
      await expect(page.getByTestId("import-error")).toHaveText(REMOVE_UNNAMED, { timeout: 30_000 });
      await expect(page.locator(".ph__next")).toHaveText(REMOVE_NEXT);
      await expect(page.getByTestId(`restore-remove-${id}`)).toBeFocused();
      const s = await state(page, id);
      expect([s.status, s.busy, s.rows, s.alertRole]).toEqual(["", "false", ["unreadable-journal:this"], "alert"]);
      expect(await stored(page)).toEqual(was);
      expect(errors).toEqual([]);
      await arm(page, null);
      await page.getByTestId(`restore-remove-${id}`).click();
      await page.getByTestId("restore-remove-confirm").click();
      await expect(page.getByTestId("restore-rows")).toHaveCount(0, { timeout: 30_000 });
      expect(Object.keys(ofId(await stored(page), id, true))).toEqual([]);
      expect(errors).toEqual([]);
      note(info, { p: "P2b", ref, ok: true });
    });
  }
});

/* ------------------------------------------------------------------ P3: narrow width, tab order, Dismiss */

test.describe("P3: at 320 pixels; the tab order; Dismiss", () => {
  for (const ref of REFS) {
    test(`P3 ${ref}`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { id } = await stage(page, ref);
      await arm(page, { kind: "digest" });
      await page.getByTestId(`restore-finish-${id}`).click();
      await expect(page.getByTestId("import-error")).toHaveText(FINISH, { timeout: 30_000 });
      await expect(page.getByTestId(`restore-finish-${id}`)).toBeFocused();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/finish-alert-1280-${ref}-${info.project.name}.png` });
      const tree = await page.getByTestId("projects-home").ariaSnapshot();
      const lines = tree.split("\n");
      const from = lines.findIndex((l) => l.includes("alert"));
      note(info, { p: "P3-aria", ref, ariaSnapshotAroundTheAlert: lines.slice(Math.max(0, from - 3), from + 12) });
      // The tab order from the top of the page down to the row.
      await fromTheTop(page);
      const order: string[] = [];
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        const at = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "");
        order.push(at);
        if (at === `restore-remove-${id}`) break;
      }
      const tail = order.slice(-5).map((x) => x.replace(id, "<id>"));
      expect(tail).toEqual(["new-project-open", "import-project", "import-error-dismiss", "restore-finish-<id>", "restore-remove-<id>"]);
      await page.setViewportSize({ width: 320, height: 800 });
      await fitsWidth(page, "import-error");
      await fitsWidth(page, "restore-rows");
      await fitsWidth(page, "import-error-dismiss");
      const next = await page.locator(".ph__next").boundingBox();
      expect(next!.x).toBeGreaterThanOrEqual(0);
      expect(next!.x + next!.width).toBeLessThanOrEqual(320);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/finish-alert-320-${ref}-${info.project.name}.png`, fullPage: false });
      await page.getByTestId("import-error-dismiss").click();
      await expect(page.getByTestId("import-error")).toHaveCount(0);
      await expect(page.getByTestId("import-project")).toBeFocused();
      note(info, { p: "P3", ref, tabPressesFromTheTopOfTheDocument: order.length, tabOrderTail: tail });
    });
  }
});

/* ------------------------------------------------------------------ P4: RU-RL-1, observed */

test.describe("P4: RU-RL-1 as it behaves (recorded, not asserted)", () => {
  for (const ref of REFS) {
    test(`P4a ${ref} Check again while every Web Locks request rejects`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { id } = await stage(page, ref);
      const key = Object.keys(await local(page)).find((k) => k.includes(id) && k.endsWith(".restoring"))!;
      // A journal that cannot be read: its row offers Check again (and Remove what was copied).
      await page.evaluate((k) => localStorage.setItem(k, "{"), key);
      await page.reload();
      await showProjects(page);
      await expect(page.locator(`[data-testid="restore-row-unreadable-journal"][data-id="${id}"]`)).toBeVisible({ timeout: 30_000 });
      const errors = pageErrors(page);
      await watch(page);
      const was = await stored(page);
      await arm(page, { kind: "all-locks" });
      await page.getByTestId("restore-check-again").click();
      await page.waitForTimeout(5000);
      const s = await state(page, id);
      const log = await takeLog(page);
      await arm(page, null);
      await page.getByTestId("restore-check-again").click();
      await page.waitForTimeout(1500);
      const s2 = await state(page, id);
      note(info, { p: "P4a", ref, after5s: { status: s.status, busy: s.busy, alert: s.alert, focus: s.focus, rows: s.rows }, pageErrors: [...errors], unhandled: log.filter((e) => e.ev === "unhandledrejection").map((e) => e.reason), storageUnchanged: JSON.stringify(await stored(page)) === JSON.stringify(was), pressedAgainWithoutTheFault: { status: s2.status, busy: s2.busy, rows: s2.rows } });
    });

    test(`P4b ${ref} Finish restoring returns a refusal, then its sweep meets a rejecting lock`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { id } = await stage(page, ref);
      const flows = Object.keys(await local(page)).find((k) => k === `composer.project.flows.${id}`)!;
      await page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)! + " "), flows);
      const errors = pageErrors(page);
      await watch(page);
      const was = await stored(page);
      // The first restore-lock request (Finish restoring's own) is granted; the next (the sweep's) rejects.
      await arm(page, { kind: "restore-lock", from: 2 });
      await page.getByTestId(`restore-finish-${id}`).click();
      await page.waitForTimeout(5000);
      const s = await state(page, id);
      const log = await takeLog(page);
      await arm(page, null);
      await page.getByTestId(`restore-finish-${id}`).click();
      await page.waitForTimeout(2000);
      const s2 = await state(page, id);
      note(info, { p: "P4b", ref, after5s: { status: s.status, busy: s.busy, alert: s.alert, focus: s.focus, rows: s.rows, finishDisabled: s.finishDisabled }, pageErrors: [...errors], unhandled: log.filter((e) => e.ev === "unhandledrejection").map((e) => e.reason), storageUnchanged: JSON.stringify(await stored(page)) === JSON.stringify(was), pressedAgainWithoutTheFault: { status: s2.status, busy: s2.busy, focus: s2.focus, rows: s2.rows } });
    });

    test(`P4c ${ref} Remove what was copied removes, then its sweep meets a rejecting lock (a second unfinished restore present)`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const first = await stage(page, ref);
      const second = await stage(page, ref, first.text);
      const id = first.id;
      const errors = pageErrors(page);
      await watch(page);
      const was = await stored(page);
      await arm(page, { kind: "restore-lock", from: 2 });
      await page.getByTestId(`restore-remove-${id}`).click();
      await page.getByTestId("restore-remove-confirm").click();
      await page.waitForTimeout(5000);
      const s = await state(page, id);
      const log = await takeLog(page);
      const mid = await stored(page);
      await arm(page, null);
      // What the row still on screen does when its Remove what was copied is chosen again.
      let again: Record<string, unknown> = { rowStillShown: s.rows.includes("did-not-finish:this") };
      if (s.rows.includes("did-not-finish:this")) {
        await page.getByTestId(`restore-remove-${id}`).click();
        await page.getByTestId("restore-remove-confirm").click();
        await page.waitForTimeout(2000);
        const s2 = await state(page, id);
        again = { ...again, status: s2.status, busy: s2.busy, rows: s2.rows, focus: s2.focus };
      }
      const end = await stored(page);
      note(info, {
        p: "P4c",
        ref,
        after5s: { status: s.status, busy: s.busy, alert: s.alert, focus: s.focus, rows: s.rows },
        keysOfTheRemovedRestoreLeft: Object.keys(ofId(mid, id, true)).length,
        theOtherRestoreUntouched: JSON.stringify(ofId(mid, second.id, true)) === JSON.stringify(ofId(was, second.id, true)) && JSON.stringify(ofId(end, second.id, true)) === JSON.stringify(ofId(was, second.id, true)),
        pageErrors: [...errors],
        unhandled: log.filter((e) => e.ev === "unhandledrejection").map((e) => e.reason),
        chosenAgainWithoutTheFault: again,
      });
    });

    test(`P4d ${ref} Projects loads while every Web Locks request rejects`, async ({ page }, info) => {
      test.setTimeout(300_000);
      const { id } = await stage(page, ref);
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.addInitScript(() => {
        if (sessionStorage.getItem("review.locks") === "off") return;
        LockManager.prototype.request = () => Promise.reject(new TypeError("review: all-locks from the start"));
      });
      await page.reload();
      await showProjects(page);
      await page.waitForTimeout(3000);
      const s = await state(page, id);
      // Then a later showing with Web Locks working again.
      await page.evaluate(() => sessionStorage.setItem("review.locks", "off"));
      await page.reload();
      await showProjects(page);
      await expect(page.locator(`[data-testid="restore-row-did-not-finish"][data-id="${id}"]`)).toBeVisible({ timeout: 30_000 });
      const end = await stored(page);
      note(info, { p: "P4d", ref, whileRejecting: { rows: s.rows, status: s.status, busy: s.busy, alert: s.alert }, pageErrors: [...errors], theRestoreUnchangedJournalIncluded: JSON.stringify(ofId(end, id, true)) === JSON.stringify(ofId(was, id, true)), theListsIdsUnchanged: JSON.stringify((JSON.parse(end["composer.projects.v1"]!) as Array<{ id: string }>).map((x) => x.id)) === JSON.stringify((JSON.parse(was["composer.projects.v1"]!) as Array<{ id: string }>).map((x) => x.id)), keysThatDiffer: [...new Set([...Object.keys(end), ...Object.keys(was)])].filter((k) => end[k] !== was[k]).map((k) => k.replace(id, "<id>")), rowShownAgainOnTheNextShowing: true });
    });
  }
});

/* ------------------------------------------------------------------ P5: RU-RL-1a, measured */

test.describe("P5: where focus is after Finish restoring (recorded, not asserted)", () => {
  for (const ref of REFS) {
    test(`P5 ${ref} the existing one-frame move after a returned refusal, against the corrected two-frame move`, async ({ page }, info) => {
      test.setTimeout(900_000);
      const { id } = await stage(page, ref);
      const flows = `composer.project.flows.${id}`;
      const original = (await local(page))[flows]!;
      const errors = pageErrors(page);
      await watch(page);
      const finish = page.getByTestId(`restore-finish-${id}`);
      const press = async (how: "click" | "enter") => {
        await takeLog(page);
        if (how === "click") await finish.click();
        else {
          await finish.focus();
          await page.keyboard.press("Enter");
        }
        // Until the busy line has been cleared again, then well past two frames, without touching the page.
        await waitFor(page, (l) => l.some((e) => e.ev === "busy" && e.value === "true") && l.some((e, i) => e.ev === "busy" && e.value === "false" && l.slice(0, i).some((x) => x.ev === "busy" && x.value === "true")));
        await page.waitForTimeout(300);
        const log = await takeLog(page);
        const at = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "");
        return { at: at.replace(id, "<id>"), blurred: log.some((e) => e.ev === "blur") };
      };
      const tally = (rs: Array<{ at: string; blurred: boolean }>) => {
        const t: Record<string, number> = {};
        for (const r of rs) t[r.at] = (t[r.at] ?? 0) + 1;
        // lostAtPress: which presses (counted from 1 within the series) ended with focus somewhere else.
        return { where: t, pressesInWhichFocusLeftTheButton: rs.filter((r) => r.blurred).length, lostAtPress: rs.map((r, i) => (r.at.startsWith("restore-finish") ? 0 : i + 1)).filter((i) => i > 0) };
      };
      // (1) The existing path: the content no longer hashes as the journal recorded, so Finish restoring returns a refusal.
      await page.evaluate(([k, v]) => localStorage.setItem(k!, v! + " "), [flows, original] as const);
      const existing: Record<string, unknown> = {};
      // REVIEW_P5_ORDER=enter-first: the Enter series before the click series (to tell an effect of the order from one of the key).
      const order = process.env.REVIEW_P5_ORDER === "enter-first" ? (["enter", "click"] as const) : (["click", "enter"] as const);
      for (const how of order) {
        const rs = [];
        for (let i = 0; i < N; i++) rs.push(await press(how));
        existing[how] = tally(rs);
      }
      const refusal = await page.getByTestId("restore-status").textContent();
      // (2) The corrected path: the content as it was, and the digest rejecting.
      await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [flows, original] as const);
      await arm(page, { kind: "digest" });
      const corrected: Record<string, unknown> = {};
      // REVIEW_P5=existing: the existing path alone (the corrected path does not exist in an artifact built from main).
      for (const how of process.env.REVIEW_P5 === "existing" ? [] : order) {
        const rs = [];
        for (let i = 0; i < N; i++) rs.push(await press(how));
        corrected[how] = tally(rs);
      }
      await arm(page, null);
      note(info, { p: "P5", ref, pressesEach: N, order: order.join(" then "), existingPathAfterAReturnedRefusal: existing, theRefusalSaid: refusal, correctedPathAfterAnException: corrected, pageErrors: [...errors] });
    });
  }
});
