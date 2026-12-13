/**
 * A3 in the workspace (conversion.ts): the conversion run through the real pipeline, and its device record.
 *
 * - Every packaged example of both design systems, at A2UI 0.9.1 and 1.0: emitted by the published emitter, judged by
 *   the canvas's own drawing rule, converted, read back by the loader and checked by the governed re-check. The table
 *   below is the acceptance matrix; the report's "its checks can pass" is held to the real check for every row.
 * - The draft is what the editor's own mechanisms would have made: the same id, input names and action declarations.
 * - The `conversions` record: round trip, strict validation, malformed and orphaned records ignored, and the draft and
 *   its record written together or not at all.
 * - Governance: a plan writes nothing; a conversion writes a draft and a note; approvals, approved versions and the
 *   authority's records are byte-identical; a consequential action converted from a screen is not something an agent
 *   can use.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { evaluateEligibility } from "@dspack-studio/composer-core/authority";
import { compositionPins, conversionDigest, conversionWords, type CompositionDefinition, type Governor } from "@dspack-studio/composer-core/compositions";
import { exampleSourceOf } from "@dspack-studio/composer-core";
import { browserEmit } from "../../app/validation";
import astryxContract from "../../astryx-project/astryx.dspack.json";
import { installedToolchain } from "../../lib/toolchain.mjs";
import shadcnContract from "../../shadcn-v3-project/shadcn-ui.dspack.json";
import { approveVersion, discardDraftVersion, editDraft } from "./authoring";
import { scopedStore, scopePrefix, type WorkspaceContext } from "./context";
import {
  conversionOf,
  conversionRecord,
  conversionsFrom,
  planConversion,
  sendersOf,
  sourceStanding,
  storeConversion,
  undrawnParts,
  type ConversionPlan,
  type ConvertibleScreen,
} from "./conversion";
import { applyInputChange, newAction } from "./interaction";
import { blankComposition } from "./new-composition";
import { wireframedNames } from "./registries";
import { bindingFor, checkVersion, governorFor, loadLibrary } from "./runtime";
import { KEYS, readRecord, writeRecord, type Conversion, type KeyValueStore } from "./storage";

type Json = Record<string, any>;
type Version = "0.9.1" | "1.0";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Memory = KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void; failOn?: (key: string) => boolean };
function memory(): Memory {
  const data = new Map<string, string>();
  const store: Memory = {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (store.failOn?.(k)) {
        const e = new Error("quota");
        e.name = "QuotaExceededError";
        throw e;
      }
      data.set(k, String(v));
    },
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
  return store;
}

const PROJECT = { shadcn: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c01", astryx: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c02" } as const;
const ctx = (system: "astryx" | "shadcn"): WorkspaceContext => ({ kind: "project", id: PROJECT[system], name: "A3", referenceId: system });
const CONTRACT = { astryx: astryxContract as unknown as Json, shadcn: shadcnContract as unknown as Json };

/** A screen as Build would list it: emitted by the published emitter, with the names the workspace's registry sketches. */
function screenOf(system: "astryx" | "shadcn", entry: Json, over: Partial<ConvertibleScreen> = {}): ConvertibleScreen {
  const binding = bindingFor(ctx(system));
  const result = browserEmit(binding.contract, binding.profile, [{ name: entry.id, surface: entry.surface }]);
  const s = result.surfaces[0]!;
  const drawn: ConvertibleScreen["drawn"] =
    s.messages && s.messages.length ? { ok: true, emitted: { messages: s.messages, catalog: result.catalog } } : { ok: false, reason: String(s.error ?? ""), casualties: [...String(s.error ?? "").matchAll(/component '([\w-]+)' is a declared casualty/g)].map((m) => m[1]!) };
  return {
    id: entry.id,
    name: entry.name ?? entry.id,
    intent: entry.intent,
    ...(typeof entry.prompt === "string" ? { prompt: entry.prompt } : {}),
    ...(typeof entry.description === "string" ? { description: entry.description } : {}),
    surface: entry.surface,
    reference: false,
    source: exampleSourceOf(entry),
    drawn,
    wireframed: new Set(drawn.ok ? wireframedNames(system, result.catalog) : []),
    ...over,
  };
}
const packaged = (system: "astryx" | "shadcn", id: string) => screenOf(system, structuredClone((CONTRACT[system].examples as Json[]).find((e) => e.id === id)!));
const fixture = (system: "astryx" | "shadcn", root: Json, over: Json = {}) => {
  const intent = over.intent ?? (system === "astryx" ? "data-collection" : "structured-input");
  return screenOf(system, { id: "ex.fixture", name: "Fixture", intent, description: "A fixture screen.", surface: { dspackSurface: "0.1", system: CONTRACT[system].name, intent, root }, ...over });
};

