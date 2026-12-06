/**
 * D1.3a: the workspace's context and the storage scope it decides (DESIGN.md, sections 4 and 5).
 *
 * The rule under test: every unscoped record is the sample's, read in place; a project reads and writes only under
 * its own UUID; global records (onboarding, view, appearance, context) are shared. Nothing is moved, so legacy
 * records stay byte-identical whatever a project does, including when its writes are interrupted.
 */
import { describe, expect, it } from "vitest";
import { commitmentJournal, keptCommitments, type ListableStore } from "./commitments";
import { contextKey, projectContext, SAMPLE_CONTEXT, scopedStore, scopePrefix, type WorkspaceContext } from "./context";
import { KEYS, NAMESPACE, readRecord, writeRecord, type KeyValueStore } from "./storage";

/** A listable localStorage stand-in; `failAfter` makes every write after the first n throw. */
function memory(seed: Record<string, string> = {}, failAfter = Infinity): ListableStore & { data: Map<string, string>; removeItem(k: string): void } {
  const data = new Map(Object.entries(seed));
  let writes = 0;
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (writes++ >= failAfter) throw new Error("QuotaExceededError");
      data.set(k, String(v));
    },
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const A = "2f6c2a1e-6b1f-4d7e-9a43-0c4d3f7f9a11";
const B = "9b0e47c2-58a4-4f43-8f0c-3d1d2b6e7c22";
const astryxA: WorkspaceContext = { kind: "project", id: A, name: "Billing", referenceId: "astryx" };
const shadcnB: WorkspaceContext = { kind: "project", id: B, name: "Billing", referenceId: "shadcn" };

const draft = (id: string) => ({
  id,
  version: 1,
  status: "draft",
  name: "Untitled",
  summary: "A new composition.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "data-collection", guard: { always: true }, template: { component: "card", children: [] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
});

/** Every record kind the sample keeps, as a device that used the Library before D1.3a would hold it. */
function legacySeed(): Record<string, string> {
  const env = (kind: string, data: unknown) => JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data });
  return {
    [KEYS.drafts]: env("drafts", { drafts: [] }),
    [KEYS.versions]: env("versions", { approved: [], retired: ["hotel-results@2"] }),
    [KEYS.approvals]: env("approvals", { records: [] }),
    [KEYS.promotions]: env("promotions", { promoted: [{ composition: "records-table", block: "records-table", version: 1, reference: "Astryx" }] }),
    [KEYS.library]: "{not json",
    [`${KEYS.library}.preserved`]: "an earlier unreadable record",
    [KEYS.authorization]: env("authorization", { withdrawn: [] }),
    [KEYS.onboarding]: env("onboarding", { dismissed: true }),
    [KEYS.view]: env("view", { library: true }),
    [`${NAMESPACE}commitment.k-1`]: JSON.stringify({ key: "k-1" }),
    "composer.projects.v1": "[]",
  };
}

describe("the context (D1.3a)", () => {
  it("names the sample and a project by identity, never by name or reference", () => {
    expect(contextKey(SAMPLE_CONTEXT)).toBe("sample");
    expect(contextKey(astryxA)).toBe(`project:${A}`);
    expect(contextKey(shadcnB)).toBe(`project:${B}`);
    // Same name, different projects: different contexts.
    expect(contextKey(astryxA)).not.toBe(contextKey(shadcnB));
    // Renaming changes nothing that identifies it.
    expect(contextKey({ ...astryxA, name: "Renamed" })).toBe(contextKey(astryxA));
    expect(scopePrefix(SAMPLE_CONTEXT)).toBe(NAMESPACE);
    expect(scopePrefix(astryxA)).toBe(`${NAMESPACE}project.${A}.`);
  });

  it("builds a project context only for a saved project on a packaged design system", () => {
    expect(projectContext({ id: A, name: "Billing", source: { kind: "reference", referenceId: "astryx" } })).toEqual({ ok: true, context: astryxA });
    expect(projectContext({ id: B, name: "Billing", source: { kind: "reference", referenceId: "shadcn" } })).toEqual({ ok: true, context: shadcnB });
    expect(projectContext({ id: A, name: "x", source: { kind: "imported" } })).toEqual({ ok: false, reason: "source" });
    expect(projectContext({ id: A, name: "x", source: { kind: "agent", path: "/repo" } })).toEqual({ ok: false, reason: "source" });
    expect(projectContext({ id: A, name: "x", source: { kind: "reference", referenceId: "material" } })).toEqual({ ok: false, reason: "source" });
    expect(projectContext({ id: A, name: "x", source: { kind: "reference", referenceId: "astryx" } }, { example: true })).toEqual({ ok: false, reason: "example" });
    // An id that could step outside its scope is refused.
    for (const id of ["", "a.b", "../x", "a/b", "x".repeat(65), "a b"]) expect(projectContext({ id, name: "x", source: { kind: "reference", referenceId: "astryx" } })).toEqual({ ok: false, reason: "id" });
  });
});

