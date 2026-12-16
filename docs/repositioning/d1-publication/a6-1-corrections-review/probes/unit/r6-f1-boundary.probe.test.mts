/**
 * A6.1 corrections review, probe R6 (research only). F-1's boundary: the versions record the Sample writes, with a
 * finalized definition this build cannot open ("K"), through every reachable combination of the full stored list and
 * the unopened subset: direct discard, approve then discard, several approvals, sessions, historical duplicates,
 * conflicting definitions under one id and version, a changed record behind a loaded tab, raw bytes in another key
 * order, then approvals, withdrawal and what a build that can open K reads. Real loader, governor, checks and writers;
 * in-memory stores. Runs against any checkout (REPO); compare the outputs of two checkouts.
 */
import { test, vi, beforeAll } from "vitest";
const ROOT = process.env.REPO!;
const WS = `${ROOT}/apps/composer/experimental/workspace`;
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const memory = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, String(v)), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null, clear: () => data.clear() } as any;
};
beforeAll(async () => {
  const { installedToolchain } = await import(`${ROOT}/apps/composer/lib/toolchain.mjs`);
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
const VERSIONS = "composer.experimental.workspace.versions";
const PROJECT = "a61c0000-0b5e-4b8a-9f2c-0000000000b1";
// A shadcn/ui definition: the Sample (Astryx) cannot open it; a shadcn/ui project can.
const shadcnDef = (over: any) => ({ name: "Elsewhere", summary: "Kept.", parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Elsewhere" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }], ...over });
const sha = async (s: string) => { const { createHash } = await import("node:crypto"); return createHash("sha256").update(s).digest("hex").slice(0, 12); };

test("R6: F-1's boundary", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord, readRecord } = await import(`${WS}/storage.ts`);
  const A = await import(`${WS}/authoring.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const wd = await import(`${WS}/withdrawal.ts`);

  const record = (base: any) => JSON.parse(base.data.get(VERSIONS)!).data as { approved: any[]; retired: string[] };
  const tally = async (base: any) => {
    const out: Record<string, { n: number; forms: string[] }> = {};
    for (const c of record(base).approved) { const k = `${c.id}@${c.version}`; const h = await sha(JSON.stringify(c)); (out[k] ??= { n: 0, forms: [] }).n++; if (!out[k].forms.includes(h)) out[k].forms.push(h); }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `×${v.n}${v.forms.length > 1 ? ` (${v.forms.length} differing)` : ""}`]));
  };
  const liveDrafts = (l: any) => l.library.entries.flatMap((e: any) => e.versions).filter((v: any) => v.status === "draft" && l.packaged.some((c: any) => c.id === v.id && c.version === v.version) && !l.stored.retired.includes(`${v.id}@${v.version}`));
  const session = async (base: any) => { const loaded = await rt.loadLibrary(base, { world: "sample" }); return { loaded, governor: await rt.governorFor("none", undefined, "0.9.1", loaded.binding), authority: auth.memoryAuthority(auth.sharedMemory()) }; };
  const approveNext = async (s: any, base: any) => {
    const v = liveDrafts(s.loaded)[0];
    const check = await rt.checkVersion(s.governor, v, base);
    const r: any = await A.approveVersion(s.loaded, s.governor, v.id, v.version, check, base, s.authority);
    if (r.ok) s.loaded = r.loaded;
    return { what: `${v.id}@${v.version}`, ok: r.ok, reason: r.reason };
  };
  const discardNext = async (s: any, base: any) => {
    const v = liveDrafts(s.loaded)[0];
    if (!v) return { what: null, ok: false, reason: "no packaged draft left" };
    const r: any = await A.discardDraftVersion(s.loaded, v.id, v.version, base);
    if (r.ok) s.loaded = r.loaded;
    return { what: `${v.id}@${v.version}`, ok: r.ok, reason: r.reason };
  };
  const K = shadcnDef({ id: "elsewhere", version: 1, status: "approved" });
  const seed = (approved: any[]) => { const base = memory(); const w = writeRecord("versions", { approved, retired: [] }, base); if (!w.ok) throw new Error(w.reason); return base; };
  const kBytes = (base: any, id = "elsewhere") => record(base).approved.filter((c) => c.id === id).map((c) => JSON.stringify(c));

  console.log("\n== 1. K only. A packaged draft discarded straight after load");
  {
    const base = seed([K]); const before = kBytes(base);
    const s = await session(base);
    show("unopened at load / in-memory approved", [rt.unopenedOf(s.loaded).approved.length, s.loaded.stored.approved.length]);
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), retired: record(base).retired, read: readRecord("versions", base).status, kUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before) });
  }

  console.log("\n== 2. K only. Approve, then discard; then a second approval and a second discard in the SAME session");
  {
    const base = seed([K]); const before = kBytes(base);
    const s = await session(base);
    show("approve", await approveNext(s, base));
    const newly = record(base).approved.find((c) => c.id !== "elsewhere"); const newlyBytes = JSON.stringify(newly);
    show("after the approval: record / in-memory approved (kept version included?)", [await tally(base), s.loaded.stored.approved.map((c: any) => `${c.id}@${c.version}`)]);
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), retired: record(base).retired, read: readRecord("versions", base).status, kUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before), newlyApprovedUnchanged: JSON.stringify(record(base).approved.find((c) => c.id === newly.id)) === newlyBytes });
    // A new draft of an approved version, approved, and the last packaged draft discarded.
    const d: any = await A.createDraft(s.loaded, "hotel-results", base);
    if (d.ok) { s.loaded = d.loaded; const dv = s.loaded.library.get("hotel-results", d.version); const check = await rt.checkVersion(s.governor, dv, base); const r: any = await A.approveVersion(s.loaded, s.governor, "hotel-results", d.version, check, base, s.authority); if (r.ok) s.loaded = r.loaded; show("second approval (a new draft of Hotel results)", { ok: r.ok, reason: r.reason, version: d.version }); }
    show("second discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), retired: record(base).retired, read: readRecord("versions", base).status, kUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before) });
    const again = await rt.loadLibrary(base, { world: "sample" });
    show("a fresh load: issues naming K / library shows the approved versions", [again.issues.filter((i: string) => i.includes("elsewhere")).length, ["conversion-review", "hotel-results"].map((id) => again.library.entry(id)?.versions.map((v: any) => `${v.version}:${v.status}`))]);
    show("a fresh load: origin of the newly approved / packaged drafts still offered", [again.origin.get("conversion-review@1"), liveDrafts(again).map((v: any) => `${v.id}@${v.version}`)]);
    { const r: any = await s.authority.read(); const rec = r.record ?? r; show("authority: approvals recorded this session", (rec.approvals ?? []).map((a: any) => `${a.composition}@${a.version} for ${a.messageVersion}`)); }
  }

  console.log("\n== 3. K only. Discard, then approve, then discard (the other order)");
  {
    const base = seed([K]);
    const s = await session(base);
    show("discard", await discardNext(s, base));
    show("approve", await approveNext(s, base));
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), retired: record(base).retired, read: readRecord("versions", base).status });
  }

  console.log("\n== 4. K twice already stored (a record the uncorrected candidate wrote)");
  {
    const base = seed([K, structuredClone(K)]);
    let s = await session(base);
    show("load: unopened / issues naming K", [rt.unopenedOf(s.loaded).approved.length, s.loaded.issues.filter((i: string) => i.includes("elsewhere")).length]);
    show("discard straight after load", await discardNext(s, base));
    show("record", await tally(base));
    s = await session(base);
    show("approve", await approveNext(s, base));
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), read: readRecord("versions", base).status });
  }

  console.log("\n== 5. Two DIFFERING definitions under one id and version: K (kept) and O (opened)");
  {
    const first = await rt.loadLibrary(memory(), { world: "sample" });
    const O = { ...structuredClone(first.library.get("hotel-results", 4)), id: "elsewhere", version: 1, status: "approved" };
    const base = seed([K, O]); const before = kBytes(base);
    const s = await session(base);
    show("load: unopened / opened under the key / issues", [rt.unopenedOf(s.loaded).approved.filter((c: any) => c.id === "elsewhere").length, s.loaded.stored.approved.filter((c: any) => c.id === "elsewhere").length, s.loaded.issues.filter((i: string) => i.includes("elsewhere")).map((i: string) => i.slice(0, 90))]);
    show("discard straight after load", await discardNext(s, base));
    show("record", { ...(await tally(base)), bothUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before) });
    show("approve", await approveNext(s, base));
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), bothUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before), read: readRecord("versions", base).status });
  }

  console.log("\n== 6. Two DIFFERING kept definitions under one id and version: K and K2 (neither opens)");
  {
    const K2 = shadcnDef({ id: "elsewhere", version: 1, status: "approved", summary: "Another." });
    const base = seed([K, K2]); const before = kBytes(base);
    const s = await session(base);
    show("approve", await approveNext(s, base));
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), bothUnchanged: JSON.stringify(kBytes(base)) === JSON.stringify(before) });
  }

  console.log("\n== 7. The record changes behind a loaded tab (multi-tab, retained): K replaced by K2, or removed, after load");
  for (const change of ["replaced", "removed", "a second copy added"] as const) {
    const K2 = shadcnDef({ id: "elsewhere", version: 1, status: "approved", summary: "Another." });
    const base = seed([K]);
    const s = await session(base);
    writeRecord("versions", { approved: change === "replaced" ? [K2] : change === "removed" ? [] : [K, structuredClone(K)], retired: [] }, base);
    show(`${change}: approve`, await approveNext(s, base));
    show(`${change}: discard`, await discardNext(s, base));
    show(`${change}: record`, await tally(base));
  }

  console.log("\n== 8. K stored by hand in another key order and without its optional fields (not this build's serialization)");
  {
    const base = memory();
    const scrambled = { scenarios: [{ expect: "ok", data: {}, id: "example" }], states: [{ template: { children: [{ children: [{ text: "Elsewhere", component: "card-title" }], component: "card-header" }], component: "card" }, guard: { always: true }, purpose: "preference-settings", id: "start" }], actions: [], inputs: [], data: [], parameters: [], summary: "Kept.", name: "Elsewhere", status: "approved", version: 1, id: "elsewhere" };
    base.setItem(VERSIONS, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: JSON.parse(seed([K]).data.get(VERSIONS)!).version, data: { approved: [scrambled], retired: [] } }));
    const raw = JSON.stringify(scrambled);
    show("read", readRecord("versions", base).status);
    const s = await session(base);
    show("unopened at load: same JSON as the raw bytes / as this build's own serialization of K", [JSON.stringify(rt.unopenedOf(s.loaded).approved[0]) === raw, JSON.stringify(rt.unopenedOf(s.loaded).approved[0]) === JSON.stringify(readRecord("versions", seed([K])).value.approved[0])]);
    show("approve", await approveNext(s, base));
    show("record after the approval: K's stored JSON is the raw bytes", kBytes(base)[0] === raw);
    show("discard", await discardNext(s, base));
    show("record", await tally(base));
    // The same session again: the snapshot K is the parse of the raw bytes; the record now holds this build's own write of it.
    const d: any = await A.createDraft(s.loaded, "hotel-results", base);
    if (d.ok) { s.loaded = d.loaded; const check = await rt.checkVersion(s.governor, s.loaded.library.get("hotel-results", d.version), base); const r: any = await A.approveVersion(s.loaded, s.governor, "hotel-results", d.version, check, base, s.authority); if (r.ok) s.loaded = r.loaded; show("second approval", { ok: r.ok, reason: r.reason }); }
    show("second discard", await discardNext(s, base));
    show("record", await tally(base));
  }

  console.log("\n== 9. Is the record parser's output stable under its own round trip? (what the JSON comparison relies on)");
  {
    const first = await rt.loadLibrary(memory(), { world: "sample" });
    const reversed = (x: any): any => Array.isArray(x) ? x.map(reversed) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).reverse().map(([k, v]) => [k, reversed(v)])) : x;
    const all = [K, ...first.packaged.map((c: any) => ({ ...structuredClone(c), status: "approved" }))];
    // Each definition as this build holds it, and with every object's keys in the reverse order.
    const defs = [...all, ...all.map(reversed)];
    let unstable = 0;
    for (const c of defs) {
      const once = readRecord("versions", seed([c])).value.approved[0];
      const twice = readRecord("versions", seed([once])).value.approved[0];
      const thrice = readRecord("versions", seed([structuredClone(twice)])).value.approved[0];
      if (JSON.stringify(once) !== JSON.stringify(twice) || JSON.stringify(twice) !== JSON.stringify(thrice)) { unstable++; show("UNSTABLE", `${c.id}@${c.version}`); }
    }
    show("definitions tried (half with every key order reversed) / unstable under parse(write(parse(x)))", [defs.length, unstable]);
    const sameContent = all.filter((c, i) => JSON.stringify(readRecord("versions", seed([c])).value.approved[0]) === JSON.stringify(readRecord("versions", seed([defs[all.length + i]])).value.approved[0])).length;
    show("definitions whose parse is the same JSON whatever the stored key order", `${sameContent} of ${all.length}`);
  }

  console.log("\n== 10. What a build that can open K reads: the Sample's record after approve and discard, read by a shadcn/ui project");
  {
    const base = seed([K]);
    const s = await session(base);
    await approveNext(s, base); await discardNext(s, base);
    const list = record(base).approved;
    const store = memory();
    const ctx = { kind: "project", id: PROJECT, name: "R6", referenceId: "shadcn" } as const;
    const scoped = scopedStore(store, ctx);
    const w = writeRecord("versions", { approved: list, retired: [] }, scoped);
    const loaded = await rt.loadLibrary(scoped, { world: "sample", binding: rt.bindingFor(ctx) });
    const entry = loaded.library.entry("elsewhere");
    show("written / K in the list", [w.ok ? "ok" : w.reason, list.filter((c) => c.id === "elsewhere").length]);
    show("issues naming K", loaded.issues.filter((i: string) => i.includes("elsewhere")));
    show("library entry for K", entry ? entry.versions.map((v: any) => `${v.id}@${v.version}:${v.status}`) : null);
  }

  console.log("\n== 12. K beside a device version this build opens (F, another id): a packaged draft discarded straight after load, then approve and discard");
  {
    const first = await rt.loadLibrary(memory(), { world: "sample" });
    const F = { ...structuredClone(first.library.get("hotel-results", 4)), id: "opened-here", version: 1, status: "approved" };
    const base = seed([K, F]); const before = [kBytes(base), kBytes(base, "opened-here")];
    const s = await session(base);
    show("load: unopened / in-memory approved", [rt.unopenedOf(s.loaded).approved.map((c: any) => c.id), s.loaded.stored.approved.map((c: any) => c.id)]);
    show("discard straight after load", await discardNext(s, base));
    show("record", { ...(await tally(base)), bothUnchanged: JSON.stringify([kBytes(base), kBytes(base, "opened-here")]) === JSON.stringify(before) });
    show("approve", await approveNext(s, base));
    show("discard", await discardNext(s, base));
    show("record", { ...(await tally(base)), bothUnchanged: JSON.stringify([kBytes(base), kBytes(base, "opened-here")]) === JSON.stringify(before) });
  }

  console.log("\n== 11. Approval, withdrawal and restoration of the version approved in the sequence (unchanged behavior)");
  {
    const base = seed([K]);
    const s = await session(base);
    const ap = await approveNext(s, base); await discardNext(s, base);
    const [id, v] = ap.what.split("@"); const def = s.loaded.library.get(id, Number(v));
    const check = await rt.checkVersion(s.governor, def, base);
    const host = await rt.hostFor(s.governor, check);
    const read = async () => { const r: any = await s.authority.read(); const rec = r.record ?? r; return { approvals: (rec.approvals ?? []).map((a: any) => `${a.composition}@${a.version}/${a.messageVersion}`), withdrawn: (rec.withdrawn ?? []).map((w: any) => `${w.composition}@${w.version}`), generation: rec.generation }; };
    show("after the approval", await read());
    const w: any = await wd.withdrawApproval({ definition: def, host, authority: s.authority, origin: rt.originOf ? rt.originOf(s.loaded, ap.what) : "device" });
    show("withdraw", { ok: w.ok, reason: w.reason }); show("authority", await read());
    const r: any = await wd.restoreApproval({ governor: s.governor, definition: def, host, authority: s.authority, origin: rt.originOf ? rt.originOf(s.loaded, ap.what) : "device" });
    show("restore", { ok: r.ok, reason: r.reason }); show("authority", await read());
    show("versions record untouched by withdrawal and restoration", await tally(base));
  }
});
