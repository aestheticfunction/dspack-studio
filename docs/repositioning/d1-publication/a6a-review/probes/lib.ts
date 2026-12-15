/**
 * A6a independent review: shared moves for the reviewer's browser probes.
 *
 * Not part of the candidate. The probes are copied into a scratch worktree's e2e/ folder (as zz-a6a-review-*.ts) and
 * run on the built artifacts with the scratch config beside them. They OBSERVE: each records what the page showed and
 * what the browser stored to A6A_OUT, and asserts only what it needs to keep going. The verdict is read from the
 * records. The snapshot here is the reviewer's own, written without reference to e2e/a6a.ts's, so the two can be
 * compared (probe S, "snapshot").
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";

export const OUT = process.env.A6A_OUT ?? "/tmp/a6a-review-out";
mkdirSync(OUT, { recursive: true });
export const BUILD = process.env.A6A_BUILD ?? "candidate";
export const record = (name: string, value: unknown) => writeFileSync(`${OUT}/${name}.json`, JSON.stringify(value, null, 1) + "\n");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const REF = fileURLToPath(new URL("../apps/composer/shadcn-v3-project/", import.meta.url));
const json = (n: string) => JSON.parse(readFileSync(`${REF}${n}`, "utf8")) as Record<string, any>;

export const SENTENCE = "This file has compositions; this build does not keep them.";
/** Tokens that exist only inside the probe's composition sections: if one is stored or exported, something leaked. */
export const TOKENS = ["rv-order-summary", "sha256:rv-a6a", "rv-finalized-marker", "rv-unreadable-section"];
export const ITEM = { definition: { id: "rv-order-summary", name: "Order summary", version: 2, status: "approved", note: "rv-finalized-marker" }, contentHash: "sha256:rv-a6a", finalized: [1] };
export const section = (items: unknown[]) => ({ reference: "shadcn", baseSha256: "0".repeat(64), items });
export const KEPT = { id: "ex.rv-kept", name: "Order detail, kept by the reviewer" };
export const JOURNEY = { id: "flow.rv", name: "Reviewer's journey", steps: [{ id: "step.one", title: "Review the order", surfaceId: KEPT.id }, { id: "step.two", title: "Delete the account", surfaceId: "ex.delete-account-confirmation", terminal: true }] };

/** A composerProjectExport 0.1 file from the shipped shadcn/ui vocabulary, one kept screen, one journey. */
export function projectFile(name: string, extra: Record<string, unknown> = {}) {
  const contract = json("shadcn-ui.dspack.json");
  const base = (contract.examples as Array<Record<string, any>>).find((e) => e.id === "ex.order-detail-summary")!;
  contract.examples = [...contract.examples, { ...base, id: KEPT.id, name: KEPT.name }];
  return { composerProjectExport: "0.1", exportedAt: "2026-12-15T00:00:00.000Z", name, description: "From another device.", previewRegistry: "shadcn", contract, profile: json("shadcn-v3.profile.json"), flows: [JOURNEY], ...extra };
}
export const upload = (label: string, body: unknown) => ({ name: `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.composerproject.json`, mimeType: "application/json", buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body, null, 2)) });

export async function toProjects(page: Page) {
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("import-project")).toBeVisible();
}

/** Import as a person does: the page's Import button, then the browser's own file chooser. Returns the scroll at the click. */
export async function importByChooser(page: Page, up: ReturnType<typeof upload>) {
  await page.getByTestId("import-project").scrollIntoViewIfNeeded();
  const at = await page.evaluate(() => ({ scrollY: Math.round(window.scrollY), buttonTop: Math.round(document.querySelector('[data-testid="import-project"]')!.getBoundingClientRect().top + window.scrollY) }));
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles(up);
  return at;
}

