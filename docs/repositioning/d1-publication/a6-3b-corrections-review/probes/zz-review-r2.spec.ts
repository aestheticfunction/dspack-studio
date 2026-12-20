/**
 * REVIEW-ONLY probe (not part of PR #196). Second round: the corrections F-1 to F-3, in the experimental artifact built
 * from 14d14c3. It observes and records; its few assertions are those the review relies on.
 *
 *   A  F-1 in the page: a restored project that lost its promotions record. What Save a copy shows from the chip and from
 *      the card, by keyboard, at 1280 and 320 pixels; what the screens-and-journeys file holds; what is said after it
 *      downloads (the confirmation wording); what restoring it shows; that the record put back makes Save a copy ready
 *      again; and that losing the record while the dialog is open and ready downloads nothing (A6.3-D8).
 *   B  F-3 in the page: a restore that throws for three different faults; the alert, the status line, focus, the rows,
 *      storage; including a fault that is still present while the catch's own sweep runs.
 *   C  Not corrected at 14d14c3 (A6.3b.md section 22.11): an exception inside Finish restoring, and inside Remove what
 *      was copied. What the designer sees, what storage holds, and how they recover.
 *
 * Faults are injected into this page's own browser objects only (SubtleCrypto, LockManager), as the candidate's spec does.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { FIXTURE, WORKSPACE, asUpload, closeArrived, download, focusedTestId, listedIds, local, newIds, openSave, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "./a6-3b";

const OUT = process.env.REVIEW_OBS ?? "/tmp/zz-review-r2.txt";
const SHOTS = process.env.REVIEW_SHOTS ?? "/tmp";
const NAME = "Pilot copy";
// Screenshots are for people to read.
test.use({ deviceScaleFactor: 2 });
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
let tag = "";
const note = (line: string) => appendFileSync(OUT, `${tag} | ${line}\n`);
test.beforeEach(({}, info) => {
  tag = /1[.-]0$/.test(info.project.name) ? "A2UI 1.0" : "A2UI 0.9.1";
});

const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
const diff = (a: Record<string, string>, b: Record<string, string>, id?: string) => {
  const out: string[] = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) out.push(`${!(k in b) ? "removed" : !(k in a) ? "added" : "changed"} ${(id ? k.replace(id, "<id>") : k).replace(WORKSPACE, "ws:")}`);
  return out.sort();
};
function errorsOf(page: Page) {
  const seen: string[] = [];
  page.on("pageerror", (e) => seen.push(oneLine(String(e)).slice(0, 120)));
  return seen;
}
function downloadsOf(page: Page) {
  const seen: string[] = [];
  page.on("download", (d) => seen.push(d.suggestedFilename()));
  return seen;
}
async function restore(page: Page, body: unknown) {
  await toProjects(page);
  const was = await listedIds(page);
  await restoreThroughChooser(page, asUpload(NAME, body));
  await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
  const arrived = oneLine(await page.getByTestId("what-arrived").innerText());
  await closeArrived(page);
  const added = (await listedIds(page)).filter((x) => !was.includes(x));
  expect(added).toHaveLength(1);
  return { id: added[0]!, arrived };
}
const put = (page: Page, key: string, value: string | null) => page.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v)), [key, value] as const);
type Fault = "digest" | "registry-lock" | "restore-lock";
async function fault(page: Page, kind: Fault) {
  await page.evaluate((k) => {
    const w = window as unknown as Record<string, any>;
    w.__rfaults ??= { digest: SubtleCrypto.prototype.digest, request: LockManager.prototype.request };
    const orig = w.__rfaults;
    if (k === "digest") SubtleCrypto.prototype.digest = () => Promise.reject(new TypeError("injected: digest"));
    else
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        if (k === "registry-lock" ? name === "composer.projects.v1" : name.startsWith("composer.experimental.restore.")) return Promise.reject(new TypeError(`injected: ${k}`));
        return (orig.request as (...a: unknown[]) => Promise<unknown>).call(this, name, ...rest);
      } as LockManager["request"];
  }, kind);
}
const unfault = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (!w.__rfaults) return;
    SubtleCrypto.prototype.digest = w.__rfaults.digest;
    LockManager.prototype.request = w.__rfaults.request;
  });
/** The Projects page as a designer and a screen reader have it now. */
async function projectsNow(page: Page) {
  const status = page.getByTestId("restore-status");
  const alert = page.getByTestId("import-error");
  return {
    status: oneLine(await status.innerText()),
    statusBusy: await status.getAttribute("aria-busy"),
    statusHidden: ((await status.getAttribute("class")) ?? "").includes("ph__sr"),
    alert: (await alert.count()) ? oneLine(await alert.innerText()) : null,
    next: (await page.locator(".ph__next").count()) ? oneLine(await page.locator(".ph__next").innerText()) : null,
    rows: await page.locator('[data-testid^="restore-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid"))),
    restoreButton: (await page.getByTestId("import-project").getAttribute("aria-disabled")) === "true" ? "aria-disabled" : "usable",
    focus: await focusedTestId(page),
    arrived: await page.getByTestId("what-arrived").count(),
  };
}
async function fits(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

/* ------------------------------------------------------------------ A */

test("REVIEW A: F-1 in the page, with the screens-and-journeys file and what is said after it downloads", async ({ page }) => {
  test.setTimeout(420_000);
  const errors = errorsOf(page);
  const { promoted } = FIXTURE.shadcn.ids;
  const pilot = await seededCopy(page, NAME);
  const first = await restore(page, pilot.text);
  const key = `${WORKSPACE}project.${first.id}.promotions`;
  const kept = (await local(page))[key]!;
  expect(kept).toBeTruthy();

  // The record is lost outside the product.
  await put(page, key, null);
  await page.reload();
  await toProjects(page);

  // From the card, by keyboard: what is there, in what order, with what roles.
  const seen = downloadsOf(page);
  const before = await stored(page);
  const dialog = await openSave(page, { card: first.id });
  const state = (await dialog.getByTestId("save-ready").count()) ? "ready" : (await dialog.getByTestId("save-blocked").count()) ? "blocked" : "other";
  note(`A | record lost | Save a copy from the card: state=${state}; Save button present=${(await dialog.getByTestId("save-confirm").count()) > 0}; alert role=${await dialog.getByTestId("save-blocked-alert").getAttribute("role")}; focus on open=${await focusedTestId(page)}`);
  note(`A | record lost | dialog text: ${oneLine(await dialog.innerText())}`);
  expect(state).toBe("blocked");
  const order: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    order.push((await focusedTestId(page)) ?? "?");
  }
  note(`A | record lost | Tab order inside the dialog: ${order.join(" > ")}`);
  await dialog.getByTestId("save-details").locator("summary").click();
  note(`A | record lost | technical details: ${oneLine(await dialog.getByTestId("save-details").innerText())}`);
  await page.screenshot({ path: `${SHOTS}/r2-save-blocked-1280.png` });
  await page.setViewportSize({ width: 320, height: 720 });
  note(`A | record lost | at 320 pixels: no horizontal overflow=${await fits(page)}; fallback button visible=${await dialog.getByTestId("save-fallback-confirm").isVisible()}`);
  await dialog.getByTestId("save-fallback-confirm").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/r2-save-blocked-320.png` });
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(seen, "nothing downloads before a choice").toEqual([]);
  expect(diff(before, await stored(page))).toEqual([]);

  // The only file offered, chosen by keyboard.
  await dialog.getByTestId("save-fallback-confirm").focus();
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
  const text = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
  const parsed = JSON.parse(text) as Record<string, unknown>;
  await expect(page.getByTestId("save-copy-dialog")).toHaveCount(0);
  const after = await projectsNow(page);
  note(`A | fallback downloaded | file name=${file.suggestedFilename()}; top-level keys=${Object.keys(parsed).join(",")}; mentions "${promoted}"=${text.includes(promoted)}; mentions promotedFrom=${text.includes("promotedFrom")}`);
  note(`A | fallback downloaded | CONFIRMATION WORDING on Projects: status line="${after.status}" (busy=${after.statusBusy}); focus=${after.focus}`);
  await page.screenshot({ path: `${SHOTS}/r2-after-fallback-download-1280.png` });
  expect("compositions" in parsed).toBe(false);

  // The same, from inside the project (the chip): what is said there after the fallback downloads.
  await page.getByTestId(`project-open-${first.id}`).click();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  const chipDialog = await openSave(page, "chip");
  note(`A | record lost | Save a copy from the chip: blocked=${(await chipDialog.getByTestId("save-blocked").count()) > 0}`);
  await download(page, "save-fallback-confirm");
  const said = page.locator('[role="status"]').filter({ hasText: /Saved/ });
  note(`A | fallback downloaded | CONFIRMATION WORDING inside the project: "${(await said.count()) ? oneLine(await said.first().innerText()) : "(none found)"}"`);

  // Restoring the screens-and-journeys file.
  const second = await restore(page, parsed);
  note(`A | fallback restored | What arrived: ${second.arrived}`);
  const entry = (JSON.parse((await local(page))["composer.projects.v1"]!) as Array<{ id: string; source: unknown }>).find((e) => e.id === second.id)!;
  note(`A | fallback restored | list entry source=${JSON.stringify(entry.source)}; workspace keys=${Object.keys(await stored(page)).filter((k) => k.includes(second.id)).map((k) => k.replace(second.id, "<id>").replace(WORKSPACE, "ws:")).sort().join(", ")}`);

  // The record put back: Save a copy is ready again and the promotion travels (a legitimate project is not held).
  await put(page, key, kept);
  await toProjects(page);
  const ready = await openSave(page, { card: first.id });
  note(`A | record put back | Save a copy: ready=${(await ready.getByTestId("save-ready").count()) > 0}; "Before you save" shown=${(await ready.getByTestId("save-before").count()) > 0}`);
  await expect(ready.getByTestId("save-ready")).toBeVisible();

  // A6.3-D8: the record is lost while the dialog is open and ready. The press downloads nothing.
  const pressed = downloadsOf(page);
  await put(page, key, null);
  await ready.getByTestId("save-confirm").click();
  await expect(ready.getByTestId("save-blocked").or(ready.getByTestId("save-changed")).first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  note(`A | record lost while the dialog was ready | downloads after pressing Save=${pressed.length}; dialog now: blocked=${(await ready.getByTestId("save-blocked").count()) > 0}; says it changed=${(await ready.getByTestId("save-changed").count()) > 0 ? oneLine(await ready.getByTestId("save-changed").innerText()) : "no"}`);
  expect(pressed).toEqual([]);
  await expect(ready.getByTestId("save-blocked")).toBeVisible();
  await put(page, key, kept);
  await page.keyboard.press("Escape");
  const again = await openSave(page, { card: first.id });
  const saved = await download(page);
  const item = (JSON.parse(saved.text).compositions.items as Array<{ composition: string; promotedFrom?: unknown }>).find((i) => i.composition === promoted);
  note(`A | record put back | the saved copy's "${promoted}" carries promotedFrom=${item?.promotedFrom !== undefined}`);
  expect(item?.promotedFrom).toBeTruthy();
  void again;
  note(`A | page errors during the test: ${errors.length ? errors.join(" ;; ") : "none"}`);
});

/* ------------------------------------------------------------------ B */

for (const kind of ["digest", "registry-lock", "restore-lock"] as const) {
  test(`REVIEW B: F-3 in the page, fault "${kind}" still present while the catch's sweep runs`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors = errorsOf(page);
    const { text } = await seededCopy(page, NAME);
    const keysBefore = await storedKeys(page);
    const was = await stored(page);
    await fault(page, kind);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(800);
    const now = await projectsNow(page);
    const [id] = newIds(keysBefore, await storedKeys(page));
    note(`B | ${kind} | alert="${now.alert}" | next="${now.next}" | status="${now.status}" busy=${now.statusBusy} | rows=${JSON.stringify(now.rows)} | Restore a copy ${now.restoreButton} | focus=${now.focus} | What arrived open=${now.arrived}`);
    note(`B | ${kind} | storage while the fault is still present: ${diff(was, await stored(page), id).join("; ") || "unchanged"} | listed=${id ? (await listedIds(page)).includes(id) : false}`);
    expect(now.alert).toContain("The restore stopped because of a problem Composer didn’t expect.");
    expect(now.statusBusy).toBe("false");
    expect(now.restoreButton).toBe("usable");
    for (const k of Object.keys(was)) expect((await stored(page))[k], k).toBe(was[k]);
    if (kind === "digest") {
      await page.screenshot({ path: `${SHOTS}/r2-restore-unexpected-1280.png` });
      await page.setViewportSize({ width: 320, height: 720 });
      await page.getByTestId("import-error").scrollIntoViewIfNeeded();
      note(`B | ${kind} | at 320 pixels: no horizontal overflow=${await fits(page)}`);
      await page.screenshot({ path: `${SHOTS}/r2-restore-unexpected-320.png` });
      await page.setViewportSize({ width: 1280, height: 720 });
    }
    // The fault goes; the page is shown again (a reload), as a designer following the alert's advice would find it.
    await unfault(page);
    await page.reload();
    await toProjects(page);
    await page.waitForTimeout(1200);
    const later = await projectsNow(page);
    note(`B | ${kind} | after a reload without the fault: rows=${JSON.stringify(later.rows)} | alert=${later.alert} | storage against before the restore: ${diff(was, await stored(page), id).join("; ") || "unchanged"}`);
    if (later.rows.includes("restore-row-did-not-finish") && id) {
      await page.getByTestId(`restore-finish-${id}`).click();
      await closeArrived(page);
      note(`B | ${kind} | Finish restoring from the row: listed=${(await listedIds(page)).includes(id)}`);
      expect(await listedIds(page)).toContain(id);
    } else {
      // Nothing is offered and nothing is left: the same file restores.
      await restoreThroughChooser(page, asUpload(NAME, text));
      await closeArrived(page);
      note(`B | ${kind} | the same file chosen again restores: projects listed=${(await listedIds(page)).length}`);
    }
    note(`B | ${kind} | page errors: ${errors.length ? errors.join(" ;; ") : "none"}`);
  });
}

