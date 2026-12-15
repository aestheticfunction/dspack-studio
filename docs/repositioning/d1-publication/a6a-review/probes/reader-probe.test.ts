/**
 * A6a independent review: the shared reader and the writer, probed directly.
 *
 * Not part of the candidate. Copied into apps/composer/app/ of a scratch worktree and run with vitest, once on the
 * candidate (3195e62) and once on main (4e63493). It asserts nothing about A6a's intent: it records what
 * `parseProjectImport` and `buildProjectExport` return for a fixed list of files, to A6A_PROBE_OUT, so the two
 * records can be compared. `compositionsInFile` is read through `parseProjectImport`'s result, so the same file runs
 * on main, where the result has no `compositions` key.
 */
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import * as portability from "./project-portability";
import type { ProjectVocab } from "./projects";
import shadcnContract from "../shadcn-v3-project/shadcn-ui.dspack.json";
import shadcnProfile from "../shadcn-v3-project/shadcn-v3.profile.json";

const { buildProjectExport, parseProjectImport } = portability;
const vocab: ProjectVocab = { contract: shadcnContract as never, profile: shadcnProfile as never, previewRegistry: "shadcn" };
const flow = { id: "flow.flow-1", name: "Order walkthrough", description: "d", steps: [{ id: "step.a", title: "A", surfaceId: "ex.order-detail-summary" }] };
const base = { name: "Portable", description: "d", vocab, exportedAt: "2026-08-11T00:00:00.000Z" };
const good = () => buildProjectExport({ ...base, flows: [flow] } as never) as unknown as Record<string, unknown>;
const item = { definition: { id: "a6a-probe-order-summary", name: "Order summary", version: 2, status: "approved" }, contentHash: "sha256:a6a-probe-00", finalized: [1] };
const B = "0".repeat(64);
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** Every `compositions` value probed. `undefined` means: no such key. */
const SECTIONS: Array<[string, unknown]> = [
  ["(no key)", undefined],
  ["null", null],
  ["[]", []],
  ["{}", {}],
  ["{items: []}", { items: [] }],
  ["intended shape, items: []", { reference: "shadcn", baseSha256: B, items: [] }],
  ["intended shape, one item", { reference: "shadcn", baseSha256: B, items: [item] }],
  ["intended shape, two items", { reference: "shadcn", baseSha256: B, items: [item, { ...item, definition: { ...item.definition, id: "a6a-probe-refund" } }] }],
  ["{items: [item]} (no reference)", { items: [item] }],
  // items: [] beside other properties
  ["{items: [], drafts: [item]}", { items: [], drafts: [item] }],
  ["{items: [], definitions: {a: item}}", { items: [], definitions: { a: item } }],
  ["{items: [], conversions: [{composition: 'x'}]}", { items: [], conversions: [{ composition: "x" }] }],
  ["{items: [], compositions: [item]}", { items: [], compositions: [item] }],
  ["{items: [], reference: 'a6a-probe-material'}", { items: [], reference: "a6a-probe-material" }],
  ["{items: [], note: 'x'}", { items: [], note: "x" }],
  // unreadable or unrecognized
  ["string", "a6a-probe three compositions"],
  ["empty string", ""],
  ["number 3", 3],
  ["number 0", 0],
  ["true", true],
  ["false", false],
  ["[item] (bare list)", [item]],
  ["[null]", [null]],
  ["[[]]", [[]]],
  ["{items: 'all'}", { items: "all" }],
  ["{items: null}", { items: null }],
  ["{items: {}}", { items: {} }],
  ["{items: {a: item}}", { items: { a: item } }],
  ["{items: null, reference, baseSha256}", { reference: "shadcn", baseSha256: B, items: null }],
  ["{reference, baseSha256} (no items)", { reference: "shadcn", baseSha256: B }],
  ["{Items: [item]} (wrong case)", { Items: [item] }],
  ["{items: [null]}", { items: [null] }],
  ["{items: [{}]}", { items: [{}] }],
  ["{items: [[]]}", { items: [[]] }],
  ["{items: ['']}", { items: [""] }],
  ["{definitions: []}", { definitions: [] }],
  ["{version: 2}", { version: 2 }],
];

/** Files the reader refuses today, each tried with and without a populated section. */
const FAULTS: Array<[string, (f: Record<string, unknown>) => unknown]> = [
  ["format 0.2", (f) => ({ ...f, composerProjectExport: "0.2" })],
  ["format missing", (f) => { const { composerProjectExport: _, ...rest } = f; return rest; }],
  ["format number 0.1", (f) => ({ ...f, composerProjectExport: 0.1 })],
  ["top level is a list", (f) => [f]],
  ["top level is null", () => null],
  ["contract missing", (f) => { const { contract: _, ...rest } = f; return rest; }],
  ["contract a string", (f) => ({ ...f, contract: "none" })],
  ["contract without components", (f) => ({ ...f, contract: { name: "x" } })],
  ["profile missing", (f) => { const { profile: _, ...rest } = f; return rest; }],
  ["profile a list", (f) => ({ ...f, profile: [] })],
  ["profile that does not load", (f) => ({ ...f, profile: { nope: true } })],
  ["flows not a list", (f) => ({ ...f, flows: "three" })],
  ["flows with a malformed flow", (f) => ({ ...f, flows: [{ id: "x" }] })],
  ["flows with a step missing surfaceId", (f) => ({ ...f, flows: [{ id: "flow.a", name: "A", steps: [{ id: "s", title: "t" }] }] })],
];

