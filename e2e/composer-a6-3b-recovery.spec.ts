/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md; A6.3-ARCHITECTURE.md section 6): what a restore that
 * cannot finish leaves, and what the designer is told and can do, in the page. Experimental build only, A2UI 0.9.1 (the
 * restore does not depend on the A2UI version); shadcn/ui. Agent-free and local; every value is synthetic.
 *
 * The copy is made through the real Save a copy dialog. Faults are this browser's own (its real quota) or injected into
 * this page's `Storage` (a patched method, removed afterwards), never into Composer's code.
 *
 * - N14, X4, X5  Real quota met, before and during copying: "storage is full", nothing listed, no key of a new id.
 * - X6           Another write failure: the other sentence, never "full".
 * - X7, N8       Rollback that cannot remove a key: the leftover is said, the journal marked, and a later showing of
 *                Projects finishes it.
 * - X3           The project list unreadable before starting: nothing is changed.
 * - X10, N3      The list unreadable after the commit attempt: nothing is removed; Check again resolves it.
 * - X11, N2, N10 Listed, then removed by another write: "did not finish", everything kept; Finish restoring lists it
 *                with all its content; Remove what was copied asks first and removes only that id's keys.
 * - X15          Listed with no content: said, and Remove from the list.
 * - RD-2, N12    No Web Locks: no restore starts; a found journal is explained, with Check again only.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, start } from "./v5";
import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, download, local, openSave, restoreThroughChooser, seedProject, toProjects } from "./a6-3b";

type Json = Record<string, any>;
const NAME = "Pilot copy";
const FULL = "“Pilot copy” was not restored: this browser’s storage for Composer is full. Nothing was added to your projects, and what had been copied was removed.";
const OTHER = "“Pilot copy” was not restored: Composer could not keep part of it in this browser. Nothing was added to your projects, and what had been copied was removed.";
const LEFTOVER = "“Pilot copy” was not restored: this browser’s storage for Composer is full. Nothing was added to your projects. Part of what had been copied could not be removed yet; Composer will remove it when it next can.";
const NOT_FINISHED = "A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.";
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

/** A copy of a seeded shadcn/ui project, saved through the real dialog; the page is left on Projects. */
async function copy(page: Page): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, NAME, "shadcn");
  await seedProject(page, "shadcn", id);
  await toProjects(page);
  await openSave(page, { card: id });
  const { text } = await download(page);
  return text;
}

const keys = async (page: Page) => Object.keys(await local(page)).sort();
const listed = async (page: Page) => (JSON.parse((await local(page))[PROJECTS_KEY] ?? "[]") as Array<{ id: string; name: string }>).map((p) => p.id);
/** The ids a set of keys names that another set does not. */
const newIds = (before: string[], after: string[]) => [...new Set(after.filter((k) => !before.includes(k)).map((k) => k.match(UUID)?.[0]).filter(Boolean) as string[])];

/** Patch this page's localStorage methods; the patch is removed by `unpatch`. */
async function patch(page: Page, kind: "fail-set" | "fail-remove" | "unreadable-after-add" | "drop-after-add", pattern: string, error = "QuotaExceededError") {
  await page.evaluate(
    ([k, p, e]) => {
      const w = window as unknown as Record<string, any>;
      const proto = Storage.prototype as unknown as Record<string, any>;
      w.__orig ??= { setItem: proto.setItem, getItem: proto.getItem, removeItem: proto.removeItem };
      const orig = w.__orig;
      const re = new RegExp(p!);
      if (k === "fail-set")
        proto.setItem = function (key: string, value: string) {
          if (this === localStorage && re.test(key)) throw new DOMException(`injected for ${key}`, e!);
          return orig.setItem.call(this, key, value);
        };
      if (k === "fail-remove")
        proto.removeItem = function (key: string) {
          if (this === localStorage && re.test(key)) throw new DOMException(`injected for ${key}`, "InvalidStateError");
          return orig.removeItem.call(this, key);
        };
      if (k === "unreadable-after-add") {
        let added = false;
        proto.setItem = function (key: string, value: string) {
          const r = orig.setItem.call(this, key, value);
          if (this === localStorage && key === "composer.projects.v1" && re.test(value)) added = true;
          return r;
        };
        proto.getItem = function (key: string) {
          if (this === localStorage && added && key === "composer.projects.v1") throw new DOMException("injected read failure", "InvalidStateError");
          return orig.getItem.call(this, key);
        };
      }
      if (k === "drop-after-add") {
        let done = false;
        proto.setItem = function (key: string, value: string) {
          const r = orig.setItem.call(this, key, value);
          if (!done && this === localStorage && key === "composer.projects.v1" && re.test(value)) {
            done = true;
            // Another tab's write, a moment later, from a list read before this one was added.
            const without = JSON.stringify((JSON.parse(value) as Array<{ name: string }>).filter((x) => !re.test(JSON.stringify(x))));
            setTimeout(() => orig.setItem.call(localStorage, key, without), 0);
          }
          return r;
        };
      }
    },
    [kind, pattern, error] as const,
  );
}
const unpatch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (!w.__orig) return;
    Object.assign(Storage.prototype, w.__orig);
  });