/* ------------------------------------------------------------------ C */

/** A restore stopped after "staged", unlisted, with its row shown and the alert dismissed; no fault left. */
async function stagedRow(page: Page) {
  const { text } = await seededCopy(page, NAME);
  const keysBefore = await storedKeys(page);
  await fault(page, "registry-lock");
  await restoreThroughChooser(page, asUpload(NAME, text));
  await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
  await unfault(page);
  const [id] = newIds(keysBefore, await storedKeys(page));
  await expect(page.getByTestId("restore-row-did-not-finish")).toBeVisible();
  await page.getByTestId("import-error-dismiss").click();
  return id!;
}

for (const kind of ["digest", "registry-lock", "restore-lock"] as const) {
  test(`REVIEW C: an exception inside Finish restoring, fault "${kind}" (not corrected at 14d14c3)`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors = errorsOf(page);
    const id = await stagedRow(page);
    const was = await stored(page);
    await fault(page, kind);
    await page.getByTestId(`restore-finish-${id}`).click();
    await page.waitForTimeout(3000);
    const now = await projectsNow(page);
    note(`C | Finish restoring | ${kind} | 3 s after the press: status="${now.status}" busy=${now.statusBusy} | alert=${now.alert} | rows=${JSON.stringify(now.rows)} | Restore a copy ${now.restoreButton} | Finish restoring enabled=${await page.getByTestId(`restore-finish-${id}`).isEnabled()} | focus=${now.focus} | What arrived open=${now.arrived}`);
    note(`C | Finish restoring | ${kind} | storage changed by the press: ${diff(was, await stored(page), id).join("; ") || "nothing"} | listed=${(await listedIds(page)).includes(id)} | page errors: ${errors.length ? errors.join(" ;; ") : "none"}`);
    if (kind === "digest") await page.screenshot({ path: `${SHOTS}/r2-finish-exception-1280.png` });
    expect(diff(was, await stored(page), id).filter((d) => d.startsWith("removed")), "an exception removes nothing").toEqual([]);
    await page.waitForTimeout(12_000);
    const still = await projectsNow(page);
    note(`C | Finish restoring | ${kind} | 15 s after the press: status="${still.status}" busy=${still.statusBusy}`);
    // Recovery in the same page, without a reload: the fault goes, the same button again.
    await unfault(page);
    await page.getByTestId(`restore-finish-${id}`).click();
    await closeArrived(page);
    note(`C | Finish restoring | ${kind} | pressed again without the fault, no reload: listed=${(await listedIds(page)).includes(id)}; every copied key has the text it had=${await (async () => { const nowS = await stored(page); return Object.keys(was).filter((k) => k.includes(id) && !k.endsWith(".restoring")).every((k) => nowS[k] === was[k]); })()}; keys added since: ${diff(was, await stored(page), id).filter((d) => d.startsWith("added")).join(", ") || "none"}`);
    expect(await listedIds(page)).toContain(id);
  });
}

