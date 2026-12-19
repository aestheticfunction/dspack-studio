/**
 * A6a (docs/repositioning/d1-publication/functional/A6a.md): shared helpers for the compatibility notice's browser
 * specs, one per build. A project file is written here as the format's own literal, from the shipped shadcn/ui
 * vocabulary, with one kept screen and one journey, so the specs can see that what the build does keep still arrives.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";

const REFERENCE = fileURLToPath(new URL("../apps/composer/shadcn-v3-project/", import.meta.url));
const json = (name: string) => JSON.parse(readFileSync(`${REFERENCE}${name}`, "utf8")) as Record<string, any>;

/** The P4 sentence, said whole in both builds. */
export const NOT_KEPT = "This file has compositions; this build does not keep them.";

/** One kept screen the file carries beside the design system's own examples: a copy of one, under its own id. */
export const KEPT_SCREEN = { id: "ex.a6a-kept", name: "Order detail, as kept" };
/** One journey over that screen and an example. */
export const JOURNEY = {
  id: "flow.a6a",
  name: "Order follow-up",
  steps: [
    { id: "step.review", title: "Review the order", surfaceId: KEPT_SCREEN.id },
    { id: "step.delete", title: "Delete the account", surfaceId: "ex.delete-account-confirmation", terminal: true },
  ],
};

/** The section as PORTABILITY.md section 2 specifies it. */
export const section = (items: unknown[]) => ({ reference: "shadcn", baseSha256: "0".repeat(64), items });
export const ITEM = { definition: { id: "order-summary", name: "Order summary", version: 2 }, contentHash: "sha256:a6a", finalized: [1] };

/** A composerProjectExport 0.1 file, with whatever extra top-level fields the case needs. */
export function projectFile(name: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const contract = json("shadcn-ui.dspack.json");
  const base = (contract.examples as Array<Record<string, any>>).find((e) => e.id === "ex.order-detail-summary")!;
  contract.examples = [...contract.examples, { ...base, id: KEPT_SCREEN.id, name: KEPT_SCREEN.name }];
  return {
    composerProjectExport: "0.1",
    exportedAt: "2026-12-15T00:00:00.000Z",
    name,
    description: "Saved on another device.",
    previewRegistry: "shadcn",
    contract,
    profile: json("shadcn-v3.profile.json"),
    flows: [JOURNEY],
    ...extra,
  };
}

export const asUpload = (name: string, body: unknown) => ({
  name: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.composerproject.json`,
  mimeType: "application/json",
  buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body, null, 2)),
});

/** Import through the page's own button and the browser's file chooser, as a person does. */
export async function importThroughChooser(page: Page, upload: ReturnType<typeof asUpload>) {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles(upload);
}

/** Press Tab until the element with this test id has focus (at most `max` presses). */
export async function tabTo(page: Page, testId: string, max = 60) {
  for (let i = 0; i < max; i++) {
    if ((await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null)) === testId) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${testId}`);
}

export interface Snapshot {
  local: Record<string, string>;
  idb: Record<string, string>;
}

/** Every localStorage record, and every IndexedDB store's keys and values, as stored. */
export async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(async () => {
    const local = Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!]));
    const idb: Record<string, string> = {};
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise<IDBDatabase>((ok, ko) => {
        const q = indexedDB.open(name);
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ko(q.error);
      });
      try {
        for (const store of Array.from(db.objectStoreNames)) {
          const read = <T,>(f: (os: IDBObjectStore) => IDBRequest<T>) =>
            new Promise<T>((ok, ko) => {
              const q = f(db.transaction(store).objectStore(store));
              q.onsuccess = () => ok(q.result);
              q.onerror = () => ko(q.error);
            });
          const keys = await read((os) => os.getAllKeys());
          const values = await read((os) => os.getAll());
          idb[`${name}/${store}`] = JSON.stringify(keys.map((k, i) => [k, values[i]]));
        }
      } finally {
        db.close();
      }
    }
    return { local, idb };
  });
}

export const PROJECTS_KEY = "composer.projects.v1";
export const LAST_KEY = "composer.lastProject.v1";
const projectList = (s: Snapshot) => JSON.parse(s.local[PROJECTS_KEY] ?? "[]") as Array<{ id: string; name: string; source: { kind: string } }>;

/**
 * What an import may change: the project list gains one new project (every earlier entry byte for byte the same), the
 * last-opened pointer names it, and records under its new id appear. `navigation` names the workspace's own records of
 * where the person is, which opening any project rewrites. Everything else, the Sample's records and every other
 * project's included, is byte-identical. Returns the new project's id. `source` is the new entry's recorded source: an
 * import's `{ kind: "imported" }` unless the case says otherwise (A6.3b: a restore that kept compositions bound records
 * their packaged reference).
 */
export function expectOnlyANewProject(before: Snapshot, after: Snapshot, navigation: string[] = [], source: unknown = { kind: "imported" }): string {
  const was = projectList(before);
  const now = projectList(after);
  expect(now).toHaveLength(was.length + 1);
  const added = now.filter((p) => !was.some((q) => q.id === p.id));
  expect(added).toHaveLength(1);
  const id = added[0]!.id;
  expect(id).toMatch(/^[0-9a-f-]{36}$/);
  expect(added[0]!.source).toEqual(source);
  for (const p of was) expect(JSON.stringify(now.find((q) => q.id === p.id))).toBe(JSON.stringify(p));
  const allowed = (k: string) => k === PROJECTS_KEY || k === LAST_KEY || k.includes(id) || navigation.includes(k);
  const changed = (a: Record<string, string>, b: Record<string, string>) =>
    [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).sort();
  expect(changed(before.local, after.local).filter((k) => !allowed(k))).toEqual([]);
  expect(changed(before.idb, after.idb).filter((k) => !k.includes(id))).toEqual([]);
  return id;
}

/** Nothing was written anywhere. */
export function expectUnchanged(before: Snapshot, after: Snapshot) {
  expect(after.local).toEqual(before.local);
  expect(after.idb).toEqual(before.idb);
}

/** The page has no horizontal overflow, and the element is inside the viewport's width. */
export async function fitsWidth(page: Page, testId: string) {
  const r = await page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
    return { left: el.left, right: el.right, vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth };
  }, testId);
  expect(r.sw).toBeLessThanOrEqual(r.vw);
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeLessThanOrEqual(r.vw);
}
