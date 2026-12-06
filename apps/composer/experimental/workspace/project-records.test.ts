/**
 * D1.3a: a project's compositions in its lifecycle (DESIGN.md, section 6). The delete confirmation states how many
 * compositions go with the project; deleting removes only that project's records, after the project entry, and never
 * the sample's or another project's.
 */
import { describe, expect, it } from "vitest";
import { SAMPLE_CONTEXT, scopedStore, type WorkspaceContext } from "./context";
import { compositionCount, removeProjectRecords } from "./project-records";
import { writeRecord, type WriteResult } from "./storage";

const ok = (r: WriteResult) => expect(r).toEqual({ ok: true });

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
  };
}

const A = "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6ca1";
const B = "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6cb2";
const ctx = (id: string): WorkspaceContext => ({ kind: "project", id, name: "Settings", referenceId: "shadcn" });
const draft = (id: string, version = 1) =>
  ({
    id,
    version,
    status: "draft",
    name: id,
    summary: "A composition kept on this device.",
    parameters: [],
    data: [],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-title", text: id }] } }],
    scenarios: [{ id: "example", data: {}, expect: "ok" }],
  }) as never;

describe("project records (D1.3a)", () => {
  it("counts each composition once, across its draft and its approved versions", () => {
    const base = memory();
    ok(writeRecord("drafts", { drafts: [draft("a", 2), draft("b")] }, scopedStore(base, ctx(A))));
    ok(writeRecord("versions", { approved: [{ ...(draft("a") as object), status: "approved" } as never], retired: [] }, scopedStore(base, ctx(A))));
    ok(writeRecord("drafts", { drafts: [draft("c")] }, scopedStore(base, ctx(B))));
    expect(compositionCount(base, A)).toBe(2);
    expect(compositionCount(base, B)).toBe(1);
    expect(compositionCount(base, "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6cc3")).toBe(0);
    expect(compositionCount(base, "../escape")).toBe(0);
  });

  it("an unreadable record is counted as unknown, never as none", () => {
    const base = memory();
    base.setItem(`composer.experimental.workspace.project.${A}.drafts`, "{not json");
    expect(compositionCount(base, A)).toBeNull();
  });

  it("removes only that project's records; the sample's and another project's stay byte-identical", async () => {
    const base = memory();
    ok(writeRecord("drafts", { drafts: [draft("legacy")] }, scopedStore(base, SAMPLE_CONTEXT)));
    ok(writeRecord("library", { composition: "legacy", version: 1, scenario: null, state: null, panel: "library" }, scopedStore(base, SAMPLE_CONTEXT)));
    ok(writeRecord("drafts", { drafts: [draft("a")] }, scopedStore(base, ctx(A))));
    ok(writeRecord("library", { composition: "a", version: 1, scenario: null, state: null, panel: "library" }, scopedStore(base, ctx(A))));
    ok(writeRecord("drafts", { drafts: [draft("b")] }, scopedStore(base, ctx(B))));
    base.setItem("composer.projects.v1", "[]");
    const before = new Map([...base.data].filter(([k]) => !k.includes(A)));
    const deleted: string[] = [];
    const removed = await removeProjectRecords(base, A, async (name) => void deleted.push(name));
    expect(removed).toBe(2);
    expect([...base.data.keys()].some((k) => k.includes(A))).toBe(false);
    expect(new Map(base.data)).toEqual(before);
    expect(deleted).toEqual([`composer.experimental.workspace.project.${A}`]);
  });

  it("refuses an id that could leave its scope, and removes nothing", async () => {
    const base = memory();
    ok(writeRecord("drafts", { drafts: [draft("legacy")] }, scopedStore(base, SAMPLE_CONTEXT)));
    const deleted: string[] = [];
    expect(await removeProjectRecords(base, "", async (n) => void deleted.push(n))).toBe(0);
    expect(await removeProjectRecords(base, "x.drafts", async (n) => void deleted.push(n))).toBe(0);
    expect(base.data.size).toBe(1);
    expect(deleted).toEqual([]);
  });
});
