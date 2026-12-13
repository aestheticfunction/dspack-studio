/**
 * A3's targeted corrections, after the independent review (docs/repositioning/d1-publication/a3-review/REVIEW.md,
 * sections 10 and 12): the Inspector's "left to author" list read from what a converted draft actually declares.
 *
 * - S1: a line about an action goes only when the draft's own declarations attach as the governed check attaches them
 *   (bindings.ts `attach`): giving a part an id is not declaring it, and a declaration nothing sends is not resolved.
 * - S2: typed fields are told apart one by one: drawn with no typed field declared, declared and carried by no action,
 *   or carried. Read from the draft's own input names and the actions' own `carries`, never from the names the
 *   conversion would have given.
 * - N5: a conversion record is the project's own: one that names another project, inside this project's storage, is
 *   not shown and does not decide where a composition came from.
 *
 * Every draft here is checked by the governed re-check as well, so the list is held to what the check says.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { evaluateEligibility } from "@dspack-studio/composer-core/authority";
import { assignId, recheck, type CompositionDefinition, type Governor } from "@dspack-studio/composer-core/compositions";
import { exampleSourceOf } from "@dspack-studio/composer-core";
import { browserEmit } from "../../app/validation";
import astryxContract from "../../astryx-project/astryx.dspack.json";
import { installedToolchain } from "../../lib/toolchain.mjs";
import shadcnContract from "../../shadcn-v3-project/shadcn-ui.dspack.json";
import { approveVersion } from "./authoring";
import { scopedStore, type WorkspaceContext } from "./context";
import { conversionNeeds, conversionOf, conversionRecord, conversionsFrom, planConversion, storeConversion, type ConversionPlan, type ConvertibleScreen } from "./conversion";
import { madeFromScreen } from "./conversion-links";
import { openConversion } from "./convert-run";
import { applyInputChange, newAction } from "./interaction";
import { wireframedNames } from "./registries";
import { bindingFor, checkVersion, governorFor, loadLibrary } from "./runtime";
import { KEYS, readRecord, type KeyValueStore } from "./storage";

type Json = Record<string, any>;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Memory = KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void };
function memory(): Memory {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const PROJECT = { shadcn: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c01", astryx: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c02", other: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c03" } as const;
const ctx = (system: "astryx" | "shadcn", id: string = PROJECT[system]): WorkspaceContext => ({ kind: "project", id, name: "A3", referenceId: system });
const CONTRACT = { astryx: astryxContract as unknown as Json, shadcn: shadcnContract as unknown as Json };

function screenOf(system: "astryx" | "shadcn", entry: Json): ConvertibleScreen {
  const binding = bindingFor(ctx(system));
  const result = browserEmit(binding.contract, binding.profile, [{ name: entry.id, surface: entry.surface }]);
  const s = result.surfaces[0]!;
  return {
    id: entry.id,
    name: entry.name ?? entry.id,
    intent: entry.intent,
    ...(typeof entry.prompt === "string" ? { prompt: entry.prompt } : {}),
    ...(typeof entry.description === "string" ? { description: entry.description } : {}),
    surface: entry.surface,
    reference: false,
    source: exampleSourceOf(entry),
    drawn: { ok: true, emitted: { messages: s.messages!, catalog: result.catalog } },
    wireframed: new Set(wireframedNames(system, result.catalog)),
  };
}
const packaged = (system: "astryx" | "shadcn", id: string) => screenOf(system, structuredClone((CONTRACT[system].examples as Json[]).find((e) => e.id === id)!));

const governors = new Map<string, Promise<Governor>>();
const governor = (system: "astryx" | "shadcn") => {
  if (!governors.has(system)) governors.set(system, governorFor("none", undefined, "0.9.1", bindingFor(ctx(system))));
  return governors.get(system)!;
};
const made = (p: ConversionPlan) => {
  if (p.outcome !== "made") throw new Error(`not made: ${JSON.stringify(p)}`);
  return p;
};
async function drafted(system: "astryx" | "shadcn", id: string) {
  const g = await governor(system);
  const screen = packaged(system, id);
  const p = made(await planConversion({ screen, binding: bindingFor(ctx(system)), governor: g, taken: [], block: null }));
  return { g, screen, definition: p.definition, wire: screen.wireframed };
}

/** The editor's key of the element a predicate finds in the draft's one state (structure.ts: `<state>@<path>`). */
function keyOf(d: CompositionDefinition, found: (n: Json) => boolean): string {
  const state = d.states[0]!;
  const visit = (n: Json, path: number[]): string | null => {
    if (found(n)) return `${state.id}@${path.join(".")}`;
    const children = Array.isArray(n.children) ? n.children : [];
    for (const [i, c] of children.entries()) {
      const k = c && typeof c === "object" ? visit(c as Json, [...path, i]) : null;
      if (k) return k;
    }
    return null;
  };
  const k = visit(state.template as unknown as Json, []);
  if (!k) throw new Error("no such element");
  return k;
}
/** The element that holds the one a predicate finds. */
function parentOf(d: CompositionDefinition, found: (n: Json) => boolean): Json {
  const visit = (n: Json): Json | null => {
    const children = Array.isArray(n.children) ? (n.children as Json[]) : [];
    if (children.some((c) => c && typeof c === "object" && found(c))) return n;
    for (const c of children) {
      const p = c && typeof c === "object" ? visit(c) : null;
      if (p) return p;
    }
    return null;
  };
  const p = visit(d.states[0]!.template as unknown as Json);
  if (!p) throw new Error("no such element");
  return p;
}
const labelled = (label: string) => (n: Json) => n.props?.label === label || n.props?.title === label || n.text === label;
/** Give an element an id, as the element inspector's Identity field does. */
function giveId(d: CompositionDefinition, label: string, id: string) {
  const r = assignId(d, d.states[0]!.id, keyOf(d, labelled(label)), id);
  if (!r.ok) throw new Error(r.reason);
}
/** Declare an element's action, as the element inspector's "declare what it sends" does. */
function declare(d: CompositionDefinition, node: string) {
  const a = newAction(d, node);
  if (!a) throw new Error(`no action for ${node}`);
  d.actions.push(a);
}

