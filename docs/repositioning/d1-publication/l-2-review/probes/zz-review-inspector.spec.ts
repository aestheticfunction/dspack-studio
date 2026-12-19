/**
 * L-2 review only (not part of any suite): the candidate's unexplained failure of composer-authority.spec.ts:131 at
 * A2UI 1.0 (L-2.md section 13.2), repeated with the device's authorization record read directly.
 *
 * The steps are that test's own, up to the assertion that failed (the inspector's gate for Hotel results v1). Around
 * them this probe reads the IndexedDB record the gate reads, with plain IndexedDB and no application code:
 *   - before the application loads, from a blank page of the same origin (every second repetition only, so that the
 *     other half keeps the original timing between the fixture's restored state and the application's first read);
 *   - when the gate is read, whatever it says.
 * Each repetition records one line (REVIEW_OBS): what the restored context held, what the record held at the gate, and
 * what the gate said. A failure is thrown after the line is written.
 *
 * A second test is a control, not a repetition: before the application loads, the record is deleted from the restored
 * store (the store stays). It records what the gate then says, to compare with the candidate's kept failure page.
 */
import { appendFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { chooseVersion, openSample } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const DB = "composer.experimental.workspace";

/** The authorization record, read without creating anything. */
const record = (page: Page) =>
  page.evaluate(async (name) => {
    const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    if (!(await indexedDB.databases()).some((d) => d.name === name)) return "no database";
    const db = await req(indexedDB.open(name));
    if (![...db.objectStoreNames].includes("authority")) { db.close(); return "no authority store"; }
    const v = (await req(db.transaction("authority", "readonly").objectStore("authority").get("authorization"))) as any;
    db.close();
    if (v === undefined) return "EMPTY store (no record)";
    const a = (v.approvals ?? []) as Array<{ composition: string; version: number; messageVersion: string }>;
    return `generation ${v.generation}, withdrawn ${v.withdrawn.length}, approvals ${a.length} [${a.map((x) => `${x.composition}@${x.version}:${x.messageVersion}`).join(" ")}]`;
  }, DB);

const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
async function inspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("tab-publish").click();
}
async function choose(page: Page, composition: string) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await ready(page);
}

test("RV inspector gate: Hotel results v1 at the A2UI version in use, with the authorization record read directly", async ({ page, a2uiVersion }, info) => {
  test.skip(a2uiVersion !== "1.0", "the failure was at A2UI 1.0, where the fixture's saved state supplies the approval");
  const out = process.env.REVIEW_OBS;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  let before = "not read";
  if (info.repeatEachIndex % 2 === 1) {
    await page.route("**/zz-review-blank", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<html></html>" }));
    await page.goto("/zz-review-blank");
    before = await record(page);
  }
  await page.goto("/");
  await openSample(page);
  await ready(page);
  await choose(page, "hotel-search");
  await chooseVersion(page, 1);
  await ready(page);
  await inspector(page);
  const gate = page.getByTestId("agent-eligibility");
  await expect(gate).toHaveAttribute("data-eligible", "false");
  await choose(page, "hotel-results");
  await chooseVersion(page, 1);
  await ready(page);
  await inspector(page);
  let failure: unknown = null;
  try {
    await expect(gate).toHaveAttribute("data-eligible", "true");
  } catch (e) {
    failure = e;
  }
  const atGate = await record(page);
  const reasons = failure ? ((await page.getByTestId("agent-eligibility-reasons").innerText().catch(() => "")) ?? "").replace(/\s+/g, " ") : "";
  if (out) appendFileSync(out, `${failure ? "FAILED" : "passed"} | worker ${info.workerIndex} parallel ${info.parallelIndex} repeat ${info.repeatEachIndex} | restored context held: ${before} | at the gate: ${atGate}${failure ? ` | gate said: ${reasons}` : ""}\n`);
  if (failure) throw failure;
});

test("RV inspector gate, control: the restored store holds no record when the application first reads it", async ({ page, a2uiVersion }) => {
  test.skip(a2uiVersion !== "1.0", "the failure was at A2UI 1.0");
  const out = process.env.REVIEW_OBS;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.route("**/zz-review-blank", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<html></html>" }));
  await page.goto("/zz-review-blank");
  const before = await record(page);
  await page.evaluate(async (name) => {
    const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const db = await req(indexedDB.open(name));
    const tx = db.transaction("authority", "readwrite");
    tx.objectStore("authority").delete("authorization");
    await new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onabort = () => rej(tx.error); });
    db.close();
  }, DB);
  const emptied = await record(page);
  await page.goto("/");
  await openSample(page);
  await ready(page);
  await choose(page, "hotel-results");
  await chooseVersion(page, 1);
  await ready(page);
  await inspector(page);
  const gate = page.getByTestId("agent-eligibility");
  await expect(gate).toHaveAttribute("data-eligible", /true|false/);
  await page.waitForTimeout(1000);
  const eligible = await gate.getAttribute("data-eligible");
  const text = ((await gate.innerText().catch(() => "")) ?? "").replace(/\s+/g, " ");
  const atGate = await record(page);
  if (out) appendFileSync(out, `CONTROL | restored context held: ${before} | after the record was deleted: ${emptied} | at the gate: ${atGate} | data-eligible ${eligible} | the gate's whole text: ${text}\n`);
  expect(eligible).toBe("false");
});
