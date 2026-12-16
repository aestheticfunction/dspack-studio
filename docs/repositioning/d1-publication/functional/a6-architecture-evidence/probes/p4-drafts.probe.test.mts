/**
 * Probe 4 (A6 architecture, research only). Stored definitions that do not validate in this build:
 * what load reports, and what the next ordinary write does to the stored record.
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
const shadcnDraft = { id: "notification-settings", version: 1, status: "draft", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }] };
const astryxDraft = { ...shadcnDraft, id: "newsletter", name: "Newsletter", states: [{ id: "start", purpose: "data-collection", guard: { always: true }, template: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "Newsletter" }] } }] };

test("probe 4: a stored definition this build's rules refuse", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord, readRecord, KEYS } = await import(`${WS}/storage.ts`);
  const authoring = await import(`${WS}/authoring.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const A = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c21", name: "P", referenceId: "astryx" } as const;
  const binding = rt.bindingFor(A);
  const key = (kind: string) => `composer.experimental.workspace.project.${A.id}.${kind}`;

  console.log("A. Two stored drafts; one fits this build's contract, one does not (schema-valid, contract-invalid)");
  const base = memory();
  const store = scopedStore(base, A);
  show("write both drafts", writeRecord("drafts", { drafts: [astryxDraft, shadcnDraft] }, store));
  let loaded = await rt.loadLibrary(store, { binding });
  show("load issues", loaded.issues);
  show("library", loaded.library.entries.map((e: any) => e.id));
  show("stored.drafts as held in memory", loaded.stored.drafts.map((d: any) => d.id));
  show("the misfit is still in storage after load", base.data.get(key("drafts"))!.includes("notification-settings"));
  const edited = await authoring.editDraft(loaded, "newsletter", 1, (d: any) => { d.summary = "Edited."; }, store);
  show("an ordinary edit of the OTHER draft", { ok: edited.ok, warning: (edited as any).warning });
  show("the misfit is still in storage after that edit", base.data.get(key("drafts"))!.includes("notification-settings"));
  show("a .preserved copy of the earlier record exists", base.data.has(`${key("drafts")}.preserved`));
  show("drafts record read status afterwards", readRecord("drafts", store).status);

  console.log("B. The same for an approved (finalized) version that does not fit, when another draft is approved (a shadcn/ui project; the misfit is an Astryx definition)");
  const S = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c22", name: "S", referenceId: "shadcn" } as const;
  const sBinding = rt.bindingFor(S);
  const sKey = (kind: string) => `composer.experimental.workspace.project.${S.id}.${kind}`;
  const base2 = memory();
  const store2 = scopedStore(base2, S);
  show("write versions.approved = [misfit]", writeRecord("versions", { approved: [{ ...astryxDraft, status: "approved" }], retired: [] }, store2));
  show("write drafts = [fitting draft]", writeRecord("drafts", { drafts: [shadcnDraft] }, store2));
  loaded = await rt.loadLibrary(store2, { binding: sBinding });
  show("load issues", loaded.issues);
  show("stored.approved as held in memory", loaded.stored.approved.map((d: any) => d.id));
  const governor = await rt.governorFor("none", undefined, undefined, sBinding);
  const draft = loaded.library.get("notification-settings", 1)!;
  const check = await rt.checkVersion(governor, draft, store2);
  show("the fitting draft's checks pass", check.approval !== null);
  const shared = auth.sharedMemory();
  const approved = await authoring.approveVersion(loaded, governor, "notification-settings", 1, check, store2, auth.memoryAuthority(shared));
  show("approve the fitting draft", { ok: approved.ok, reason: (approved as any).reason });
  show("versions now stored (the misfit is kept: approval reads the stored record, not the validated subset)", JSON.parse(base2.data.get(sKey("versions"))!).data.approved.map((c: any) => `${c.id}@${c.version}`));
  show("authority record after the approval", shared.record.approvals);
  console.log("C. A drafts record that is malformed, then an ordinary write");
  const base3 = memory();
  const store3 = scopedStore(base3, A);
  const raw = JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 1, data: { drafts: [astryxDraft], restored: ["newsletter@1"] } });
  base3.setItem(key("drafts"), raw);
  loaded = await rt.loadLibrary(store3, { binding });
  show("read status", loaded.stored.status);
  show("library", loaded.library.entries.map((e: any) => e.id));
  console.log("D. A drafts record under another envelope version, then an ordinary write");
  const base4 = memory();
  const store4 = scopedStore(base4, A);
  base4.setItem(key("drafts"), JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 2, data: { drafts: [astryxDraft] } }));
  base4.setItem(key("versions"), JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [{ ...astryxDraft, id: "kept", status: "approved" }], retired: [] } }));
  loaded = await rt.loadLibrary(store4, { binding });
  show("read status", loaded.stored.status);
  const d = await authoring.createDraft(loaded, "kept", store4);
  show("create a draft of the readable approved version", { ok: d.ok, warning: (d as any).warning });
  show("the newer-version drafts record is unchanged", JSON.parse(base4.data.get(key("drafts"))!).version === 2);
});
