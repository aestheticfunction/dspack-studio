/**
 * A3: a composition from a screen kept in Build (conversion.ts; CONVERSION.md as amended by A3-I = I1 and A3-D = D1).
 *
 * Every mapping row, every refusal and every report line, from the packaged examples of both design systems and from
 * fixture screens where the packaged contracts hold no such case (a contract limit, a date field, a password, an
 * AlertDialog with an id, two parts with one id that both send an action). What a screen sends is given as the real
 * emission wrote it (read once from the published emitter; the workspace's own test runs the emission itself).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { sha256Hex } from "../blocks/digest";
import {
  CONVERSION_DIGEST_FORM,
  CONVERSION_EXAMPLE,
  CONVERSION_INPUT_LIMIT,
  CONVERSION_NO_DATA,
  dataWords,
  conversionDigest,
  conversionRefusalWords,
  conversionWords,
  convertScreen,
  type ConversionDraftStanding,
  type ConversionFacts,
  type ConversionResult,
  type ConversionScreen,
} from "./conversion";
import type { Governor } from "./governance";
import { compositionPins, instantiate } from "./instantiate";
import { compositionIssues, stateIdFor } from "./load";
import { contract as astryxContract, governorFor, readJson } from "./spike/fixtures";

type Json = Record<string, any>;

const astryx = astryxContract() as Json;
const shadcn = readJson("apps/composer/shadcn-v3-project/shadcn-ui.dspack.json") as Json;
const example = (c: Json, id: string): ConversionScreen => structuredClone((c.examples as ConversionScreen[]).find((e) => e.id === id)!);
const button = (action: string) => ({ component: "Button", action });
const facts = (contract: Json, over: Partial<ConversionFacts> = {}): ConversionFacts => ({ contract, taken: [], rules: { ok: true }, block: null, sends: [], wireframed: [], undrawn: [], ...over });
const made = (r: ConversionResult) => {
  if (!r.made) throw new Error(`refused: ${JSON.stringify(r.refusals)}`);
  return r;
};
const refused = (r: ConversionResult) => {
  if (r.made) throw new Error("made, but a refusal was expected");
  return r.refusals;
};
const issues = (c: Json, r: ConversionResult) => compositionIssues(made(r).definition, c).map((i) => `${i.path}: ${i.message}`);

/** What the published emitter sends from each packaged example used here (emitter 0.10.0, the same at A2UI 0.9.1 and 1.0). */
const SENDS = {
  "ex.book-consultation": ["slot_0900", "slot_1030", "slot_1400", "confirm", "cancel"].map(button),
  "ex.signup-basic": [button("submit")],
  "ex.delete-project-confirmation": [button("cancel"), { component: "AlertDialog", action: "delete_project_and_all_data" }],
  "ex.order-detail-summary": [button("download_invoice"), button("start_a_return")],
  "ex.delete-account-confirmation": [{ component: "AlertDialog", action: "delete_account" }],
};

/** A fixture screen in a design system's own words. */
const screen = (system: "astryx" | "shadcn", root: Json, over: Partial<ConversionScreen> = {}): ConversionScreen => ({
  id: "ex.fixture",
  name: "Fixture",
  intent: system === "astryx" ? "data-collection" : "structured-input",
  description: "A fixture screen.",
  surface: { dspackSurface: "0.1", system: system === "astryx" ? "Astryx" : "shadcn/ui", intent: system === "astryx" ? "data-collection" : "structured-input", root },
  ...over,
});

