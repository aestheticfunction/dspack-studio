/**
 * A6.1 independent review, probe R2 (research only). G2: a structurally valid stored definition that this context's
 * packaged design system refuses, through CHAINED ordinary authoring in one session (each operation continues from the
 * library the previous one returned), stale-snapshot cases, the superseded-draft case, numbering, and the Sample's
 * versions write. Real loader, governor, checks and writers; in-memory stores. Runs against any checkout (REPO).
 */
import { test, vi, beforeAll } from "vitest";
const ROOT = process.env.REPO!;
const WS = `${ROOT}/apps/composer/experimental/workspace`;
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const memory = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, String(v)), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null };
};
beforeAll(async () => {
  const { installedToolchain } = await import(`${ROOT}/apps/composer/lib/toolchain.mjs`);
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
type System = "shadcn" | "astryx";
const ID: Record<System, string> = { shadcn: "a61r0000-0b5e-4b8a-9f2c-0000000000a1", astryx: "a61r0000-0b5e-4b8a-9f2c-0000000000a2" };
const OTHER_PROJECT = "a61r0000-0b5e-4b8a-9f2c-0000000000ff";
const other = (s: System): System => (s === "shadcn" ? "astryx" : "shadcn");
const TEMPLATE: Record<System, any> = {
  shadcn: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] },
  astryx: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "Newsletter" }] },
};
const PURPOSE: Record<System, string> = { shadcn: "preference-settings", astryx: "structured-editing" };
const def = (system: System, over: any) => ({ name: over.id.replace(/-/g, " ").replace(/^./, (c: string) => c.toUpperCase()), summary: "A synthetic composition.", parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: PURPOSE[system], guard: { always: true }, template: structuredClone(TEMPLATE[system]) }], scenarios: [{ id: "example", data: {}, expect: "ok" }], ...over });
const sha = async (s: string) => { const { createHash } = await import("node:crypto"); return createHash("sha256").update(s).digest("hex").slice(0, 16); };