test('REVIEW C: an exception inside Remove what was copied, fault "restore-lock" (not corrected at 14d14c3)', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = errorsOf(page);
  const id = await stagedRow(page);
  const was = await stored(page);
  await fault(page, "restore-lock");
  await page.getByTestId(`restore-remove-${id}`).click();
  await expect(page.getByTestId("restore-remove-confirm")).toBeVisible();
  note(`C | Remove what was copied | the confirmation: ${oneLine(await page.getByTestId("restore-remove-dialog").innerText())}`);
  await page.getByTestId("restore-remove-confirm").click();
  await page.waitForTimeout(3000);
  note(`C | Remove what was copied | restore-lock | the confirmation dialog still open=${(await page.getByTestId("restore-remove-dialog").count()) > 0}`);
  const now = await projectsNow(page);
  note(`C | Remove what was copied | restore-lock | 3 s after confirming: status="${now.status}" busy=${now.statusBusy} | alert=${now.alert} | rows=${JSON.stringify(now.rows)} | Restore a copy ${now.restoreButton} | focus=${now.focus}`);
  note(`C | Remove what was copied | restore-lock | storage changed: ${diff(was, await stored(page), id).join("; ") || "nothing"} | page errors: ${errors.length ? errors.join(" ;; ") : "none"}`);
  await page.screenshot({ path: `${SHOTS}/r2-remove-exception-1280.png` });
  expect(diff(was, await stored(page), id)).toEqual([]);
  // Recovery in the same page: the fault goes, the same action again.
  await unfault(page);
  await page.getByTestId(`restore-remove-${id}`).click();
  await page.getByTestId("restore-remove-confirm").click();
  await expect(page.getByTestId("restore-row-did-not-finish")).toHaveCount(0, { timeout: 30_000 });
  const after = await projectsNow(page);
  note(`C | Remove what was copied | chosen again without the fault, no reload: status="${after.status}" | keys left for the restore=${Object.keys(await stored(page)).filter((k) => k.includes(id)).length} | every other key as it was=${diff(was, await stored(page), id).every((d) => d.includes("<id>"))}`);
  expect(Object.keys(await stored(page)).filter((k) => k.includes(id))).toEqual([]);
});
