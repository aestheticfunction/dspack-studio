/**
 * The pre-Pilot recovery UX correction, R-1 (docs/repositioning/d1-publication/functional/RECOVERY-UX.md; A6-DECISIONS.md
 * section 21), in the page. Experimental build, at both A2UI versions (the configuration's two projects), for both
 * packaged design systems. Written before the correction, against L-2's closure 4e6d683 (failing first).
 *
 * - F1 to F3  Finish restoring throws: the digest rejects (by keyboard alone), the registry lock cannot be requested,
 *             the restore's own lock cannot be requested. The status line stops being busy; an alert says what
 *             happened, what is safe and what to do; focus is on the row's Finish restoring; nothing is removed or
 *             listed; no page error. Pressed again with the fault still present, the alert is inserted anew (so it is
 *             announced again). Pressed again without it, with no reload, the project is listed with every copied key
 *             as it was.
 * - F4        (added after the correction) Finish restoring throws after the project was listed (the settling wait):
 *             the sweep shows its card and drops the stale row; focus goes to Restore a copy.
 * - R1        Remove what was copied throws (the restore's own lock), by keyboard alone: the alert; not busy; focus on
 *             the row's Remove what was copied; nothing removed; no page error. Chosen and confirmed again without the
 *             fault, only what was copied is removed.
 * - C1, C2    The controls, unchanged by the correction: without a fault, Finish restoring lists the project and What
 *             arrived opens; Remove what was copied removes only that restore and focus returns to Restore a copy.
 *
 * Faults are injected into this page's own browser objects (SubtleCrypto, LockManager), as A6.3b's correction spec and
 * the final review's probe do, never into Composer's code; each is removed before the step that follows it. Agent-free
 * and local; every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { WORKSPACE, asUpload, closeArrived, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, type Ref } from "./a6-3b";

const REFS: Ref[] = ["astryx", "shadcn"];
const NAME = "Pilot copy";
const FINISH = "Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.";
const FINISH_NEXT = "Check your projects below. If “Pilot copy” isn’t there and its restore is still shown, use Finish restoring again.";
const REMOVE = "Removing what was copied from “Pilot copy” stopped because of a problem Composer didn’t expect. The file you chose is not affected.";
const REMOVE_NEXT = "If the restore is still shown below, use Remove what was copied again.";
const NOT_FINISHED = "A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.";

/* ------------------------------------------------------------------ helpers */

type Fault = "digest" | "registry-lock" | "restore-lock";
async function fault(page: Page, kind: Fault) {
  await page.evaluate((k) => {
    const w = window as unknown as Record<string, any>;
    w.__ruFaults ??= { digest: SubtleCrypto.prototype.digest, request: LockManager.prototype.request };
    const orig = w.__ruFaults;
    if (k === "digest") SubtleCrypto.prototype.digest = () => Promise.reject(new TypeError("injected: digest"));
    else
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        if (k === "registry-lock" ? name === "composer.projects.v1" : name.startsWith("composer.experimental.restore.")) return Promise.reject(new TypeError(`injected: ${k}`));
        return (orig.request as (...a: unknown[]) => Promise<unknown>).call(this, name, ...rest);
      } as LockManager["request"];
  }, kind);
}
async function unfault(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (!w.__ruFaults) return;
    SubtleCrypto.prototype.digest = w.__ruFaults.digest;
    LockManager.prototype.request = w.__ruFaults.request;
  });
}
/** Every key and its text, without the view state a page writes when it is shown. */
const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
/** Uncaught errors in the page, from now on. */
function pageErrors(page: Page) {
  const seen: string[] = [];
  page.on("pageerror", (e) => seen.push(String(e)));
  return seen;
}

/**
 * A restore stopped after "staged", unlisted, with its "did not finish" row shown (A6.3b's F-3 path: the registry lock
 * cannot be requested while restoring), its alert dismissed and no fault left. Returns its id.
 */
async function stagedRow(page: Page, ref: Ref) {
  const { text } = await seededCopy(page, NAME, ref);
  const before = await storedKeys(page);
  await fault(page, "registry-lock");
  await restoreThroughChooser(page, asUpload(NAME, text));
  await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
  await unfault(page);
  const [id] = newIds(before, await storedKeys(page));
  expect(id).toBeTruthy();
  const row = page.getByTestId("restore-row-did-not-finish");
  await expect(row).toBeVisible();
  await expect(row).toContainText(NOT_FINISHED);
  await page.getByTestId("import-error-dismiss").click();
  await expect(page.getByTestId("import-error")).toHaveCount(0);
  return id!;
}