/** What is on the page that bears on a notice: its words, semantics, place, the scroll and where focus is. */
export async function look(page: Page) {
  return page.evaluate(() => {
    const vis = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight, vw = document.documentElement.clientWidth;
      const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)), w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      return { top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, left: Math.round(r.left * 10) / 10, right: Math.round(r.right * 10) / 10, ratio: r.width * r.height ? Math.round(((h * w) / (r.width * r.height)) * 100) / 100 : 0 };
    };
    const q = (id: string) => document.querySelector(`[data-testid="${id}"]`);
    const attrs = (el: Element | null) => (el ? { role: el.getAttribute("role"), live: el.getAttribute("aria-live"), atomic: el.getAttribute("aria-atomic"), kind: el.getAttribute("data-kind"), tag: el.tagName.toLowerCase() } : null);
    // An element's words without any inline <style> it carries (the workspace's notices ship their CSS beside them).
    const words = (el: Element) => { const c = el.cloneNode(true) as Element; c.querySelectorAll("style").forEach((x) => x.remove()); return c.textContent; };
    const a = document.activeElement;
    const notice = q("notice"), warn = q("notice-import-warning"), toast = q("toast"), dismiss = q("notice-import-warning-dismiss");
    return {
      notice: notice ? { text: notice.textContent, ...attrs(notice), box: vis(notice) } : null,
      warning: warn ? { text: q("notice-import-warning-text")?.textContent ?? null, ...attrs(warn), box: vis(warn), dismiss: dismiss ? { label: dismiss.getAttribute("aria-label"), text: dismiss.textContent, box: vis(dismiss), w: Math.round(dismiss.getBoundingClientRect().width), h: Math.round(dismiss.getBoundingClientRect().height) } : null } : null,
      toast: toast ? { text: words(toast), ...attrs(toast) } : null,
      importError: q("import-error")?.textContent ?? null,
      project: q("project-context")?.textContent?.trim().slice(0, 80) ?? null,
      scrollY: Math.round(window.scrollY),
      viewport: [window.innerWidth, window.innerHeight],
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      focus: a ? { tag: a.tagName.toLowerCase(), id: a.id || null, testid: a.getAttribute("data-testid"), insideNotice: !!a.closest('[data-testid="notice"],[data-testid="notice-import-warning"]') } : null,
      sentenceOnPage: document.body.innerText.includes("This file has compositions; this build does not keep them."),
    };
  });
}

export interface Snap {
  local: Record<string, string>;
  /** database/store → [key, described value] pairs, as JSON. */
  idb: Record<string, string>;
  /** database/store → number of records. */
  idbCounts: Record<string, number>;
  /** database/store → how many values held something JSON.stringify would not carry (binary, keys, dates…). */
  idbOpaque: Record<string, number>;
}

/**
 * Every localStorage record and every IndexedDB record in the origin. Unlike a plain JSON.stringify, values that JSON
 * would flatten (ArrayBuffer, typed arrays, CryptoKey, Date, Map, Set, Blob) are described, so a change in one is seen.
 */
