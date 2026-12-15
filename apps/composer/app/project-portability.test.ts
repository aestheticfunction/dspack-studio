import { describe, expect, it } from "vitest";
import { COMPOSITIONS_NOT_KEPT, PROJECT_EXPORT_VERSION, buildProjectExport, compositionsNotKeptWarning, importedWithoutCompositionsNotice, parseProjectImport } from "./project-portability";
import type { ProjectVocab } from "./projects";
import shadcnContract from "../shadcn-v3-project/shadcn-ui.dspack.json";
import shadcnProfile from "../shadcn-v3-project/shadcn-v3.profile.json";

/**
 * P4 Phase A — flows travel in the project file (fail-first).
 *
 * F6 (ratified): the export version STAYS "0.1" and `flows` is an additive
 * optional top-level field. The measured compat behavior this rests on:
 * current builds pass-but-drop unknown top-level fields, so a flows-bearing
 * file imports cleanly (minus flows) into stale builds, while THIS build
 * round-trips them — and, per the profile-gate precedent, a flows field that
 * is PRESENT but malformed fails the import closed with a plain reason.
 */

const vocab: ProjectVocab = {
  contract: shadcnContract as unknown as Record<string, unknown>,
  profile: shadcnProfile as unknown as Record<string, unknown>,
  previewRegistry: "shadcn",
};

const flow = {
  id: "flow.flow-1",
  name: "Order walkthrough",
  description: "Review the order, then confirm the deletion.",
  steps: [
    // The step's sentence (V5.0 D4) travels with it.
    { id: "step.review-the-order", title: "Review the order", surfaceId: "ex.order-detail-summary", description: "Check the order before it ships.", advanceOn: ["download_invoice"] },
    { id: "step.delete-the-account", title: "Delete the account", surfaceId: "ex.delete-account-confirmation", terminal: true },
  ],
};

const baseInput = { name: "Portable", description: "d", vocab, exportedAt: "2026-08-11T00:00:00.000Z" };

describe("project export — optional flows field on version 0.1 (F6)", () => {
  it("writes flows when the project has them, on the SAME export version", () => {
    const exp = buildProjectExport({ ...baseInput, flows: [flow] } as never);
    expect((exp as unknown as Record<string, unknown>).flows).toEqual([flow]);
    expect(exp.composerProjectExport).toBe(PROJECT_EXPORT_VERSION);
    expect(PROJECT_EXPORT_VERSION).toBe("0.1");
  });

  it("omits the flows field entirely when there are none (absent, not [])", () => {
    expect("flows" in buildProjectExport(baseInput)).toBe(false);
    expect("flows" in buildProjectExport({ ...baseInput, flows: [] } as never)).toBe(false);
  });
});