const governors = new Map<string, Promise<Governor>>();
const governor = (system: "astryx" | "shadcn", version: Version = "0.9.1") => {
  const key = `${system}/${version}`;
  if (!governors.has(key)) governors.set(key, governorFor("none", undefined, version, bindingFor(ctx(system))));
  return governors.get(key)!;
};
const plan = async (system: "astryx" | "shadcn", screen: ConvertibleScreen, version: Version = "0.9.1", over: { taken?: string[]; block?: { id: string; name: string } | null } = {}) =>
  planConversion({ screen, binding: bindingFor(ctx(system)), governor: await governor(system, version), taken: over.taken ?? [], block: over.block ?? null });
const made = (p: ConversionPlan) => {
  if (p.outcome !== "made") throw new Error(`not made: ${JSON.stringify(p)}`);
  return p;
};

/** One row of the matrix, in a word. */
const outcome = (p: ConversionPlan): string => (p.outcome === "refused" ? `refused: ${p.refusals.map((r) => r.kind).join(", ")}` : p.outcome === "unloadable" ? `unloadable: ${p.reason}` : p.checks.ok ? "made; checks pass" : "made; authoring needed");

describe("the packaged examples, through the real emitter, loader and checks (the acceptance matrix)", () => {
  const EXPECTED: Record<"astryx" | "shadcn", Record<string, string>> = {
    astryx: {
      "ex.delete-project-confirmation": "made; authoring needed",
      "ex.book-consultation": "made; checks pass",
      "ex.recipe-creator": "made; checks pass",
      "ex.support-ticket-triage": "made; checks pass",
      "ex.signup-basic": "made; checks pass",
      "ex.plan-comparison": "made; checks pass",
    },
    shadcn: {
      "ex.delete-account-confirmation": "made; authoring needed",
      "ex.delete-project-confirmation": "made; authoring needed",
      "ex.support-ticket-queue": "made; checks pass",
      "ex.workspace-members-directory": "refused: rules",
      "ex.expense-report-form": "refused: radio-group",
      "ex.notification-preferences": "refused: radio-group",
      "ex.order-detail-summary": "made; authoring needed",
      "ex.invite-teammates-dialog": "made; authoring needed",
      "ex.project-workspace-panels": "refused: shared-ids",
      "ex.docs-article-trail": "refused: rules",
      "ex.usage-help-affordances": "refused: rules",
      "ex.customer-context-sheet": "made; authoring needed",
      "ex.import-run-status": "made; authoring needed",
      "ex.orders-table-loading": "made; checks pass",
    },
  };

  for (const system of ["astryx", "shadcn"] as const) {
    for (const version of ["0.9.1", "1.0"] as const) {
      it(`${system} at A2UI ${version}`, async () => {
        const got: Record<string, string> = {};
        for (const e of CONTRACT[system].examples as Json[]) {
          const p = await plan(system, packaged(system, e.id), version);
          got[e.id] = outcome(p);
          if (p.outcome === "made") {
            // The report never promises more than the governed checks give, and never hides a pass.
            expect([e.id, p.report.checksCanPass]).toEqual([e.id, p.checks.ok]);
            expect(p.messageVersion).toBe(version);
            // Where the checks do not pass, the reason is one the report already told the designer about.
            if (!p.checks.ok) expect(p.checks.reason).toMatch(/dispatches '.+', which state '.+' does not declare|expected exactly one dispatching component/);
          }
        }
        expect(got).toEqual(EXPECTED[system]);
      });
    }
  }

  it("a genuine typed input, from Astryx: declared, bound and limited by the conversion", async () => {
    const p = made(await plan("astryx", packaged("astryx", "ex.signup-basic")));
    expect(p.definition.inputs).toEqual([{ name: "nameInput", node: "name-input", kind: "text", maxLength: 120 }, { name: "emailInput", node: "email-input", kind: "text", maxLength: 120 }]);
    expect(p.definition.actions.map((a) => a.name)).toEqual(["submit"]);
    expect(p.checks).toEqual({ ok: true });
  });

  it("shadcn/ui's delete-project screen (A3-I = I1): no typed input, the text field listed as not sent, nothing declared for parts without an id", async () => {
    const p = made(await plan("shadcn", packaged("shadcn", "ex.delete-project-confirmation")));
    expect(p.definition.inputs).toEqual([]);
    expect(p.definition.actions).toEqual([]);
    expect(p.report.notSent).toEqual([{ component: "input", label: "Type the project name to confirm", value: "what is typed in it", typedInputLater: true }]);
    expect(p.report.undeclared).toEqual([{ kind: "button", label: "Cancel", action: "cancel" }, { kind: "confirmation", label: "Delete project and all data", action: "delete_project_and_all_data" }]);
    expect(p.checks.ok).toBe(false);
    const words = conversionWords(p.report);
    expect(words.approval).toContain("Nothing can run the confirmation “Delete project and all data” until it is declared. Once it is, agents cannot run it until its confirmation step is reviewed.");
    expect(JSON.stringify(words)).not.toMatch(/match|validat|required before|must type/i);
  });

  it("every control the emission draws is either declared or said: nothing a person can type into or switch is passed over", async () => {
    const VALUE_ENTRY = new Set(["TextField", "Textarea", "Checkbox", "CheckBox", "Switch", "Select", "RadioGroup", "ChoicePicker", "MultipleChoice", "Slider", "DateTimeInput"]);
    for (const system of ["astryx", "shadcn"] as const) {
      for (const e of CONTRACT[system].examples as Json[]) {
        const screen = packaged(system, e.id);
        const p = await plan(system, screen);
        if (p.outcome !== "made" || !screen.drawn.ok) continue;
        const controls = (screen.drawn.emitted.messages as Json[]).flatMap((m) => (m.updateComponents?.components ?? []) as Json[]).filter((c) => VALUE_ENTRY.has(String(c.component)));
        expect([e.id, p.report.inputs.length + p.report.notSent.length + p.report.fieldsWithoutId.length >= controls.length]).toEqual([e.id, true]);
        // And the other way: a typed field is declared only where the emission draws a text field for it.
        expect([e.id, p.report.inputs.length <= controls.filter((c) => c.component === "TextField").length]).toEqual([e.id, true]);
      }
    }
  });
});