describe("what a kept screen maps to (CONVERSION.md section 2)", () => {
  const book = () => made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"] })));

  it("mints the id from the screen's name, unique among the project's compositions", () => {
    expect(book().definition.id).toBe("book-a-consultation");
    const again = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"], taken: ["book-a-consultation", "book-a-consultation-2"] })));
    expect(again.definition.id).toBe("book-a-consultation-3");
    const unnamed = made(convertScreen(screen("astryx", { component: "card" }, { name: "123 !!!" }), facts(astryx)));
    expect(unnamed.definition.id).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
  });

  it("keeps the name, cut at 80 characters on a word", () => {
    expect(book().definition.name).toBe("Book a consultation");
    const long = "Quarterly review of every open account that has not been contacted since the start of the previous quarter";
    const r = made(convertScreen(screen("astryx", { component: "card" }, { name: long }), facts(astryx)));
    expect(r.definition.name.length).toBeLessThanOrEqual(80);
    expect(long.startsWith(r.definition.name)).toBe(true);
    expect(long[r.definition.name.length]).toBe(" ");
    expect(r.report.cut.name).toBe(true);
    expect(book().report.cut).toEqual({ name: false, summary: false });
  });

  it("numbers a name another composition already has, so a second draft from one screen is told apart (section 5)", () => {
    const again = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"], taken: ["book-a-consultation"], names: ["Book a consultation"] })));
    expect(again.definition.name).toBe("Book a consultation 2");
    expect(again.definition.id).toBe("book-a-consultation-2");
    expect(again.report.renamed).toBe(true);
    const third = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { names: ["book a consultation", "Book a Consultation 2 "] })));
    expect(third.definition.name).toBe("Book a consultation 3");
    const long = "Quarterly review of every open account that has not been contacted since the start of the previous quarter";
    const first = made(convertScreen(screen("astryx", { component: "card" }, { name: long }), facts(astryx)));
    const second = made(convertScreen(screen("astryx", { component: "card" }, { name: long }), facts(astryx, { names: [first.definition.name] })));
    expect(second.definition.name.length).toBeLessThanOrEqual(80);
    expect(second.definition.name).toMatch(/ 2$/);
    expect(second.definition.name).not.toBe(first.definition.name);
    expect(book().report.renamed).toBe(false);
    expect(conversionWords(again.report).carried).toContain("It is named “Book a consultation 2”, because another composition here already has the screen’s name.");
  });

  it("takes the summary from the description, else the prompt, cut at 240", () => {
    const e = example(astryx, "ex.book-consultation");
    expect(book().definition.summary).toBe(e.description!.length <= 240 ? e.description : expect.any(String));
    const prompted = made(convertScreen(screen("astryx", { component: "card" }, { description: undefined, prompt: "A card that asks for a name." }), facts(astryx)));
    expect(prompted.definition.summary).toBe("A card that asks for a name.");
    const words = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
    const cut = made(convertScreen(screen("astryx", { component: "card" }, { description: words }), facts(astryx)));
    expect(cut.definition.summary.length).toBeLessThanOrEqual(240);
    expect(words.startsWith(cut.definition.summary)).toBe(true);
    expect(cut.report.cut.summary).toBe(true);
    // A screen with neither still gets a summary the schema accepts, and it says where the draft came from.
    const bare = made(convertScreen(screen("astryx", { component: "card" }, { description: undefined }), facts(astryx)));
    expect(bare.definition.summary).toBe("Fixture, made from a screen kept in Build.");
  });

  it("is a draft, version 1, with no parameters, no data and no constraints", () => {
    const d = book().definition;
    expect([d.status, d.version, d.parameters, d.data]).toEqual(["draft", 1, [], []]);
    expect("constraints" in d).toBe(false);
  });

  it("has one state: the screen's purpose, always shown, its root node for node", () => {
    const e = example(astryx, "ex.book-consultation");
    const d = book().definition;
    expect(d.states).toHaveLength(1);
    expect(d.states[0]).toEqual({ id: stateIdFor(e.intent), purpose: e.intent, guard: { always: true }, template: (e.surface as Json).root });
    // A copy: the screen's own surface is not the template.
    expect(d.states[0]!.template).not.toBe((e.surface as Json).root);
  });

  it("declares one typed field per text field with a literal id, limited to 120 by the conversion", () => {
    const { definition, report } = book();
    expect(definition.inputs).toEqual([{ name: "nameInput", node: "name-input", kind: "text", maxLength: CONVERSION_INPUT_LIMIT }]);
    expect(report.inputs).toEqual([{ name: "nameInput", node: "name-input", label: "Your name", kind: "text", maxLength: 120, limit: "conversion", private: false }]);
    const signup = made(convertScreen(example(astryx, "ex.signup-basic"), facts(astryx, { sends: SENDS["ex.signup-basic"] })));
    expect(signup.definition.inputs.map((i) => [i.name, i.node])).toEqual([["nameInput", "name-input"], ["emailInput", "email-input"]]);
  });

  it("uses the contract's limit for a field where it has one (a fixture contract: neither packaged contract declares one)", () => {
    const limited = structuredClone(astryx);
    limited.components["text-input"].props.maxLength = { type: "number", default: 60, description: "The longest value." };
    const root = { component: "card", children: [
      { component: "text-input", id: "code", props: { label: "Code", maxLength: 12 } },
      { component: "text-input", id: "city", props: { label: "City" } },
      { component: "text-input", id: "essay", props: { label: "Essay", maxLength: 9000 } },
    ] };
    const r = made(convertScreen(screen("astryx", root), facts(limited)));
    expect(r.definition.inputs.map((i) => i.maxLength)).toEqual([12, 60, 60]);
    expect(r.report.inputs.map((i) => i.limit)).toEqual(["contract", "contract", "contract"]);
    // Without a declared default, a field that sets no limit of its own is limited by the conversion, and says so.
    delete limited.components["text-input"].props.maxLength.default;
    const r2 = made(convertScreen(screen("astryx", root), facts(limited)));
    expect(r2.definition.inputs.map((i) => i.maxLength)).toEqual([12, 120, 120]);
    expect(r2.report.inputs.map((i) => i.limit)).toEqual(["contract", "conversion", "conversion"]);
    // The packaged contract declares no limit: a node's own value is not a contract limit.
    const r3 = made(convertScreen(screen("astryx", root), facts(astryx)));
    expect(r3.definition.inputs.map((i) => i.maxLength)).toEqual([120, 120, 120]);
  });

  it("declares a date field the contract has as a date (a fixture contract)", () => {
    const dated = structuredClone(astryx);
    dated.components["text-input"].props.type.values.push("date");
    const root = { component: "card", children: [{ component: "text-input", id: "check-in", props: { label: "Check in", type: "date" } }, { component: "text-input", id: "note", props: { label: "Note" } }] };
    const r = made(convertScreen(screen("astryx", root), facts(dated)));
    expect(r.definition.inputs.map((i) => [i.name, i.kind])).toEqual([["checkIn", "date"], ["note", "text"]]);
    // The packaged contract has no date field: the same node stays text.
    expect(made(convertScreen(screen("astryx", root), facts(astryx))).definition.inputs.map((i) => i.kind)).toEqual(["text", "text"]);
  });

  it("declares a field drawn as a password private, as the existing safeguard requires", () => {
    const root = { component: "card", children: [{ component: "text-input", id: "secret", props: { label: "Password", type: "password" } }] };
    const r = made(convertScreen(screen("astryx", root), facts(astryx)));
    expect(r.definition.inputs).toEqual([{ name: "secret", node: "secret", kind: "text", maxLength: 120, sensitive: true }]);
    expect(r.report.inputs[0]!.private).toBe(true);
    expect(conversionWords(r.report).agents.join(" ")).toContain("“Password” is drawn as a password, so what a person types in it while the composition is in use is private");
  });

  it("declares one action per button with a literal id, named as the emission names it, sent from the one state", () => {
    const { definition, report } = book();
    const state = definition.states[0]!.id;
    expect(definition.actions).toEqual(["slot-0900", "slot-1030", "slot-1400", "confirm", "cancel"].map((node) => ({ name: node.replace(/-/g, "_"), node, states: [state] })));
    expect(report.actions.map((a) => a.label)).toEqual(["9:00", "10:30", "14:00", "Confirm booking", "Start over"]);
    expect(report.checksCanPass).toBe(true);
    // No action carries a typed field: what each action sends is the designer's choice.
    expect(definition.actions.every((a) => a.carries === undefined && a.payload === undefined)).toBe(true);
  });

  it("declares an AlertDialog with a literal id as one consequential action on the dialog's node", () => {
    const root = { component: "card", children: [
      { component: "button", id: "ask-delete", props: { label: "Delete project", variant: "destructive" } },
      { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "This cannot be undone.", confirmLabel: "Delete", cancelLabel: "Keep" } },
    ] };
    const r = made(convertScreen(screen("astryx", root, { intent: "destructive-action" }), facts(astryx, { sends: [button("ask_delete"), { component: "AlertDialog", action: "confirm_delete" }] })));
    const state = r.definition.states[0]!.id;
    expect(r.definition.actions).toEqual([{ name: "ask_delete", node: "ask-delete", states: [state] }, { name: "confirm_delete", node: "confirm-delete", states: [state], consequential: true }]);
    expect(issues(astryx, r)).toEqual([]);
    expect(conversionWords(r.report).agents).toContain("Agents cannot run “Delete this project?” until its confirmation step is reviewed.");
  });

  it("makes one example, “As kept from Build”, with empty data, expected to be shown", () => {
    expect(book().definition.scenarios).toEqual([{ id: CONVERSION_EXAMPLE.id, title: "As kept from Build", data: {}, expect: "ok" }]);
  });

  it("is deterministic, loads as any composition does, and hashes by the same rule", async () => {
    const a = book().definition;
    const b = book().definition;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(issues(astryx, convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"] })))).toEqual([]);
    expect((await compositionPins(a)).compositionSha256).toBe(await sha256Hex(JSON.stringify(a)));
  });
});

