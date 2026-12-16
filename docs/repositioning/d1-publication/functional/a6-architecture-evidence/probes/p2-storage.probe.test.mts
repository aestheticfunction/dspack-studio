import { test } from "vitest";
test("probe 2: stored records and the registry", async () => {
const ROOT = process.env.REPO ?? "/home/user/dspack-studio";
const mem = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
};
const local = mem();
(globalThis as any).window = { localStorage: local };
const storage = await import(`${ROOT}/apps/composer/experimental/workspace/storage.ts`);
const context = await import(`${ROOT}/apps/composer/experimental/workspace/context.ts`);
const { readRecord, writeRecord, KEYS } = storage;
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const def = (status: string, version = 1) => ({ id: "probe-card", version, status, name: "Probe card", summary: "Synthetic.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: "review", guard: { always: true }, template: { component: "card", id: "root" } }], scenarios: [] });
const env = (kind: string, version: number, data: unknown) => JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version, data });

console.log("A. A version-1 `versions` record with a field this build does not know (Q3)");
{
  const s = mem();
  const raw = env("versions", 1, { approved: [def("approved")], retired: [], finalized: ["probe-card@1"] });
  s.setItem(KEYS.versions, raw);
  const r = readRecord("versions", s);
  show("read status", r.status); show("reason", (r as any).reason); show("value used", r.value);
  const w = writeRecord("versions", { approved: [], retired: [] }, s);
  show("an ordinary write by this build", w);
  show("live record now carries the unknown field", s.getItem(KEYS.versions)!.includes("finalized"));
  show("<key>.preserved equals the original bytes", s.getItem(`${KEYS.versions}.preserved`) === raw);
  // A second newer-build write, then a second older-build write: is the second original preserved?
  const raw2 = env("versions", 1, { approved: [def("approved"), def("approved", 2)], retired: [], finalized: ["probe-card@1", "probe-card@2"] });
  s.setItem(KEYS.versions, raw2);
  writeRecord("versions", { approved: [], retired: [] }, s);
  show("after a SECOND such record is overwritten, .preserved holds the second original", s.getItem(`${KEYS.versions}.preserved`) === raw2);
  show("… or still the first", s.getItem(`${KEYS.versions}.preserved`) === raw);
}

console.log("\nB. The same record under another envelope version (2)");
{
  const s = mem();
  const raw = env("versions", 2, { approved: [def("approved")], retired: [], finalized: ["probe-card@1"] });
  s.setItem(KEYS.versions, raw);
  const r = readRecord("versions", s);
  show("read status", r.status); show("found", (r as any).found); show("value used", r.value);
  const w = writeRecord("versions", { approved: [def("approved")], retired: [] }, s);
  show("an ordinary write by this build", w);
  show("live record unchanged", s.getItem(KEYS.versions) === raw);
  show("a .preserved copy exists", s.getItem(`${KEYS.versions}.preserved`) !== null);
}

console.log("\nC. A definition whose status is not the record's (a finalized or approved definition in `drafts`, a draft in `versions`)");
{
  const s = mem();
  show("write an approved-status definition to drafts", writeRecord("drafts", { drafts: [def("approved")] }, s));
  show("write a draft-status definition to versions.approved", writeRecord("versions", { approved: [def("draft")], retired: [] }, s));
  show("write a definition with an unknown status to versions.approved", writeRecord("versions", { approved: [def("finalized")], retired: [] }, s));
}

console.log("\nD. A record kind this build does not know, under a project's scope");
{
  const s = mem();
  const pid = "11111111-2222-4333-8444-555555555555";
  const scoped = context.scopedStore(s, { kind: "project", id: pid, name: "P", referenceId: "astryx" })!;
  const unknownKey = `${storage.NAMESPACE}project.${pid}.finalized`;
  const raw = env("finalized", 1, { versions: [def("approved")] });
  s.setItem(unknownKey, raw);
  writeRecord("drafts", { drafts: [def("draft", 2)] }, scoped);
  writeRecord("versions", { approved: [], retired: [] }, scoped);
  writeRecord("promotions", { promoted: [] }, scoped);
  show("after this build wrote drafts, versions and promotions in that project, the unknown record is byte-identical", s.getItem(unknownKey) === raw);
  show("keys in the base store", [...s.m.keys()].map((k) => k.replace(storage.NAMESPACE, "…")));
  show("projectKeys() (what Delete removes) includes the unknown kind", context.projectKeys(s, pid).includes(unknownKey));
  show("the scoped store's own listing includes it (mapped back)", Array.from({ length: scoped.length }, (_, i) => scoped.key(i)).some((k: string | null) => k?.endsWith("finalized")));
}

console.log("\nE. projectContext for an imported project (the gate in front of every composition record)");
{
  const pid = "11111111-2222-4333-8444-555555555555";
  show("source {kind: imported}", context.projectContext({ id: pid, name: "P", source: { kind: "imported" } }));
  show("source {kind: imported, compositions: {reference: shadcn, …}} (an unknown field on source)", context.projectContext({ id: pid, name: "P", source: { kind: "imported", compositions: { reference: "shadcn", baseSha256: "0".repeat(64) } } as never }));
  show("source {kind: reference, referenceId: shadcn}", context.projectContext({ id: pid, name: "P", source: { kind: "reference", referenceId: "shadcn" } }));
}

console.log("\nF. The project registry (composer.projects.v1): an unknown field, and an unknown source kind");
{
  const projects = await import(`${ROOT}/apps/composer/app/projects.ts`);
  const KEY = "composer.projects.v1";
  const now = 1;
  local.setItem(KEY, JSON.stringify([
    { id: "a", name: "A", description: "", source: { kind: "imported", binding: { reference: "shadcn" } }, createdAt: now, updatedAt: now, lastOpenedAt: now, restored: { at: "2026-12-15T00:00:00Z" } },
    { id: "b", name: "B", description: "", source: { kind: "restored" }, createdAt: now, updatedAt: now, lastOpenedAt: now },
  ]));
  show("listProjects() ids", projects.listProjects().map((p: any) => p.id));
  projects.touchProject("a");
  projects.renameProject("a", "A2");
  const after = JSON.parse(local.getItem(KEY)!);
  show("after touch + rename of A: entries stored", after.map((p: any) => p.id));
  show("A keeps its unknown top-level field", "restored" in after[0]);
  show("A keeps its unknown field inside source", "binding" in after[0].source);
  show("B (unknown source kind) is still stored", after.some((p: any) => p.id === "b"));
  const dup = projects.duplicateProject("a");
  const dupStored = JSON.parse(local.getItem(KEY)!).find((p: any) => p.id === dup.id);
  show("a duplicate of A carries A's source object, unknown field included", JSON.stringify(dupStored.source));
  show("a duplicate of A carries A's unknown top-level field", "restored" in dupStored);
}

console.log("\nG. createProject when the registry write fails (quota)");
{
  const projects = await import(`${ROOT}/apps/composer/app/projects.ts`);
  const KEY = "composer.projects.v1";
  local.m.clear();
  const realSet = local.setItem;
  (local as any).setItem = (k: string, v: string) => { if (k === KEY) throw new DOMException("quota", "QuotaExceededError"); realSet(k, v); };
  const p = projects.createProject({ name: "Never listed", source: { kind: "imported" } });
  show("createProject returned a project", { id: typeof p.id, name: p.name });
  show("it is in the registry", projects.listProjects().some((x: any) => x.id === p.id));
  show("saveVocab for it reports", projects.saveVocab(p.id, { contract: { components: {} }, profile: {}, previewRegistry: "wireframe" }));
  show("keys now stored", [...local.m.keys()].map((k) => k.replace(p.id, "<id>")));
  (local as any).setItem = realSet;
}

console.log("\nH. The released A6a reader (compositionsInFile) on candidate section shapes");
{
  const port = await import(`${ROOT}/apps/composer/app/project-portability.ts`);
  const c = port.compositionsInFile;
  show("items: one per composition, versions inside", c({ compositions: { reference: "shadcn", baseSha256: "0".repeat(64), items: [{ composition: "probe-card", versions: [{}], finalized: [1] }] } }));
  show("items: one per version", c({ compositions: { reference: "shadcn", baseSha256: "0".repeat(64), items: [{ definition: {}, contentHash: "x", finalized: [1] }] } }));
  show("items: [] with section metadata beside it (madeWith, hashForm)", c({ compositions: { reference: "shadcn", baseSha256: "0".repeat(64), madeWith: "1".repeat(64), items: [] } }));
  show("items: [] with CONTENT beside it (Q4: what must not be written)", c({ compositions: { reference: "shadcn", items: [], versions: [{ definition: {} }] } }));
  show("no items key, content under another key", c({ compositions: { reference: "shadcn", entries: [{}] } }));
  show("a format 0.2 file", port.parseProjectImport(JSON.stringify({ composerProjectExport: "0.2", contract: { components: {} }, profile: {} })));
}
});
