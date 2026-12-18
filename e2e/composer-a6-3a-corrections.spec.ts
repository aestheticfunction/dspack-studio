/**
 * A6.3a targeted corrections (A6-DECISIONS.md, section 12), in the page. Experimental build only, at A2UI 0.9.1 and
 * 1.0, on Astryx and shadcn/ui. Agent-free and local; every value is synthetic. Records are the real writers'
 * (e2e/a6-3a-fixture.json, kept equal to them by experimental/workspace/a6-3a-promotion-safety.test.ts).
 *
 * - F-3  Approval for an A2UI version: the record becomes unreadable after the eligibility evaluation read it and before
 *        the approval is recorded. Nothing is recorded; the refusal says why, in lower case after its colon; recorded
 *        approvals are untouched; once the record reads again, the existing rules approve it.
 * - F-4  Discarding the project's only composition over an unreadable record: the outcome notice is shown with no
 *        composition left, and the announcement carries the same outcome.
 * - F-5  The Sample: the storage adapter becomes inaccessible after load, for one promotion. The promotion is refused,
 *        nothing is made, and nothing stored changes; with storage back and after a reload, no block-made draft is
 *        stored without its block information.
 * - F-6  Agents: a version excluded because the block information can't be read is not told to resolve what a block
 *        left open; it is told how to read the information again.
 */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents } from "./a5-gate";
import { newProject, start } from "./v5";
import { confirmApproval, openFromBlock, openSample, openVersionMenu } from "./workspace";

type Json = Record<string, any>;
type Ref = "astryx" | "shadcn";
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number; promoted: string; promotedFinal: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
const UNREADABLE = "{not json";
const keyOf = (id: string, kind: string) => `${PREFIX}project.${id}.${kind}`;

const settled = (page: Page) => expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const put = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);
const text = async (page: Page, testId: string) => ((await page.getByTestId(testId).count()) ? ((await page.getByTestId(testId).first().innerText()) ?? "").replace(/\s+/g, " ").trim() : null);
/** What the polite live regions hold now (what a screen reader is given). */
const announced = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[aria-live="polite"]')].map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim()).filter(Boolean));

/** A project on `ref` with these records (a null value leaves none), reloaded. */
async function seeded(page: Page, ref: Ref, name: string, records: Record<"versions" | "drafts" | "promotions", string | null>): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  await page.evaluate(
    ([entries]) => {
      for (const [k, v] of entries as Array<[string, string | null]>) {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      }
    },
    [Object.entries(records).map(([kind, v]) => [keyOf(id, kind), v])] as const,
  );
  await page.reload();
  await settled(page);
  return id;
}
const full = (ref: Ref) => Object.fromEntries((["versions", "drafts", "promotions"] as const).map((k) => [k, JSON.stringify(FIXTURE[ref].records[k])])) as Record<"versions" | "drafts" | "promotions", string>;
/** The fixture with the block-made draft as the project's only composition: its draft and its entry, nothing else. */
function single(ref: Ref): Record<"versions" | "drafts" | "promotions", string | null> {
  const r = structuredClone(FIXTURE[ref].records);
  const promoted = FIXTURE[ref].ids.promoted;
  r.drafts.data.drafts = r.drafts.data.drafts.filter((d: Json) => d.id === promoted);
  r.promotions.data.promoted = r.promotions.data.promoted.filter((p: Json) => p.composition === promoted);
  return { versions: null, drafts: JSON.stringify(r.drafts), promotions: JSON.stringify(r.promotions) };
}

async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
async function standing(page: Page) {
  const s = page.getByTestId("version-status");
  const line = page.getByTestId("approval-by-version").locator(`[data-a2ui="${version()}"]`);
  return { standing: await s.getAttribute("data-standing"), approvalLine: (await line.count()) ? await line.getAttribute("data-approval") : null };
}

