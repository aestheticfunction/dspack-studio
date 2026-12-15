/**
 * A6.1 independent review, probe R3 (research only). G3: what addProjectEntry reports, and what is actually in
 * storage afterwards, for each failure, with attention to the cases where setItem succeeded and the read-back did not.
 */
import { test } from "vitest";
const ROOT = process.env.REPO!;
const KEY = "composer.projects.v1";
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
type Hooks = { get?: (k: string, n: number, real: () => string | null) => string | null; set?: (k: string, v: string, real: () => void) => void };
function storageWith(initial: string | null, hooks: Hooks = {}) {
  const map = new Map<string, string>();
  if (initial !== null) map.set(KEY, initial);
  let gets = 0;
  const s = { map, sets: 0,
    getItem(k: string) { const n = ++gets; const real = () => (map.has(k) ? map.get(k)! : null); return hooks.get ? hooks.get(k, n, real) : real(); },
    setItem(k: string, v: string) { const real = () => { s.sets++; map.set(k, String(v)); }; return hooks.set ? hooks.set(k, v, real) : real(); },
    removeItem(k: string) { map.delete(k); }, get length() { return map.size; }, key(i: number) { return [...map.keys()][i] ?? null; } };
  return s;
}
const project = (id: string, over: any = {}) => ({ id, name: "Restored", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1, ...over });
const listed = (s: any, id: string) => { try { const raw = s.map.get(KEY); return raw ? (JSON.parse(raw) as any[]).some((e) => e && e.id === id) : false; } catch { return "unparseable"; } };

