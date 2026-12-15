/**
 * Probe 3 (A6 architecture, research only; nothing here is production code).
 * What a finalized definition is on a device that never approved it, and what the "origin" of a version decides.
 * Synthetic fixtures, in-memory stores, the real loader, governor, host, authority rules and eligibility gate.
 */
import { test, vi, beforeAll } from "vitest";
const ROOT = process.env.REPO ?? "/home/user/dspack-studio";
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

test("probe 3: a finalized definition with no approval on this device", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord, readRecord } = await import(`${WS}/storage.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const { agentEligibility } = await import(`${WS}/eligibility.ts`);
  const { standingOf } = await import(`${WS}/version-status.ts`);
  const cc = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);
  const sidecar = (await import(`${ROOT}/apps/composer/experimental/compositions/astryx.compositions.json`)).default;

  const P = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c11", name: "Restored", referenceId: "shadcn" } as const;
  const binding = rt.bindingFor(P);
  const draft = { id: "notification-settings", version: 1, status: "draft", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [],
    states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
    scenarios: [{ id: "example", data: {}, expect: "ok" }] };
  const finalized = { ...draft, status: "approved" };

  console.log("A. The legacy literal alone: a status-approved definition placed in a fresh project's `versions` record (what a naive restore would write)");
  const base = memory();
  const store = scopedStore(base, P);
  show("write to versions.approved", writeRecord("versions", { approved: [finalized], retired: [] }, store));
  const loaded = await rt.loadLibrary(store, { binding });
  show("load issues", loaded.issues);
  const def = loaded.library.get("notification-settings", 1)!;
  show("library status / origin", { status: def.status, origin: loaded.origin.get("notification-settings@1") });
  const pins = await cc.compositionPins(def);
  for (const line of ["0.9.1", "1.0"] as const) {
    const governor = await rt.governorFor("none", undefined, line, binding);
    const check = await rt.checkVersion(governor, def, store);
    const host = await rt.hostFor(governor, check);
    const shared = auth.sharedMemory();
    const authority = auth.memoryAuthority(shared);
    console.log(`  -- A2UI ${line} --`);
    show("checks ran at load and passed here", check.approval !== null);
    show("check evidence written by the load (approvals record entries)", readRecord("approvals", store).value.records.length);
    show("the host shows it (preview)", (await host.show(def.id, { data: {} })).ok);
    show("authority record (this project, never approved here)", shared.record);
    for (const origin of ["device", "packaged"] as const) {
      show(`protocolApproval, origin "${origin}"`, auth.protocolApproval(shared.record, def, pins.compositionSha256, line, origin));
      const e = await agentEligibility({ definition: def, host, check, governor, authority, record: shared.record, approvalGeneration: 0, promotionBlockers: [], origin });
      show(`eligibility, origin "${origin}"`, { eligible: e.eligible, reasons: e.reasons.map((r: any) => r.kind), headline: e.headline });
    }
    show("standingOf (what the workspace would say today)", standingOf({ status: "approved", origin: "device", withdrawn: false, approvals: {}, asksPrivate: false }, line));
  }

  console.log("B. The origin ternary used in library.tsx: x === \"device\" ? \"device\" : \"packaged\"");
  for (const value of ["device", "packaged", "restored", undefined]) show(`origin value ${JSON.stringify(value)} becomes`, value === "device" ? "device" : "packaged");

  console.log("C. An own-project composition with the Sample's id, version and bytes (hotel-results@1)");
  const A = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c12", name: "Twin", referenceId: "astryx" } as const;
  const aBinding = rt.bindingFor(A);
  const packagedTwin = sidecar.compositions.find((c: any) => c.id === "hotel-results" && c.version === 1);
  const aStore = scopedStore(base, A);
  show("write the Sample's hotel-results@1 into the project's versions record", writeRecord("versions", { approved: [packagedTwin], retired: [] }, aStore));
  const aLoaded = await rt.loadLibrary(aStore, { binding: aBinding });
  const twin = aLoaded.library.get("hotel-results", 1)!;
  const sample = await rt.loadLibrary(null, { world: "sample" });
  const sampleDef = sample.library.get("hotel-results", 1)!;
  const twinSha = (await cc.compositionPins(twin)).compositionSha256;
  show("same compositionSha256 as the Sample's", twinSha === (await cc.compositionPins(sampleDef)).compositionSha256);
  show("origin in the project / in the Sample", [aLoaded.origin.get("hotel-results@1"), sample.origin.get("hotel-results@1")]);
  const governor = await rt.governorFor("none", undefined, "0.9.1", aBinding);
  const check = await rt.checkVersion(governor, twin, aStore);
  const host = await rt.hostFor(governor, check);
  const projectShared = auth.sharedMemory();
  const e = await agentEligibility({ definition: twin, host, check, governor, authority: auth.memoryAuthority(projectShared), record: projectShared.record, approvalGeneration: 0, promotionBlockers: [], origin: "device" });
  show("project twin, its own empty authority record, origin device", { eligible: e.eligible, reasons: e.reasons.map((r: any) => r.kind) });
  // An approval entry is not project-scoped by content: it names composition, version, hash and A2UI version only.
  const sampleShared = auth.sharedMemory();
  const sampleAuthority = auth.memoryAuthority(sampleShared);
  await sampleAuthority.update(auth.approveProtocolChange(twin, twinSha, "1.0", "device"));
  show("an approval entry as recorded (no project, no contract, no toolchain in it)", sampleShared.record.approvals);
  const leak = await agentEligibility({ definition: twin, host: await rt.hostFor(await rt.governorFor("none", undefined, "1.0", aBinding), await rt.checkVersion(await rt.governorFor("none", undefined, "1.0", aBinding), twin, null)), check: await rt.checkVersion(await rt.governorFor("none", undefined, "1.0", aBinding), twin, null), governor: await rt.governorFor("none", undefined, "1.0", aBinding), authority: sampleAuthority, record: sampleShared.record, approvalGeneration: 0, promotionBlockers: [], origin: "device" });
  show("the same twin evaluated against ANOTHER context's authority record that approved that hash (what per-project databases prevent)", { eligible: leak.eligible, reasons: leak.reasons.map((r: any) => r.kind) });
  show("the two contexts' authority databases", [(await import(`${WS}/context.ts`)).authorityDatabase(A), (await import(`${WS}/context.ts`)).authorityDatabase({ kind: "sample" })]);
  show("check-evidence keys written (scoped per project)", [...base.data.keys()].map((k) => k.replace(/project\.[0-9a-f-]+/, "project.<id>")));
});
