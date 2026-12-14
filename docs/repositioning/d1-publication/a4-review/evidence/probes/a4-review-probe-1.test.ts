/**
 * A4 INDEPENDENT REVIEW PROBE 1 (not part of the candidate): declaration integrity and reference attribution.
 *
 * Records PASS / FAIL / OBS lines instead of stopping at the first failure, so one run gives the full picture.
 * Real composer-core functions, the real workspace loader and the real expander; nothing mocked.
 */
import { afterAll, beforeAll, describe, it, vi } from "vitest";
import { writeFileSync } from "node:fs";
import {
  dataFieldUses,
  dataReferences,
  declareDataField,
  evaluatePayload,
  expandInstance,
  itemPayloads,
  removeDataField,
  selectState,
  unresolvedReferences,
  validateInstanceInput,
  type CompositionDefinition,
} from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { declarationProblem, fieldNameFrom } from "./data-fields";
import { plainDataIssue } from "./authoring";
import { bindingFor, loadLibrary, validated } from "./runtime";
import { SAMPLE_CONTEXT, type WorkspaceContext } from "./context";
import type { KeyValueStore } from "./storage";

type Json = Record<string, any>;
const OUT: string[] = [];
const rec = (id: string, ok: boolean | "obs", detail: unknown) => OUT.push(`${ok === true ? "PASS" : ok === false ? "FAIL" : "OBS "} ${id}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
beforeAll(() => vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));
afterAll(() => writeFileSync(process.env.PROBE_OUT_1 ?? "/tmp/claude-0/s/411229861748/scratchpad/probe-1.txt", OUT.join("\n") + "\n"));

function memory(): KeyValueStore {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, String(v)), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null } as unknown as KeyValueStore;
}
const ctx: WorkspaceContext = SAMPLE_CONTEXT;

/** A packaged Sample draft, as the workspace loads it (estimate-review: three states, a repeat, refused scenario). */
async function sampleDraft(id: string): Promise<CompositionDefinition> {
  const loaded = await loadLibrary(memory(), { world: "sample", binding: bindingFor(ctx) });
  const e = loaded.library.entry(id)!;
  return structuredClone((e.draft ?? e.approved)!) as CompositionDefinition;
}
const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

describe("A: declaration integrity", () => {
  it("each kind, ordering, bounds, names, examples, atomicity", async () => {
    const base = await sampleDraft("estimate-review");
    const binding = bindingFor(ctx);
    // Each of the four kinds, read back by the real loader.
    const kinds: Array<[string, any, unknown]> = [
      ["text", { name: "headline", kind: "text", required: true }, "Hello"],
      ["number", { name: "seats", kind: "number", required: true, minimum: 0, maximum: 10 }, 0],
      ["boolean", { name: "confirmed", kind: "boolean", required: true }, false],
      ["list", { name: "slots", kind: "list", maxItems: 3, items: [{ name: "label", kind: "text" }, { name: "count", kind: "number" }] }, []],
    ];
    for (const [k, d, ex] of kinds) {
      const draft = structuredClone(base);
      const r = declareDataField(draft, d, ex);
      const v = r.ok ? await validated(draft, binding) : { ok: false as const, issues: ["not declared"] };
      const everyExample = draft.scenarios.every((s) => Object.hasOwn(s.data, d.name) && sameJson(s.data[d.name], ex));
      rec(`A.kind.${k}`, r.ok && v.ok && everyExample, { declared: r, loader: v.ok ? "ok" : v.issues, everyExample, spec: draft.data.find((p) => p.name === d.name) });
    }
    // false and 0 survive (not treated as absent).
    {
      const draft = structuredClone(base);
      declareDataField(draft, { name: "flag", kind: "boolean", required: true }, false);
      declareDataField(draft, { name: "zero", kind: "number", required: true, minimum: 0, maximum: 5 }, 0);
      rec("A.falsy-values", draft.scenarios.every((s) => s.data.flag === false && s.data.zero === 0), draft.scenarios.map((s) => ({ flag: s.data.flag, zero: s.data.zero })));
    }
    // Required ordering: estimate-review's data are [estimates req, selection opt?, blocker opt?]; a required one goes after the last required.
    {
      const draft = structuredClone(base);
      const before = draft.data.map((p) => `${p.name}${p.required ? "*" : ""}`);
      declareDataField(draft, { name: "reqNew", kind: "text", required: true }, "x");
      declareDataField(draft, { name: "optNew", kind: "text", required: false });
      const after = draft.data.map((p) => `${p.name}${p.required ? "*" : ""}`);
      const firstOptional = after.findIndex((n) => !n.endsWith("*"));
      const lastRequired = after.map((n) => n.endsWith("*")).lastIndexOf(true);
      const v = await validated(draft, binding);
      rec("A.required-order", v.ok && (firstOptional === -1 || lastRequired < firstOptional) && after.at(-1) === "optNew", { before, after, loader: v.ok ? "ok" : v.issues });
    }
    // Optional without an example: no example changes. With one: every example.
    {
      const draft = structuredClone(base);
      const examples = structuredClone(draft.scenarios);
      declareDataField(draft, { name: "note", kind: "text", required: false });
      rec("A.optional-no-example", sameJson(draft.scenarios, examples), "examples byte-identical");
      declareDataField(draft, { name: "memo", kind: "text", required: false }, "m");
      rec("A.optional-with-example", draft.scenarios.every((s) => s.data.memo === "m"), "written to every example");
    }
    // Refusals, each leaving the draft byte-identical.
    const refusals: Array<[string, any, unknown]> = [
      ["bad-name-upper", { name: "Customer", kind: "text", required: true }, "x"],
      ["bad-name-digit", { name: "1x", kind: "text", required: true }, "x"],
      ["bad-name-hyphen", { name: "a-b", kind: "text", required: true }, "x"],
      ["empty-name", { name: "", kind: "text", required: true }, "x"],
      ["reserved-block", { name: "block", kind: "text", required: true }, "x"],
      ["reserved-v", { name: "v", kind: "text", required: true }, "x"],
      ["proto-constructor", { name: "constructor", kind: "text", required: true }, "x"],
      ["proto-toString", { name: "toString", kind: "text", required: true }, "x"],
      ["duplicate-data", { name: "blocker", kind: "text", required: false }, undefined],
      ["repeat-item-name", { name: "estimate", kind: "text", required: false }, undefined],
      ["text-maxLength-0", { name: "t", kind: "text", required: true, maxLength: 0 }, "x"],
      ["text-maxLength-fraction", { name: "t", kind: "text", required: true, maxLength: 2.5 }, "x"],
      ["text-too-long", { name: "t", kind: "text", required: true, maxLength: 3 }, "abcd"],
      ["text-empty-required", { name: "t", kind: "text", required: true }, ""],
      ["text-number-value", { name: "t", kind: "text", required: true }, 5],
      ["required-no-example", { name: "t", kind: "text", required: true }, undefined],
      ["int-min-gt-max", { name: "n", kind: "number", required: true, minimum: 5, maximum: 1 }, 3],
      ["int-fraction", { name: "n", kind: "number", required: true }, 1.5],
      ["int-out-of-bounds", { name: "n", kind: "number", required: true, minimum: 0, maximum: 10 }, 11],
      ["int-string", { name: "n", kind: "number", required: true }, "3"],
      ["bool-string", { name: "b", kind: "boolean", required: true }, "true"],
      ["list-no-items", { name: "l", kind: "list", items: [] }, []],
      ["list-dup-item", { name: "l", kind: "list", items: [{ name: "a", kind: "text" }, { name: "a", kind: "number" }] }, []],
      ["list-bad-item-name", { name: "l", kind: "list", items: [{ name: "A b", kind: "text" }] }, []],
      ["list-proto-item", { name: "l", kind: "list", items: [{ name: "constructor", kind: "text" }] }, []],
      ["list-bool-item", { name: "l", kind: "list", items: [{ name: "a", kind: "boolean" }] }, []],
      ["list-maxItems-0", { name: "l", kind: "list", maxItems: 0, items: [{ name: "a", kind: "text" }] }, []],
      ["list-over-max", { name: "l", kind: "list", maxItems: 1, items: [{ name: "a", kind: "text" }] }, [{ a: "x" }, { a: "y" }]],
      ["list-partial-item", { name: "l", kind: "list", items: [{ name: "a", kind: "text" }, { name: "b", kind: "number" }] }, [{ a: "x" }]],
      ["list-extra-item-field", { name: "l", kind: "list", items: [{ name: "a", kind: "text" }] }, [{ a: "x", z: 1 }]],
      ["list-empty-text-item", { name: "l", kind: "list", items: [{ name: "a", kind: "text" }] }, [{ a: "" }]],
      ["list-not-array", { name: "l", kind: "list", items: [{ name: "a", kind: "text" }] }, { a: "x" }],
      ["unknown-kind", { name: "k", kind: "date", required: true }, "x"],
    ];
    for (const [id, d, ex] of refusals) {
      const draft = structuredClone(base);
      const before = JSON.stringify(draft);
      const r = declareDataField(draft, d, ex);
      rec(`A.refuse.${id}`, !r.ok && JSON.stringify(draft) === before, r.ok ? "ACCEPTED" : r.reason);
    }
    // A list item reserved name at item level: the schema reserves only top-level names, so "block" inside an item is fine.
    {
      const draft = structuredClone(base);
      const r = declareDataField(draft, { name: "l", kind: "list", items: [{ name: "block", kind: "text" }] }, [{ block: "x" }]);
      const v = r.ok ? await validated(draft, binding) : null;
      rec("A.item-name-block", "obs", { declared: r.ok, loader: v ? (v.ok ? "ok" : v.issues) : null });
    }
    // Collision with a parameter: hotel-search has a parameter "title".
    {
      const hs = await sampleDraft("hotel-search");
      const r = declareDataField(hs, { name: "title", kind: "text", required: false });
      rec("A.refuse.parameter-collision", !r.ok, r.ok ? "ACCEPTED" : r.reason);
    }
    // Maximum permitted items: exactly maxItems is accepted.
    {
      const draft = structuredClone(base);
      const r = declareDataField(draft, { name: "l", kind: "list", maxItems: 2, items: [{ name: "a", kind: "text" }] }, [{ a: "x" }, { a: "y" }]);
      rec("A.list-at-max", r.ok, r);
    }
  });

  it("the UI's name normalisation never overwrites another declaration", async () => {
    const base = await sampleDraft("estimate-review");
    const cases = ["Customer name", "customer NAME", "  customer   name  ", "Customer-Name", "Total due (USD)", "ID", "Block", "Été", "2nd line", "日本", "To string", "estimates", "Estimates"];
    rec("A.normalise", "obs", cases.map((c) => `${JSON.stringify(c)} -> ${JSON.stringify(fieldNameFrom(c))}`).join("; "));
    // Two labels that normalise to one name: the second is refused, the first kept.
    const draft = structuredClone(base);
    const first = declareDataField(draft, { name: fieldNameFrom("Customer name"), kind: "text", required: true }, "Ada");
    const label2 = "customer NAME";
    const d2 = { name: fieldNameFrom(label2), kind: "text" as const, required: true };
    const problem = declarationProblem(draft, label2, d2, "Grace", plainDataIssue);
    const before = JSON.stringify(draft);
    const second = declareDataField(draft, d2, "Grace");
    rec("A.normalise-no-overwrite", first.ok && !!problem && !second.ok && JSON.stringify(draft) === before && draft.scenarios.every((s) => s.data.customerName === "Ada"), { problem, second });
    // A label naming an existing list ("Estimates") is refused, not merged.
    const p3 = declarationProblem(draft, "Estimates", { name: fieldNameFrom("Estimates"), kind: "list", items: [{ name: "a", kind: "text" }] }, [], plainDataIssue);
    rec("A.normalise-existing-list", !!p3, p3);
    // A label that normalises to nothing.
    const p4 = declarationProblem(draft, "日本", { name: fieldNameFrom("日本"), kind: "text", required: true }, "x", plainDataIssue);
    rec("A.normalise-empty", !!p4, p4);
  });

  it("several examples, including intentionally refused ones", async () => {
    const base = await sampleDraft("hotel-results");
    const draft = structuredClone(base);
    const r = declareDataField(draft, { name: "badge", kind: "text", required: true }, "Best value");
    const allGot = draft.scenarios.map((s) => ({ id: s.id, expect: s.expect, got: s.data.badge }));
    // Expectations and the other values of every example are unchanged.
    const unchanged = draft.scenarios.every((s, i) => s.expect === base.scenarios[i]!.expect && s.refusedBy === base.scenarios[i]!.refusedBy && sameJson({ ...s.data, badge: undefined }, { ...base.scenarios[i]!.data, badge: undefined }));
    rec("A.multi-example.same-value", r.ok && unchanged && allGot.every((g) => g.got === "Best value"), allGot);
    // Each example's data still validates (the refused one is refused by a rule, not by its data).
    const issues = draft.scenarios.map((s) => ({ id: s.id, issues: validateInstanceInput(draft, {}, s.data as Json) }));
    rec("A.multi-example.validate", issues.every((i) => i.issues.length === 0), issues);
  });
});

/** A synthetic definition reading its data in every shape the runtime evaluates (not loaded; core functions only). */
function synthetic(): CompositionDefinition {
  const str = (name: string, required = false) => ({ name, type: "string", maxLength: 40, ...(required ? { required: true } : {}) });
  return {
    id: "probe",
    version: 1,
    status: "draft",
    name: "Probe",
    summary: "Probe",
    parameters: [],
    data: [
      str("t1", true), str("t4", true),
      { name: "b1", type: "boolean", required: true },
      { name: "n1", type: "integer", minimum: 0, maximum: 9, required: true },
      { name: "L1", type: "array", maxItems: 5, required: true, items: { type: "object", props: [str("name", true), { name: "n", type: "integer", minimum: 0, maximum: 9, required: true }] } },
      { name: "L2", type: "array", maxItems: 5, required: true, items: { type: "object", props: [str("name", true), { name: "n", type: "integer", minimum: 0, maximum: 9, required: true }] } },
      { name: "L4", type: "array", maxItems: 5, required: true, items: { type: "object", props: [str("id", true), str("name", true)] } },
      str("t2"), str("t3"), str("t5"), str("t6"), str("t7"), str("t8"), str("t9"), str("g1"), str("p1"), str("u1"),
      { name: "e1", type: "boolean" },
      { name: "L3", type: "array", maxItems: 5, items: { type: "object", props: [str("name", true)] } },
      { name: "sel", type: "object", props: [str("name", true), str("code")] },
    ] as any,
    inputs: [],
    actions: [
      { name: "send", node: "send", states: ["main", "alt"], payload: { a: { $prop: "p1" }, b: "literal", c: { $prop: "sel.code" } } },
      { name: "pick", node: "pick", states: ["main"], repeat: { list: "rows4", each: "L4", as: "r4", witness: ["r4.name"] }, payload: { id: { $prop: "r4.id" } } },
    ] as any,
    states: [
      { id: "alt", purpose: "p", guard: { all: [{ present: "g1" }, { minItems: { path: "L3", min: 1 } }] }, template: { component: "card", children: [{ component: "text", text: "alt" }] } },
      {
        id: "main",
        purpose: "p",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", text: { $prop: "t1" } },
            { component: "text", text: { $prop: "t3", default: "fallback" } },
            { component: "text", text: { $concat: ["Hi ", { $prop: "t4" }, " #", { $prop: "n1" }] } },
            { component: "list", props: { items: [{ label: { $prop: "t2" } }, { label: "fixed" }] } },
            { component: "list", props: { rows: { $map: "L1", as: "x", value: { label: { $prop: "x.name" }, k: { $index: "x" } } } } },
            { component: "text", text: { $case: "e1", map: { true: "Yes", false: { $prop: "t9" } }, default: "?" } },
            { component: "list", id: "rows", children: [{ $each: "L2", as: "row", children: [{ component: "text", text: { $prop: "row.name" } }] }] },
            { component: "list", id: "rows4", children: [{ $each: "L4", as: "r4", children: [{ component: "button", id: "pick", text: { $prop: "r4.name" } }] }] },
            { $if: "b1", children: [{ component: "text", text: { $prop: "t5" } }], else: [{ component: "text", text: { $prop: "t6" } }] },
            { $if: { $eq: [{ $prop: "n1" }, 3] }, children: [{ component: "text", text: "three" }] },
            { component: "text", id: { $concat: ["el-", { $prop: "t7" }] }, text: "id" },
            { component: "text", text: { $prop: "sel.name" } },
            { component: "button", id: "send", text: "Send" },
          ],
        },
      },
    ] as any,
    scenarios: [],
  } as unknown as CompositionDefinition;
}

const baseData = (): Json => ({ t1: "a", t4: "b", b1: true, n1: 3, L1: [{ name: "l1", n: 1 }], L2: [{ name: "l2", n: 2 }], L4: [{ id: "i4", name: "n4" }], t2: "c", t3: "d", t5: "e", t6: "f", t7: "g", t8: "h", t9: "i", g1: "j", p1: "k", u1: "l", e1: true, L3: [{ name: "m" }], sel: { name: "s", code: "C" } });

/** Everything the runtime makes observable from one data set: each state the data can select, its expansion, every payload. */
function observe(c: CompositionDefinition, data: Json): string {
  const out: Json = { selected: selectState(c, data).ok ? (selectState(c, data) as any).state.id : null };
  for (const s of c.states) {
    const e = expandInstance(c, { data, state: s.id, reference: { name: "Astryx" } });
    out[s.id] = e.ok ? e.surface : `${e.stage}: ${e.reason}`;
  }
  for (const a of c.actions) out[`payload:${a.name}`] = a.repeat ? itemPayloads(a, data) : evaluatePayload(a.payload, data);
  return JSON.stringify(out);
}

/** A different valid value for each field: strings changed, numbers moved, booleans flipped, lists and objects altered. */
function vary(spec: Json, value: unknown): unknown[] {
  if (spec.type === "string") return value === undefined ? ["zz"] : [`${String(value)}z`, undefined];
  if (spec.type === "integer") return [value === spec.minimum ? spec.maximum : spec.minimum];
  if (spec.type === "boolean") return [!value, undefined];
  if (spec.type === "array") {
    const list = (value ?? []) as Json[];
    const mutated = list.map((it) => Object.fromEntries(Object.entries(it).map(([k, v]) => [k, typeof v === "string" ? `${v}z` : typeof v === "number" ? (v === 0 ? 1 : 0) : v])));
    return [[], mutated, [...list, ...list].slice(0, spec.maxItems ?? 2)];
  }
  if (spec.type === "object") return [Object.fromEntries(Object.entries((value ?? {}) as Json).map(([k, v]) => [k, typeof v === "string" ? `${v}z` : v]))];
  return [];
}

describe("B: reference attribution agrees with the runtime", () => {
  it("synthetic definition: every shape, both branches, ids, guards, payloads, witnesses", () => {
    const c = synthetic();
    const refs = dataReferences(c);
    rec("B.refs", "obs", refs.map((r) => `${r.place.kind}:${r.path}${r.item ? `(item ${r.item})` : ""}=>${r.field}${r.resolved ? "" : "!unresolved"}`).join(", "));
    const expectUsed: Record<string, string[]> = {
      t1: ["content"], t3: ["content"], t4: ["content"], n1: ["content", "condition"], t2: ["content"], L1: ["content"], e1: ["content"],
      L2: ["repeat", "content"], L4: ["repeat", "content", "action-repeat", "payload"], b1: ["condition"], t5: ["content"], t6: ["content"], t7: ["content"],
      g1: ["guard"], L3: ["guard"], p1: ["payload"], sel: ["content", "payload"],
    };
    for (const [f, kinds] of Object.entries(expectUsed)) {
      const got = [...new Set(dataFieldUses(c, f).map((u) => u.place.kind))].sort();
      rec(`B.uses.${f}`, kinds.every((k) => got.includes(k)), got);
    }
    // t9 sits inside $case's map, which the runtime returns literally: not a reference. t8 and u1 are read by nothing.
    for (const f of ["t9", "t8", "u1"]) rec(`B.unused.${f}`, dataFieldUses(c, f).length === 0, dataFieldUses(c, f).map((u) => u.place.kind));
    rec("B.no-unresolved", unresolvedReferences(c).length === 0, unresolvedReferences(c).map((r) => r.path));
    // Item attribution through $map, $each and the repeated action's witness.
    const items = (f: string) => [...new Set(dataFieldUses(c, f).map((u) => u.item).filter(Boolean))].sort();
    rec("B.items.L1", sameJson(items("L1"), ["name"]), items("L1"));
    rec("B.items.L2", sameJson(items("L2"), ["name"]), items("L2"));
    rec("B.items.L4", sameJson(items("L4"), ["id", "name"]), items("L4"));
  });

  it("differential: a field nothing reads never changes what the runtime makes observable", () => {
    const c = synthetic();
    const data = baseData();
    const base = observe(c, data);
    rec("B.diff.base-expands", !base.includes("data:") && !base.includes("expand:"), base.slice(0, 200));
    for (const spec of c.data as Json[]) {
      const uses = dataFieldUses(c, spec.name);
      let changed = false;
      for (const v of vary(spec, data[spec.name])) {
        const next = { ...data };
        if (v === undefined) {
          if (spec.required) continue;
          delete next[spec.name];
        } else next[spec.name] = v;
        if (validateInstanceInput(c, {}, next).length > 0) continue;
        if (observe(c, next) !== base) changed = true;
      }
      if (uses.length === 0) rec(`B.diff.${spec.name}`, !changed, changed ? "MISSED: unused by dataReferences, but the runtime output changes" : "unused, and output unchanged");
      else rec(`B.diff.${spec.name}`, changed ? true : "obs", changed ? `used (${uses.length}) and output changes` : `used (${uses.map((u) => u.place.kind)}) but no observable change for these variations`);
    }
  });

  it("differential over the packaged Sample: removing any field the editor allows to be removed changes nothing drawn", async () => {
    const loaded = await loadLibrary(memory(), { world: "sample", binding: bindingFor(ctx) });
    let checked = 0;
    for (const e of loaded.library.entries) {
      for (const def of e.versions) {
        const c = structuredClone(def) as CompositionDefinition;
        for (const spec of c.data as Json[]) {
          const uses = dataFieldUses(c, spec.name);
          for (const s of c.scenarios.filter((x) => x.expect === "ok")) {
            const data = s.data as Json;
            const base = observe(c, data);
            for (const v of vary(spec, data[spec.name])) {
              const next = { ...data };
              if (v === undefined) {
                if (spec.required) continue;
                delete next[spec.name];
              } else next[spec.name] = v;
              if (validateInstanceInput(c, {}, next).length > 0) continue;
              checked++;
              const changed = observe(c, next) !== base;
              if (uses.length === 0 && changed) rec(`B.sample.${c.id}@${c.version}.${spec.name}`, false, `MISSED in scenario ${s.id}`);
            }
          }
          // Removal is refused exactly when something reads the field.
          const copy = structuredClone(c);
          const r = removeDataField(copy, spec.name);
          if (r.ok === uses.length > 0) rec(`B.sample.remove.${c.id}@${c.version}.${spec.name}`, false, { r, uses: uses.length });
        }
      }
    }
    rec("B.sample.differential", true, `${checked} valid single-field variations across the Sample; any miss is listed above as FAIL`);
  });
});