test("R3: the registry write", async () => {
  const reg = await import(`${ROOT}/apps/composer/app/project-registry.ts`);
  const projects = await import(`${ROOT}/apps/composer/app/projects.ts`);
  const run = (label: string, s: any, p: any, extra: () => any = () => ({})) => {
    (globalThis as any).window = s === undefined ? undefined : { localStorage: s };
    if (s === undefined) delete (globalThis as any).window;
    const before = s?.map?.get(KEY) ?? null;
    let r: any;
    try { r = reg.addProjectEntry(p); } catch (e) { r = { threw: String(e) }; }
    show(label, { result: r.ok ? "ok" : (r.code ?? r), reason: r.reason, setItemCalls: s?.sets ?? null, storedUnchanged: (s?.map?.get(KEY) ?? null) === before, entryActuallyInStorage: s?.map && typeof p?.id === "string" ? listed(s, p.id) : null, ...extra() });
    delete (globalThis as any).window;
  };
  const existing = [project("p-old"), { id: "p-future", name: "Later", source: { kind: "a-kind-this-build-does-not-know" }, extra: { nested: true } }, 7, null, "text"];
  const raw = JSON.stringify(existing);

  { const s = storageWith(null); run("1 success, empty store", s, project("p-new"), () => ({ stored: s.map.get(KEY) })); }
  { const s = storageWith(raw); run("2 success, existing entries (one unknown kind, and non-objects)", s, project("p-new"), () => ({ existingKeptVerbatimAfterTheNewEntry: s.map.get(KEY) === JSON.stringify([project("p-new"), ...existing]) })); }
  { const s = storageWith(raw); run("3 duplicate id (a valid existing entry)", s, project("p-old")); }
  { const s = storageWith(raw); run("3b duplicate id (an entry this build does not understand)", s, project("p-future")); }
  for (const [label, bad] of [["no id", { name: "x", source: { kind: "reference" } }], ["unknown source kind", project("p-x", { source: { kind: "repository" } })], ["null", null], ["a string", "p"], ["no source", { id: "p", name: "n" }]] as const) {
    const s = storageWith(raw); run(`4 invalid new entry (${label})`, s, bad as any);
  }
  { const s = storageWith(raw, { set: () => { const e: any = new Error("The quota has been exceeded."); e.name = "QuotaExceededError"; throw e; } }); run("5 quota failure on setItem", s, project("p-new")); }
  run("6 unavailable: no window", undefined, project("p-new"));
  { (globalThis as any).window = { get localStorage() { throw new Error("SecurityError"); } }; let r: any; try { r = reg.addProjectEntry(project("p-new")); } catch (e) { r = { threw: String(e) }; } show("6b unavailable: localStorage access throws", r.ok ? "ok" : (r.code ?? r)); delete (globalThis as any).window; }
  { const s = storageWith(raw, { get: () => { throw new Error("read refused"); } }); run("6c the first read throws", s, project("p-new")); }
  for (const [label, bad] of [["not JSON", "{not json"], ["an object, not a list", "{\"a\":1}"], ["the empty string", ""], ["null literal", "null"], ["a number", "5"]] as const) {
    const s = storageWith(bad); run(`7 unreadable registry (${label})`, s, project("p-new"));
  }
  // Read-back failures AFTER a setItem that succeeded.
  { const s = storageWith(raw, { get: (_k, n, real) => { if (n >= 2) throw new Error("read-back refused"); return real(); } }); run("8 setItem succeeds; the read-back THROWS", s, project("p-new")); }
  { const s = storageWith(raw, { set: () => {} }); run("9a setItem is accepted and nothing is kept; the read-back differs", s, project("p-new")); }
  { const s = storageWith(raw, { set: (k, v, real) => { real(); const now = JSON.parse(s.map.get(k)!); s.map.set(k, JSON.stringify([project("p-other-tab"), ...now])); } }); run("9b setItem succeeds; another writer then ADDS a project before the read-back (ours is still listed)", s, project("p-new"), () => ({ listedByProjectsTs: (() => { (globalThis as any).window = { localStorage: s }; const l = projects.listProjects().map((p: any) => p.id); delete (globalThis as any).window; return l; })() })); }
  { const s = storageWith(raw, { set: (k, v, real) => { real(); s.map.set(k, JSON.stringify([project("p-other-tab"), ...existing])); } }); run("9c setItem succeeds; another writer then OVERWRITES the list from its own stale copy (ours is gone)", s, project("p-new")); }
  { const s = storageWith(raw, { set: (k, v, real) => { real(); s.map.set(k, v + " "); } }); run("9d setItem succeeds; the store returns the same list with different bytes (trailing space)", s, project("p-new")); }

  // Agreement with projects.ts: the key, and what each side accepts.
  { const s = storageWith(null); (globalThis as any).window = { localStorage: s };
    const made = projects.createProject({ name: "Made by projects.ts", source: { kind: "reference", referenceId: "astryx" } });
    show("10 key agreement: projects.ts wrote under", [...s.map.keys()]);
    show("10 an entry projects.ts lists is a duplicate to addProjectEntry", reg.addProjectEntry(made).code);
    for (const kind of ["reference", "agent", "imported", "repository", undefined]) {
      const p = project(`k-${kind}`, { source: kind === undefined ? undefined : { kind } });
      const r = reg.addProjectEntry(p);
      show(`10 source kind ${kind}: addProjectEntry / projects.ts lists it`, [r.ok ? "ok" : r.code, projects.listProjects().some((x: any) => x.id === p.id)]);
    }
    // What an ordinary projects.ts write then does to an entry it does not understand.
    s.map.set(KEY, JSON.stringify([...JSON.parse(s.map.get(KEY)!), { id: "p-future", name: "Later", source: { kind: "a-kind-this-build-does-not-know" } }]));
    reg.addProjectEntry(project("p-after"));
    show("10 after addProjectEntry, the unknown entry is still stored", listed(s, "p-future"));
    projects.createProject({ name: "Another", source: { kind: "reference", referenceId: "astryx" } });
    show("10 after a later createProject (projects.ts, unchanged), the unknown entry is still stored", listed(s, "p-future"));
    delete (globalThis as any).window; }
});