describe("a converted Astryx screen passes the governed checks as it stands", () => {
  let g: Governor;
  beforeAll(async () => {
    g = await governorFor();
  });

  it("instantiates with its typed field bound and its five actions attached", async () => {
    const { definition } = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"] })));
    const r = await instantiate(g, definition, { surfaceId: "a3-book", data: {} });
    if (!r.ok) throw new Error(r.reason);
    expect(r.instance.inputs.map((i) => [i.name, i.path])).toEqual([["nameInput", "/input/nameInput"]]);
    expect(r.instance.actions.map((a) => a.name).sort()).toEqual(["cancel", "confirm", "slot_0900", "slot_1030", "slot_1400"]);
  });

  it("refuses, in its checks, a draft whose button has no id: the conversion declares nothing for it", async () => {
    const e = example(astryx, "ex.delete-project-confirmation");
    const r = made(convertScreen(e, facts(astryx, { sends: [button("button"), { component: "AlertDialog", action: "alert_dialog" }] })));
    expect(r.definition.actions).toEqual([]);
    expect(r.report.checksCanPass).toBe(false);
    const checked = await instantiate(g, r.definition, { surfaceId: "a3-delete", data: {} });
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.reason).toMatch(/dispatches '.+', which state '.+' does not declare/);
  });
});