/** Fill this origin's storage until the browser refuses, then free about `room` characters. */
async function fill(page: Page, room: number) {
  return page.evaluate((free) => {
    let n = 0;
    for (const size of [1 << 20, 1 << 16, 1 << 12, 1 << 8, 16]) {
      for (;;) {
        try {
          localStorage.setItem(`filler.${n}`, "x".repeat(size));
          n++;
        } catch {
          break;
        }
      }
    }
    let freed = 0;
    for (let i = n - 1; i >= 0 && freed < free; i--) {
      const v = localStorage.getItem(`filler.${i}`);
      if (v === null) continue;
      freed += v.length + `filler.${i}`.length;
      localStorage.removeItem(`filler.${i}`);
    }
    // Give back what was freed beyond `room`, so the room is close to what was asked.
    let extra = freed - free - 16;
    while (extra > 64) {
      try {
        localStorage.setItem(`filler.${n++}`, "x".repeat(extra));
        break;
      } catch {
        extra = Math.floor(extra * 0.9);
      }
    }
    return { fillers: n, freed };
  }, room);
}
/** Record, without changing it, which of this page's localStorage writes the browser kept. */
const observe = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    const proto = Storage.prototype as unknown as Record<string, any>;
    w.__orig ??= { setItem: proto.setItem, getItem: proto.getItem, removeItem: proto.removeItem };
    const orig = w.__orig;
    w.__writes = [];
    proto.setItem = function (key: string, value: string) {
      if (this !== localStorage || key.startsWith("filler.")) return orig.setItem.call(this, key, value);
      try {
        orig.setItem.call(this, key, value);
        w.__writes.push({ key, ok: true, size: key.length + String(value).length });
      } catch (e) {
        w.__writes.push({ key, ok: false, name: (e as DOMException).name });
        throw e;
      }
    };
  });
const writes = (page: Page) => page.evaluate(() => (window as unknown as { __writes: Array<{ key: string; ok: boolean; size?: number; name?: string }> }).__writes);
const unfill = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("filler.")).forEach((k) => localStorage.removeItem(k)));

async function expectFailure(page: Page, text: string, next: string | null) {
  await expect(page.getByTestId("import-error")).toHaveText(text);
  await expect(page.getByTestId("import-error")).toHaveAttribute("role", "alert");
  if (next) await expect(page.locator(".ph__next")).toHaveText(next);
  await expect(page.getByTestId("what-arrived")).toHaveCount(0);
}

