/**
 * A6.1 independent review, probe R5 (research only). A malformed or incompatible stored record keeps the existing
 * preservation and validation rules: the same ordinary writes over a drafts record that is not JSON, a drafts record of
 * another envelope version, and a versions record that is not in the expected form, on any checkout (REPO). The output
 * is compared between main and the candidate.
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
const PID = "a61r0000-0b5e-4b8a-9f2c-0000000000b5";
const P = `composer.experimental.workspace.project.${PID}.`;
const def = (over: any) => ({ name: "Fits", summary: "A synthetic composition.", parameters: [], data: [], inputs: [], actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Fits" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }], ...over });
const brief = (base: any) => Object.fromEntries([...base.data.entries()].filter(([k]: [string, string]) => k.startsWith(P)).map(([k, v]: [string, string]) => [k.slice(P.length), v.length > 90 ? `${v.slice(0, 60)}… (${v.length} chars)` : v]).sort());

test("R5: malformed and incompatible records under ordinary writes", async () => {
  const { scopedStore } = await import(`${WS}/context.ts`);
  const rt = await import(`${WS}/runtime.ts`);
  const { writeRecord } = await import(`${WS}/storage.ts`);
  const A = await import(`${WS}/authoring.ts`);
  const auth = await import(`${WS}/authority.ts`);
  const ctx = { kind: "project", id: PID, name: "R5", referenceId: "shadcn" } as const;
  const cases: Array<[string, (base: any, store: any) => void]> = [
    ["drafts record is not JSON", (base, store) => { writeRecord("versions", { approved: [def({ id: "fits", version: 1, status: "approved" })], retired: [] }, store); base.data.set(`${P}drafts`, "{not json"); }],
    ["drafts record of another envelope version", (base, store) => { writeRecord("versions", { approved: [def({ id: "fits", version: 1, status: "approved" })], retired: [] }, store); base.data.set(`${P}drafts`, JSON.stringify({ schema: "composer.experimental.workspace/drafts", version: 99, data: { drafts: [], future: true } })); }],
    ["versions record not in the expected form, a draft stored", (base, store) => { writeRecord("drafts", { drafts: [def({ id: "mine", version: 1, status: "draft" })] }, store); base.data.set(`${P}versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: "nope" } })); }],
  ];
  for (const [name, seed] of cases) {
    console.log(`\n== ${name}`);
    const base = memory();
    const store = scopedStore(base, ctx);
    seed(base, store);
    const before = new Map(base.data);
    let loaded = await rt.loadLibrary(store, { binding: rt.bindingFor(ctx) });
    show("status after load", loaded.stored.status);
    show("issues", loaded.issues.map((i: string) => i.slice(0, 160)));
    show("load wrote nothing", [...base.data.entries()].every(([k, v]: [string, string]) => before.get(k) === v) && base.data.size === before.size);
    const has = (id: string) => !!loaded.library.entry(id);
    if (has("fits")) {
      const d: any = await A.createDraft(loaded, "fits", store);
      show("createDraft(fits)", { ok: d.ok, reason: d.reason, warning: d.warning, version: d.version });
      if (d.ok) loaded = d.loaded;
    }
    if (has("mine")) {
      const governor = await rt.governorFor("none", undefined, "0.9.1", loaded.binding);
      const check = await rt.checkVersion(governor, loaded.library.get("mine", 1), store);
      const a: any = await A.approveVersion(loaded, governor, "mine", 1, check, store, auth.memoryAuthority(auth.sharedMemory()));
      show("approveVersion(mine@1)", { ok: a.ok, reason: a.reason, warning: a.warning });
    }
    show("stored afterwards", brief(base));
  }
});
