/**
 * A6.1 independent review, probe R4 (research only). What finding F-1's duplicate does next:
 *  (a) how often it can repeat across sessions in the Sample (each session: an approval, then a packaged draft discarded);
 *  (b) what the loader does with a versions record that holds the same finalized definition twice once this build CAN
 *      open it (the state F-1 leaves behind if a later packaged design system accepts the kept definition).
 * Real loader, governor, checks and writers; an in-memory store. Runs against any checkout (REPO).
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
const count = (xs: any[]) => { const m = new Map<string, number>(); for (const c of xs) m.set(`${c.id}@${c.version}`, (m.get(`${c.id}@${c.version}`) ?? 0) + 1); return Object.fromEntries(m); };

test("R4: what the duplicate does next", async () => {
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord, readRecord } = await import(`${WS}/storage.ts`);
  const A = await import(`${WS}/authoring.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const stored = (base: any) => JSON.parse(base.data.get(VERSIONS)!).data;

  console.log("\n== (a) the Sample, three sessions: each approves a draft, then discards a packaged draft");
  const base = memory();
  // A shadcn/ui definition: the Sample (Astryx) cannot open it.
  const hidden = { id: "elsewhere", version: 1, status: "approved", name: "Elsewhere", summary: "Kept.", parameters: [], data: [], inputs: [], actions: [],
    states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Elsewhere" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
  writeRecord("versions", { approved: [hidden], retired: [] }, base);
  const authority = auth.memoryAuthority(auth.sharedMemory());
  for (let session = 1; session <= 3; session++) {
    let loaded = await rt.loadLibrary(base, { world: "sample" });
    const governor = await rt.governorFor("none", undefined, "0.9.1", loaded.binding);
    const live = (l: any) => l.library.entries.flatMap((e: any) => e.versions).filter((v: any) => v.status === "draft" && l.packaged.some((c: any) => c.id === v.id && c.version === v.version) && !l.stored.retired.includes(`${v.id}@${v.version}`));
    const drafts = live(loaded);
    if (drafts.length === 0) { show(`session ${session}`, "no packaged draft left to discard: the versions write in discard can no longer run"); break; }
    // The approval: a packaged draft while two remain; otherwise a new draft of an approved version.
    let approved: any = null;
    if (drafts.length >= 2) {
      const v = drafts[0];
      const check = await rt.checkVersion(governor, v, base);
      approved = await A.approveVersion(loaded, governor, v.id, v.version, check, base, authority);
    } else {
      const d: any = await A.createDraft(loaded, "hotel-results", base);
      if (d.ok) { loaded = d.loaded; const dv = loaded.library.get("hotel-results", d.version); const check = await rt.checkVersion(governor, dv, base); approved = await A.approveVersion(loaded, governor, "hotel-results", d.version, check, base, authority); }
      else approved = d;
    }
    if (approved?.ok) loaded = approved.loaded;
    const target = live(loaded)[0];
    const r: any = target ? await A.discardDraftVersion(loaded, target.id, target.version, base) : { ok: false, reason: "no packaged draft left" };
    show(`session ${session}`, { approved: approved?.ok ?? false, approveReason: approved?.reason, discarded: target ? `${target.id}@${target.version}` : null, discardOk: r.ok, storedVersions: count(stored(base).approved), retired: stored(base).retired, read: readRecord("versions", base).status });
  }
  const end = await rt.loadLibrary(base, { world: "sample" });
  show("a fresh load at the end: issues naming the kept version", end.issues.filter((i: string) => i.includes("elsewhere")).length);

  console.log("\n== (b) a versions record holding the same OPENABLE finalized definition twice (the Sample can open it)");
  const base2 = memory();
  const first = await rt.loadLibrary(base2, { world: "sample" });
  // The Sample's own Hotel results v4 as a device version under a new id: openable here.
  const openable = { ...structuredClone(first.library.get("hotel-results", 4)), id: "kept-once-unopenable", version: 1, status: "approved" };
  writeRecord("versions", { approved: [openable, structuredClone(openable)], retired: [] }, base2);
  const l2 = await rt.loadLibrary(base2, { world: "sample" });
  const entry = l2.library.entry("kept-once-unopenable");
  show("record status", l2.stored.status.versions);
  show("issues", l2.issues.filter((i: string) => i.includes("kept-once-unopenable")));
  show("library entry", entry ? { versions: entry.versions.map((v: any) => `${v.id}@${v.version}:${v.status}`) } : null);
  show("stored.approved / unopened.approved", [l2.stored.approved.filter((c: any) => c.id === "kept-once-unopenable").length, rt.unopenedOf ? rt.unopenedOf(l2).approved.filter((c: any) => c.id === "kept-once-unopenable").length : "n/a"]);
  // And an ordinary write afterwards: what the record holds.
  const governor = await rt.governorFor("none", undefined, "0.9.1", l2.binding);
  const pd = l2.library.entries.flatMap((e: any) => e.versions).find((v: any) => v.status === "draft" && l2.origin.get(`${v.id}@${v.version}`) === "packaged");
  const check = await rt.checkVersion(governor, pd, base2);
  const ap: any = await A.approveVersion(l2, governor, pd.id, pd.version, check, base2, auth.memoryAuthority(auth.sharedMemory()));
  show("after approving a packaged draft: stored versions", { ok: ap.ok, reason: ap.reason, stored: count(JSON.parse(base2.data.get(VERSIONS)!).data.approved) });
});