describe("refusals read from the real emission and the canvas's own drawing rule", () => {
  it("an action inside a part the wireframe does not draw: refused, naming the part", async () => {
    // shadcn/ui's Tabs joins each trigger to its panel by a shared id (the profile's own join), so a Tabs screen that
    // emits at all shares ids, and is refused for that too. Both reasons are said, in one order.
    const root = { component: "tabs", props: { defaultValue: "one" }, children: [
      { component: "tabs-list", children: [{ component: "tabs-trigger", id: "one", text: "One" }, { component: "tabs-trigger", id: "two", text: "Two" }] },
      { component: "tabs-content", id: "one", children: [{ component: "card", children: [{ component: "card-footer", children: [{ component: "button", id: "deploy", text: "Deploy" }] }] }] },
      { component: "tabs-content", id: "two", children: [{ component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Nothing here" }] }] }] },
    ] };
    const screen = fixture("shadcn", root, { intent: "panel-navigation" });
    if (!screen.drawn.ok) throw new Error(screen.drawn.reason);
    expect(screen.wireframed.has("Tabs")).toBe(true);
    expect(sendersOf(screen.drawn.emitted.messages)).toEqual([{ component: "Button", action: "deploy" }]);
    expect(undrawnParts(screen.drawn.emitted.messages, screen.drawn.emitted.catalog, screen.wireframed)).toEqual([{ part: "Tabs", actions: ["deploy"] }]);
    expect(await plan("shadcn", screen)).toEqual({ outcome: "refused", refusals: [{ kind: "shared-ids", ids: ["one", "two"], emittedAlike: [] }, { kind: "undrawn", parts: ["Tabs"] }] });
    // The packaged Tabs screen holds no action in its panels: nothing undrawn sends anything, so that reason is not given.
    const panels = packaged("shadcn", "ex.project-workspace-panels");
    if (!panels.drawn.ok) throw new Error(panels.drawn.reason);
    expect(undrawnParts(panels.drawn.emitted.messages, panels.drawn.emitted.catalog, panels.wireframed)).toEqual([]);
    // A drawn part is never reported: a button in a card is on the canvas.
    const card = packaged("shadcn", "ex.order-detail-summary");
    if (!card.drawn.ok) throw new Error(card.drawn.reason);
    expect(undrawnParts(card.drawn.emitted.messages, card.drawn.emitted.catalog, card.wireframed)).toEqual([]);
  });

  it("the packaged Tabs screen is refused for its shared ids, and the screen is not touched", async () => {
    const screen = packaged("shadcn", "ex.project-workspace-panels");
    const before = JSON.stringify(screen.surface);
    expect(await plan("shadcn", screen)).toEqual({ outcome: "refused", refusals: [{ kind: "shared-ids", ids: ["overview", "activity", "access"], emittedAlike: [] }] });
    expect(JSON.stringify(screen.surface)).toBe(before);
  });

  it("two buttons under one id, both sending an action: refused, though the design system's rules pass", async () => {
    const root = { component: "card", children: [
      { component: "text", id: "title", props: { type: "display-3" }, text: "Your details" },
      { component: "text-input", id: "name-input", props: { label: "Your name" } },
      { component: "button", id: "save", props: { label: "Save", variant: "primary" } },
      { component: "button", id: "save", props: { label: "Save and close", variant: "secondary" } },
    ] };
    const screen = fixture("astryx", root);
    expect(screen.drawn.ok).toBe(true);
    expect((await governor("astryx")).lint(screen.surface).pass).toBe(true);
    if (screen.drawn.ok) expect(sendersOf(screen.drawn.emitted.messages).map((s) => s.action)).toEqual(["save", "save"]);
    expect(await plan("astryx", screen)).toEqual({ outcome: "refused", refusals: [{ kind: "shared-ids", ids: ["save"], emittedAlike: [] }] });
  });

  it("a declared casualty is refused as not passing the rules now; a block-built screen is sent to “From a block”", async () => {
    const trail = await plan("shadcn", packaged("shadcn", "ex.docs-article-trail"));
    expect(trail.outcome === "refused" && trail.refusals[0]).toMatchObject({ kind: "rules", casualties: ["breadcrumb"] });
    const block = await plan("astryx", packaged("astryx", "ex.signup-basic"), "0.9.1", { block: { id: "auth-form", name: "Auth form" } });
    expect(block).toEqual({ outcome: "refused", refusals: [{ kind: "block", block: { id: "auth-form", name: "Auth form" } }] });
  });
});

describe("the draft is what the editor's own mechanisms make", () => {
  it("the id a blank composition of that name gets, the names declaring each field gives, and the editor's own action declarations", async () => {
    const binding = bindingFor(ctx("astryx"));
    const screen = packaged("astryx", "ex.book-consultation");
    const taken = ["book-a-consultation"];
    const p = made(await plan("astryx", screen, "0.9.1", { taken }));
    expect(p.definition.id).toBe(blankComposition(binding, { name: screen.name, purpose: screen.intent }, taken).id);
    const bare: CompositionDefinition = { ...structuredClone(p.definition), inputs: [], actions: [] };
    for (const i of p.definition.inputs) applyInputChange(bare, { op: "declare", node: i.node });
    expect(bare.inputs.map((i) => [i.name, i.node, i.kind])).toEqual(p.definition.inputs.map((i) => [i.name, i.node, i.kind]));
    expect(p.definition.actions).toEqual(p.definition.actions.map((a) => newAction(bare, a.node)));
  });

  it("an AlertDialog with an id is declared as inserting a confirmation dialog declares it: consequential", async () => {
    const root = { component: "card", children: [
      { component: "text", id: "title", props: { type: "display-3" }, text: "Danger zone" },
      { component: "button", id: "ask-delete", props: { label: "Delete project", variant: "destructive" } },
      { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "This action cannot be undone.", actionLabel: "Delete project", cancelLabel: "Cancel", actionVariant: "destructive" } },
    ] };
    const p = made(await plan("astryx", fixture("astryx", root, { intent: "destructive-action" })));
    const bare: CompositionDefinition = { ...structuredClone(p.definition), actions: [] };
    expect(p.definition.actions.find((a) => a.node === "confirm-delete")).toEqual(newAction(bare, "confirm-delete"));
    expect(p.definition.actions.find((a) => a.node === "confirm-delete")?.consequential).toBe(true);
    expect(conversionWords(p.report).approval).toContain("Agents cannot run “Delete this project?” until its confirmation step is reviewed.");
  });
});

const AT = new Date("2026-12-09T10:15:00.000Z");

/** Convert and store a packaged Astryx screen in a fresh project store. */
async function converted(id = "ex.book-consultation") {
  const base = memory();
  const store = scopedStore(base, ctx("astryx"))!;
  const binding = bindingFor(ctx("astryx"));
  const screen = packaged("astryx", id);
  const loaded = await loadLibrary(store, { world: "sample", binding });
  const p = made(await plan("astryx", screen));
  const record = await conversionRecord(p.definition, screen, PROJECT.astryx, AT);
  const stored = await storeConversion(loaded, p.definition, record, store);
  return { base, store, binding, screen, loaded, plan: p, record, stored };
}

describe("the device record of a conversion (CONVERSION.md section 4)", () => {
  it("names the composition, the screen, the project, the date and the surface's digest in a definition hash's form", async () => {
    const { record, screen, plan: p } = await converted();
    expect(record).toEqual({
      composition: p.definition.id,
      screen: { id: "ex.book-consultation", name: "Book a consultation" },
      project: PROJECT.astryx,
      at: "2026-12-09T10:15:00.000Z",
      surface: { form: "sha256:loader-json/1", sha256: (await conversionDigest(screen.surface)).sha256 },
    });
  });

  it("carries the screen's own A1 source apart from the screen's identity: a copy of an example, as it was", async () => {
    const entry = structuredClone((CONTRACT.astryx.examples as Json[]).find((e) => e.id === "ex.signup-basic")!);
    entry.id = "ex.my-signup";
    entry.name = "My signup";
    entry["x-source"] = { kind: "example-copy", example: { id: "ex.signup-basic", name: "Signup, name and email" }, system: { name: "Astryx", version: "0.1.4" } };
    const screen = screenOf("astryx", entry);
    const p = made(await plan("astryx", screen));
    const record = await conversionRecord(p.definition, screen, PROJECT.astryx, AT);
    expect(record.screen).toEqual({ id: "ex.my-signup", name: "My signup" });
    expect(record.source).toEqual({ kind: "example-copy", example: { id: "ex.signup-basic", name: "Signup, name and email" }, system: { name: "Astryx", version: "0.1.4" } });
    // A source known only from the sentence kept before A1 is not written as a record: nothing is guessed.
    const legacy = screenOf("astryx", { ...entry, "x-source": undefined, description: "Saved from a demo replay of ex.signup-basic. It was not generated from a request." });
    expect((await conversionRecord(p.definition, legacy, PROJECT.astryx, AT)).source).toBeUndefined();
  });

  it("is stored with its draft under the project, and read back with it", async () => {
    const { base, store, binding, stored, plan: p, record } = await converted();
    expect(stored.ok).toBe(true);
    const prefix = scopePrefix(ctx("astryx"));
    expect([...base.data.keys()].sort()).toEqual([`${prefix}conversions`, `${prefix}drafts`]);
    expect(readRecord("conversions", store)).toEqual({ status: "ok", value: { converted: [record] } });
    const again = await loadLibrary(store, { world: "sample", binding });
    const draft = again.library.get(p.definition.id, 1)!;
    expect(draft.status).toBe("draft");
    // The same definition, and so the same hash, now and after a reload.
    expect((await compositionPins(draft)).compositionSha256).toBe((await compositionPins(p.definition)).compositionSha256);
    expect(conversionOf(again, p.definition.id)).toEqual(record);
    expect(conversionsFrom(again, "ex.book-consultation")).toEqual([record]);
    // Another project sees none of it.
    const other = await loadLibrary(scopedStore(base, ctx("shadcn")), { world: "sample", binding: bindingFor(ctx("shadcn")) });
    expect(other.library.entries).toEqual([]);
    expect(other.stored.conversions).toEqual([]);
  });

  it("is validated field by field: unknown fields, another digest form, a bad date or a second record of one composition are refused", () => {
    const store = memory();
    const good: Conversion = { composition: "book-a-consultation", screen: { id: "ex.book-consultation", name: "Book a consultation" }, project: PROJECT.astryx, at: "2026-12-09T10:15:00.000Z", surface: { form: "sha256:loader-json/1", sha256: "a".repeat(64) } };
    expect(writeRecord("conversions", { converted: [good] }, store)).toEqual({ ok: true });
    const bad: Array<[string, unknown]> = [
      ["an unknown field", { ...good, approved: true }],
      ["an unknown field in the screen", { ...good, screen: { ...good.screen, surface: {} } }],
      ["another digest form", { ...good, surface: { form: "sha256", sha256: "a".repeat(64) } }],
      ["a digest that is not one", { ...good, surface: { form: "sha256:loader-json/1", sha256: "abc" } }],
      ["a date that is not an instant", { ...good, at: "9 Dec" }],
      ["a composition id that is not one", { ...good, composition: "Not An Id" }],
      ["a project id that is not one", { ...good, project: "../other" }],
      ["a source that is not a source record", { ...good, source: { kind: "example-copy", example: { id: "x" } } }],
      ["a blank screen name", { ...good, screen: { id: "ex.a", name: " " } }],
    ];
    for (const [what, record] of bad) expect([what, writeRecord("conversions", { converted: [record as Conversion] }, store).ok]).toEqual([what, false]);
    expect(writeRecord("conversions", { converted: [good, good] }, store).ok).toBe(false);
    expect(writeRecord("conversions", { converted: [good], extra: 1 } as never, store).ok).toBe(false);
    // Nothing refused replaced what was stored.
    expect(readRecord("conversions", store)).toEqual({ status: "ok", value: { converted: [good] } });
  });

  it("a malformed record is ignored, never trusted, and preserved once before anything overwrites it", async () => {
    const base = memory();
    const store = scopedStore(base, ctx("astryx"))!;
    const binding = bindingFor(ctx("astryx"));
    const key = `${scopePrefix(ctx("astryx"))}conversions`;
    const broken = JSON.stringify({ schema: "composer.experimental.workspace/conversions", version: 1, data: { converted: [{ composition: "x", approved: true }] } });
    base.data.set(key, broken);
    expect(readRecord("conversions", store).status).toBe("malformed");
    const loaded = await loadLibrary(store, { world: "sample", binding });
    expect(loaded.stored.conversions).toEqual([]);
    const screen = packaged("astryx", "ex.book-consultation");
    const p = made(await plan("astryx", screen));
    const r = await storeConversion(loaded, p.definition, await conversionRecord(p.definition, screen, PROJECT.astryx, AT), store);
    expect(r.ok).toBe(true);
    expect(base.data.get(`${key}.preserved`)).toBe(broken);
    expect(readRecord("conversions", store).status).toBe("ok");
    // Not JSON at all, and a record a newer build wrote: the first reads as none, the second is never overwritten.
    base.data.set(key, "{not json");
    expect((await loadLibrary(store, { world: "sample", binding })).stored.conversions).toEqual([]);
    base.data.set(key, JSON.stringify({ schema: "composer.experimental.workspace/conversions", version: 2, data: {} }));
    const newer = await loadLibrary(store, { world: "sample", binding });
    const p2 = made(await plan("astryx", packaged("astryx", "ex.signup-basic"), "0.9.1", { taken: newer.library.entries.map((e) => e.id) }));
    const refused = await storeConversion(newer, p2.definition, await conversionRecord(p2.definition, packaged("astryx", "ex.signup-basic"), PROJECT.astryx, AT), store);
    expect(refused.ok).toBe(false);
    expect(newer.library.entry(p2.definition.id)).toBeUndefined();
    expect(readRecord("drafts", store).value.drafts.map((d) => d.id)).toEqual([p.definition.id]);
  });
});

describe("the draft and its record are written together or not at all", () => {
  const setup = async () => {
    const base = memory();
    const store = scopedStore(base, ctx("astryx"))!;
    const binding = bindingFor(ctx("astryx"));
    const loaded = await loadLibrary(store, { world: "sample", binding });
    const screen = packaged("astryx", "ex.book-consultation");
    const p = made(await plan("astryx", screen));
    const record = await conversionRecord(p.definition, screen, PROJECT.astryx, AT);
    return { base, store, binding, loaded, screen, p, record };
  };

  it("planning writes nothing at all: Cancel leaves the project as it was", async () => {
    const { base } = await setup();
    expect([...base.data.keys()]).toEqual([]);
  });

  it("when the draft cannot be written, the record is put back and nothing is made", async () => {
    const { base, store, loaded, p, record } = await setup();
    base.failOn = (k) => k.endsWith(".drafts");
    const r = await storeConversion(loaded, p.definition, record, store);
    expect(r).toEqual({ ok: false, reason: expect.stringContaining("the draft was not made") });
    expect(readRecord("conversions", store).value.converted).toEqual([]);
    expect(readRecord("drafts", store).status).toBe("missing");
  });

  it("when the record cannot be written, no draft is made", async () => {
    const { base, store, loaded, p, record } = await setup();
    base.failOn = (k) => k.endsWith(".conversions");
    const r = await storeConversion(loaded, p.definition, record, store);
    expect(r.ok).toBe(false);
    expect([...base.data.keys()]).toEqual([]);
  });

  it("when storage cannot be used, nothing is made and the designer is told", async () => {
    const { loaded, p, record } = await setup();
    const r = await storeConversion(loaded, p.definition, record, null);
    expect(r).toEqual({ ok: false, reason: "this browser’s storage cannot be used, so the draft could not be kept" });
  });

  it("refuses a second composition of one id, and a record that names another draft", async () => {
    const { store, loaded, p, record, binding } = await setup();
    expect((await storeConversion(loaded, p.definition, { ...record, composition: "another" }, store)).ok).toBe(false);
    expect((await storeConversion(loaded, p.definition, record, store)).ok).toBe(true);
    const now = await loadLibrary(store, { world: "sample", binding });
    expect(await storeConversion(now, p.definition, record, store)).toEqual({ ok: false, reason: `a composition “${p.definition.id}” already exists here` });
    expect(readRecord("conversions", store).value.converted).toEqual([record]);
  });

  it("converting the same screen again makes a second draft with its own id and its own record", async () => {
    const { store, loaded, p, record, binding, screen } = await setup();
    await storeConversion(loaded, p.definition, record, store);
    const now = await loadLibrary(store, { world: "sample", binding });
    const p2 = made(await plan("astryx", screen, "0.9.1", { taken: now.library.entries.map((e) => e.id) }));
    expect(p2.definition.id).toBe(`${p.definition.id}-2`);
    const second = await conversionRecord(p2.definition, screen, PROJECT.astryx, new Date("2026-12-10T08:00:00.000Z"));
    expect((await storeConversion(now, p2.definition, second, store)).ok).toBe(true);
    const after = await loadLibrary(store, { world: "sample", binding });
    expect(conversionsFrom(after, screen.id).map((c) => c.composition)).toEqual([p.definition.id, p2.definition.id]);
  });

  it("discarding the draft before any approval removes its record; an orphaned record is ignored and dropped by the next write", async () => {
    const { store, loaded, p, record, binding, screen } = await setup();
    const stored = await storeConversion(loaded, p.definition, record, store);
    if (!stored.ok) throw new Error(stored.reason);
    const gone = await discardDraftVersion(stored.loaded, p.definition.id, 1, store);
    if (!gone.ok) throw new Error(gone.reason);
    expect(gone.loaded.library.entry(p.definition.id)).toBeUndefined();
    expect(readRecord("conversions", store).value.converted).toEqual([]);
    expect(conversionOf(gone.loaded, p.definition.id)).toBeUndefined();
    // A record left without its composition (a write that could not be undone, another tab): shown nowhere.
    writeRecord("conversions", { converted: [{ ...record, composition: "left-behind" }] }, store);
    const orphaned = await loadLibrary(store, { world: "sample", binding });
    expect(conversionOf(orphaned, "left-behind")).toBeUndefined();
    expect(conversionsFrom(orphaned, screen.id)).toEqual([]);
    const again = await storeConversion(orphaned, p.definition, record, store);
    expect(again.ok).toBe(true);
    expect(readRecord("conversions", store).value.converted).toEqual([record]);
  });
});

describe("the source screen, afterwards (CONVERSION.md section 5)", () => {
  it("is told as unchanged, changed or removed from its stored surface alone", async () => {
    const { record, screen } = await converted();
    const examples = [{ id: screen.id, surface: screen.surface }];
    expect(await sourceStanding(record, examples)).toEqual({ state: "unchanged" });
    const edited = structuredClone(screen.surface) as Json;
    edited.root.children[0].text = "Book a call";
    expect(await sourceStanding(record, [{ id: screen.id, surface: edited }])).toEqual({ state: "changed" });
    expect(await sourceStanding(record, [])).toEqual({ state: "removed" });
  });

  it("editing the composition does not touch the screen, and its record still names the surface as it was converted", async () => {
    const { store, stored, screen, plan: p, record } = await converted();
    if (!stored.ok) throw new Error(stored.reason);
    const before = JSON.stringify(screen.surface);
    const edited = await editDraft(stored.loaded, p.definition.id, 1, (d) => void (d.name = "Book a call"), store);
    if (!edited.ok) throw new Error(edited.reason);
    expect(edited.loaded.library.get(p.definition.id, 1)!.name).toBe("Book a call");
    expect(JSON.stringify(screen.surface)).toBe(before);
    expect(readRecord("conversions", store).value.converted).toEqual([record]);
    expect(await sourceStanding(record, [{ id: screen.id, surface: screen.surface }])).toEqual({ state: "unchanged" });
  });
});

describe("governance: a conversion makes a draft and a note, and nothing else (CONVERSION.md sections 2 and 4)", () => {
  it("writes no approval, no approved version, no check record and no authority record", async () => {
    const { base, store } = await converted();
    const prefix = scopePrefix(ctx("astryx"));
    expect([...base.data.keys()].sort()).toEqual([`${prefix}conversions`, `${prefix}drafts`]);
    expect(readRecord("versions", store).status).toBe("missing");
    expect(readRecord("approvals", store).status).toBe("missing");
    expect(readRecord("authorization", store).status).toBe("missing");
    expect(readRecord("promotions", store).status).toBe("missing");
  });

  it("leaves an approved version and its check record byte-identical", async () => {
    const base = memory();
    const store = scopedStore(base, ctx("astryx"))!;
    const binding = bindingFor(ctx("astryx"));
    const g = await governor("astryx");
    // An approved composition already in the project: made, checked and approved the ordinary way.
    const first = packaged("astryx", "ex.signup-basic");
    const p1 = made(await plan("astryx", first));
    let loaded = await loadLibrary(store, { world: "sample", binding });
    const s1 = await storeConversion(loaded, p1.definition, await conversionRecord(p1.definition, first, PROJECT.astryx, AT), store);
    if (!s1.ok) throw new Error(s1.reason);
    const check = await checkVersion(g, s1.loaded.library.get(p1.definition.id, 1)!, store);
    const approved = await approveVersion(s1.loaded, g, p1.definition.id, 1, check, store);
    if (!approved.ok) throw new Error(approved.reason);
    const prefix = scopePrefix(ctx("astryx"));
    const frozen = { versions: base.data.get(`${prefix}versions`), approvals: base.data.get(`${prefix}approvals`) };
    expect(frozen.versions).toContain('"status":"approved"');
    // Now convert another screen.
    const second = packaged("astryx", "ex.book-consultation");
    loaded = await loadLibrary(store, { world: "sample", binding });
    const p2 = made(await plan("astryx", second, "0.9.1", { taken: loaded.library.entries.map((e) => e.id) }));
    const s2 = await storeConversion(loaded, p2.definition, await conversionRecord(p2.definition, second, PROJECT.astryx, AT), store);
    expect(s2.ok).toBe(true);
    expect({ versions: base.data.get(`${prefix}versions`), approvals: base.data.get(`${prefix}approvals`) }).toEqual(frozen);
    // The approved version is immutable: it cannot be edited, and its conversion record does not make it editable.
    const after = await loadLibrary(store, { world: "sample", binding });
    expect((await editDraft(after, p1.definition.id, 1, (d) => void (d.name = "Changed"), store)).ok).toBe(false);
    expect(base.data.get(`${prefix}versions`)).toBe(frozen.versions);
  });

  it("a converted draft is not something an agent can use, and cannot be approved without its own passing check", async () => {
    const root = { component: "card", children: [
      { component: "text", id: "title", props: { type: "display-3" }, text: "Danger zone" },
      { component: "button", id: "ask-delete", props: { label: "Delete project", variant: "destructive" } },
      { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "This action cannot be undone.", actionLabel: "Delete project", cancelLabel: "Cancel", actionVariant: "destructive" } },
    ] };
    const base = memory();
    const store = scopedStore(base, ctx("astryx"))!;
    const binding = bindingFor(ctx("astryx"));
    const g = await governor("astryx");
    const screen = fixture("astryx", root, { intent: "destructive-action" });
    const p = made(await plan("astryx", screen));
    expect(p.definition.actions.filter((a) => a.consequential).map((a) => a.name)).toEqual(["confirm_delete"]);
    const loaded = await loadLibrary(store, { world: "sample", binding });
    const stored = await storeConversion(loaded, p.definition, await conversionRecord(p.definition, screen, PROJECT.astryx, AT), store);
    if (!stored.ok) throw new Error(stored.reason);
    const draft = stored.loaded.library.get(p.definition.id, 1)!;
    // Approval needs a passing check of this exact draft; the conversion's own look at it is not one.
    expect(await approveVersion(stored.loaded, g, draft.id, 1, undefined, store)).toEqual({ ok: false, reason: expect.stringContaining("run the checks on this exact draft first") });
    // Eligibility: a draft is never eligible, whatever its record says.
    const record = { generation: 0, withdrawn: [], protocols: [] } as never;
    const e = await evaluateEligibility({ definition: draft, host: undefined, check: undefined, governor: g, authority: { available: true }, record, approvalGeneration: undefined, promotionBlockers: [], packagedApproval: null as never });
    expect(e.eligible).toBe(false);
    expect(e.findings.map((f) => f.kind)).toContain("status");
  });
});