describe("A3-I = I1: a shadcn/ui text field is carried as it is drawn, and listed as not sent", () => {
  it("declares no typed field for the packaged delete-project screen, and keeps its node, id and props", () => {
    const e = example(shadcn, "ex.delete-project-confirmation");
    const r = made(convertScreen(e, facts(shadcn, { sends: SENDS["ex.delete-project-confirmation"] })));
    expect(r.definition.inputs).toEqual([]);
    expect(r.report.inputs).toEqual([]);
    expect(JSON.stringify(r.definition.states[0]!.template)).toContain('{"component":"input","id":"delete-project-confirm","props":{"type":"text","placeholder":"Northwind Checkout"}}');
    expect(r.report.notSent).toEqual([{ component: "input", label: "Type the project name to confirm", value: "what is typed in it", typedInputLater: true }]);
    // The loader's rule is unchanged: the draft loads because nothing binds the field.
    expect(issues(shadcn, r)).toEqual([]);
    const words = conversionWords(r.report);
    expect(words.notSent).toEqual(["“Type the project name to confirm” (text field): what is typed in it is not sent. A text field from this design system cannot take typed input in a composition yet."]);
    // Nothing says the name is checked, sent or required before the confirmation.
    expect(JSON.stringify(words)).not.toMatch(/match|validat|must type|required before/i);
  });

  it("a text field, a switch and two buttons: no typed field, both controls listed as not sent, two actions", () => {
    const root = { component: "card", children: [
      { component: "card-content", children: [
        { component: "field", children: [{ component: "field-label", text: "Work email" }, { component: "input", id: "work-email", props: { type: "email" } }] },
        { component: "field", children: [{ component: "field-label", text: "Weekly digest" }, { component: "switch", id: "digest", props: { name: "digest" } }] },
      ] },
      { component: "card-footer", children: [{ component: "button", id: "cancel", text: "Cancel" }, { component: "button", id: "save", text: "Save changes" }] },
    ] };
    const r = made(convertScreen(screen("shadcn", root), facts(shadcn, { sends: [button("cancel"), button("save")] })));
    expect(r.definition.inputs).toEqual([]);
    expect(r.definition.actions.map((a) => a.name)).toEqual(["cancel", "save"]);
    expect(r.report.notSent).toEqual([
      { component: "input", label: "Work email", value: "what is typed in it", typedInputLater: true },
      { component: "switch", label: "Weekly digest", value: "whether it is on", typedInputLater: false },
    ]);
    expect(issues(shadcn, r)).toEqual([]);
    expect(r.report.checksCanPass).toBe(true);
  });

  it("lists a checkbox, a select, a long text field and a selectable card, each in its own words", () => {
    const root = { component: "card", children: [
      { component: "field", children: [{ component: "field-label", text: "Agree" }, { component: "checkbox", id: "agree" }] },
      { component: "field", children: [{ component: "field-label", text: "Role" }, { component: "select", children: [{ component: "select-trigger", id: "role" }] }] },
      { component: "field", children: [{ component: "field-label", text: "Notes" }, { component: "textarea", id: "notes" }] },
    ] };
    const r = made(convertScreen(screen("shadcn", root), facts(shadcn)));
    expect(r.report.notSent.map((n) => [n.label, n.value])).toEqual([["Agree", "whether it is ticked"], ["Role", "what is chosen in it"], ["Notes", "what is typed in it"]]);
    const plans = made(convertScreen(example(astryx, "ex.plan-comparison"), facts(astryx, { sends: [button("choose")] })));
    expect(plans.report.notSent.map((n) => [n.label, n.value])).toEqual([["Basic", "whether it is selected"], ["Pro", "whether it is selected"]]);
  });
});

describe("refused: no draft is made (CONVERSION.md section 3, and A3-D = D1)", () => {
  it("a radio group, saying what compositions cannot hold yet", () => {
    const r = refused(convertScreen(example(shadcn, "ex.notification-preferences"), facts(shadcn, { sends: [button("restore_defaults")] })));
    expect(r).toEqual([{ kind: "radio-group", count: 1 }]);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toBe("This screen holds a radio group. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends.");
    expect(w.offer).toBe("Replace it in Build, or wait until compositions can hold a choice between options.");
    expect(w.way).toBe(null);
  });

  it("the packaged Tabs screen: its triggers and panels share ids, and nothing is renamed", () => {
    const e = example(shadcn, "ex.project-workspace-panels");
    const before = JSON.stringify(e);
    const r = refused(convertScreen(e, facts(shadcn)));
    expect(r).toEqual([{ kind: "shared-ids", ids: ["overview", "activity", "access"], emittedAlike: [], tabs: true }]);
    expect(JSON.stringify(e)).toBe(before);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toMatch(/^Parts of this screen share the ids “overview”, “activity” and “access”\. A composition needs each id on one part only, so that an action or a typed field is found on exactly one\. /);
    expect(w.offer).toBe(null);
    expect(w.way).toBe(null);
  });

  it("two buttons with one id, each sending an action", () => {
    const root = { component: "card", children: [{ component: "button", id: "save", props: { label: "Save" } }, { component: "button", id: "save", props: { label: "Save and close" } }] };
    const r = refused(convertScreen(screen("astryx", root), facts(astryx, { sends: [button("save"), button("save_2")] })));
    expect(r).toEqual([{ kind: "shared-ids", ids: ["save"], emittedAlike: [] }]);
    expect(conversionRefusalWords(r[0]!, "Astryx").reason).toBe("More than one part of this screen has the id “save”. A composition needs each id on one part only, so that an action or a typed field is found on exactly one. Composer cannot make a composition from this screen as it stands.");
  });

  it("two ids the emission writes as one", () => {
    const root = { component: "card", children: [{ component: "button", id: "save-it", props: { label: "Save" } }, { component: "text", id: "save_it", text: "Saved" }] };
    const r = refused(convertScreen(screen("astryx", root), facts(astryx, { sends: [button("save_it")] })));
    expect(r).toEqual([{ kind: "shared-ids", ids: [], emittedAlike: [["save-it", "save_it"]] }]);
    expect(conversionRefusalWords(r[0]!, "Astryx").reason).toContain("“save-it” and “save_it” would be one id in a composition");
  });

  it("a screen that does not pass the design system's rules now", () => {
    const r = refused(convertScreen(example(shadcn, "ex.docs-article-trail"), facts(shadcn, { rules: { ok: false, reason: "component 'breadcrumb' is a declared casualty", casualties: ["breadcrumb"] } })));
    expect(r).toEqual([{ kind: "rules", reason: "component 'breadcrumb' is a declared casualty", casualties: ["breadcrumb"] }]);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toBe("It uses breadcrumb, which shadcn/ui can’t draw here, so this screen does not pass shadcn/ui’s rules now.");
    expect(w.offer).toBe(null);
    expect(conversionRefusalWords({ kind: "rules", reason: "rule.x failed", casualties: [] }, "Astryx").reason).toBe("This screen does not pass Astryx’s rules now.");
  });

  it("a screen built from a block: offered “From a block”, and nothing else is said", () => {
    const r = refused(convertScreen(example(shadcn, "ex.notification-preferences"), facts(shadcn, { block: { id: "auth-form", name: "Auth form" } })));
    expect(r).toEqual([{ kind: "block", block: { id: "auth-form", name: "Auth form" } }]);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toBe("This screen was built from the block “Auth form”. The block already has data fields and examples, and making a composition from the screen would leave them behind.");
    expect(w.offer).toBe("Use “From a block”, which keeps them.");
    expect(w.way).toBe("block");
  });

  it("an action-bearing part the renderer does not draw, named", () => {
    const root = { component: "tabs", children: [{ component: "tabs-content", id: "panel", children: [{ component: "button", id: "deploy", text: "Deploy" }] }] };
    const r = refused(convertScreen(screen("shadcn", root), facts(shadcn, { sends: [button("deploy")], wireframed: ["Tabs"], undrawn: [{ part: "Tabs", actions: ["deploy"] }] })));
    expect(r).toEqual([{ kind: "undrawn", parts: ["Tabs"] }]);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toBe("This screen’s Tabs is not drawn yet, so its actions cannot be declared.");
    expect(w.offer).toBe(null);
  });

  it("says every reason at once, in one order", () => {
    const root = { component: "card", children: [
      { component: "radio-group", children: [{ component: "radio-group-item", id: "a" }, { component: "radio-group-item", id: "a" }] },
      { component: "tabs", children: [{ component: "tabs-content", id: "panel", children: [{ component: "button", id: "deploy", text: "Deploy" }] }] },
    ] };
    const r = refused(convertScreen(screen("shadcn", root), facts(shadcn, { sends: [button("deploy")], undrawn: [{ part: "Tabs", actions: ["deploy"] }] })));
    expect(r.map((x) => x.kind)).toEqual(["radio-group", "shared-ids", "undrawn"]);
  });
});

