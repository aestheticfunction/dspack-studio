/**
 * A6.2 independent review, probe 5: the planner's side-effect boundary, with the DEFAULT receiving environment.
 *
 * The traps are installed BEFORE the modules under review are loaded (dynamic import after `vi.resetModules()`), so
 * anything a module does while loading is seen as well as anything `planRestore` or `receivingEnv()` does when called.
 *
 * Two kinds of trap:
 *  1. Globals a browser gives a page (with `window` defined, as in a browser): localStorage, sessionStorage, indexedDB, fetch, XMLHttpRequest, WebSocket,
 *     EventSource, BroadcastChannel, navigator.sendBeacon, document, crypto.randomUUID, crypto.getRandomValues,
 *     Math.random. Reading the global at all is logged, not only calling it.
 *  2. Every exported function of the integrated modules that read or write device state or evidence: the storage
 *     module, the authority, the project store and registry, commitments, session, device data, project records and
 *     withdrawal. And the runtime module, where only `bindingFor` and `definitionIssues` may be called.
 *
 * Then negative controls: each trap is tripped deliberately by the reviewer and shown to have logged it.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../lib/toolchain.mjs";
import { astryxWorld, binding, clone, fourReader, mem, projectFile, rehash, scoped, shadcnWorld, Table, text, type Json, type Ref } from "./review-world";

const log: string[] = [];
const trapGlobal = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, {
    configurable: true,
    get() {
      log.push(`global:${name}`);
      return value;
    },
    set() {
      log.push(`global:${name}:set`);
    },
  });
const trapStore = (name: string) => ({
  getItem: (k: string) => (log.push(`${name}.getItem(${k})`), null),
  setItem: (k: string) => void log.push(`${name}.setItem(${k})`),
  removeItem: (k: string) => void log.push(`${name}.removeItem(${k})`),
  key: (i: number) => (log.push(`${name}.key(${i})`), null),
  clear: () => void log.push(`${name}.clear`),
  get length() {
    log.push(`${name}.length`);
    return 0;
  },
});
const trapFn = (name: string) =>
  function trapped(...args: unknown[]) {
    log.push(`${name}(${args.map((a) => (typeof a === "string" ? a : typeof a)).join(",")})`);
    throw new Error(`${name} is trapped`);
  };

/** Wrap every function export of a module so that calling (or constructing) it is logged, then passed through. */
const wrapModule = (name: string, actual: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(actual).map(([k, v]) => [
      k,
      typeof v === "function"
        ? new Proxy(v as (...a: unknown[]) => unknown, {
            apply: (target, self, args) => (log.push(`${name}.${k}`), Reflect.apply(target, self, args)),
            construct: (target, args, nt) => (log.push(`${name}.new ${k}`), Reflect.construct(target as never, args, nt)),
          })
        : v,
    ]),
  );
const WRAPPED = [
  ["storage", "../experimental/workspace/storage"],
  ["runtime", "../experimental/workspace/runtime"],
  ["authority", "../experimental/workspace/authority"],
  ["commitments", "../experimental/workspace/commitments"],
  ["session", "../experimental/workspace/session"],
  ["device-data", "../experimental/workspace/device-data"],
  ["project-records", "../experimental/workspace/project-records"],
  ["withdrawal", "../experimental/workspace/withdrawal"],
  ["eligibility", "../experimental/workspace/eligibility"],
  ["projects", "../app/projects"],
  ["project-registry", "../app/project-registry"],
] as const;

const originalRandom = Math.random;
beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});
afterAll(() => {
  Math.random = originalRandom;
  vi.restoreAllMocks();
});