describe("project import — flows round-trip, absent means [], malformed fails closed", () => {
  it("round-trips flows through export text → parse", () => {
    const text = JSON.stringify({ ...buildProjectExport(baseInput), flows: [flow] });
    const result = parseProjectImport(text);
    expect(result.ok).toBe(true);
    if (result.ok) expect((result as unknown as { flows: unknown }).flows).toEqual([flow]);
  });

  it("an absent flows field imports as [] (stale exports stay importable)", () => {
    const result = parseProjectImport(JSON.stringify(buildProjectExport(baseInput)));
    expect(result.ok).toBe(true);
    if (result.ok) expect((result as unknown as { flows: unknown }).flows).toEqual([]);
  });

  it("a PRESENT but non-array flows field rejects the import with a plain reason", () => {
    const result = parseProjectImport(JSON.stringify({ ...buildProjectExport(baseInput), flows: "three of them" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.toLowerCase()).toContain("flow");
  });

  it("a flow entry missing required fields rejects the import (fail-closed, like the profile gate)", () => {
    for (const bad of [
      [{ id: "flow.x" }], // no name, no steps
      [{ id: "flow.x", name: "X", steps: [{ id: "step.a", title: "A" }] }], // step without surfaceId
      [{ id: "flow.x", name: "X", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", on: [{ event: "e" }] }] }], // malformed reserved `on`
      [{ id: "flow.x", name: "X", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", advanceOn: "confirm" }] }], // advanceOn not an array
    ]) {
      const result = parseProjectImport(JSON.stringify({ ...buildProjectExport(baseInput), flows: bad }));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.toLowerCase()).toContain("flow");
    }
  });

  it("the version gate is unchanged: a foreign version still rejects outright", () => {
    const result = parseProjectImport(JSON.stringify({ ...buildProjectExport(baseInput), composerProjectExport: "9.9" }));
    expect(result.ok).toBe(false);
  });
});

describe("project export — optional blockProvenance field on version 0.1 (Phase 1A)", () => {
  const provenance = { "ex.chat-1": { v: 1, block: "auth-form", version: 1, call: { block: "auth-form", version: 1, mode: "sign-in" } } };

  it("writes blockProvenance only when given and non-empty, on the SAME export version", () => {
    const withIt = buildProjectExport({ ...baseInput, blockProvenance: provenance } as never);
    expect(withIt.composerProjectExport).toBe(PROJECT_EXPORT_VERSION);
    expect(withIt.blockProvenance).toEqual(provenance);
    expect(buildProjectExport(baseInput as never)).not.toHaveProperty("blockProvenance");
    expect(buildProjectExport({ ...baseInput, blockProvenance: {} } as never)).not.toHaveProperty("blockProvenance");
  });

  it("a default build passes the field through and drops it: the import succeeds and carries no provenance", () => {
    const text = JSON.stringify(buildProjectExport({ ...baseInput, blockProvenance: provenance } as never));
    const result = parseProjectImport(text);
    expect(result.ok).toBe(true);
    expect(result).not.toHaveProperty("blockProvenance");
  });
});

describe("A1, test 6: export and import keep every source record byte for byte", () => {
  // Written as literals, not through composer-core's writers, so this guards the file format itself.
  const base = (shadcnContract as unknown as { examples: Array<Record<string, unknown>> }).examples;
  const expense = base.find((e) => e.id === "ex.expense-report-form")!;
  const system = { name: "shadcn/ui", version: (shadcnContract as unknown as { version: string }).version };
  const copy = {
    id: "ex.chat-1",
    intent: expense.intent,
    name: "Expense report form 2",
    prompt: expense.prompt,
    surface: expense.surface,
    "x-source": { kind: "example-copy", example: { id: "ex.expense-report-form", name: expense.name }, system },
  };
  const replay = {
    id: "ex.chat-2",
    intent: expense.intent,
    name: "Expense report form (demo replay)",
    prompt: "an expense form",
    surface: expense.surface,
    "x-source": { kind: "example-replay", example: { id: "ex.expense-report-form", name: expense.name }, system },
  };
  const legacy = {
    id: "ex.chat-3",
    intent: expense.intent,
    name: "Expense report form (demo replay)",
    prompt: "an expense form",
    description: "Saved from a demo replay of ex.expense-report-form. It was not generated from a request.",
    surface: expense.surface,
  };

  it("round-trips a copy, a kept replay and a legacy entry unchanged", () => {
    const examples = [...base, copy, replay, legacy];
    const contract = { ...(shadcnContract as unknown as Record<string, unknown>), examples };
    const text = JSON.stringify(buildProjectExport({ ...baseInput, vocab: { ...vocab, contract } }));
    const result = parseProjectImport(text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const imported = (result.vocab.contract as { examples: Array<Record<string, unknown>> }).examples;
    for (const entry of [copy, replay, legacy]) {
      expect(JSON.stringify(imported.find((e) => e.id === entry.id))).toBe(JSON.stringify(entry));
    }
  });
});

/**
 * A6a (docs/repositioning/d1-publication/functional/A6a.md; PORTABILITY.md decision P4; SAVE-AND-RESTORE.md 3.3):
 * a build that cannot keep a file's compositions says so on import, instead of dropping them in silence. The reader
 * only says whether the file's `compositions` section holds anything: it reads no definition, restores nothing and
 * changes nothing else the import does. The writer still never writes the section.
 *
 * The section's three readings, as recorded in A6a.md section 4:
 * - absent: the file has no `compositions` key. No notice.
 * - empty: the key holds nothing: `null`, `[]`, `{}`, or the specified shape with `items: []`. No notice: "This file
 *   has compositions" would be false.
 * - present: `items` lists at least one entry, or the section holds something this build cannot read as empty (a
 *   string, a number, a list of entries, an object whose `items` is not a list or is missing beside other content).
 *   The notice: silence would be the loss P4 exists to prevent.
 */
describe("A6a: the reader says when a file has compositions this build does not keep", () => {
  const file = (extra: Record<string, unknown> = {}) => ({ ...buildProjectExport({ ...baseInput, flows: [flow] }), ...extra });
  const item = { definition: { id: "order-summary", name: "Order summary", version: 2 }, contentHash: "sha256:00", finalized: [1] };
  const section = (items: unknown) => ({ reference: "shadcn", baseSha256: "0".repeat(64), items });
  const read = (extra: Record<string, unknown> = {}) => parseProjectImport(JSON.stringify(file(extra)));
  const reading = (extra: Record<string, unknown>) => {
    const r = read(extra);
    if (!r.ok) throw new Error(`refused: ${r.error}`);
    return (r as unknown as { compositions: unknown }).compositions;
  };

  it("an existing 0.1 file with no compositions section reads as absent", () => {
    expect(reading({})).toBe("absent");
  });

  it("an empty section reads as empty: null, [], {}, and the specified shape with no items", () => {
    expect(reading({ compositions: null })).toBe("empty");
    expect(reading({ compositions: [] })).toBe("empty");
    expect(reading({ compositions: {} })).toBe("empty");
    expect(reading({ compositions: section([]) })).toBe("empty");
  });

  it("a populated section reads as present", () => {
    expect(reading({ compositions: section([item]) })).toBe("present");
    expect(reading({ compositions: section([item, { ...item, definition: { ...item.definition, id: "refund" } }]) })).toBe("present");
  });

  it("a section this build cannot read as empty reads as present: never a silent drop", () => {
    for (const odd of ["three compositions", 3, true, [item], { items: "all of them" }, { items: { a: item } }, { reference: "shadcn", baseSha256: "0".repeat(64) }]) {
      expect(reading({ compositions: odd })).toBe("present");
    }
  });

  it("the section changes nothing else the import keeps: name, description, vocabulary and flows are the same", () => {
    const without = read({});
    for (const compositions of [section([item]), section([]), "three compositions"]) {
      const withIt = read({ compositions });
      expect(withIt.ok && without.ok).toBe(true);
      if (!withIt.ok || !without.ok) return;
      expect(withIt.name).toBe(without.name);
      expect(withIt.description).toBe(without.description);
      expect(JSON.stringify(withIt.vocab)).toBe(JSON.stringify(without.vocab));
      expect(JSON.stringify(withIt.flows)).toBe(JSON.stringify(without.flows));
      expect(Object.keys(withIt).sort()).toEqual(Object.keys(without).sort());
    }
  });

  it("no definition is read into the result: the section's content is not restored", () => {
    const r = read({ compositions: section([item]) });
    expect(r.ok).toBe(true);
    expect(JSON.stringify(r)).not.toContain("order-summary");
    expect(JSON.stringify(r)).not.toContain("sha256:00");
  });

  it("malformed files are still refused with the same words, whatever the section holds", () => {
    const refusals: Array<[Record<string, unknown>, string]> = [
      [{ composerProjectExport: "0.2" }, "Unrecognized project format (found “0.2”). This build reads composerProjectExport 0.1."],
      [{ contract: "none" }, "The file has no project contract."],
      [{ profile: undefined }, "The file has no mapping profile."],
      [{ flows: "three of them" }, "The file's flows field is malformed (not a list) — re-export the project and try again."],
    ];
    for (const [fault, error] of refusals) {
      for (const compositions of [undefined, section([item]), section([]), "three compositions"]) {
        expect(read({ ...fault, ...(compositions === undefined ? {} : { compositions }) })).toEqual({ ok: false, error });
      }
    }
    expect(parseProjectImport('{ "compositions": [1], not json')).toEqual({ ok: false, error: "That file isn’t valid JSON." });
  });

  it("the default build's notice says the P4 sentence whole, and says the file still has them and an export will not", () => {
    const notice = importedWithoutCompositionsNotice("Checkout");
    expect(COMPOSITIONS_NOT_KEPT).toBe("This file has compositions; this build does not keep them.");
    expect(notice).toBe(
      "Opened “Checkout”. This file has compositions; this build does not keep them. This version of Composer imported the project without them; it works in this browser. The file you imported still has them; an export from this project will not include them.",
    );
    expect(notice).not.toContain("Export again to move it on");
  });

  it("the experimental build's standing warning names the project and says the same", () => {
    expect(compositionsNotKeptWarning("Checkout")).toBe(
      "This file has compositions; this build does not keep them. This version of Composer imported “Checkout” without them. The file you imported still has them; an export from this project will not include them.",
    );
  });

  it("neither says that compositions were restored, kept, verified or approved", () => {
    for (const text of [importedWithoutCompositionsNotice("Checkout"), compositionsNotKeptWarning("Checkout")]) {
      expect(text).not.toMatch(/restor|retain|verif|approv|were kept|are kept|with (its|their) compositions/i);
    }
  });
});

describe("A6a: the export writer still does not write compositions", () => {
  it("writes exactly the 0.1 fields it wrote before, and never a compositions section", () => {
    const full = buildProjectExport({ ...baseInput, flows: [flow], blockProvenance: { "ex.chat-1": { v: 1 } } });
    expect(Object.keys(full).sort()).toEqual(["blockProvenance", "composerProjectExport", "contract", "description", "exportedAt", "flows", "name", "previewRegistry", "profile"]);
    const handed = buildProjectExport({ ...baseInput, compositions: { reference: "shadcn", baseSha256: "0", items: [{}] } } as never);
    expect(handed).not.toHaveProperty("compositions");
    expect(handed.composerProjectExport).toBe("0.1");
  });
});