describe("the storage scope (D1.3a, AC48 to AC50)", () => {
  it("the sample reads and writes the legacy keys themselves: the same store, unwrapped", () => {
    const base = memory(legacySeed());
    expect(scopedStore(base, SAMPLE_CONTEXT)).toBe(base);
  });

  it("a project writes only under its own UUID", () => {
    const base = memory();
    const store = scopedStore(base, astryxA)!;
    expect(writeRecord("drafts", { drafts: [draft("untitled")] as never }, store)).toEqual({ ok: true });
    expect([...base.data.keys()]).toEqual([`${NAMESPACE}project.${A}.drafts`]);
    expect(readRecord("drafts", store).value.drafts.map((d) => d.id)).toEqual(["untitled"]);
  });

  it("the sample, two projects and a second project on the same design system never see one another (AC49)", () => {
    const base = memory();
    const astryxC: WorkspaceContext = { kind: "project", id: "p_k3l9x0abc", name: "Billing", referenceId: "astryx" };
    const contexts: WorkspaceContext[] = [SAMPLE_CONTEXT, astryxA, shadcnB, astryxC];
    contexts.forEach((c, i) => {
      const store = scopedStore(base, c)!;
      expect(writeRecord("drafts", { drafts: [draft(`only-${i}`)] as never }, store).ok).toBe(true);
      expect(writeRecord("promotions", { promoted: [{ composition: `only-${i}`, block: "auth-form", version: 1, reference: "x" }] }, store).ok).toBe(true);
      expect(writeRecord("library", { ...readRecord("library", store).value, composition: `only-${i}` }, store).ok).toBe(true);
    });
    contexts.forEach((c, i) => {
      const store = scopedStore(base, c)!;
      expect(readRecord("drafts", store).value.drafts.map((d) => d.id)).toEqual([`only-${i}`]);
      expect(readRecord("promotions", store).value.promoted.map((p) => p.composition)).toEqual([`only-${i}`]);
    });
  });

  it("global records are shared: onboarding, view, appearance and the context record", () => {
    const base = memory();
    const store = scopedStore(base, shadcnB)!;
    expect(writeRecord("onboarding", { dismissed: true }, store).ok).toBe(true);
    expect(writeRecord("view", { library: true }, store).ok).toBe(true);
    expect(writeRecord("context", { kind: "project", id: B }, store).ok).toBe(true);
    expect([...base.data.keys()].sort()).toEqual([KEYS.context, KEYS.onboarding, KEYS.view].sort());
    expect(readRecord("onboarding", base).value).toEqual({ dismissed: true });
    expect(readRecord("context", base).value).toEqual({ kind: "project", id: B });
  });

  it("legacy records are byte-identical after a project reads, writes, recovers a malformed record and lists commitments (AC50)", () => {
    const seed = legacySeed();
    const base = memory({ ...seed, [`${NAMESPACE}project.${A}.library`]: "{also not json" });
    const store = scopedStore(base, astryxA)!;
    for (const kind of ["drafts", "versions", "approvals", "promotions", "library", "authorization"] as const) readRecord(kind, store);
    expect(writeRecord("drafts", { drafts: [draft("mine")] as never }, store).ok).toBe(true);
    expect(writeRecord("versions", { approved: [], retired: [] }, store).ok).toBe(true);
    expect(writeRecord("approvals", { records: [] }, store).ok).toBe(true);
    expect(writeRecord("promotions", { promoted: [] }, store).ok).toBe(true);
    expect(writeRecord("authorization", { withdrawn: [] }, store).ok).toBe(true);
    // The project's own malformed record is preserved under the project's key, never the sample's.
    expect(writeRecord("library", readRecord("library", store).value, store).ok).toBe(true);
    expect(base.data.get(`${NAMESPACE}project.${A}.library.preserved`)).toBe("{also not json");
    expect(keptCommitments(store)).toEqual([]);
    for (const [k, v] of Object.entries(seed)) expect(base.data.get(k)).toBe(v);
    // Nothing of the sample's was renamed, removed or added to.
    const legacyKeys = [...base.data.keys()].filter((k) => !k.startsWith(`${NAMESPACE}project.`));
    expect(legacyKeys.sort()).toEqual(Object.keys(seed).sort());
  });

  it("an interrupted project write leaves the legacy records and the project's last whole record (AC50)", () => {
    const seed = legacySeed();
    const base = memory(seed, 1);
    const store = scopedStore(base, astryxA)!;
    expect(writeRecord("drafts", { drafts: [draft("first")] as never }, store).ok).toBe(true);
    const r = writeRecord("drafts", { drafts: [draft("first"), draft("second")] as never }, store);
    expect(r.ok).toBe(false);
    expect(readRecord("drafts", store).value.drafts.map((d) => d.id)).toEqual(["first"]);
    for (const [k, v] of Object.entries(seed)) expect(base.data.get(k)).toBe(v);
  });

  it("commitments are listed per context: the sample never lists a project's, and a project never lists the sample's", () => {
    const base = memory();
    const journal = (c: WorkspaceContext) => commitmentJournal(scopedStore(base, c), () => 1);
    const commitment = (key: string) => ({ key, composition: "untitled", version: 1, compositionSha256: "a".repeat(64), action: "submit", componentId: "save", status: "pending" as const });
    journal(SAMPLE_CONTEXT).accept(commitment("in-sample") as never);
    journal(astryxA).accept(commitment("in-a") as never);
    expect(keptCommitments(base).map((c) => c.key)).toEqual(["in-sample"]);
    expect(keptCommitments(scopedStore(base, astryxA)).map((c) => c.key)).toEqual(["in-a"]);
    expect(keptCommitments(scopedStore(base, shadcnB))).toEqual([]);
  });

  it("refuses keys outside the workspace's namespace, so a project store can reach nothing else", () => {
    const base = memory({ "composer.projects.v1": "[]" });
    const store = scopedStore(base, astryxA)! as KeyValueStore;
    expect(() => store.getItem("composer.projects.v1")).toThrow();
    expect(() => store.setItem("composer.projects.v1", "[]")).toThrow();
    expect(base.data.get("composer.projects.v1")).toBe("[]");
  });
});