/** The governed re-check of this exact draft. */
async function checked(g: Governor, d: CompositionDefinition) {
  const r = await recheck(g, d);
  return { ok: !!r.approval, reason: r.scenarios.find((s) => !s.matches)?.reason ?? "" };
}
const needs = (g: Governor, d: CompositionDefinition, wire: ReadonlySet<string>) => {
  const n = conversionNeeds(g, d, wire);
  if (!n) throw new Error("no list");
  return n;
};
const everything = (n: NonNullable<ReturnType<typeof conversionNeeds>>) => [...n.notSent, ...n.authoring, ...n.approval, ...((n as { agents?: string[] }).agents ?? [])];
const CHECKS_FAIL = "Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.";

describe("S1: an action's line goes only when the draft's own declaration attaches", () => {
  it("one button given an id and not declared: it is named as undeclared, and the checks line stays, as the check fails", async () => {
    const { g, definition, wire } = await drafted("shadcn", "ex.order-detail-summary");
    const d = structuredClone(definition);
    giveId(d, "Download invoice", "download-invoice");
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("“Download invoice” has an id, but no action is declared for it. Declare what it sends in Compositions.");
    expect(n.authoring).toContain("A button without an id: “Start a return”. Give it an id in Compositions, then declare its action.");
    expect(n.approval).toContain(CHECKS_FAIL);
    const c = await checked(g, d);
    expect(c.ok).toBe(false);
    expect(c.reason).toMatch(/does not declare/);
  });

  it("every sending button given an id and none declared: both are named, and the checks line stays", async () => {
    const { g, definition, wire } = await drafted("shadcn", "ex.order-detail-summary");
    const d = structuredClone(definition);
    giveId(d, "Download invoice", "download-invoice");
    giveId(d, "Start a return", "start-return");
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("“Download invoice” and “Start a return” have ids, but no action is declared for them. Declare what each sends in Compositions.");
    expect(n.authoring.some((l) => /without an id/.test(l))).toBe(false);
    expect(n.approval).toContain(CHECKS_FAIL);
    expect((await checked(g, d)).ok).toBe(false);
  });

  it("a confirmation given an id and not declared: still undeclared, and nothing says agents could run it after a review", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.delete-project-confirmation");
    const d = structuredClone(definition);
    giveId(d, "Delete this project?", "confirm");
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("The confirmation “Delete this project?” has an id, but no action is declared for it. Declare it in Compositions.");
    expect(everything(n)).toContain("Nothing can run the confirmation “Delete this project?” until it is declared. Once it is, agents cannot run it until its confirmation step is reviewed.");
    expect(everything(n).some((l) => l.startsWith("Agents cannot run “Delete this project?”"))).toBe(false);
    expect(n.approval).toContain(CHECKS_FAIL);
    expect((await checked(g, d)).ok).toBe(false);
  });

  it("declaring the right actions clears their lines, and a declared confirmation is then one that waits for its review", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.delete-project-confirmation");
    const d = structuredClone(definition);
    giveId(d, "Delete project", "ask");
    giveId(d, "Delete this project?", "confirm");
    declare(d, "ask");
    declare(d, "confirm");
    expect(d.actions.find((a) => a.node === "confirm")!.consequential).toBe(true);
    const n = needs(g, d, wire);
    expect(n.authoring.some((l) => /“Delete project”|“Delete this project\?”/.test(l))).toBe(false);
    expect(n.approval).not.toContain(CHECKS_FAIL);
    expect(everything(n)).toContain("Agents cannot run “Delete this project?” until its confirmation step is reviewed.");
    expect(everything(n).some((l) => l.startsWith("Nothing can run the confirmation"))).toBe(false);
    expect((await checked(g, d)).ok).toBe(true);
  });

  it("removing a declared action: its button is named again, and the checks line comes back, as the check fails", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    expect(needs(g, definition, wire).approval).not.toContain(CHECKS_FAIL);
    const d = structuredClone(definition);
    d.actions = d.actions.filter((a) => a.node !== "submit");
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("“Create account” has an id, but no action is declared for it. Declare what it sends in Compositions.");
    expect(n.approval).toContain(CHECKS_FAIL);
    expect((await checked(g, d)).ok).toBe(false);
  });

  it("a declaration nothing sends (on a dialog's trigger, which the emitter folds into its dialog) is not resolved", async () => {
    const { g, definition, wire } = await drafted("shadcn", "ex.invite-teammates-dialog");
    const d = structuredClone(definition);
    giveId(d, "Invite people", "open-invite");
    declare(d, "open-invite");
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("An action is declared on “Invite people”, but nothing sends it as it is drawn. Remove the declaration in Compositions.");
    expect(n.authoring.some((l) => l.includes("“Invite people” has an id but sends nothing"))).toBe(false);
    expect(n.approval).toContain(CHECKS_FAIL);
    const c = await checked(g, d);
    expect(c.ok).toBe(false);
    expect(c.reason).toMatch(/expected exactly one dispatching component, found 0|does not declare/);
  });

  it("a declaration for a state the draft does not have attaches nowhere: the button it names is undeclared in this state", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    d.actions = d.actions.map((a) => (a.node === "submit" ? { ...a, states: ["elsewhere"] } : a));
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("“Create account” has an id, but no action is declared for it. Declare what it sends in Compositions.");
    expect(n.approval).toContain(CHECKS_FAIL);
  });

  it("two parts sending one declared action: said, and the checks line stays, as the check fails", async () => {
    const { g, definition, wire } = await drafted("shadcn", "ex.order-detail-summary");
    const d = structuredClone(definition);
    giveId(d, "Download invoice", "download-invoice");
    declare(d, "download-invoice");
    // A second button without an id, beside it, whose text the emitter names as the declared action.
    parentOf(d, labelled("Download invoice")).children.push({ component: "button", text: "Download invoice" });
    const n = needs(g, d, wire);
    expect(n.authoring).toContain("Two buttons send the same action, “Download invoice”. Keep one, or give the other its own id.");
    expect(n.approval).toContain(CHECKS_FAIL);
    const c = await checked(g, d);
    expect(c.ok).toBe(false);
    expect(c.reason).toMatch(/expected exactly one dispatching component, found 2/);
  });

  it("the checks line is there exactly when the governed check refuses the draft's actions", async () => {
    for (const [system, id] of [["astryx", "ex.signup-basic"], ["astryx", "ex.delete-project-confirmation"], ["shadcn", "ex.order-detail-summary"], ["shadcn", "ex.delete-project-confirmation"], ["shadcn", "ex.support-ticket-queue"]] as const) {
      const { g, definition, wire } = await drafted(system, id);
      const c = await checked(g, definition);
      expect([id, needs(g, definition, wire).approval.includes(CHECKS_FAIL)]).toEqual([id, !c.ok]);
    }
  });

  // Added after the corrections, not failing first: the attachment refusing for a reason other than which parts are
  // declared (here, a payload that reads a value the draft does not have) is not said as an undeclared part.
  it("when the attachment refuses for another reason, the list sends the designer to the Checks tab instead", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    definition.actions[0]!.payload = { plan: { $prop: "plan" } } as never;
    const n = needs(g, definition, wire);
    expect(n.approval).toEqual(["Its checks cannot pass with its actions declared as they are now; its Checks tab says why. It cannot be approved until they pass."]);
    expect((await checked(g, definition)).ok).toBe(false);
  });
});