test("R2: G2 through chained authoring, stale snapshots and edge cases", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord, readRecord } = await import(`${WS}/storage.ts`);
  const A = await import(`${WS}/authoring.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const nc = await import(`${WS}/new-composition.ts`);
  const cv = await import(`${WS}/conversion.ts`);
  show("checkout keeps stored.unopened", typeof rt.draftsToStore);

  const keyOf = (system: System, kind: string) => `composer.experimental.workspace.project.${ID[system]}.${kind}`;
  const list = (base: any, system: System, kind: "drafts" | "versions"): any[] => { const raw = base.data.get(keyOf(system, kind)); if (!raw) return []; const d = JSON.parse(raw).data; return kind === "drafts" ? d.drafts : d.approved; };
  const bytesOf = (base: any, system: System, kind: "drafts" | "versions", id: string, v: number) => { const c = list(base, system, kind).find((x) => x.id === id && x.version === v); return c ? JSON.stringify(c) : null; };
  const dupes = (xs: any[]) => { const seen = new Map<string, number>(); for (const c of xs) seen.set(`${c.id}@${c.version}`, (seen.get(`${c.id}@${c.version}`) ?? 0) + 1); return [...seen].filter(([, n]) => n > 1).map(([k, n]) => `${k}×${n}`); };
  const approveHere = async (loaded: any, store: any, binding: any, id: string, version: number) => {
    const governor = await rt.governorFor("none", undefined, "0.9.1", binding);
    const check = await rt.checkVersion(governor, loaded.library.get(id, version), store);
    return A.approveVersion(loaded, governor, id, version, check, store, auth.memoryAuthority(auth.sharedMemory()));
  };

  for (const system of ["shadcn", "astryx"] as const) {
    console.log(`\n== A. ${system} project: one session, every ordinary write in turn`);
    const base = memory();
    const ctx = { kind: "project", id: ID[system], name: "R2", referenceId: system } as const;
    const store = scopedStore(base, ctx);
    const binding = rt.bindingFor(ctx);
    // Unrelated records in the same browser store: another project's, and the Sample's (unscoped keys).
    const otherStore = scopedStore(base, { kind: "project", id: OTHER_PROJECT, name: "Other", referenceId: system });
    writeRecord("drafts", { drafts: [def(system, { id: "theirs", version: 1, status: "draft" })] }, otherStore);
    writeRecord("versions", { approved: [def(system, { id: "theirs-final", version: 1, status: "approved" })], retired: [] }, otherStore);
    writeRecord("drafts", { drafts: [def("astryx", { id: "sample-own", version: 1, status: "draft" })] }, base);
    writeRecord("versions", { approved: [def("astryx", { id: "sample-final", version: 1, status: "approved" })], retired: [] }, base);
    const unrelated = () => JSON.stringify([...base.data].filter(([k]) => !k.includes(ID[system])));
    const unrelatedBefore = unrelated();

    writeRecord("drafts", { drafts: [def(other(system), { id: "from-elsewhere", version: 1, status: "draft", summary: "Made where the rules differ." }), def(system, { id: "fits-draft", version: 1, status: "draft" }), def(system, { id: "to-discard", version: 1, status: "draft" })] }, store);
    writeRecord("versions", { approved: [def(system, { id: "fits-final", version: 1, status: "approved" }), def(other(system), { id: "final-from-elsewhere", version: 1, status: "approved" })], retired: [] }, store);
    let loaded = await rt.loadLibrary(store, { world: "sample", binding });
    show("load issues", loaded.issues);
    show("library", loaded.library.entries.map((e: any) => e.id));
    const d0 = bytesOf(base, system, "drafts", "from-elsewhere", 1), v0 = bytesOf(base, system, "versions", "final-from-elsewhere", 1);
    show("stored before: hidden draft present / hidden final present", [d0 !== null, v0 !== null]);
    const after = (op: string, r: any) => {
      if (r.ok) loaded = r.loaded;
      show(op, { ok: r.ok, ...(r.ok ? {} : { reason: r.reason }), ...(r.warning ? { warning: r.warning } : {}), hiddenDraftSameBytes: bytesOf(base, system, "drafts", "from-elsewhere", 1) === d0, hiddenFinalSameBytes: bytesOf(base, system, "versions", "final-from-elsewhere", 1) === v0, storedDrafts: list(base, system, "drafts").map((c) => `${c.id}@${c.version}`), storedVersions: list(base, system, "versions").map((c) => `${c.id}@${c.version}`), duplicates: [...dupes(list(base, system, "drafts")), ...dupes(list(base, system, "versions"))], read: [readRecord("drafts", store).status, readRecord("versions", store).status], inMemoryApproved: loaded.stored.approved.map((c: any) => `${c.id}@${c.version}`) });
    };
    const taken = () => (rt.takenIds ? [...rt.takenIds(loaded)] : loaded.library.entries.map((e: any) => e.id));
    after("1 createComposition", await nc.createComposition(loaded, nc.blankComposition(binding, { name: "Brand new", purpose: PURPOSE[system] }, taken()), store));
    after("2 createDraft(fits-final)", await A.createDraft(loaded, "fits-final", store));
    after("3 editDraft(fits-final@2)", await A.editDraft(loaded, "fits-final", 2, (d: any) => void (d.summary = "Edited in the chain."), store));
    const block = (await rt.promotableBlocks(binding))[0];
    after("4 promoteBlockDraft", await A.promoteBlockDraft(loaded, block, binding.label, store));
    const made = nc.blankComposition(binding, { name: "From a screen", purpose: PURPOSE[system] }, taken());
    after("5 storeConversion", await cv.storeConversion(loaded, made, await cv.conversionRecord(made, { id: "ex.kept", name: "Kept", surface: { root: TEMPLATE[system] }, source: undefined }, ID[system], new Date("2026-12-15T00:00:00.000Z")), store));
    after("6 approveVersion(fits-draft@1)", await approveHere(loaded, store, binding, "fits-draft", 1));
    after("7 discardDraftVersion(to-discard@1)", await A.discardDraftVersion(loaded, "to-discard", 1, store));
    after("8 createDraft(fits-draft) after its approval", await A.createDraft(loaded, "fits-draft", store));
    after("9 approveVersion(fits-final@2)", await approveHere(loaded, store, binding, "fits-final", 2));
    after("10 editDraft(fits-draft@2)", await A.editDraft(loaded, "fits-draft", 2, (d: any) => void (d.summary = "Edited again."), store));
    show("unrelated project's and the Sample's records unchanged, byte for byte", unrelated() === unrelatedBefore);
    const again = await rt.loadLibrary(store, { world: "sample", binding });
    show("a fresh load afterwards: issues", again.issues);
    show("a fresh load afterwards: library", again.library.entries.map((e: any) => `${e.id}[${e.versions.map((v: any) => `${v.version}${v.status === "draft" ? "d" : "f"}`).join(",")}]`));
    show("envelopes (schema, version) of the two records", (["drafts", "versions"] as const).map((k) => { const e = JSON.parse(base.data.get(keyOf(system, k))); return [e.schema, e.version, Object.keys(e).join("+"), Object.keys(e.data).join("+")]; }));

    console.log(`== B. ${system} project: stale snapshot (storage changes after this tab loaded, before its next ordinary write)`);
    const fresh = async (drafts: any[], approved: any[] = []) => { const b = memory(); const s = scopedStore(b, ctx); writeRecord("drafts", { drafts }, s); if (approved.length) writeRecord("versions", { approved, retired: [] }, s); return { b, s, loaded: await rt.loadLibrary(s, { world: "sample", binding }) }; };
    const X = def(other(system), { id: "hidden-x", version: 1, status: "draft" });
    const X2 = def(other(system), { id: "hidden-x2", version: 1, status: "draft" });
    const D1 = def(system, { id: "mine", version: 1, status: "draft" });
    const D2 = def(system, { id: "theirs-later", version: 1, status: "draft" });
    {
      const t = await fresh([X, D1]);
      writeRecord("drafts", { drafts: [X, D1, X2, D2] }, t.s); // another tab, an older build or a later restore adds two drafts
      const r = await A.editDraft(t.loaded, "mine", 1, (d: any) => void (d.summary = "Edited by the stale tab."), t.s);
      show("B1 added after load: a hidden draft X2 and an openable draft D2; then this tab edits its own draft", { ok: r.ok, stored: list(t.b, system, "drafts").map((c) => c.id), X_kept: !!bytesOf(t.b, system, "drafts", "hidden-x", 1), X2_kept: !!bytesOf(t.b, system, "drafts", "hidden-x2", 1), D2_kept: !!bytesOf(t.b, system, "drafts", "theirs-later", 1) });
    }
    {
      const t = await fresh([X, D1]);
      writeRecord("drafts", { drafts: [D1] }, t.s); // X left storage elsewhere (a build that opens it discarded or finalized it)
      const r = await A.editDraft(t.loaded, "mine", 1, (d: any) => void (d.summary = "Edited by the stale tab."), t.s);
      show("B2 removed after load: hidden draft X; then this tab edits its own draft", { ok: r.ok, stored: list(t.b, system, "drafts").map((c) => c.id), X_written_back: !!bytesOf(t.b, system, "drafts", "hidden-x", 1) });
    }
    {
      const t = await fresh([X, D1]);
      const Xp = { ...X, summary: "Changed elsewhere after this tab loaded." };
      writeRecord("drafts", { drafts: [Xp, D1] }, t.s);
      const newer = bytesOf(t.b, system, "drafts", "hidden-x", 1);
      const r = await A.editDraft(t.loaded, "mine", 1, (d: any) => void (d.summary = "Edited by the stale tab."), t.s);
      show("B3 changed after load: hidden draft X; then this tab edits its own draft", { ok: r.ok, X_in_storage: !!bytesOf(t.b, system, "drafts", "hidden-x", 1), X_is_the_newer_content: bytesOf(t.b, system, "drafts", "hidden-x", 1) === newer });
    }
    {
      const V = def(other(system), { id: "hidden-final-later", version: 1, status: "approved" });
      const t = await fresh([D1], [def(system, { id: "base", version: 1, status: "approved" })]);
      writeRecord("versions", { approved: [def(system, { id: "base", version: 1, status: "approved" }), V] }, t.s) ;
      writeRecord("versions", { approved: [def(system, { id: "base", version: 1, status: "approved" }), V], retired: [] }, t.s);
      const r = await approveHere(t.loaded, t.s, binding, "mine", 1);
      show("B4 added after load: a hidden FINALIZED version; then this tab approves its own draft (approveVersion re-reads)", { ok: r.ok, storedVersions: list(t.b, system, "versions").map((c) => `${c.id}@${c.version}`) });
    }

    console.log(`== C. ${system} project: a stored draft with the id and version of a finalized version`);
    for (const [label, draftSummary] of [["same content as the finalized version (an approval's unfinished cleanup)", "A synthetic composition."], ["DIFFERENT content from the finalized version", "A distinct authored draft."]] as const) {
      const t = await fresh([def(system, { id: "c", version: 2, status: "draft", summary: draftSummary }), D1], [def(system, { id: "c", version: 1, status: "approved" }), def(system, { id: "c", version: 2, status: "approved" })]);
      const inLib = t.loaded.library.get("c", 2);
      const r = await A.editDraft(t.loaded, "mine", 1, (d: any) => void (d.summary = "x"), t.s);
      show(`C ${label}`, { libraryShows: inLib?.status, reported: t.loaded.issues.filter((i: string) => i.includes("c@2")), afterAnOrdinaryWrite_draftStillStored: !!bytesOf(t.b, system, "drafts", "c", 2), ok: r.ok });
    }
    {
      const t = await fresh([def(other(system), { id: "c", version: 2, status: "draft", summary: "An unopenable draft at a finalized key." }), D1], [def(system, { id: "c", version: 1, status: "approved" }), def(system, { id: "c", version: 2, status: "approved" })]);
      const r = await A.editDraft(t.loaded, "mine", 1, (d: any) => void (d.summary = "x"), t.s);
      show("C an UNOPENABLE draft at a finalized version's key", { reported: t.loaded.issues.filter((i: string) => i.includes("c@2")), afterAnOrdinaryWrite_draftStillStored: !!bytesOf(t.b, system, "drafts", "c", 2), ok: r.ok });
    }

    console.log(`== D. ${system} project: numbering and the one-draft rule against hidden definitions`);
    {
      const t = await fresh([def(other(system), { id: "s", version: 3, status: "draft" })], [def(system, { id: "s", version: 1, status: "approved" }), def(other(system), { id: "s", version: 2, status: "approved" })]);
      const raw = t.b.data.get(keyOf(system, "drafts"));
      const r = await A.createDraft(t.loaded, "s", t.s);
      show("D1 v1 opens, v2 finalized hidden, draft v3 hidden; createDraft", { ok: r.ok, reason: (r as any).reason, version: (r as any).version, draftsRecordUnchanged: t.b.data.get(keyOf(system, "drafts")) === raw, storedDrafts: list(t.b, system, "drafts").map((c) => `${c.id}@${c.version}`) });
    }
    {
      const t = await fresh([], [def(system, { id: "s", version: 1, status: "approved" }), def(other(system), { id: "s", version: 5, status: "approved" })]);
      let r: any = await A.createDraft(t.loaded, "s", t.s, 1);
      show("D2 v1 opens, v5 finalized hidden; createDraft from v1", { ok: r.ok, version: r.version, reason: r.reason });
      if (r.ok) {
        const e = await A.editDraft(r.loaded, "s", r.version, (d: any) => void (d.summary = "Edited v6."), t.s);
        show("D2 then editDraft", { ok: e.ok, reason: (e as any).reason });
        const ap: any = e.ok ? await approveHere(e.loaded, t.s, binding, "s", r.version) : e;
        show("D2 then approve", { ok: ap.ok, reason: ap.reason, storedVersions: list(t.b, system, "versions").map((c) => `${c.id}@${c.version}`), duplicates: dupes(list(t.b, system, "versions")) });
        if (ap.ok) { const n: any = await A.createDraft(ap.loaded, "s", t.s); show("D2 then createDraft again", { ok: n.ok, version: n.version, reason: n.reason }); }
      }
    }
    {
      // A pre-existing collision an older build could leave: it ignored the hidden v2 and numbered its own draft 2.
      const t = await fresh([def(system, { id: "s", version: 2, status: "draft", summary: "Numbered by a build that did not see the hidden v2." })], [def(system, { id: "s", version: 1, status: "approved" }), def(other(system), { id: "s", version: 2, status: "approved" })]);
      const versionsRaw = t.b.data.get(keyOf(system, "versions"));
      const ap: any = await approveHere(t.loaded, t.s, binding, "s", 2);
      show("D3 an openable draft v2 beside a hidden finalized v2 (an older build's numbering); approve the draft", { ok: ap.ok, reason: ap.reason, versionsRecordUnchanged: t.b.data.get(keyOf(system, "versions")) === versionsRaw });
    }
    {
      const full = { ...memory() } as any; const b = memory();
      const quota = { ...b, data: b.data, getItem: b.getItem, removeItem: b.removeItem, key: b.key, get length() { return b.data.size; }, setItem: (k: string, v: string) => { if ((quota as any).full) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; } b.setItem(k, v); } } as any;
      const s = scopedStore(quota, ctx);
      writeRecord("drafts", { drafts: [X, D1] }, s);
      const l = await rt.loadLibrary(s, { world: "sample", binding });
      const raw = b.data.get(keyOf(system, "drafts"));
      quota.full = true;
      const r: any = await A.editDraft(l, "mine", 1, (d: any) => void (d.summary = "No room."), s);
      show("D4 an ordinary write refused by a full store", { ok: r.ok, warning: r.warning, draftsRecordUnchanged: b.data.get(keyOf(system, "drafts")) === raw });
      void full;
    }
  }

  console.log("\n== E. The Sample: an unopenable finalized version, an approval, then a packaged draft discarded (the versions write)");
  {
    const base = memory();
    const hidden = def("shadcn", { id: "elsewhere", version: 1, status: "approved" });
    writeRecord("versions", { approved: [hidden], retired: [] }, base);
    const before = JSON.stringify(JSON.parse(base.data.get("composer.experimental.workspace.versions")!).data.approved[0]);
    let loaded = await rt.loadLibrary(base, { world: "sample" });
    show("load issues about it", loaded.issues.filter((i: string) => i.includes("elsewhere")));
    const versions = () => JSON.parse(base.data.get("composer.experimental.workspace.versions")!).data;
    const packagedDrafts = loaded.library.entries.flatMap((e: any) => e.versions).filter((v: any) => v.status === "draft" && loaded.origin.get(`${v.id}@${v.version}`) === "packaged");
    show("packaged drafts in the Sample world", packagedDrafts.map((v: any) => `${v.id}@${v.version}`));
    // A person approves one packaged draft (it becomes this device's version), then discards another packaged draft.
    const governor = await rt.governorFor("none", undefined, "0.9.1", loaded.binding);
    let approvedOne = false;
    for (const v of packagedDrafts) {
      const check = await rt.checkVersion(governor, v, base);
      if (!check.approval) continue;
      const r: any = await A.approveVersion(loaded, governor, v.id, v.version, check, base, auth.memoryAuthority(auth.sharedMemory()));
      show(`approve packaged draft ${v.id}@${v.version}`, { ok: r.ok, reason: r.reason });
      if (r.ok) { loaded = r.loaded; approvedOne = true; break; }
    }
    show("after the approval: stored versions / in-memory stored.approved", [versions().approved.map((c: any) => `${c.id}@${c.version}`), loaded.stored.approved.map((c: any) => `${c.id}@${c.version}`)]);
    const still = loaded.library.entries.flatMap((e: any) => e.versions).find((v: any) => v.status === "draft" && loaded.packaged.some((c: any) => c.id === v.id && c.version === v.version) && !loaded.stored.retired.includes(`${v.id}@${v.version}`));
    if (approvedOne && still) {
      const r: any = await A.discardDraftVersion(loaded, still.id, still.version, base);
      show(`discard packaged draft ${still.id}@${still.version}`, { ok: r.ok, reason: r.reason, warning: r.warning });
      const v = versions();
      show("versions record afterwards", { approved: v.approved.map((c: any) => `${c.id}@${c.version}`), retired: v.retired, duplicates: dupes(v.approved), hiddenSameBytes: JSON.stringify(v.approved.find((c: any) => c.id === "elsewhere")) === before, readStatus: readRecord("versions", base).status });
      const again = await rt.loadLibrary(base, { world: "sample" });
      show("a fresh load afterwards: versions status / issues about it", [again.stored.status.versions, again.issues.filter((i: string) => i.includes("elsewhere"))]);
    } else show("sequence not reachable", { approvedOne, still: !!still });
    // Without the approval first: discard a packaged draft straight after load.
    const base2 = memory();
    writeRecord("versions", { approved: [hidden], retired: [] }, base2);
    const l2 = await rt.loadLibrary(base2, { world: "sample" });
    const pd = l2.library.entries.flatMap((e: any) => e.versions).find((v: any) => v.status === "draft" && l2.origin.get(`${v.id}@${v.version}`) === "packaged");
    const r2: any = await A.discardDraftVersion(l2, pd.id, pd.version, base2);
    const v2 = JSON.parse(base2.data.get("composer.experimental.workspace.versions")!).data;
    show("discard a packaged draft straight after load", { ok: r2.ok, approved: v2.approved.map((c: any) => `${c.id}@${c.version}`), retired: v2.retired, hiddenKept: v2.approved.some((c: any) => c.id === "elsewhere") });
  }

  console.log("\n== F. Format: the same ordinary chain with nothing unopenable, the records' digest (compare across checkouts)");
  for (const system of ["shadcn", "astryx"] as const) {
    const base = memory();
    const ctx = { kind: "project", id: ID[system], name: "R2", referenceId: system } as const;
    const store = scopedStore(base, ctx);
    const binding = rt.bindingFor(ctx);
    writeRecord("drafts", { drafts: [def(system, { id: "fits-draft", version: 1, status: "draft" })] }, store);
    writeRecord("versions", { approved: [def(system, { id: "fits-final", version: 1, status: "approved" })], retired: [] }, store);
    let loaded = await rt.loadLibrary(store, { world: "sample", binding });
    const step = (r: any) => { if (!r.ok) throw new Error(r.reason); loaded = r.loaded; };
    step(await nc.createComposition(loaded, nc.blankComposition(binding, { name: "Brand new", purpose: PURPOSE[system] }, loaded.library.entries.map((e: any) => e.id)), store));
    step(await A.createDraft(loaded, "fits-final", store));
    step(await A.editDraft(loaded, "fits-final", 2, (d: any) => void (d.summary = "Edited."), store));
    step(await A.promoteBlockDraft(loaded, (await rt.promotableBlocks(binding))[0], binding.label, store));
    step(await approveHere(loaded, store, binding, "fits-draft", 1));
    step(await A.discardDraftVersion(loaded, "brand-new", 1, store));
    const dump = JSON.stringify([...base.data].sort()).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "<time>");
    show(`${system}: keys`, [...base.data.keys()].map((k) => k.split(".").pop()).sort());
    show(`${system}: digest of every stored record (timestamps normalized)`, await sha(dump));
  }
});