describe("probe 5: the planner's side-effect boundary", () => {
  it("the default receiving environment and the planner touch nothing; and the traps do detect", async () => {
    const t = new Table("probe 5: planRestore with receivingEnv(), traps installed before the modules load");

    // ---- files to plan, built BEFORE the traps (the reviewer's own saving, through the real modules) ----
    const files: Array<[string, string]> = [];
    {
      const { packagedReferences } = await import("../experimental/portability/env");
      const { buildCompositionsSection } = await import("../experimental/portability/save");
      for (const ref of ["astryx", "shadcn"] as const) {
        const m = mem();
        const s = scoped(m, "prj", ref);
        await (ref === "astryx" ? astryxWorld : shadcnWorld)(s, "prj");
        const r = await buildCompositionsSection({ reference: ref, baseSha256: packagedReferences()[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(s), packaged: packagedReferences(), vocabulary: binding(ref).contract as Json });
        if (!r.ok) throw new Error("the world did not save");
        const good = projectFile(ref, r.section, undefined, { blockProvenance: { "block.one": { source: "kept" } } });
        files.push([`${ref}: a full saved project`, text(good)]);
        const bent = clone(good);
        bent.compositions.items[0].versions[0].contentHash = "0".repeat(64);
        files.push([`${ref}: one composition refused (a hash mismatch)`, text(bent)]);
        const unopenable = clone(good);
        unopenable.compositions.items[0].versions[0].definition.states[0].purpose = "an-intent-this-contract-lacks";
        rehash(unopenable.compositions.items[0]);
        files.push([`${ref}: one version that does not open here`, text(unopenable)]);
        const wrongSection = clone(good);
        wrongSection.compositions.hashForm = "sha256:other/9";
        files.push([`${ref}: the section refused`, text(wrongSection)]);
        const fabricated = clone(good);
        Object.assign(fabricated, { approvals: { records: [{ composition: "x", version: 1 }] }, authority: { key: "k" }, authorization: { withdrawn: [] }, checks: [{ ok: true }], restore: { state: "restored" } });
        files.push([`${ref}: fabricated outer approval and authority records`, text(fabricated)]);
        files.push([`${ref}: no section`, text(projectFile(ref, undefined))]);
      }
      files.push(["not JSON", "{{{"]);
      files.push(["JSON that is not a project file", JSON.stringify({ hello: 1 })]);
    }

    // ---- traps ----
    vi.resetModules();
    for (const [name, path] of WRAPPED) vi.doMock(path, async (original) => wrapModule(name, (await original()) as Record<string, unknown>));
    // The storage module reaches the browser's store as `window.localStorage` (storage.ts, browserStore): give it a
    // window, so that a default-store read lands on the trap instead of quietly finding no browser.
    Object.defineProperty(globalThis, "window", { configurable: true, value: globalThis });
    trapGlobal("localStorage", trapStore("localStorage"));
    trapGlobal("sessionStorage", trapStore("sessionStorage"));
    trapGlobal("indexedDB", { open: trapFn("indexedDB.open"), deleteDatabase: trapFn("indexedDB.deleteDatabase"), databases: trapFn("indexedDB.databases") });
    trapGlobal("fetch", trapFn("fetch"));
    trapGlobal("XMLHttpRequest", trapFn("XMLHttpRequest"));
    trapGlobal("WebSocket", trapFn("WebSocket"));
    trapGlobal("EventSource", trapFn("EventSource"));
    trapGlobal("BroadcastChannel", trapFn("BroadcastChannel"));
    trapGlobal("document", { cookie: "" });
    trapGlobal("caches", {});
    const uuid = vi.spyOn(globalThis.crypto, "randomUUID").mockImplementation(() => (log.push("crypto.randomUUID"), "00000000-0000-4000-8000-000000000000"));
    const random = vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation((a) => (log.push("crypto.getRandomValues"), a));
    Math.random = () => (log.push("Math.random"), 0.5);
    const now = vi.spyOn(Date, "now");

    // ---- the modules under review, loaded under the traps ----
    log.length = 0;
    const env = await import("../experimental/portability/env");
    const plan = await import("../experimental/portability/plan");
    const validate = await import("../experimental/portability/validate");
    const save = await import("../experimental/portability/save");
    const history = await import("../experimental/portability/history");
    await import("../experimental/portability/hash");
    await import("../experimental/portability/contract");
    t.row("loading the seven modules: nothing trapped was read or called", [], [...log]);

    log.length = 0;
    const receiving = env.receivingEnv();
    const packaged = env.packagedReferences();
    t.row("receivingEnv() and packagedReferences(): only the binding lookup", ["runtime.bindingFor"], [...new Set(log)]);
    t.row("packagedReferences() names both packaged systems and holds no store, id or function", [["astryx", "shadcn"], true], [Object.keys(packaged), Object.values(packaged).every((p) => JSON.stringify(Object.keys(p).sort()) === JSON.stringify(["baseSha256", "dspack", "label", "name", "version"]))]);

    const results: Json[] = [];
    for (const [label, body] of files) {
      log.length = 0;
      now.mockClear();
      const p = (await plan.planRestore(body, receiving)) as Json;
      results.push(p);
      const allowed = new Set(["runtime.bindingFor", "runtime.definitionIssues"]);
      t.row(`${label}: trapped globals and state modules touched while planning`, [], [...new Set(log)].filter((l) => !allowed.has(l)));
      t.row(`${label}: Date.now calls (the plan mints no timestamp)`, 0, now.mock.calls.length);
      if (p.ok) {
        t.row(`${label}: state is "planned"`, "planned", p.report.state);
        t.row(`${label}: the plan's keys`, [["binding", "ok", "project", "records", "report"], ["compositions", "refused", "release", "section", "state"], ["conversions", "drafts", "promotions", "versions"]], [Object.keys(p).sort(), Object.keys(p.report).sort(), Object.keys(p.records).sort()]);
        t.row(`${label}: the planned project has no id, and no conversion entry a project`, [false, true], ["id" in p.project, p.records.conversions.every((c: Json) => !("project" in c))]);
        // Nothing outside the authored definitions and the vocabulary says verified, authentic, approved, complete, restored, checked.
        const outside = JSON.stringify({ binding: p.binding, report: { ...p.report, compositions: p.report.compositions.map((c: Json) => ({ ...c, name: "" })) }, promotions: p.records.promotions, conversions: p.records.conversions.map((c: Json) => ({ ...c, screen: null, source: null })) });
        t.row(`${label}: the only completeness word is the copy's own previousBasesIncomplete flag`, (outside.match(/incomplete/gi) ?? []).length, (outside.match(/previousBasesIncomplete/g) ?? []).length);
        t.row(`${label}: no word of authenticity, verification, approval, completeness or restoration outside authored content`, [], outside.match(/verif|authentic|approv|(?<!in)complete|restored|trusted|signed|eligible|"checked"|evidence/gi) ?? []);
      } else t.row(`${label}: a refused file is exactly { ok: false, error }`, ["error", "ok"], Object.keys(p).sort());
    }
    t.row("across all planned files: crypto.randomUUID and crypto.getRandomValues never called", [0, 0], [uuid.mock.calls.length, random.mock.calls.length]);

    // The saver and the validator under the same traps, with a reader over a store in memory.
    {
      const m = mem();
      const s = scoped(m, "prj", "shadcn");
      // (the world is written through the wrapped storage module's writer by the reviewer: clear the log afterwards)
      await shadcnWorld(s, "prj");
      log.length = 0;
      const r = await save.buildCompositionsSection({ reference: "shadcn", baseSha256: packaged.shadcn.baseSha256, history: history.historyForSave(packaged.shadcn.baseSha256, null), read: fourReader(s), packaged, vocabulary: binding("shadcn").contract as Json });
      t.row("the saver under the same traps: saved, and nothing trapped touched (the reviewer's reader is not the wrapped module)", [true, []], [r.ok, [...new Set(log)]]);
      log.length = 0;
      if (r.ok) await validate.validateSection(r.section, binding("shadcn").contract as Json, packaged);
      t.row("the validator under the same traps: nothing trapped touched", [], [...new Set(log)]);
    }

    // ---- negative controls: each trap fires when the reviewer trips it ----
    const trip = async (label: string, expected: string, action: () => unknown) => {
      log.length = 0;
      try {
        await action();
      } catch {
        /* the traps throw */
      }
      t.row(`negative control: ${label}: logged`, true, log.some((l) => l.includes(expected)));
    };
    const g = globalThis as Json;
    await trip("localStorage.getItem", "localStorage.getItem(k)", () => g.localStorage.getItem("k"));
    await trip("merely reading the localStorage global", "global:localStorage", () => typeof g.localStorage);
    await trip("localStorage.setItem", "localStorage.setItem(k)", () => g.localStorage.setItem("k", "v"));
    await trip("sessionStorage.getItem", "sessionStorage.getItem(k)", () => g.sessionStorage.getItem("k"));
    await trip("indexedDB.open", "indexedDB.open(db)", () => g.indexedDB.open("db"));
    await trip("fetch", "fetch(https://example.invalid/)", () => g.fetch("https://example.invalid/"));
    await trip("XMLHttpRequest", "XMLHttpRequest", () => new g.XMLHttpRequest());
    await trip("WebSocket", "WebSocket", () => new g.WebSocket("wss://example.invalid"));
    await trip("crypto.randomUUID", "crypto.randomUUID", () => crypto.randomUUID());
    await trip("crypto.getRandomValues", "crypto.getRandomValues", () => crypto.getRandomValues(new Uint8Array(4)));
    await trip("Math.random", "Math.random", () => Math.random());
    const storage = await import("../experimental/workspace/storage");
    const runtime = await import("../experimental/workspace/runtime");
    const projects = await import("../app/projects");
    await trip("the storage module's reader (default store: the browser's)", "storage.readRecord", () => storage.readRecord("approvals"));
    await trip("…which then reaches for localStorage", "global:localStorage", () => storage.readRecord("approvals"));
    await trip("the storage module's writer", "storage.writeRecord", () => storage.writeRecord("view", { library: true } as never, mem().store));
    await trip("the runtime's check", "runtime.checkVersion", () => (runtime as Json).checkVersion());
    await trip("the runtime's library loader", "runtime.loadLibrary", () => (runtime as Json).loadLibrary());
    await trip("the project store", "projects.", () => (projects as Json)[Object.keys(projects).find((k) => typeof (projects as Json)[k] === "function")!]());
    // A receiving environment that does what the default must not: seen through planRestore.
    const leaky = { packaged, opens: async () => (g.localStorage.getItem("composer.experimental.workspace.approvals"), g.fetch("https://example.invalid/"), true) };
    await trip("a leaky environment given to planRestore: its storage read", "localStorage.getItem(composer.experimental.workspace.approvals)", () => plan.planRestore(files[0]![1], leaky as never));
    await trip("a leaky environment given to planRestore: its network call", "fetch(", () => plan.planRestore(files[0]![1], leaky as never));
    // A planner that minted an id would trip this:
    await trip("minting a project id as projects.ts does", "crypto.randomUUID", () => crypto.randomUUID());

    t.seen("files planned", files.length);
    t.seen("plans that were ok", results.filter((r) => r.ok).length);
    t.write("p5-planner-side-effects.txt");
    expect(t.failed).toBe(0);
  });
});
