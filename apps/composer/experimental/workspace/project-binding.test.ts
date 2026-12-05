/**
 * D1.3a: a context's binding (DESIGN.md, section 4). The sample keeps the Astryx contract, its packaged compositions
 * and the sample world; a project is bound to its packaged reference's base contract and starts with no packaged
 * composition. A composition validates only under the binding of the context that owns it.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { SAMPLE_CONTEXT, scopedStore, type WorkspaceContext } from "./context";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, SAMPLE_BINDING, validated } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

function memory(): KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const shadcnP: WorkspaceContext = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c01", name: "Settings", referenceId: "shadcn" };
const astryxP: WorkspaceContext = { kind: "project", id: "6f1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c02", name: "Settings", referenceId: "astryx" };

const shadcnDraft = {
  id: "notification-settings",
  version: 1,
  status: "draft" as const,
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" as const }],
};
const astryxDraft = {
  ...shadcnDraft,
  id: "newsletter",
  name: "Newsletter",
  states: [{ id: "start", purpose: "data-collection", guard: { always: true }, template: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "Newsletter" }] } }],
};

describe("bindings (D1.3a)", () => {
  it("the sample keeps its binding: the packaged Astryx compositions and the sample world", async () => {
    expect(bindingFor(SAMPLE_CONTEXT)).toBe(SAMPLE_BINDING);
    const loaded = await loadLibrary(null, { world: "sample" });
    expect(loaded.binding?.id).toBe("sample");
    expect(loaded.library.entries.map((e) => e.id)).toContain("hotel-search");
    expect(loaded.sample?.added.length).toBeGreaterThan(0);
  });

  it("a project starts with no packaged composition, on either design system, even when the sample world is asked for", async () => {
    for (const c of [shadcnP, astryxP]) {
      const loaded = await loadLibrary(scopedStore(memory(), c), { world: "sample", binding: bindingFor(c) });
      expect(loaded.binding?.id).toBe(c.kind === "project" ? c.referenceId : "sample");
      expect(loaded.library.entries).toEqual([]);
      expect(loaded.issues).toEqual([]);
      expect(loaded.sample).toBeUndefined();
    }
  });

  it("a composition validates only under its own design system's binding", async () => {
    expect((await validated(shadcnDraft as never, bindingFor(shadcnP))).ok).toBe(true);
    expect((await validated(shadcnDraft as never, bindingFor(astryxP))).ok).toBe(false);
    expect((await validated(shadcnDraft as never)).ok).toBe(false);
    expect((await validated(astryxDraft as never, bindingFor(astryxP))).ok).toBe(true);
    expect((await validated(astryxDraft as never, bindingFor(shadcnP))).ok).toBe(false);
  });

  it("a project's stored draft is loaded by that project only; one that does not fit its binding is reported and kept", async () => {
    const base = memory();
    expect(writeRecord("drafts", { drafts: [shadcnDraft as never] }, scopedStore(base, shadcnP)).ok).toBe(true);
    expect(writeRecord("drafts", { drafts: [shadcnDraft as never] }, scopedStore(base, astryxP)).ok).toBe(true);
    const own = await loadLibrary(scopedStore(base, shadcnP), { binding: bindingFor(shadcnP) });
    expect(own.library.entries.map((e) => e.id)).toEqual(["notification-settings"]);
    const sample = await loadLibrary(scopedStore(base, SAMPLE_CONTEXT), { world: "sample" });
    expect(sample.library.entries.map((e) => e.id)).not.toContain("notification-settings");
    const misfit = await loadLibrary(scopedStore(base, astryxP), { binding: bindingFor(astryxP) });
    expect(misfit.library.entries).toEqual([]);
    expect(misfit.issues.join(" ")).toMatch(/draft notification-settings@1 on this device was left out/);
    // Reported, never deleted.
    expect(base.data.get(`composer.experimental.workspace.project.${astryxP.kind === "project" ? astryxP.id : ""}.drafts`)).toContain("notification-settings");
  });

  it("a shadcn composition is checked by shadcn's own rules and drawn from its own catalog", async () => {
    const binding = bindingFor(shadcnP);
    const governor = await governorFor("none", undefined, undefined, binding);
    const v = await validated(shadcnDraft as never, binding);
    if (!v.ok) throw new Error(v.issues.join("; "));
    const check = await checkVersion(governor, v.definition, null);
    expect(check.scenarios.map((s) => s.outcome)).toEqual(["ok"]);
    expect(check.approval).not.toBeNull();
    // The sample's rules (Astryx) refuse it: a card-header is not an Astryx component.
    const sampleGovernor = await governorFor("none");
    expect((await checkVersion(sampleGovernor, v.definition, null)).approval).toBeNull();
  });

  it("each binding promotes from its own reference's blocks", async () => {
    expect((await promotableBlocks(bindingFor(shadcnP))).map((b) => `${b.id}@${b.version}`)).toEqual(["records-table@1", "auth-form@1", "guide-steps@1"]);
    const astryx = await promotableBlocks(bindingFor(astryxP));
    const sample = await promotableBlocks();
    expect(astryx.map((b) => b.id)).toEqual(sample.map((b) => b.id));
    // Same ids, different design systems: the definitions differ.
    expect(JSON.stringify((await promotableBlocks(bindingFor(shadcnP)))[1])).not.toBe(JSON.stringify(astryx[1]));
  });
});
