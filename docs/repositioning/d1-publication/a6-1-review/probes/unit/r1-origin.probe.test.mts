/**
 * A6.1 independent review, probe R1 (research only; nothing here is production code).
 * Own-project origin safety through the real loader, governor, checks, host, authority rules, discovery,
 * exact-reference authorization, resolution and the simulated agent. Runs against any checkout (REPO): on `main`
 * it reproduces the fail-open default; on the candidate it shows the correction. Synthetic fixtures, in-memory stores.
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
const LINES = ["0.9.1", "1.0"] as const;
const ORIGINS: Array<[string, (o: Map<string, any>, k: string) => void]> = [
  ["device (as loaded)", () => {}],
  ["missing", (o, k) => void o.delete(k)],
  ["unexpected", (o, k) => void o.set(k, "restored")],
  ["wrongly packaged", (o, k) => void o.set(k, "packaged")],
];
const shadcnFinal = { id: "notification-settings", version: 1, status: "approved", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }] };

test("R1: own-project origin safety", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord } = await import(`${WS}/storage.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const disc = await import(`${WS}/discovery.ts`);
  const wd = await import(`${WS}/withdrawal.ts`);
  const cc = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);
  const sidecar = (await import(`${ROOT}/apps/composer/experimental/compositions/astryx.compositions.json`)).default;
  show("checkout has originOf / ownProject", [typeof rt.originOf, typeof rt.ownProject]);
  const originFor = (loaded: any, k: string) => (rt.originOf ? rt.originOf(loaded, k) : loaded.origin.get(k) === "device" ? "device" : "packaged");

  const contextFor = async (loaded: any, line: string, store: any, shared: any) => {
    const governor = await rt.governorFor("none", undefined, line, loaded.binding);
    const hosts = new Map(), checks = new Map();
    for (const e of loaded.library.entries) for (const v of e.versions) {
      const check = await rt.checkVersion(governor, v, store);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await rt.hostFor(governor, check));
    }
    return { loaded, hosts, checks, governor, authority: auth.memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])) };
  };
  const through = async (ctx: any, c: any) => {
    const sha = (await cc.compositionPins(c)).compositionSha256;
    const ref = { composition: c.id, version: c.version, definitionSha256: sha };
    const data = structuredClone(c.scenarios.find((s: any) => s.expect === "ok").data);
    const d = await disc.discover(ctx);
    const a = await disc.authorizeReference(ctx, ref);
    const r = await disc.resolve(ctx, ref, { data });
    const s = await disc.simulatedAgent(ctx);
    return { discovered: d.eligible.map((e: any) => `${e.reference.composition}@${e.reference.version}`), excludedReasons: d.excluded.find((x: any) => x.reference.composition === c.id)?.reasons.map((x: any) => x.kind) ?? null, authorize: a.ok ? "ok" : a.code, resolve: r.ok ? "ok" : r.code, agentChose: s.chosen?.composition ?? null };
  };

  const PROJECTS = [
    { label: "Astryx project, the Sample's hotel-results@1 byte for byte", ctx: { kind: "project", id: "a61r0000-0b5e-4b8a-9f2c-000000000001", name: "Twin", referenceId: "astryx" }, def: structuredClone(sidecar.compositions.find((c: any) => c.id === "hotel-results" && c.version === 1)) },
    { label: "shadcn/ui project, a finalized shadcn/ui composition", ctx: { kind: "project", id: "a61r0000-0b5e-4b8a-9f2c-000000000002", name: "S", referenceId: "shadcn" }, def: shadcnFinal },
  ];
  for (const P of PROJECTS) {
    console.log(`\n== ${P.label}`);
    const key = `${P.def.id}@${P.def.version}`;
    for (const [label, set] of ORIGINS) {
      const store = scopedStore(memory(), P.ctx);
      writeRecord("versions", { approved: [structuredClone(P.def)], retired: [] }, store);
      const base = await rt.loadLibrary(store, { world: "sample", binding: rt.bindingFor(P.ctx) });
      const origin = new Map(base.origin); set(origin, key);
      const loaded = { ...base, origin };
      const c = loaded.library.get(P.def.id, P.def.version);
      for (const line of LINES) {
        const shared = auth.sharedMemory();
        const ctx = await contextFor(loaded, line, store, shared);
        show(`origin ${label} · A2UI ${line} · empty authority · resolved origin=${originFor(loaded, key)} · checks pass=${ctx.checks.get(key).approval !== null}`, await through(ctx, c));
      }
      // Cross-protocol: a person's approval for one A2UI version, recorded in this project's own authority.
      for (const line of LINES) {
        const shared = auth.sharedMemory();
        const sha = (await cc.compositionPins(c)).compositionSha256;
        const u = await auth.memoryAuthority(shared).update(auth.approveProtocolChange(c, sha, line, originFor(loaded, key)));
        const here = await through(await contextFor(loaded, line, store, shared), c);
        const other = LINES.find((l) => l !== line)!;
        const there = await through(await contextFor(loaded, other, store, shared), c);
        show(`origin ${label} · approved for ${line} only (recorded=${u.ok && u.changed}, entries=${(shared.record.approvals ?? []).length}) · at ${line}`, { discovered: here.discovered, resolve: here.resolve });
        show(`origin ${label} · approved for ${line} only · at ${other}`, { discovered: there.discovered, excludedReasons: there.excludedReasons, authorize: there.authorize, resolve: there.resolve, agentChose: there.agentChose });
      }
    }
    // Another project's authority: a separate record. An approval of the same hash there grants nothing here.
    {
      const store = scopedStore(memory(), P.ctx);
      writeRecord("versions", { approved: [structuredClone(P.def)], retired: [] }, store);
      const loaded = await rt.loadLibrary(store, { world: "sample", binding: rt.bindingFor(P.ctx) });
      const c = loaded.library.get(P.def.id, P.def.version);
      const sha = (await cc.compositionPins(c)).compositionSha256;
      const otherProject = auth.sharedMemory();
      await auth.memoryAuthority(otherProject).update(auth.approveProtocolChange(c, sha, "0.9.1", "device"));
      const mine = auth.sharedMemory();
      show("approved in ANOTHER project's authority record only · this project's own (empty) record at 0.9.1", await through(await contextFor(loaded, "0.9.1", store, mine), c));
    }
    // Historical withdrawal of a version that never held an approval entry, then "Restore approval".
    for (const line of LINES) {
      const store = scopedStore(memory(), P.ctx);
      writeRecord("versions", { approved: [structuredClone(P.def)], retired: [] }, store);
      const loaded = await rt.loadLibrary(store, { world: "sample", binding: rt.bindingFor(P.ctx) });
      const c = loaded.library.get(P.def.id, P.def.version);
      const sha = (await cc.compositionPins(c)).compositionSha256;
      const shared = auth.sharedMemory();
      const authority = auth.memoryAuthority(shared);
      const w = await authority.update(auth.withdrawChange(c, sha, "device"));
      show(`historical withdrawal, never approved · A2UI ${line} · record after the withdrawal`, { ok: w.ok, approvals: shared.record.approvals ?? [], withdrawn: shared.record.withdrawn.length, generation: shared.record.generation });
      const ctx = await contextFor(loaded, line, store, shared);
      await wd.applyAuthority(shared.record, [{ definition: c, host: ctx.hosts.get(key), approvalGeneration: 0 }]);
      show("  while withdrawn", await through(ctx, c));
      const r = await wd.restoreApproval({ governor: ctx.governor, definition: c, host: ctx.hosts.get(key), authority, origin: originFor(loaded, key) });
      show("  restoreApproval result", { ok: r.ok, reason: (r as any).reason, warning: (r as any).warning, checksRan: Array.isArray((r as any).scenarios) ? (r as any).scenarios.length : null });
      show("  record after the restore (approvals, withdrawn)", { approvals: (shared.record.approvals ?? []).map((a: any) => ({ messageVersion: a.messageVersion, generation: a.generation })), withdrawn: shared.record.withdrawn.length, history: shared.record.history.map((h: any) => h.kind ?? h.type ?? Object.keys(h)) });
      if (r.ok) ctx.approvalGen.set(key, (r as any).approvalGeneration ?? shared.record.generation);
      show(`  after the restore, at ${line}`, await through(ctx, c));
      const other = LINES.find((l) => l !== line)!;
      const octx = await contextFor(loaded, other, store, shared);
      octx.approvalGen.set(key, shared.record.generation);
      show(`  after the restore, at ${other}`, await through(octx, c));
    }
  }

  console.log("\n== Positive control: the genuine packaged Sample");
  for (const line of LINES) {
    const store = memory();
    const loaded = await rt.loadLibrary(store, { world: "sample" });
    const c = loaded.library.get("hotel-results", 1);
    const shared = auth.sharedMemory();
    const ctx = await contextFor(loaded, line, store, shared);
    const t = await through(ctx, c);
    show(`Sample hotel-results@1 · A2UI ${line} · empty authority · origin=${originFor(loaded, "hotel-results@1")}`, { hotelEligible: t.discovered.includes("hotel-results@1"), excludedReasons: t.excludedReasons, authorize: t.authorize, resolve: t.resolve, entries: (shared.record.approvals ?? []).length });
  }
  if (rt.ownProject) {
    console.log("\n== ownProject / originOf boundary values (candidate only)");
    show("ownProject(Sample binding)", rt.ownProject({ binding: rt.SAMPLE_BINDING }));
    show("ownProject(Astryx project binding)", rt.ownProject({ binding: rt.bindingFor({ kind: "project", id: "x", name: "", referenceId: "astryx" }) }));
    show("ownProject(shadcn project binding)", rt.ownProject({ binding: rt.bindingFor({ kind: "project", id: "x", name: "", referenceId: "shadcn" }) }));
    show("ownProject({ binding: undefined }) (no production path constructs this)", rt.ownProject({ binding: undefined }));
    show("bindingFor(project with an unknown referenceId) (projectContext refuses it before this)", String(rt.bindingFor({ kind: "project", id: "x", name: "", referenceId: "other" } as any)));
  }
});