describe("made, with authoring needed (CONVERSION.md section 3)", () => {
  it("buttons without an id are named, and no action is declared for them", () => {
    const r = made(convertScreen(example(shadcn, "ex.order-detail-summary"), facts(shadcn, { sends: SENDS["ex.order-detail-summary"] })));
    expect(r.definition.actions).toEqual([]);
    expect(r.report.undeclared).toEqual([{ kind: "button", label: "Download invoice", action: "download_invoice" }, { kind: "button", label: "Start a return", action: "start_a_return" }]);
    expect(r.report.checksCanPass).toBe(false);
    const w = conversionWords(r.report);
    expect(w.authoring).toContain("Buttons without an id: “Download invoice” and “Start a return”. Give each an id in Compositions, then declare its action.");
    expect(w.approval).toContain("Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.");
  });

  it("a confirmation without an id is named; no id and no action are invented for it", () => {
    const e = example(shadcn, "ex.delete-account-confirmation");
    const r = made(convertScreen(e, facts(shadcn, { sends: SENDS["ex.delete-account-confirmation"] })));
    expect(r.definition.actions).toEqual([]);
    expect(JSON.stringify(r.definition.states[0]!.template)).toBe(JSON.stringify((e.surface as Json).root));
    expect(r.report.undeclared).toEqual([{ kind: "confirmation", label: "Delete account", action: "delete_account" }]);
    const w = conversionWords(r.report);
    expect(w.authoring).toContain("A confirmation without an id: “Delete account”. Give it an id in Compositions, then declare its action.");
    expect(w.agents).toContain("Nothing can run the confirmation “Delete account” until it is declared. Once it is, agents cannot run it until its confirmation step is reviewed.");
  });

  it("a text field without an id is named", () => {
    const root = { component: "card", children: [{ component: "text-input", props: { label: "Your name" } }] };
    const r = made(convertScreen(screen("astryx", root), facts(astryx)));
    expect(r.definition.inputs).toEqual([]);
    expect(r.report.fieldsWithoutId).toEqual(["Your name"]);
    expect(conversionWords(r.report).authoring).toContain("A text field without an id: “Your name”. Give it an id in Compositions before it can take typed input.");
  });

  it("two buttons that send the same action", () => {
    const root = { component: "card", children: [{ component: "button", id: "confirm", props: { label: "Confirm" } }, { component: "button", props: { label: "Confirm" } }] };
    const r = made(convertScreen(screen("astryx", root), facts(astryx, { sends: [button("confirm"), button("confirm")] })));
    expect(r.definition.actions.map((a) => a.name)).toEqual(["confirm"]);
    expect(r.report.sameAction).toEqual([{ action: "confirm", label: "Confirm", count: 2, buttons: true }]);
    expect(r.report.checksCanPass).toBe(false);
    expect(conversionWords(r.report).authoring).toContain("Two buttons send the same action, “Confirm”. Keep one, or give the other its own id.");
  });

  it("a button with an id that sends nothing as it is drawn gets no action", () => {
    const root = { component: "dialog", children: [{ component: "dialog-trigger", children: [{ component: "button", id: "open-invite", text: "Invite people" }] }, { component: "dialog-content", children: [{ component: "button", id: "send", text: "Send" }] }] };
    const r = made(convertScreen(screen("shadcn", root, { intent: "overlay-task" }), facts(shadcn, { sends: [button("send")] })));
    expect(r.definition.actions.map((a) => a.node)).toEqual(["send"]);
    expect(r.report.silent).toEqual([{ node: "open-invite", label: "Invite people" }]);
    expect(conversionWords(r.report).authoring).toContain("“Invite people” has an id but sends nothing as it is drawn, so no action is declared for it.");
  });

  it("rows drawn one by one, in the layout and inside a value", () => {
    const queue = made(convertScreen(example(shadcn, "ex.support-ticket-queue"), facts(shadcn)));
    // A4: a layout row also says which of its components hold their words as text (the workspace says which it can set).
    expect(queue.report.rows).toEqual([{ component: "table-row", count: 3, where: "layout", texts: ["badge", "table-cell"] }]);
    const triage = made(convertScreen(example(astryx, "ex.support-ticket-triage"), facts(astryx)));
    expect(triage.report.rows).toEqual([{ component: "table", count: ((example(astryx, "ex.support-ticket-triage").surface as Json).root.children.at(-1).props.data as unknown[]).length, where: "value" }]);
    // A4 replaces A3's "a draft cannot be given data fields yet": each kind of row is said with what can be done today.
    expect(conversionWords(triage.report).authoring[1]).toMatch(/^Rows written into a value: \d+ rows in a table\. They are that part’s own value, and cannot be repeated for each item of a list yet\.$/);
    expect(conversionWords(queue.report).authoring).toContain("Rows drawn one by one: 3 table rows. To draw one for each item of a list instead, add a List data field, select one row and choose “Repeat for each item”, then remove the other rows.");
    // Where the caller's editor cannot set a row's words, the line says so instead of promising a binding.
    const limited = { ...queue.report, rows: queue.report.rows.map((r) => ({ ...r, fixedText: ["table-cell"] })) };
    expect(conversionWords(limited).authoring).toContain("Rows drawn one by one: 3 table rows. A row can be repeated for each item of a List data field, but the words of its table cells cannot be chosen from data in Compositions yet, so every repeated row would show the same words there.");
    expect(JSON.stringify([conversionWords(triage.report), conversionWords(queue.report), conversionWords(limited)])).not.toMatch(/cannot be given data fields yet/);
  });

  it("says the text is fixed, and where a data field is added (A4); it never asks that every text be bound", () => {
    const r = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"] })));
    const w = conversionWords(r.report);
    expect(w.authoring[0]).toBe("Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing.");
    expect(w.authoring[0]).toBe(CONVERSION_NO_DATA);
    expect(JSON.stringify(w)).not.toMatch(/bind it to data in the template|replace them with a list bound to data/);
  });

  it("lists each part drawn as a wireframe, and each field limited by the conversion", () => {
    const r = made(convertScreen(example(astryx, "ex.signup-basic"), facts(astryx, { sends: SENDS["ex.signup-basic"], wireframed: ["Tabs", "Avatar"] })));
    expect(r.report.wireframed).toEqual(["Avatar", "Tabs"]);
    const w = conversionWords(r.report);
    expect(w.wireframe).toContain("Drawn as a wireframe: Avatar and Tabs. They are not yet what an agent’s renderer will show.");
    expect(w.authoring).toContain("Text fields limited to 120 characters by the conversion: “Your name” and “Email address”. Change the limit in Compositions.");
    expect(w.authoring).toContain("No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.");
  });

  it("says what carried over, and that it is a draft nothing was approved for", () => {
    const r = made(convertScreen(example(astryx, "ex.book-consultation"), facts(astryx, { sends: SENDS["ex.book-consultation"] })));
    const w = conversionWords(r.report);
    expect(w.carried).toEqual([
      "The screen’s name, its purpose and its layout: 10 parts, with their text, as they are.",
      "1 typed field: “Your name”.",
      "5 actions: “9:00”, “10:30”, “14:00”, “Confirm booking” and “Start over”.",
      "One example, “As kept from Build”, so the draft can be checked at once.",
    ]);
    expect(w.approval[0]).toBe("It is a draft, version 1. Nothing is approved by making it, and no approval or publication status comes from the screen.");
    expect(w.notSent).toEqual([]);
  });
});