for (const ref of ["astryx", "shadcn"] as const) {
  const { promoted, promotedFinal } = FIXTURE[ref].ids;

  test.describe(`A6.3a corrections (${ref})`, () => {
    test(`F-3 (${ref}): approval for an A2UI version, the record made unreadable after the eligibility read and before the approval is recorded: nothing recorded`, async ({ page }) => {
      test.setTimeout(240_000);
      // Armed, the first digest after the eligibility evaluation began (it hashes the definition) makes the record
      // unreadable: another tab writing while the approval prepares. Reads of the record are logged in order.
      await page.addInitScript(() => {
        const w = window as unknown as { __a63c: { arm: null | { key: string; value: string }; watch: string | null; events: string[] } };
        w.__a63c = { arm: null, watch: null, events: [] };
        const digest = SubtleCrypto.prototype.digest;
        SubtleCrypto.prototype.digest = function (this: SubtleCrypto, ...args: Parameters<SubtleCrypto["digest"]>) {
          const a = w.__a63c.arm;
          if (a) {
            w.__a63c.arm = null;
            Storage.prototype.setItem.call(window.localStorage, a.key, a.value);
            w.__a63c.events.push("record made unreadable");
          }
          return digest.apply(this, args);
        };
        const get = Storage.prototype.getItem;
        Storage.prototype.getItem = function (this: Storage, k: string) {
          if (w.__a63c.watch && k === w.__a63c.watch) w.__a63c.events.push("record read");
          return get.call(this, k);
        };
      });
      const id = await seeded(page, ref, `A6.3a F-3 ${ref}`, full(ref));
      const good = (await stored(page, keyOf(id, "promotions")))!;
      await openComposition(page, promotedFinal);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(page.getByTestId("primary-approve-protocol")).toBeVisible({ timeout: 30_000 });
      await page.getByTestId("primary-approve-protocol").click();
      await expect(page.getByTestId("approve-confirm")).toBeVisible();
      await page.evaluate(([k, v]) => {
        const z = (window as unknown as { __a63c: { arm: unknown; watch: string | null; events: string[] } }).__a63c;
        z.events.length = 0;
        z.watch = k!;
        z.arm = { key: k, value: v };
      }, [keyOf(id, "promotions"), UNREADABLE]);
      await page.getByTestId("approve-confirm-button").click();
      await expect(page.getByTestId("approve-confirm")).toBeHidden();
      await expect.poll(() => text(page, "authoring-notice"), { timeout: 30_000 }).toMatch(/\S/);
      const events = await page.evaluate(() => {
        const z = (window as unknown as { __a63c: { watch: string | null; events: string[] } }).__a63c;
        z.watch = null;
        return z.events.slice(0, 20);
      });
      const said = await text(page, "authoring-notice");
      const during = await standing(page);
      const damageAt = events.indexOf("record made unreadable");
      expect(damageAt, "the record was made unreadable during the approval").toBeGreaterThan(0);
      expect(events.slice(0, damageAt), "the eligibility evaluation read the record before it changed").toContain("record read");
      expect(during.approvalLine, "nothing was recorded").not.toBe("device");
      expect(during.standing).toBe("not-here");
      expect(said ?? "").toMatch(new RegExp(`^Not approved for A2UI ${version().replace(".", "\\.")}: this project’s block information can’t be read`));
      // Readable again: the existing rules approve it.
      await put(page, keyOf(id, "promotions"), good);
      await page.reload();
      await settled(page);
      await openComposition(page, promotedFinal);
      await page.getByTestId("primary-approve-protocol").click();
      await confirmApproval(page);
      await expect(page.getByTestId("approval-by-version").locator(`[data-a2ui="${version()}"]`)).toHaveAttribute("data-approval", "device", { timeout: 30_000 });
    });

    test(`F-4 (${ref}): discarding the project's only composition over an unreadable record: the outcome is shown and announced`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await seeded(page, ref, `A6.3a F-4 ${ref}`, single(ref));
      await openComposition(page, promoted);
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      await openVersionMenu(page);
      await page.getByTestId("version-discard").click();
      await page.getByTestId("discard-confirm-button").click();
      const drafts = async () => (JSON.parse((await stored(page, keyOf(id, "drafts"))) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id);
      await expect.poll(drafts, { timeout: 30_000 }).not.toContain(promoted);
      await expect(page.getByText("No compositions yet")).toBeVisible();
      const notice = page.getByTestId("authoring-notice");
      await expect(notice, "the discard's outcome, with no composition left").toBeVisible();
      await expect(notice).toContainText("block information");
      await expect(notice).toContainText("left as it is");
      await expect.poll(async () => (await announced(page)).join(" | "), { timeout: 10_000 }).toMatch(/discarded.*block information/);
      expect(await stored(page, keyOf(id, "promotions")), "the record is kept").toBe(UNREADABLE);
    });

    test(`F-6 (${ref}): Agents, over an unreadable record: no block hint for the unknown state, and how to read it again`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await seeded(page, ref, `A6.3a F-6 ${ref}`, full(ref));
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      await page.reload();
      await settled(page);
      await page.getByTestId("nav-compositions").click();
      await openAgents(page);
      const excluded = page.getByTestId(`discovery-excluded-${promotedFinal}-1`);
      await expect(excluded).toBeVisible({ timeout: 30_000 });
      await expect(excluded.locator('[data-kind="promotion"]')).toContainText("block information");
      const paths = (await excluded.getByTestId("agents-reason-path").allInnerTexts()).join(" | ");
      expect(paths).not.toMatch(/left open/);
      expect(paths).toMatch(/[Rr]eload/);
    });
  });
}

test("F-5 (the Sample): the storage adapter becomes inaccessible after load for one promotion: refused, nothing made", async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const w = window as unknown as { __a63cReal: Storage; __a63cGone: boolean };
    const real = window.localStorage;
    w.__a63cReal = real;
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        if (w.__a63cGone) throw new DOMException("The operation is insecure.", "SecurityError");
        return real;
      },
    });
  });
  await start(page, { blocks: true });
  await openSample(page);
  const read = (k: string) => page.evaluate((key) => (window as unknown as { __a63cReal: Storage }).__a63cReal.getItem(key), k);
  const entries = async () => (JSON.parse((await read(`${PREFIX}promotions`)) ?? "{}").data?.promoted ?? []).map((p: Json) => p.composition).sort();
  const drafts = async () => (JSON.parse((await read(`${PREFIX}drafts`)) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id).sort();
  const before = { entries: await entries(), drafts: await drafts() };
  await openFromBlock(page);
  await page.getByTestId("block-auth-form").getByTestId("promote-auth-form").click();
  await page.evaluate(() => void ((window as unknown as { __a63cGone: boolean }).__a63cGone = true));
  await page.getByTestId("promote-confirm-button").click();
  const alert = page.getByRole("alert").filter({ hasText: /block information/ });
  await expect(alert.first(), "the refusal is said").toBeVisible({ timeout: 30_000 });
  await expect(alert.first()).toContainText(/could not be saved|can’t be saved/);
  await page.evaluate(() => void ((window as unknown as { __a63cGone: boolean }).__a63cGone = false));
  expect({ entries: await entries(), drafts: await drafts() }, "nothing stored changed").toEqual(before);
  await page.reload();
  await settled(page);
  const after = { entries: await entries(), drafts: await drafts() };
  for (const d of after.drafts.filter((x: string) => !before.drafts.includes(x))) expect(after.entries, `${d}: a stored block-made draft has its block information`).toContain(d);
  expect(after, "after a reload").toEqual(before);
});