export async function snap(page: Page): Promise<Snap> {
  return page.evaluate(async () => {
    let opaque = 0;
    const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
    const describe = async (v: unknown): Promise<unknown> => {
      if (v === null || typeof v !== "object") return typeof v === "bigint" ? { $bigint: String(v) } : v === undefined ? { $undefined: true } : v;
      if (v instanceof ArrayBuffer) return (opaque++, { $buffer: hex(v) });
      if (ArrayBuffer.isView(v)) return (opaque++, { $view: v.constructor.name, hex: hex(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength) as ArrayBuffer) });
      if (v instanceof Date) return (opaque++, { $date: v.toISOString() });
      if (typeof CryptoKey !== "undefined" && v instanceof CryptoKey) {
        opaque++;
        let jwk: unknown = null;
        if (v.extractable) try { jwk = await crypto.subtle.exportKey("jwk", v); } catch { jwk = "unexportable"; }
        return { $cryptoKey: { type: v.type, extractable: v.extractable, algorithm: v.algorithm, usages: v.usages, jwk } };
      }
      if (v instanceof Map) return (opaque++, { $map: await Promise.all(Array.from(v.entries()).map(async ([k, x]) => [await describe(k), await describe(x)])) });
      if (v instanceof Set) return (opaque++, { $set: await Promise.all(Array.from(v.values()).map(describe)) });
      if (typeof Blob !== "undefined" && v instanceof Blob) return (opaque++, { $blob: { size: v.size, type: v.type, hex: hex(await v.arrayBuffer()) } });
      if (Array.isArray(v)) return Promise.all(v.map(describe));
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(v as object)) out[k] = await describe((v as Record<string, unknown>)[k]);
      return out;
    };
    const local: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; local[k] = localStorage.getItem(k)!; }
    const idb: Record<string, string> = {}, idbCounts: Record<string, number> = {}, idbOpaque: Record<string, number> = {};
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise<IDBDatabase>((ok, ko) => { const q = indexedDB.open(name); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
      try {
        for (const store of Array.from(db.objectStoreNames)) {
          const rows = await new Promise<Array<[IDBValidKey, unknown]>>((ok, ko) => {
            const acc: Array<[IDBValidKey, unknown]> = [];
            const q = db.transaction(store).objectStore(store).openCursor();
            q.onsuccess = () => { const c = q.result; if (!c) return ok(acc); acc.push([c.key, c.value]); c.continue(); };
            q.onerror = () => ko(q.error);
          });
          opaque = 0;
          const described = [] as unknown[];
          for (const [k, v] of rows) described.push([await describe(k), await describe(v)]);
          idb[`${name}/${store}`] = JSON.stringify(described);
          idbCounts[`${name}/${store}`] = rows.length;
          idbOpaque[`${name}/${store}`] = opaque;
        }
      } finally { db.close(); }
    }
    return { local, idb, idbCounts, idbOpaque };
  });
}

const PROJECTS = "composer.projects.v1";
export const projects = (s: Snap) => JSON.parse(s.local[PROJECTS] ?? "[]") as Array<{ id: string; name: string; source: { kind: string } }>;

/** What differs between two snapshots, key by key; the project list is compared entry by entry. */
export function diff(before: Snap, after: Snap) {
  const keys = (a: Record<string, string>, b: Record<string, string>) => {
    const all = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    return { added: all.filter((k) => !(k in a)), removed: all.filter((k) => !(k in b)), changed: all.filter((k) => k in a && k in b && a[k] !== b[k]) };
  };
  const was = projects(before), now = projects(after);
  const added = now.filter((p) => !was.some((q) => q.id === p.id));
  return {
    local: keys(before.local, after.local),
    idb: keys(before.idb, after.idb),
    projectsBefore: was.length,
    projectsAfter: now.length,
    newProjects: added.map((p) => ({ id: p.id, name: p.name, source: p.source })),
    earlierEntriesByteIdentical: was.every((p) => JSON.stringify(now.find((q) => q.id === p.id)) === JSON.stringify(p)),
    identical: JSON.stringify(before.local) === JSON.stringify(after.local) && JSON.stringify(before.idb) === JSON.stringify(after.idb),
  };
}

/** A snapshot's shape, for the record: how many records of each kind it holds, and a digest of each. */
export function shape(s: Snap) {
  return {
    localKeys: Object.keys(s.local).length,
    localBytes: Object.values(s.local).reduce((n, v) => n + v.length, 0),
    localByPrefix: Object.keys(s.local).reduce<Record<string, number>>((m, k) => { const p = k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>"); m[p] = (m[p] ?? 0) + 1; return m; }, {}),
    idbCounts: Object.fromEntries(Object.entries(s.idbCounts).map(([k, v]) => [k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>"), v])),
    idbOpaque: Object.fromEntries(Object.entries(s.idbOpaque).map(([k, v]) => [k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>"), v])),
    digest: sha(JSON.stringify([s.local, s.idb])).slice(0, 16),
  };
}

/** Does anything stored hold a token that exists only inside the probe's composition sections? */
export const leaked = (s: Snap) => TOKENS.filter((t) => Object.values(s.local).some((v) => v.includes(t)) || Object.values(s.idb).some((v) => v.includes(t)));