describe("the source surface's digest (CONVERSION.md section 4)", () => {
  it("is the definition hash's form: the SHA-256 of the JSON text as stored", async () => {
    const surface = example(astryx, "ex.book-consultation").surface;
    const d = await conversionDigest(surface);
    expect(CONVERSION_DIGEST_FORM).toBe("sha256:loader-json/1");
    expect(d).toEqual({ form: "sha256:loader-json/1", sha256: await sha256Hex(JSON.stringify(surface)) });
    expect(d.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("follows the stored text exactly: the same values in another key order are another surface", async () => {
    const a = await conversionDigest({ root: { component: "card", id: "x" } });
    const b = await conversionDigest({ root: { id: "x", component: "card" } });
    const c = await conversionDigest({ root: { component: "card", id: "x" } });
    expect(a.sha256).not.toBe(b.sha256);
    expect(a.sha256).toBe(c.sha256);
  });
});

describe("the same words for a draft as it stands later (its Inspector in Compositions)", () => {
  const signup = () => made(convertScreen(example(astryx, "ex.signup-basic"), facts(astryx, { sends: SENDS["ex.signup-basic"] }))).report;
  const standing = (over: Partial<ConversionDraftStanding> = {}): ConversionDraftStanding => ({ fields: [], undeclared: [], unsent: [], undeclaredFields: [], carried: [], attach: { ok: true }, ...over });

  it("says as made what conversionWords says, without the line about making it", () => {
    const made = conversionWords(signup());
    const later = conversionWords(signup(), { draft: standing() });
    expect(later.authoring).toEqual(made.authoring);
    expect(later.notSent).toEqual(made.notSent);
    expect(made.approval[0]).toMatch(/^It is a draft, version 1\./);
    expect(later.approval).toEqual(made.approval.slice(1));
  });

  it("drops what the designer has since resolved: typed values an action now sends", () => {
    const later = conversionWords(signup(), { draft: standing({ carried: signup().inputs.map((i) => i.name) }) });
    expect(later.authoring.some((l) => l.startsWith("No action sends what is typed in"))).toBe(false);
    expect(later.authoring[0]).toMatch(/^Every text is fixed, as it was kept\./);
  });

  it("drops the fixed-text line once the draft has a data field, and then reads each field on its own (A4)", () => {
    const shown = conversionWords(signup(), { draft: standing({ fields: [{ name: "headline", kind: "text", used: true }] }) });
    expect(shown.authoring.some((l) => l.startsWith("Every text is fixed"))).toBe(false);
    expect(shown.authoring.some((l) => l.startsWith("The data field"))).toBe(false);
    // Declaring a field is not binding it, and one field shown says nothing about another.
    const later = conversionWords(signup(), {
      draft: standing({
        fields: [
          { name: "headline", kind: "text", used: true },
          { name: "invitedBy", kind: "text", used: false },
          { name: "seats", kind: "number", used: false },
          { name: "express", kind: "boolean", used: false },
          { name: "lines", kind: "list", used: false, repeated: false },
          { name: "tags", kind: "list", used: true, repeated: true, unread: ["label"] },
          { name: "notes", kind: "list", used: true, repeated: true, unread: [] },
          { name: "selection", kind: "other", used: false },
        ],
        dangling: [{ where: "the text of the text “intro”", path: "tagline" }],
        examples: [{ title: "First", problems: ["Headline: is required"] }],
      }),
    });
    const lines = later.authoring.filter((l) => /data field|The list|Nothing reads|does not declare/.test(l));
    expect(lines).toEqual([
      "The data field “Invited by” is not shown anywhere yet. Select the text it should fill and choose it under “What it shows”, or remove the field.",
      "The data field “Seats” is not shown anywhere yet. Select the text it should fill and choose it under “What it shows”, or remove the field.",
      "The data field “Express” is true or false, and nothing uses it yet. Text cannot show it; an action can send it, under “When pressed”.",
      "The list “Lines” does not repeat anything yet. Select one row, choose “Repeat for each item”, then choose the item’s fields for the row’s text.",
      "Nothing reads “Label” of each item of “Tags” yet. Choose it for text inside the repeated row, or leave it if it is not meant to be shown.",
      "The data field “Selection” is not used anywhere yet.",
      "The text of the text “intro” reads “tagline”, which this draft does not declare, so nothing is shown there. Add the data field, or choose other text for it.",
    ]);
    // What A3 lists about typed fields is untouched by any of it.
    expect(later.authoring.some((l) => l.startsWith("No action sends what is typed in"))).toBe(true);
    // An example that does not fit its fields is the checks' matter, said with them and not as authoring.
    expect(later.approval).toEqual(["The example “First” does not fit the data fields: Headline: is required. Set its values in Examples; its checks cannot pass until they fit."]);
    expect(dataWords({ fields: [] }).authoring).toEqual([CONVERSION_NO_DATA]);
  });
});

/**
 * The independent review's corrections (docs/repositioning/d1-publication/a3-review/REVIEW.md, section 12), as the
 * owner disposed of them: S2 (typed fields named one by one), S4 (refusals that say what is so, with no step that is
 * not one, and no internal names), N2 (one wording for checks and approval, another for what agents may run).
 */
describe("the review's corrections: what the dialog says", () => {
  const CHECKS_FAIL = "Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.";
  const everyWord = (w: { reason: string; offer: string | null }) => `${w.reason} ${w.offer ?? ""}`;

  it("S2: each typed field no action sends is named, at conversion as later", () => {
    const w = conversionWords(made(convertScreen(example(astryx, "ex.signup-basic"), facts(astryx, { sends: SENDS["ex.signup-basic"] }))).report);
    expect(w.authoring).toContain("No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.");
    expect(w.authoring.some((l) => l.startsWith("No action sends what is typed yet"))).toBe(false);
  });

  it("S4: a radio group's refusal names no internal milestone and says plainly what a composition cannot hold yet", () => {
    const r = refused(convertScreen(example(shadcn, "ex.notification-preferences"), facts(shadcn, { sends: [button("restore_defaults")] })));
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(everyWord(w)).not.toMatch(/C5c|C5/);
    expect(w.reason).toBe("This screen holds a radio group. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends.");
    expect(w.offer).toBe("Replace it in Build, or wait until compositions can hold a choice between options.");
    expect(w.way).toBeNull();
  });

  it("S4: the Tabs screen says the design system shares the ids by design, and that it cannot be converted as it stands; nothing to rename is offered", () => {
    const r = refused(convertScreen(example(shadcn, "ex.project-workspace-panels"), facts(shadcn)));
    expect(r).toEqual([{ kind: "shared-ids", ids: ["overview", "activity", "access"], emittedAlike: [], tabs: true }]);
    const w = conversionRefusalWords(r[0]!, "shadcn/ui");
    expect(w.reason).toBe("Parts of this screen share the ids “overview”, “activity” and “access”. A composition needs each id on one part only, so that an action or a typed field is found on exactly one. shadcn/ui’s Tabs give each tab and its panel the same id by design, so Composer cannot make a composition from this screen as it stands.");
    expect(w.offer).toBeNull();
    expect(w.way).toBeNull();
    expect(everyWord(w)).not.toMatch(/Open this screen|renamed for you/);
  });

  it("S4: shared ids outside Tabs say only that the screen cannot be converted as it stands", () => {
    const root = { component: "card", children: [{ component: "button", id: "save", props: { label: "Save" } }, { component: "button", id: "save", props: { label: "Save and close" } }] };
    const r = refused(convertScreen(screen("astryx", root), facts(astryx, { sends: [button("save"), button("save_2")] })));
    expect(r).toEqual([{ kind: "shared-ids", ids: ["save"], emittedAlike: [] }]);
    const w = conversionRefusalWords(r[0]!, "Astryx");
    expect(w.reason).toBe("More than one part of this screen has the id “save”. A composition needs each id on one part only, so that an action or a typed field is found on exactly one. Composer cannot make a composition from this screen as it stands.");
    expect(w.offer).toBeNull();
    expect(w.way).toBeNull();
  });

  it("S4: no refusal offers to open the screen the designer already has open; a block still offers “From a block”", () => {
    const all = [
      conversionRefusalWords({ kind: "rules", reason: "x", casualties: ["breadcrumb"] }, "shadcn/ui"),
      conversionRefusalWords({ kind: "rules", reason: "x", casualties: [] }, "Astryx"),
      conversionRefusalWords({ kind: "radio-group", count: 2 }, "shadcn/ui"),
      conversionRefusalWords({ kind: "shared-ids", ids: ["a"], emittedAlike: [["b-c", "b_c"]] }, "Astryx"),
      conversionRefusalWords({ kind: "undrawn", parts: ["Tabs"] }, "shadcn/ui"),
    ];
    for (const w of all) {
      expect(everyWord(w)).not.toMatch(/Open this screen|C5c/);
      expect(w.way).toBeNull();
    }
    const block = conversionRefusalWords({ kind: "block", block: { id: "auth-form", name: "Auth form" } }, "shadcn/ui");
    expect(block.way).toBe("block");
    expect(block.offer).toBe("Use “From a block”, which keeps them.");
  });

  it("N2: what stands before checks and approval is apart from what stands before agents can run an action", () => {
    const root = { component: "card", children: [{ component: "button", id: "ask", props: { label: "Delete project" } }, { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "It cannot be undone.", actionLabel: "Delete project", cancelLabel: "Cancel" } }] };
    const w = conversionWords(made(convertScreen(screen("astryx", root, { intent: "destructive-action" }), facts(astryx, { sends: [button("ask"), { component: "AlertDialog", action: "confirm_delete" }] }))).report);
    expect(w.agents).toEqual(["Agents cannot run “Delete this project?” until its confirmation step is reviewed."]);
    expect(w.approval.some((l) => /^Agents cannot run|^Nothing can run/.test(l))).toBe(false);
    const undeclared = conversionWords(made(convertScreen(example(shadcn, "ex.delete-account-confirmation"), facts(shadcn, { sends: SENDS["ex.delete-account-confirmation"] }))).report);
    expect(undeclared.agents).toContain("Nothing can run the confirmation “Delete account” until it is declared. Once it is, agents cannot run it until its confirmation step is reviewed.");
    expect(undeclared.approval).toContain(CHECKS_FAIL);
    expect(undeclared.approval.some((l) => /^Nothing can run/.test(l))).toBe(false);
  });

  it("N2 and N6: a password field's line speaks of what is typed while the composition is used, never of text already in the screen", () => {
    const root = { component: "card", children: [{ component: "text-input", id: "secret", props: { label: "Password", type: "password" } }, { component: "button", id: "go", props: { label: "Sign in" } }] };
    const w = conversionWords(made(convertScreen(screen("astryx", root), facts(astryx, { sends: [button("go")] }))).report);
    expect(w.agents).toContain("“Password” is drawn as a password, so what a person types in it while the composition is in use is private: it is never recorded. Text already written into the screen is carried as it is.");
    // The field's own label is "Password", so it is named where every field is; the sentence on privacy is said once, apart.
    expect([...w.approval, ...w.authoring, ...w.carried].some((l) => /drawn as a password|is private|never recorded/.test(l))).toBe(false);
  });
});