describe("S2: each typed field is told apart: not declared, not carried, or carried", () => {
  const fieldOf = (d: CompositionDefinition, node: string) => d.inputs.find((i) => i.node === node)!.name;
  const carry = (d: CompositionDefinition, names: string[]) => {
    d.actions.find((a) => a.node === "submit")!.carries = names;
  };
  const unsent = (n: ReturnType<typeof needs>) => n.authoring.filter((l) => /^No action sends what is typed in /.test(l) || /no typed field is declared on/.test(l));

  it("neither field carried: both are named", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    expect(unsent(needs(g, definition, wire))).toEqual(["No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent."]);
  });

  it("only the first carried: the email is still named, and the checks still pass", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input")]);
    expect(unsent(needs(g, d, wire))).toEqual(["No action sends what is typed in “Email address”. Choose what an action sends in Compositions, or leave it if it is not meant to be sent."]);
    expect((await checked(g, d)).ok).toBe(true);
  });

  it("only the second carried: the name is still named", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "email-input")]);
    expect(unsent(needs(g, d, wire))).toEqual(["No action sends what is typed in “Your name”. Choose what an action sends in Compositions, or leave it if it is not meant to be sent."]);
  });

  it("both carried: nothing is said about typed values", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input"), fieldOf(d, "email-input")]);
    expect(unsent(needs(g, d, wire))).toEqual([]);
    expect((await checked(g, d)).ok).toBe(true);
  });

  it("a carried field taken off its action is named again", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input"), fieldOf(d, "email-input")]);
    carry(d, [fieldOf(d, "email-input")]);
    expect(unsent(needs(g, d, wire))).toEqual(["No action sends what is typed in “Your name”. Choose what an action sends in Compositions, or leave it if it is not meant to be sent."]);
  });

  it("a typed field's declaration removed while the field is still drawn: named as drawn with no typed field declared", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input")]);
    applyInputChange(d, { op: "remove", name: fieldOf(d, "email-input") });
    const n = needs(g, d, wire);
    expect(unsent(n)).toEqual(["“Email address” is drawn as a text field, but no typed field is declared on it, so what is typed in it is not sent. Declare one in Compositions, or leave it if it is not meant to be sent."]);
    // Its limit was the conversion's; with no declaration, there is no limit to speak of.
    expect(n.authoring.some((l) => /limited to 120 characters/.test(l) && l.includes("“Email address”"))).toBe(false);
  });

  it("a typed field renamed in the editor is followed by its new name: carried under it, it is not named", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input"), fieldOf(d, "email-input")]);
    applyInputChange(d, { op: "update", name: fieldOf(d, "email-input"), patch: { name: "contactEmail" } });
    expect(d.inputs.map((i) => i.name)).toContain("contactEmail");
    expect(d.actions.find((a) => a.node === "submit")!.carries).toContain("contactEmail");
    expect(unsent(needs(g, d, wire))).toEqual([]);
    expect((await checked(g, d)).ok).toBe(true);
  });

  it("a field left unsent on purpose stays said, and stays allowed: its checks pass and it can be approved", async () => {
    const { g, definition, wire } = await drafted("astryx", "ex.signup-basic");
    const store = scopedStore(memory(), ctx("astryx"))!;
    const d = structuredClone(definition);
    carry(d, [fieldOf(d, "name-input")]);
    expect(unsent(needs(g, d, wire))).toHaveLength(1);
    const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    const record = await conversionRecord(d, packaged("astryx", "ex.signup-basic"), PROJECT.astryx, new Date("2026-12-13T09:00:00Z"));
    const stored = await storeConversion(loaded, d, record, store);
    if (!stored.ok) throw new Error(stored.reason);
    const check = await checkVersion(g, stored.loaded.library.get(d.id, 1)!, null);
    expect(check.approval).not.toBeNull();
    const approved = await approveVersion(stored.loaded, g, d.id, 1, check, store);
    expect(approved.ok).toBe(true);
  });

  it("a shadcn/ui text field (A3-I = I1) is drawn and not sent, and is never named as a typed field to connect", async () => {
    const { g, definition, wire } = await drafted("shadcn", "ex.delete-project-confirmation");
    const n = needs(g, definition, wire);
    expect(n.notSent.some((l) => /\(text field\): what is typed in it is not sent\. A text field from this design system cannot take typed input in a composition yet\./.test(l))).toBe(true);
    expect(unsent(n)).toEqual([]);
    expect(definition.inputs).toEqual([]);
  });
});