/** The status line is not busy and says nothing stale; Restore a copy is usable. */
async function notBusy(page: Page) {
  const status = page.getByTestId("restore-status");
  await expect(status).toHaveAttribute("aria-busy", "false");
  await expect(status).not.toHaveText(/^Restoring /);
  await expect(page.getByTestId("import-project")).not.toHaveAttribute("aria-disabled", "true");
}
/** The alert, its role and its next step; not busy; the row and both its actions usable; focus on `focused`. */
async function said(page: Page, id: string, text: string, next: string, focused: string) {
  const alert = page.getByTestId("import-error");
  await expect(alert).toHaveText(text, { timeout: 30_000 });
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(page.locator(".ph__next")).toHaveText(next);
  await notBusy(page);
  const row = page.getByTestId("restore-row-did-not-finish");
  await expect(row).toBeVisible();
  await expect(page.getByTestId(`restore-finish-${id}`)).toBeEnabled();
  await expect(page.getByTestId(`restore-remove-${id}`)).toBeEnabled();
  await expect(page.getByTestId(focused)).toBeFocused();
  await expect(page.getByTestId("what-arrived")).toHaveCount(0);
  await expect(page.getByTestId("restore-remove-dialog")).toHaveCount(0);
}
/** Marks the alert's element, so a later check can tell whether it was inserted anew. */
const markAlert = (page: Page) => page.getByTestId("import-error").evaluate((el) => ((el as unknown as { __ru?: boolean }).__ru = true));
const alertIsNew = (page: Page) => page.getByTestId("import-error").evaluate((el) => !(el as unknown as { __ru?: boolean }).__ru);

/* ------------------------------------------------------------------ Finish restoring */

test.describe("F1 to F3 (R-1): Finish restoring that throws says so, stops being busy, keeps everything, and can be pressed again", () => {
  for (const ref of REFS) {
    for (const [n, kind, keyboard] of [["F1", "digest", true], ["F2", "registry-lock", false], ["F3", "restore-lock", false]] as const) {
      test(`${n} ${ref}: Finish restoring, fault "${kind}"${keyboard ? ", by keyboard alone" : ""}: an alert and what to do; not busy; focus on Finish restoring; nothing removed or listed; again with the fault, alerted anew; again without it, listed`, async ({ page }) => {
        test.setTimeout(240_000);
        const id = await stagedRow(page, ref);
        const finish = page.getByTestId(`restore-finish-${id}`);
        const press = async () => {
          if (keyboard) {
            await finish.focus();
            await page.keyboard.press("Enter");
          } else await finish.click();
        };
        const errors = pageErrors(page);
        const was = await stored(page);

        await fault(page, kind);
        await press();
        await said(page, id, FINISH, FINISH_NEXT, `restore-finish-${id}`);
        expect(await stored(page), "an exception removes or changes nothing").toEqual(was);
        expect(await listedIds(page)).not.toContain(id);
        expect(errors, "the exception is handled").toEqual([]);

        // Again, the fault still present: the alert is inserted anew, so it is announced again.
        await markAlert(page);
        if (keyboard) await page.keyboard.press("Enter");
        else await finish.click();
        await expect.poll(() => alertIsNew(page), { timeout: 30_000 }).toBe(true);
        await said(page, id, FINISH, FINISH_NEXT, `restore-finish-${id}`);
        expect(await stored(page)).toEqual(was);
        expect(errors).toEqual([]);

        // Again, without the fault and with no reload: listed, with every copied key as it was.
        await unfault(page);
        if (keyboard) await page.keyboard.press("Enter");
        else await finish.click();
        await closeArrived(page);
        expect(await listedIds(page)).toContain(id);
        const after = await stored(page);
        for (const k of Object.keys(was).filter((x) => x.includes(id) && !x.endsWith(".restoring"))) expect(after[k], k).toBe(was[k]);
        // The list gains the entry; opening the project records it as the last one opened (the application's own key).
        for (const k of Object.keys(was).filter((x) => !x.includes(id) && x !== "composer.projects.v1" && x !== "composer.lastProject.v1")) expect(after[k], k).toBe(was[k]);
        expect(after["composer.lastProject.v1"]).toBe(id);
        expect(errors).toEqual([]);
      });
    }
  }
});

/*
 * F4, added after the correction (RECOVERY-UX.md section 12): the one case in which the handler's sweep changes what is
 * shown. The settling wait after the registry add fails (the page's own setTimeout, once, at the commit's 50 ms), so the
 * project is listed when the exception arrives: the sweep shows its card and drops the stale row, and focus goes to
 * Restore a copy. Without the sweep (negative control NC-6) the row stays and the card does not appear.
 */
test.describe("F4 (R-1): Finish restoring that throws after the project was listed shows the project, not the stale row", () => {
  for (const ref of REFS) {
    test(`F4 ${ref}: the settling wait fails after the add: an alert; not busy; the project's card shown and the row gone; focus on Restore a copy; all its content kept; listed once`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await stagedRow(page, ref);
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.evaluate(() => {
        const orig = window.setTimeout;
        (window as unknown as { setTimeout: unknown }).setTimeout = function (handler: TimerHandler, ms?: number, ...rest: unknown[]) {
          if (ms === 50) {
            window.setTimeout = orig;
            throw new TypeError("injected: settling wait");
          }
          return orig(handler, ms, ...rest);
        } as typeof window.setTimeout;
      });
      await page.getByTestId(`restore-finish-${id}`).click();
      const alert = page.getByTestId("import-error");
      await expect(alert).toHaveText(FINISH, { timeout: 30_000 });
      await expect(alert).toHaveAttribute("role", "alert");
      await expect(page.locator(".ph__next")).toHaveText(FINISH_NEXT);
      await notBusy(page);
      await expect(page.getByTestId(`project-${id}`)).toBeVisible();
      await expect(page.getByTestId("restore-rows")).toHaveCount(0);
      await expect(page.getByTestId("import-project")).toBeFocused();
      expect((await listedIds(page)).filter((x) => x === id)).toHaveLength(1);
      const after = await stored(page);
      for (const k of Object.keys(was).filter((x) => x.includes(id) && !x.endsWith(".restoring"))) expect(after[k], k).toBe(was[k]);
      for (const k of Object.keys(was).filter((x) => !x.includes(id) && x !== "composer.projects.v1")) expect(after[k], k).toBe(was[k]);
      expect(errors).toEqual([]);
    });
  }
});