describe("the records D1.3a adds to (additive; the sample never writes them)", () => {
  it("the context record names the sample or a project by id, and nothing else", () => {
    const base = memory();
    expect(readRecord("context", base)).toEqual({ status: "missing", value: { kind: "sample" } });
    expect(writeRecord("context", { kind: "sample" }, base).ok).toBe(true);
    expect(writeRecord("context", { kind: "project", id: A }, base).ok).toBe(true);
    expect(writeRecord("context", { kind: "project", id: A, name: "Billing" } as never, base).ok).toBe(false);
    expect(writeRecord("context", { kind: "project", id: "a.b" } as never, base).ok).toBe(false);
  });

  it("a promotion may name the accepted Build surface it came from and that surface's expansion digest", () => {
    const base = memory();
    const store = scopedStore(base, shadcnB)!;
    const source = { surface: "ex.chat-1", expansionDigest: "b".repeat(64) };
    expect(writeRecord("promotions", { promoted: [{ composition: "auth-form", block: "auth-form", version: 1, reference: "shadcn/ui", source }] }, store).ok).toBe(true);
    expect(readRecord("promotions", store).value.promoted[0]!.source).toEqual(source);
    expect(writeRecord("promotions", { promoted: [{ composition: "auth-form", block: "auth-form", version: 1, reference: "shadcn/ui", source: { surface: "ex.chat-1", expansionDigest: "short" } }] }, store).ok).toBe(false);
    expect(writeRecord("promotions", { promoted: [{ composition: "auth-form", block: "auth-form", version: 1, reference: "shadcn/ui", source: { ...source, call: {} } }] } as never, store).ok).toBe(false);
  });
});