describe("N5: a conversion record is its own project's", () => {
  const AT = new Date("2026-12-13T09:00:00Z");
  async function convertIn(base: Memory, project: string) {
    const c = ctx("astryx", project);
    const store = scopedStore(base, c)!;
    const session = await openConversion({ context: c, screen: packaged("astryx", "ex.signup-basic"), accepted: { provenance: {}, examples: [] }, store, now: () => AT });
    const r = await session.make();
    if (!r.ok) throw new Error(r.reason);
    return { store, id: r.id };
  }
  const recordKey = (project: string) => `composer.experimental.workspace.project.${project}.conversions`;

  it("a record of this project is read and shown", async () => {
    const base = memory();
    const { store, id } = await convertIn(base, PROJECT.astryx);
    const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(conversionOf(loaded, id)?.project).toBe(PROJECT.astryx);
    expect(madeFromScreen(ctx("astryx"), "ex.signup-basic", store).map((m) => m.id)).toEqual([id]);
  });

  it("a record naming another project, inside this project's storage, is not read, not shown and decides nothing", async () => {
    const base = memory();
    const { store, id } = await convertIn(base, PROJECT.astryx);
    const raw = JSON.parse(base.data.get(recordKey(PROJECT.astryx))!);
    raw.data.converted[0].project = PROJECT.other;
    base.data.set(recordKey(PROJECT.astryx), JSON.stringify(raw));
    expect(readRecord("conversions", store).status).toBe("malformed");
    const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(conversionOf(loaded, id)).toBeUndefined();
    expect(conversionsFrom(loaded, "ex.signup-basic")).toEqual([]);
    expect(madeFromScreen(ctx("astryx"), "ex.signup-basic", store)).toEqual([]);
    // The draft itself is untouched.
    expect(loaded.library.get(id, 1)?.status).toBe("draft");
  });

  it("one screen and one composition id in two projects: each project reads only its own record, and a copied record is refused", async () => {
    const base = memory();
    const a = await convertIn(base, PROJECT.astryx);
    const b = await convertIn(base, PROJECT.other);
    expect(a.id).toBe(b.id);
    const la = await loadLibrary(a.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    const lb = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx", PROJECT.other)) });
    expect(conversionOf(la, a.id)?.project).toBe(PROJECT.astryx);
    expect(conversionOf(lb, b.id)?.project).toBe(PROJECT.other);
    // Project B's record copied over project A's: A does not take it as its own.
    base.data.set(recordKey(PROJECT.astryx), base.data.get(recordKey(PROJECT.other))!);
    const again = await loadLibrary(a.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(conversionOf(again, a.id)).toBeUndefined();
    expect(base.data.get(recordKey(PROJECT.other))).toBe(JSON.stringify(JSON.parse(base.data.get(recordKey(PROJECT.other))!)));
  });

  it("after a reload the mismatched record is still not read; a later conversion here keeps it once and writes a valid record", async () => {
    const base = memory();
    const { store } = await convertIn(base, PROJECT.astryx);
    const raw = JSON.parse(base.data.get(recordKey(PROJECT.astryx))!);
    raw.data.converted[0].project = PROJECT.other;
    const bad = JSON.stringify(raw);
    base.data.set(recordKey(PROJECT.astryx), bad);
    const drafts = base.data.get(`composer.experimental.workspace.project.${PROJECT.astryx}.drafts`);
    // A reload: a fresh read of the same storage.
    expect(readRecord("conversions", scopedStore(base, ctx("astryx"))!).status).toBe("malformed");
    const second = await convertIn(base, PROJECT.astryx);
    expect(base.data.get(`${recordKey(PROJECT.astryx)}.preserved`)).toBe(bad);
    const now = readRecord("conversions", store);
    expect(now.status).toBe("ok");
    expect(now.value.converted.map((c) => [c.composition, c.project])).toEqual([[second.id, PROJECT.astryx]]);
    // The earlier draft is still there.
    expect(JSON.parse(base.data.get(`composer.experimental.workspace.project.${PROJECT.astryx}.drafts`)!).data.drafts.length).toBe(JSON.parse(drafts!).data.drafts.length + 1);
  });

  it("refuses to write a record that names another project", async () => {
    const base = memory();
    const c = ctx("astryx");
    const store = scopedStore(base, c)!;
    const { definition } = await drafted("astryx", "ex.signup-basic");
    const loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(c) });
    const record = await conversionRecord(definition, packaged("astryx", "ex.signup-basic"), PROJECT.other, AT);
    const stored = await storeConversion(loaded, definition, record, store);
    expect(stored.ok).toBe(false);
    expect(base.data.has(recordKey(PROJECT.astryx))).toBe(false);
    expect(base.data.has(`composer.experimental.workspace.project.${PROJECT.astryx}.drafts`)).toBe(false);
  });

  it("whatever the record says, approval and eligibility are as they were", async () => {
    const base = memory();
    const { store, id } = await convertIn(base, PROJECT.astryx);
    const g = await governor("astryx");
    const loadedGood = await loadLibrary(store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    const draft = loadedGood.library.get(id, 1)!;
    const before = await checkVersion(g, draft, null);
    const raw = JSON.parse(base.data.get(recordKey(PROJECT.astryx))!);
    raw.data.converted[0].project = PROJECT.other;
    base.data.set(recordKey(PROJECT.astryx), JSON.stringify(raw));
    const loadedBad = await loadLibrary(store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    const after = await checkVersion(g, loadedBad.library.get(id, 1)!, null);
    expect(!!after.approval).toBe(!!before.approval);
    const record = { generation: 0, withdrawn: [], protocols: [] } as never;
    const e = await evaluateEligibility({ definition: loadedBad.library.get(id, 1)!, host: undefined, check: undefined, governor: g, authority: { available: true }, record, approvalGeneration: undefined, promotionBlockers: [], packagedApproval: null as never });
    expect(e.eligible).toBe(false);
    expect(e.findings.map((f) => f.kind)).toContain("status");
  });
});