/* ------------------------------------------------------------------ Remove what was copied */

test.describe("R1 (R-1): Remove what was copied that throws says so and removes nothing; confirmed again, it removes only that restore", () => {
  for (const ref of REFS) {
    test(`R1 ${ref}: the restore's own lock cannot be requested, by keyboard alone: an alert and what to do; not busy; focus on Remove what was copied; nothing removed; confirmed again without the fault, only that restore is removed`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await stagedRow(page, ref);
      const remove = page.getByTestId(`restore-remove-${id}`);
      const confirmByKeyboard = async () => {
        await page.keyboard.press("Enter");
        const dialog = page.getByTestId("restore-remove-dialog");
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
        await page.keyboard.press("Enter");
      };
      const errors = pageErrors(page);
      const was = await stored(page);

      await fault(page, "restore-lock");
      await remove.focus();
      await confirmByKeyboard();
      await said(page, id, REMOVE, REMOVE_NEXT, `restore-remove-${id}`);
      await expect(page.getByTestId("restore-status")).toHaveText("");
      expect(await stored(page), "an exception removes or changes nothing").toEqual(was);
      expect(errors, "the exception is handled").toEqual([]);

      // Again, the fault still present: asked again, alerted anew.
      await markAlert(page);
      await confirmByKeyboard();
      await expect.poll(() => alertIsNew(page), { timeout: 30_000 }).toBe(true);
      await said(page, id, REMOVE, REMOVE_NEXT, `restore-remove-${id}`);
      expect(await stored(page)).toEqual(was);

      // Without the fault: asked again, confirmed, and only that restore's keys go.
      await unfault(page);
      await confirmByKeyboard();
      await expect(page.getByTestId("restore-rows")).toHaveCount(0, { timeout: 30_000 });
      await expect(page.getByTestId("restore-status")).toHaveText("Removed what was copied from “Pilot copy”.");
      await expect(page.getByTestId("import-error")).toHaveCount(0);
      await expect(page.getByTestId("import-project")).toBeFocused();
      const after = await stored(page);
      expect(Object.keys(after).filter((k) => k.includes(id))).toEqual([]);
      for (const [k, v] of Object.entries(was)) if (!k.includes(id)) expect(after[k], k).toBe(v);
      expect(errors).toEqual([]);
    });
  }
});

/* ------------------------------------------------------------------ controls */

test.describe("C1, C2: without a fault, Finish restoring and Remove what was copied do what they did", () => {
  for (const ref of REFS) {
    test(`C1 ${ref}: Finish restoring lists the project, What arrived opens, every copied key as it was, and nothing is alerted`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await stagedRow(page, ref);
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.getByTestId(`restore-finish-${id}`).click();
      await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId("import-error")).toHaveCount(0);
      await closeArrived(page);
      expect(await listedIds(page)).toContain(id);
      const after = await stored(page);
      expect(Object.keys(after).filter((k) => k.includes(id) && k.startsWith(WORKSPACE)).sort()).toEqual(Object.keys(was).filter((k) => k.includes(id) && k.startsWith(WORKSPACE) && !k.endsWith(".restoring")).sort());
      for (const k of Object.keys(was).filter((x) => x.includes(id) && !x.endsWith(".restoring"))) expect(after[k], k).toBe(was[k]);
      expect(errors).toEqual([]);
    });

    test(`C2 ${ref}: Remove what was copied asks, removes only that restore, says so, and returns focus to Restore a copy`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await stagedRow(page, ref);
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.getByTestId(`restore-remove-${id}`).click();
      await page.getByTestId("restore-remove-confirm").click();
      await expect(page.getByTestId("restore-rows")).toHaveCount(0, { timeout: 30_000 });
      await expect(page.getByTestId("restore-status")).toHaveText("Removed what was copied from “Pilot copy”.");
      await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false");
      await expect(page.getByTestId("import-error")).toHaveCount(0);
      await expect(page.getByTestId("import-project")).toBeFocused();
      const after = await stored(page);
      expect(Object.keys(after).filter((k) => k.includes(id))).toEqual([]);
      for (const [k, v] of Object.entries(was)) if (!k.includes(id)) expect(after[k], k).toBe(v);
      expect(errors).toEqual([]);
    });
  }
});