test.describe("A6.3b: a restore that cannot finish", () => {
  test("N14, X4, X5: this browser's real quota, met before and during copying: storage is full, nothing listed, no key of a new id; with room again, the same file restores", async ({ page }) => {
    test.setTimeout(300_000);
    const text = await copy(page);
    const snapshot = await local(page);
    // What a restore of this file writes, in order, measured by restoring it once.
    await observe(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await closeArrived(page);
    const measured = (await writes(page)).filter((w) => UUID.test(w.key) && !/\.(view|library|context)$/.test(w.key));
    await unpatch(page);
    expect(measured.every((w) => w.ok)).toBe(true);
    const vocab = measured.find((w) => w.key.startsWith("composer.project.vocab."))!;
    const journal = measured.find((w) => w.key.endsWith(".restoring"))!;
    const total = measured.reduce((n, w) => n + w.size!, 0);
    expect(vocab.size! + journal.size! + 4_000).toBeLessThan(total);
    await toProjects(page);
    await page.evaluate((s) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    }, snapshot);
    await page.reload();
    await toProjects(page);

    for (const [when, room] of [
      ["before", 0],
      ["during", vocab.size! + journal.size! * 2 + 2_000],
    ] as const) {
      await fill(page, room);
      const before = await keys(page);
      const list = (await local(page))[PROJECTS_KEY];
      await observe(page);
      await restoreThroughChooser(page, asUpload(NAME, text));
      await expectFailure(page, FULL, "Remove a project you no longer need, then restore the file again.");
      const seen = (await writes(page)).filter((w) => UUID.test(w.key));
      await unpatch(page);
      const refused = seen.find((w) => !w.ok)!;
      expect(refused.name, when).toBe("QuotaExceededError");
      if (when === "during") expect(seen.some((w) => w.ok && w.key.startsWith("composer.project.vocab.")), "the vocabulary was copied first").toBe(true);
      expect((await local(page))[PROJECTS_KEY], when).toBe(list);
      expect(newIds(before, await keys(page)), when).toEqual([]);
      await unfill(page);
    }
    const was = await listed(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await closeArrived(page);
    expect((await listed(page)).filter((x) => !was.includes(x))).toHaveLength(1);
  });

  test("X6: a write that fails for another reason: the other sentence, never “full”", async ({ page }) => {
    test.setTimeout(120_000);
    const text = await copy(page);
    const before = await keys(page);
    await patch(page, "fail-set", "\\.versions$", "SecurityError");
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expectFailure(page, OTHER, "Restore the file again.");
    await expect(page.getByTestId("import-error")).not.toContainText("full");
    await unpatch(page);
    expect(newIds(before, await keys(page))).toEqual([]);
  });

  test("X7, N8: rollback that cannot remove a key says so and marks the journal; the next showing of Projects finishes it", async ({ page }) => {
    test.setTimeout(120_000);
    const text = await copy(page);
    const before = await keys(page);
    await patch(page, "fail-set", "\\.drafts$");
    await patch(page, "fail-remove", "^composer\\.project\\.vocab\\.");
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expectFailure(page, LEFTOVER, null);
    const [id] = newIds(before, await keys(page));
    expect(id).toBeTruthy();
    const stored = await local(page);
    expect(Object.keys(stored).filter((k) => k.includes(id!)).sort()).toEqual([`composer.project.vocab.${id}`, `${WORKSPACE}project.${id}.restoring`].sort());
    expect(JSON.parse(stored[`${WORKSPACE}project.${id}.restoring`]!).data.stage).toBe("rollback-incomplete");
    expect(await listed(page)).not.toContain(id);
    await unpatch(page);
    // The next showing of Projects: the leftover goes, under the restore's lock; no row was ever offered for it.
    await page.reload();
    await toProjects(page);
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    await expect.poll(async () => Object.keys(await local(page)).filter((k) => k.includes(id!))).toEqual([]);
  });

  test("X3: the project list cannot be read before starting: nothing is changed", async ({ page }) => {
    test.setTimeout(120_000);
    const text = await copy(page);
    const list = (await local(page))[PROJECTS_KEY]!;
    await page.evaluate((k) => localStorage.setItem(k, "{not a list"), PROJECTS_KEY);
    const before = await local(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expectFailure(page, "Composer could not read your project list, so it did not start restoring. Nothing was changed.", "Reload the page, then try again.");
    expect(await local(page)).toEqual(before);
    await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [PROJECTS_KEY, list]);
  });

  test("X10, N3: the list cannot be read after the commit attempt: nothing is removed; Check again resolves to listed, or to did not finish", async ({ page }) => {
    test.setTimeout(180_000);
    const text = await copy(page);
    for (const resolves of ["listed", "did-not-finish"] as const) {
      const before = await keys(page);
      await patch(page, "unreadable-after-add", "Pilot copy\\b");
      await restoreThroughChooser(page, asUpload(NAME, text));
      const status = page.getByTestId("restore-status");
      await expect(status).toHaveText("Composer could not confirm that “Pilot copy” was added to your projects. Nothing has been removed.");
      await expect(status).not.toHaveClass(/ph__sr/);
      const row = page.getByTestId("restore-row-registry-unreadable");
      await expect(row).toHaveText(/Composer could not read your project list, so it cannot tell whether earlier restores finished\. Nothing has been removed\./);
      await expect(row).toHaveAttribute("role", "group");
      await expect(row.getByRole("button")).toHaveCount(1);
      // The cards already shown stay: an unreadable list is not an empty one.
      await expect(page.getByTestId("projects-grid")).toContainText(NAME);
      const [id] = newIds(before, await keys(page));
      const kept = Object.keys(await local(page)).filter((k) => k.includes(id!));
      expect(kept).toContain(`composer.project.vocab.${id}`);
      expect(JSON.parse((await local(page))[`${WORKSPACE}project.${id}.restoring`]!).data.stage).toBe("unconfirmed");
      await unpatch(page);
      if (resolves === "did-not-finish") {
        // The add never held: the list does not have it.
        await page.evaluate(([k, i]) => localStorage.setItem(k!, JSON.stringify((JSON.parse(localStorage.getItem(k!)!) as Array<{ id: string }>).filter((p) => p.id !== i))), [PROJECTS_KEY, id]);
      }
      await row.getByTestId("restore-check-again").click();
      if (resolves === "listed") {
        await expect(page.getByTestId("restore-rows")).toHaveCount(0);
        await expect(page.getByTestId(`project-${id}`)).toBeVisible();
        await expect(page.getByTestId(`project-${id}`)).toContainText("Restored copy");
        expect(Object.keys(await local(page)).filter((k) => k.endsWith(".restoring"))).toEqual([]);
      } else {
        const unfinished = page.getByTestId("restore-row-unconfirmed").or(page.getByTestId("restore-row-did-not-finish"));
        await expect(unfinished).toBeVisible();
        await expect(page.getByTestId(`restore-finish-${id}`).or(page.getByTestId("restore-check-again"))).toBeVisible();
        expect(Object.keys(await local(page)).filter((k) => k.includes(id!))).toEqual(kept);
      }
    }
  });

  test("X11, N2, N10: listed, then removed by another write: did not finish, everything kept; Finish restoring lists it with all its content and opens it", async ({ page }) => {
    test.setTimeout(180_000);
    const text = await copy(page);
    const before = await keys(page);
    await patch(page, "drop-after-add", "Pilot copy\\b");
    await restoreThroughChooser(page, asUpload(NAME, text));
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toBeVisible({ timeout: 30_000 });
    await expect(row).toContainText(NOT_FINISHED);
    await expect(row).toHaveAttribute("role", "group");
    await expect(row).toHaveAccessibleName("A restore that did not finish");
    await expect(page.getByTestId("what-arrived")).toHaveCount(0);
    await unpatch(page);
    const [id] = newIds(before, await keys(page));
    expect(await listed(page)).not.toContain(id);
    const content = Object.keys(await local(page)).filter((k) => k.includes(id!)).sort();
    expect(content).toEqual(
      [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...["promotions", "versions", "drafts", "conversions", "restore", "restoring"].map((k) => `${WORKSPACE}project.${id}.${k}`)].sort(),
    );
    // Found again after a reload: derived from the journal and the list, not from memory.
    await page.reload();
    await toProjects(page);
    const finish = page.getByTestId(`restore-finish-${id}`);
    await expect(finish).toHaveAccessibleName("Finish restoring “Pilot copy”");
    await expect(page.getByTestId(`restore-remove-${id}`)).toHaveAccessibleName("Remove what was copied from “Pilot copy”");
    await finish.click();
    await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
    await closeArrived(page);
    expect(await listed(page)).toContain(id);
    expect(Object.keys(await local(page)).filter((k) => k.includes(id!) && !k.endsWith(".view") && !k.endsWith(".library") && !k.endsWith(".context")).sort()).toEqual(content.filter((k) => !k.endsWith(".restoring")));
  });

  test("X11, N10: Remove what was copied asks first, then removes only that restore's keys and writes no project list", async ({ page }) => {
    test.setTimeout(180_000);
    const text = await copy(page);
    const before = await keys(page);
    await patch(page, "drop-after-add", "Pilot copy\\b");
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expect(page.getByTestId("restore-row-did-not-finish")).toBeVisible({ timeout: 30_000 });
    await unpatch(page);
    const [id] = newIds(before, await keys(page));
    const stored = await local(page);
    const remove = page.getByTestId(`restore-remove-${id}`);
    await remove.click();
    const dialog = page.getByTestId("restore-remove-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText("Remove what was copied from “Pilot copy”? The file you chose is not affected.");
    // The safe choice has focus, and first; keeping changes nothing.
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
    await dialog.getByRole("button", { name: "Keep it" }).click();
    expect(await local(page)).toEqual(stored);
    await remove.click();
    await page.getByTestId("restore-remove-confirm").click();
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    await expect(page.getByTestId("restore-status")).toHaveText("Removed what was copied from “Pilot copy”.");
    const after = await local(page);
    expect(Object.keys(after).filter((k) => k.includes(id!))).toEqual([]);
    for (const [k, v] of Object.entries(stored)) if (!k.includes(id!)) expect(after[k], k).toBe(v);
    await expect(page.getByTestId("import-project")).toBeFocused();
  });

  test("X15: listed, and its content no longer there: said, and Remove from the list", async ({ page }) => {
    test.setTimeout(180_000);
    const text = await copy(page);
    const was = await listed(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await closeArrived(page);
    const [id] = (await listed(page)).filter((x) => !was.includes(x));
    await page.evaluate((i) => localStorage.removeItem(`composer.project.vocab.${i}`), id);
    await page.reload();
    await toProjects(page);
    const row = page.getByTestId("restore-row-content-missing");
    await expect(row).toContainText("“Pilot copy” was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.");
    await expect(row).toHaveAccessibleName("A restored project with no content");
    await page.getByTestId(`restore-unlist-${id}`).click();
    await expect(page.getByTestId("restore-remove-dialog").getByRole("heading", { level: 2 })).toHaveText("Remove “Pilot copy” from your projects? It is empty here; the file you chose is not affected.");
    await page.getByTestId("restore-remove-confirm").click();
    await expect(page.getByTestId("restore-rows")).toHaveCount(0);
    expect(await listed(page)).not.toContain(id);
  });
});

test.describe("A6.3b RD-2: a browser without Web Locks", () => {
  test("N12: no restore starts and nothing is written; a journal found is explained, with Check again only, and nothing is removed", async ({ page }) => {
    test.setTimeout(180_000);
    const text = await copy(page);
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "locks", { get: () => undefined, configurable: true }));
    // A restore staged earlier in a browser that had them, its project not listed.
    const id = "3f2b8c1e-0000-4000-8000-00000000a6b3";
    await page.evaluate(
      ([k, i]) => {
        localStorage.setItem(`composer.project.vocab.${i}`, JSON.stringify({ contract: {}, profile: {}, previewRegistry: "shadcn" }));
        localStorage.setItem(k!, JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id: i, name: "Staged elsewhere", description: "", startedAt: "2026-12-01T10:00:00.000Z", stage: "staged", keys: [] } }));
      },
      [`${WORKSPACE}project.${id}.restoring`, id] as const,
    );
    await page.reload();
    await toProjects(page);
    expect(await page.evaluate(() => "locks" in navigator && !!navigator.locks)).toBe(false);
    const row = page.getByTestId("restore-row-did-not-finish");
    await expect(row).toContainText("A restore of “Staged elsewhere” did not finish.");
    await expect(row).toContainText("This browser cannot keep restores in different tabs apart, so Composer cannot finish it or remove it here. Nothing has been removed.");
    await expect(row.getByRole("button")).toHaveCount(1);
    await expect(row.getByTestId("restore-check-again")).toBeVisible();
    const before = await local(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expectFailure(page, "This browser cannot keep restores in different tabs apart, so the copy was not restored. Nothing was added to your projects.", "Try again in an up-to-date browser.");
    await row.getByTestId("restore-check-again").click();
    await expect(row).toBeVisible();
    expect(await local(page)).toEqual(before);
  });
});

void ({} as Json);