const strip = (r: Record<string, unknown>) => {
  // The reading is A6a's one addition to the result; everything else is compared between the two builds.
  const { compositions, ...rest } = r;
  return { reading: compositions ?? "(no such key in the result)", restKeys: Object.keys(rest).sort(), restSha: sha(JSON.stringify(rest)) };
};

describe("A6a review probe", () => {
  it("records the reader's and the writer's behaviour", () => {
    const out: Record<string, unknown> = {};

    out.sections = SECTIONS.map(([label, value]) => {
      const f = good();
      if (value !== undefined) f.compositions = value;
      const text = JSON.stringify(f);
      const r = parseProjectImport(text) as unknown as Record<string, unknown>;
      const resultText = JSON.stringify(r);
      return {
        label,
        ok: r.ok,
        ...(r.ok ? strip(r) : { error: r.error }),
        // Does anything of the section reach the result? (definition id, hash, and the section's own words)
        leaks: resultText.includes("a6a-probe"),
      };
    });

    out.refusals = FAULTS.flatMap(([label, fault]) =>
      ([["without a section", undefined], ["with a populated section", { reference: "shadcn", baseSha256: B, items: [item] }], ["with an unreadable section", "a6a-probe three compositions"]] as Array<[string, unknown]>).map(([how, section]) => {
        const f = good();
        if (section !== undefined) f.compositions = section;
        const r = parseProjectImport(JSON.stringify(fault(f))) as unknown as Record<string, unknown>;
        return { label, how, ok: r.ok, error: r.error ?? null, keys: Object.keys(r).sort() };
      }),
    );
    out.notJson = [parseProjectImport("{ not json"), parseProjectImport(""), parseProjectImport('{"compositions":[1], nope'), parseProjectImport('"a string"'), parseProjectImport("42")];

    // The writer: the same input on both builds, and what it does when handed compositions.
    const full = buildProjectExport({ ...base, flows: [flow], blockProvenance: { "ex.chat-1": { v: 1 } } } as never);
    const handed = buildProjectExport({ ...base, flows: [flow], compositions: { reference: "shadcn", baseSha256: B, items: [item] } } as never);
    const bare = buildProjectExport({ ...base } as never);
    out.writer = {
      version: portability.PROJECT_EXPORT_VERSION,
      fullKeys: Object.keys(full),
      fullSha: sha(JSON.stringify(full)),
      handedKeys: Object.keys(handed),
      handedSha: sha(JSON.stringify(handed)),
      bareKeys: Object.keys(bare),
      bareSha: sha(JSON.stringify(bare)),
      anyCompositionsKey: [full, handed, bare].some((e) => JSON.stringify(e).includes('"compositions"')),
    };

    // A round trip of the writer's own output, with a section added by hand in between: what comes back out.
    const withSection = { ...good(), compositions: { reference: "shadcn", baseSha256: B, items: [item] } };
    const r = parseProjectImport(JSON.stringify(withSection));
    if (r.ok) {
      const again = buildProjectExport({ name: r.name, description: r.description, vocab: r.vocab, exportedAt: base.exportedAt, flows: r.flows });
      const plain = parseProjectImport(JSON.stringify(good()));
      const plainAgain = plain.ok ? buildProjectExport({ name: plain.name, description: plain.description, vocab: plain.vocab, exportedAt: base.exportedAt, flows: plain.flows }) : null;
      out.roundTrip = { keys: Object.keys(again), hasCompositions: "compositions" in again, mentionsProbe: JSON.stringify(again).includes("a6a-probe"), equalsTheSameFileWithoutASection: JSON.stringify(again) === JSON.stringify(plainAgain), sha: sha(JSON.stringify(again)) };
    }

    out.exports = Object.keys(portability).sort();
    // The texts, where the build has them.
    const p = portability as unknown as Record<string, unknown>;
    out.texts = {
      sentence: p.COMPOSITIONS_NOT_KEPT ?? null,
      notice: typeof p.importedWithoutCompositionsNotice === "function" ? (p.importedWithoutCompositionsNotice as (n: string) => string)("Checkout copy") : null,
      warning: typeof p.compositionsNotKeptWarning === "function" ? (p.compositionsNotKeptWarning as (n: string) => string)("Checkout copy") : null,
    };

    writeFileSync(process.env.A6A_PROBE_OUT ?? "/dev/null", JSON.stringify(out, null, 1) + "\n");
    expect(true).toBe(true);
  });
});
