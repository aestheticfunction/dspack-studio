/**
 * CSA-1 evidence (CSA-AC13), not part of any suite: everything the browser stores after each control's act, once aimed at, times and random ids taken out.
 * Run at main and here and compared: the acts store what they stored. CSA_STORED: a file, one JSON line a control. Copy to e2e/ to run.
 */
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { CONTROLS } from "./confirmations";

const everything = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(localStorage).sort()) out[`localStorage ${k}`] = localStorage.getItem(k);
    for (const { name, version } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name!, version); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      for (const store of db.objectStoreNames) {
        const t = db.transaction(store).objectStore(store);
        const [keys, values] = await Promise.all([t.getAllKeys(), t.getAll()].map((r) => new Promise<unknown[]>((ok, no) => { r.onsuccess = () => ok(r.result as unknown[]); r.onerror = () => no(r.error); })));
        keys!.forEach((k, i) => (out[`indexedDB ${name} ${store} ${String(k)}`] = JSON.stringify(values![i])));
      }
      db.close();
    }
    return out as Record<string, string>;
  });
for (const [name, c] of Object.entries(CONTROLS))
  test(name, async ({ page }, info) => {
    test.setTimeout(120_000);
    await c.ready(page, "1440x900");
    const before = JSON.stringify(await c.items(page));
    await page.locator(c.opener).click();
    if (await page.locator(c.acting).count()) await page.locator(c.acting).click();
    await expect.poll(async () => JSON.stringify(await c.items(page))).not.toBe(before);
    await page.waitForTimeout(1500);
    // Times, and ids made at random, differ from run to run: each is numbered by when it is first met.
    const met = new Map<string, string>();
    const plain = (s: string) => s.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z|\b1[5-9]\d{11}\b/g, "<time>").replace(/(?:\b(?:p|proj|project)[-_.])?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b(?:p|proj|project)[-_.][a-z0-9]{6,}\b/g, (x) => met.get(x) ?? (met.set(x, `<id ${met.size + 1}>`), met.get(x)!));
    const all = Object.entries(await everything(page)).map(([k, v]) => [plain(k), plain(v)] as const);
    if (process.env.CSA_STORED) appendFileSync(process.env.CSA_STORED, JSON.stringify({ name, a2ui: (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1", entries: all.length, bytes: all.reduce((n, [, v]) => n + v.length, 0), sha256: createHash("sha256").update(JSON.stringify(all)).digest("hex"), each: Object.fromEntries(all.map(([k, v]) => [k, createHash("sha256").update(v).digest("hex").slice(0, 16)])) }) + "\n");
  });
