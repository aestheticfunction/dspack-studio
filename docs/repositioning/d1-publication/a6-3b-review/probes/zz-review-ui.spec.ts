/**
 * REVIEW-ONLY probe (not part of PR #196). What the designer sees, at 1440, 390 and 320 pixels, in the experimental
 * artifact built from 6c9f2fe: Save a copy (ready, qualified, blocked), What arrived, a restore that did not finish
 * (the row, its confirm dialog), a refused file, and a restore whose digest step fails. Screenshots for the reviewer's
 * own inspection, with text, roles, focus and sideways-scroll observations.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { start } from "./v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, focusedTestId, listedIds, local, openSave, restoreThroughChooser, seededCopy, toProjects } from "./a6-3b";

const OUT = process.env.REVIEW_OBS ?? "/tmp/zz-review-ui.txt";
const SHOTS = process.env.REVIEW_SHOTS ?? "/tmp";
const note = (line: string) => appendFileSync(OUT, line + "\n");
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const WIDTHS = [[1440, 900], [390, 844], [320, 568]] as const;
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const focusNow = (page: Page) => page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}${a.getAttribute("data-testid") ? `[${a.getAttribute("data-testid")}]` : ""}${a.id ? `#${a.id}` : ""}: ${(a.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60)}` : "none"; });

for (const [w, h] of WIDTHS) {
  test(`REVIEW UI at ${w}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    const pilot = await seededCopy(page, "Pilot copy");
    const shot = (name: string) => page.screenshot({ path: `${SHOTS}/ui-${w}-${name}.png` });

    // Save a copy, ready.
    let dialog = await openSave(page, { card: pilot.id });
    note(`[${w}] save ready: focus=${await focusNow(page)}; role=${await dialog.getAttribute("role")}; aria-modal=${await dialog.getAttribute("aria-modal")}; sideways=${await sideways(page)}`);
    await shot("save-ready");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    note(`[${w}] save ready, after Escape: focus=${await focusNow(page)}`);

    // Qualified: the conversions record cannot be read.
    await page.evaluate((k) => localStorage.setItem(k, "{not json"), `${WORKSPACE}project.${pilot.id}.conversions`);
    dialog = await openSave(page, { card: pilot.id });
    const before = dialog.getByTestId("save-before");
    note(`[${w}] save qualified: "Before you save" shown=${(await before.count()) > 0}; role=${(await before.count()) ? await before.getAttribute("role") : "-"}; text=${(await before.count()) ? oneLine(await before.innerText()) : "-"}`);
    if (await before.count()) {
      const order = await page.evaluate(() => {
        const b = document.querySelector('[data-testid="save-before"]')!;
        const c = document.querySelector('[data-testid="save-confirm"]')!;
        return { precedesInDocument: !!(b.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING), beforeTop: Math.round(b.getBoundingClientRect().top), buttonTop: Math.round(c.getBoundingClientRect().top) };
      });
      note(`[${w}] save qualified: the note precedes the Save button in the document=${order.precedesInDocument}; note top=${order.beforeTop}px, button top=${order.buttonTop}px (viewport ${h}px)`);
    }
    await shot("save-qualified");
    await before.scrollIntoViewIfNeeded().catch(() => {});
    await shot("save-qualified-note");
    await page.keyboard.press("Escape");
    await page.evaluate((k) => localStorage.removeItem(k), `${WORKSPACE}project.${pilot.id}.conversions`);

    // Blocked: the promotions record cannot be read.
    const good = (await local(page))[`${WORKSPACE}project.${pilot.id}.promotions`]!;
    await page.evaluate((k) => localStorage.setItem(k, "{not json"), `${WORKSPACE}project.${pilot.id}.promotions`);
    dialog = await openSave(page, { card: pilot.id });
    const alert = dialog.getByTestId("save-blocked-alert");
    note(`[${w}] save blocked: role=${await alert.getAttribute("role")}; text=${oneLine(await alert.innerText())}; primary save button present=${(await dialog.getByTestId("save-confirm").count()) > 0}; fallback=${oneLine(await dialog.getByTestId("save-fallback").innerText())}`);
    await shot("save-blocked");
    await page.keyboard.press("Escape");
    await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`${WORKSPACE}project.${pilot.id}.promotions`, good] as const);

    // A refused file.
    await restoreThroughChooser(page, asUpload("not a project", "{\"hello\": 1}"));
    const refused = page.locator(".ph__alert, [role=alert]").first();
    await expect(refused).toBeVisible({ timeout: 30_000 });
    note(`[${w}] refused file: ${oneLine(await refused.innerText())}; focus=${await focusNow(page)}`);
    await shot("refused-file");

    // Restore: What arrived.
    const was = await listedIds(page);
    await restoreThroughChooser(page, asUpload("Pilot copy", pilot.text));
    const arrived = page.getByTestId("what-arrived");
    await expect(arrived).toBeVisible({ timeout: 30_000 });
    note(`[${w}] what arrived: focus=${await focusNow(page)}; role=${await arrived.getAttribute("role")}; sideways=${await sideways(page)}`);
    note(`[${w}] what arrived text: ${oneLine(await arrived.innerText()).slice(0, 1400)}`);
    await shot("what-arrived");
    await closeArrived(page);
    const id = (await listedIds(page)).find((x) => !was.includes(x))!;

    // A restore that did not finish: the restored project's entry is taken out and a "staged" journal written with the
    // true digests of its keys (what an interruption between staging and the commit leaves).
    await toProjects(page);
    await page.evaluate(async ([pid, listKey, ns]) => {
      const list = JSON.parse(localStorage.getItem(listKey!)!) as Array<{ id: string }>;
      localStorage.setItem(listKey!, JSON.stringify(list.filter((p) => p.id !== pid)));
      const keys = [`composer.project.vocab.${pid}`, `composer.project.flows.${pid}`, ...["promotions", "versions", "drafts", "conversions", "restore"].map((k) => `${ns}project.${pid}.${k}`)].filter((k) => localStorage.getItem(k) !== null);
      const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const recorded = [];
      for (const k of keys) recorded.push({ key: k, sha256: await sha(localStorage.getItem(k)!) });
      localStorage.setItem(`${ns}project.${pid}.restoring`, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: pid, name: "Pilot copy", description: "", startedAt: new Date().toISOString(), stage: "staged", keys: recorded } }));
    }, [id, PROJECTS_KEY, WORKSPACE] as const);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await toProjects(page);
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toBeVisible({ timeout: 30_000 });
    note(`[${w}] did-not-finish row: role=${await row.getAttribute("role")}; label=${await row.getAttribute("aria-label")}; text=${oneLine(await row.innerText())}; sideways=${await sideways(page)}`);
    for (const b of await row.getByRole("button").all()) note(`[${w}]   button: name="${await b.getAttribute("aria-label")}" size=${JSON.stringify(await b.boundingBox().then((x) => x && [Math.round(x.width), Math.round(x.height)]))}`);
    await row.scrollIntoViewIfNeeded();
    await shot("row-did-not-finish");
    await page.getByTestId(`restore-remove-${id}`).click();
    const confirm = page.getByRole("dialog").or(page.getByRole("alertdialog")).first();
    await expect(confirm).toBeVisible();
    note(`[${w}] remove confirm: role=${await confirm.getAttribute("role")}; text=${oneLine(await confirm.innerText())}; focus=${await focusNow(page)}`);
    await shot("remove-confirm");
    await page.keyboard.press("Escape");
    await expect(row).toBeVisible();
    note(`[${w}] remove confirm, after Escape: focus=${await focusNow(page)}; content keys kept=${Object.keys(await local(page)).filter((k) => k.includes(id) && !k.endsWith(".restoring")).length}`);
    await page.getByTestId(`restore-finish-${id}`).click();
    await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
    note(`[${w}] Finish restoring: What arrived opened; listed=${(await listedIds(page)).includes(id)}; focus=${await focusNow(page)}`);
    await closeArrived(page);

    // A restore whose digest step fails (the browser's crypto rejects): what is the designer told?
    if (w === 1440) {
      await toProjects(page);
      const keysBefore = Object.keys(await local(page)).length;
      await page.evaluate(() => { crypto.subtle.digest = (() => Promise.reject(new Error("review: digest refused"))) as SubtleCrypto["digest"]; });
      await restoreThroughChooser(page, asUpload("Pilot copy", pilot.text));
      await page.waitForTimeout(4000);
      const status = oneLine(await page.locator(".ph__status").first().innerText().catch(() => ""));
      const alerts = await page.locator("[role=alert]").allInnerTexts();
      const disabled = await page.getByTestId("import-project").isDisabled();
      note(`[${w}] digest rejects: status line="${status}"; alerts=${JSON.stringify(alerts.map(oneLine))}; Restore a copy button disabled=${disabled}; keys added=${Object.keys(await local(page)).length - keysBefore}; journals=${JSON.stringify(Object.entries(await local(page)).filter(([k]) => k.endsWith(".restoring")).map(([, v]) => (JSON.parse(v) as { data: { stage: string } }).data.stage))}`);
      await shot("digest-rejects");
      // The next showing (digest working again after a reload).
      await page.reload();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await toProjects(page);
      await page.waitForTimeout(1500);
      note(`[${w}] digest rejects, after reload: rows=${await page.getByTestId("restore-rows").count()}; journals left=${Object.keys(await local(page)).filter((k) => k.endsWith(".restoring")).length}; keys vs before=${Object.keys(await local(page)).length - keysBefore}`);
    }
  });
}
