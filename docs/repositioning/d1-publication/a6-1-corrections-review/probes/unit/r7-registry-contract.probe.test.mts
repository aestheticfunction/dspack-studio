/**
 * A6.1 corrections review, probe R7 (research only). S-1: addProjectEntry's result for each outcome, with the complete
 * log of storage calls it made (reads, writes, removals), what is in storage afterwards, and whether the result's code
 * or words say the project is absent. Runs against any checkout (REPO).
 */
import { test } from "vitest";
const ROOT = process.env.REPO!;
const KEY = "composer.projects.v1";
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
type Hooks = { get?: (n: number, real: () => string | null) => string | null; set?: (v: string, real: () => void, map: Map<string, string>) => void };
function storageWith(initial: string | null, hooks: Hooks = {}) {
  const map = new Map<string, string>();
  if (initial !== null) map.set(KEY, initial);
  const calls: string[] = [];
  let gets = 0;
  return { map, calls,
    getItem(k: string) { calls.push(`get`); const n = ++gets; const real = () => (map.has(k) ? map.get(k)! : null); return hooks.get ? hooks.get(n, real) : real(); },
    setItem(k: string, v: string) { calls.push(`set`); const real = () => void map.set(k, String(v)); return hooks.set ? hooks.set(v, real, map) : real(); },
    removeItem(k: string) { calls.push(`remove`); map.delete(k); }, clear() { calls.push(`clear`); map.clear(); },
    get length() { return map.size; }, key(i: number) { return [...map.keys()][i] ?? null; } };
}
const project = (id: string, over: any = {}) => ({ id, name: "Restored", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1, ...over });
const present = (s: any, id: string) => { try { const raw = s.map.get(KEY); return raw ? (JSON.parse(raw) as any[]).some((e) => e && e.id === id) : false; } catch { return "unparseable"; } };
// Words that would assert the project is not in the list, or that nothing was written.
const ABSENCE = /not listed|not-listed|is not in the list|was not added|not added|nothing was written|not written|absent|failed to add/i;

test("R7: the registry result contract", async () => {
  const reg = await import(`${ROOT}/apps/composer/app/project-registry.ts`);
  const existing = [project("p-old"), { id: "p-future", name: "Later", source: { kind: "a-kind-this-build-does-not-know" }, extra: { nested: true } }, 7, null, "text"];
  const raw = JSON.stringify(existing);
  const run = (label: string, s: any, p: any) => {
    (globalThis as any).window = { localStorage: s };
    const before = s.map.get(KEY) ?? null;
    let r: any;
    try { r = reg.addProjectEntry(p); } catch (e) { r = { threw: String(e) }; }
    delete (globalThis as any).window;
    const after = s.map.get(KEY) ?? null;
    let existingKept: any = null;
    try { const now = JSON.parse(after ?? "null"); existingKept = Array.isArray(now) ? existing.every((e) => now.some((x: any) => JSON.stringify(x) === JSON.stringify(e))) : null; } catch { existingKept = "unparseable"; }
    show(label, { ok: r.ok === true, code: r.ok ? "ok" : r.code ?? r, calls: s.calls.join(","), entryInStorage: typeof p?.id === "string" ? present(s, p.id) : null, storedUnchanged: after === before, existingEntriesStillStored: existingKept, wordsSayAbsent: r.ok ? null : ABSENCE.test(`${r.code} ${r.reason}`), reason: r.reason });
  };
  console.log("\n== Written and confirmed");
  run("a success: matching read-back", storageWith(raw), project("p-new"));
  run("a success: empty store", storageWith(null), project("p-new"));
  console.log("\n== Nothing written (definite)");
  run("b duplicate id", storageWith(raw), project("p-old"));
  run("b invalid entry", storageWith(raw), project("p-x", { source: { kind: "repository" } }));
  run("b unreadable list (not JSON)", storageWith("{not json"), project("p-new"));
  run("b unreadable list (an object)", storageWith("{\"a\":1}"), project("p-new"));
  run("b the first read throws", storageWith(raw, { get: () => { throw new Error("read refused"); } }), project("p-new"));
  run("b the store refuses the write (quota)", storageWith(raw, { set: () => { const e: any = new Error("The quota has been exceeded."); e.name = "QuotaExceededError"; throw e; } }), project("p-new"));
  console.log("\n== Written, then the read-back throws or differs");
  run("c read-back throws (the entry is stored)", storageWith(raw, { get: (n, real) => { if (n >= 2) throw new Error("read-back refused"); return real(); } }), project("p-new"));
  run("c read-back differs: another writer added a project (ours is stored)", storageWith(raw, { set: (v, real, map) => { real(); map.set(KEY, JSON.stringify([project("p-other-tab"), ...JSON.parse(map.get(KEY)!)])); } }), project("p-new"));
  run("c read-back differs: the same list in other bytes (ours is stored)", storageWith(raw, { set: (v, real, map) => { real(); map.set(KEY, v + " "); } }), project("p-new"));
  run("c read-back differs: another writer overwrote from a stale copy (ours is gone)", storageWith(raw, { set: (v, real, map) => { real(); map.set(KEY, JSON.stringify([project("p-other-tab"), ...existing])); } }), project("p-new"));
  run("c read-back differs: the store accepted the write and kept nothing (ours is absent)", storageWith(raw, { set: () => {} }), project("p-new"));
  run("c read-back returns null: the list was removed after the write (ours is gone)", storageWith(raw, { set: (v, real, map) => { real(); map.delete(KEY); } }), project("p-new"));
  console.log("\n== The codes this build's type declares");
  const src = (await import("node:fs")).readFileSync(`${ROOT}/apps/composer/app/project-registry.ts`, "utf8");
  show("codes in the source", [...new Set([...src.matchAll(/code: "([a-z-]+)"/g)].map((m) => m[1]))].concat([...new Set([...src.matchAll(/"(unavailable|unreadable|invalid|duplicate|not-written|not-listed|commit-unconfirmed)"/g)].map((m) => m[1]))]).filter((x, i, a) => a.indexOf(x) === i).sort());
  show("removeItem / clear / a second setItem in the source", [/removeItem/.test(src), /\.clear\(/.test(src), (src.match(/\.setItem\(/g) ?? []).length]);
});
