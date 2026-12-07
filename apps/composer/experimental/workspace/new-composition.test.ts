/**
 * D1.3a: a new composition from scratch, in a project (DESIGN.md, sections 7 and 12, AC51 to AC53). It has a unique
 * id, the designer's name, one state whose purpose is one of the project's own intents, a card root with a heading
 * bound to one data field, and one example that fills it. Each design system's insert list holds only components of
 * its own contract, each insertable passes its own checks, and how each is drawn is read from the canvas's registry.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { scopedStore, type WorkspaceContext } from "./context";
import { blankComposition, createComposition, drawnBy, purposeGuide, purposesFor } from "./new-composition";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, validated } from "./runtime";
import { elementKey, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { approveVersion, editDraft } from "./authoring";
import { applyContent, applyInsert, contentProblem, contractNames, editableContent, insertOptions, paletteFor } from "./template-editing";
import type { KeyValueStore } from "./storage";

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

const shadcnP: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c01", name: "Settings", referenceId: "shadcn" };
const astryxP: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c02", name: "Onboarding", referenceId: "astryx" };

describe("a new composition (D1.3a)", () => {
  it("offers each design system's own purposes, never the other's", () => {
    const shadcn = purposesFor(bindingFor(shadcnP)).map((p) => p.id);
    const astryx = purposesFor(bindingFor(astryxP)).map((p) => p.id);
    expect(shadcn).toContain("preference-settings");
    expect(astryx).toContain("data-collection");
    expect(shadcn).not.toContain("data-collection");
    expect(astryx).not.toContain("preference-settings");
  });

  it("has a unique id from its name, the name given, one state, a card root bound to its data, and one example", async () => {
    for (const c of [shadcnP, astryxP]) {
      const binding = bindingFor(c);
      const purpose = purposesFor(binding)[0]!.id;
      const def = blankComposition(binding, { name: "Notification settings", purpose }, ["notification-settings"]);
      expect(def.id).toBe("notification-settings-2");
      expect(def.name).toBe("Notification settings");
      expect(def.status).toBe("draft");
      expect(def.version).toBe(1);
      expect(def.states).toHaveLength(1);
      expect(def.states[0]!.purpose).toBe(purpose);
      expect((def.states[0]!.template as { component: string }).component).toBe("card");
      expect(JSON.stringify(def.states[0]!.template)).toContain('{"$prop":"title"}');
      expect(def.data.map((d) => d.name)).toEqual(["title"]);
      expect(def.scenarios).toEqual([{ id: "example", title: "Example", data: { title: "Notification settings" }, expect: "ok" }]);
      const v = await validated(def, binding);
      expect(v.ok, v.ok ? "" : v.issues.join("; ")).toBe(true);
    }
  });

  it("refuses an empty name and a purpose that is not the design system's", () => {
    expect(() => blankComposition(bindingFor(shadcnP), { name: "  ", purpose: "preference-settings" }, [])).toThrow(/name/);
    expect(() => blankComposition(bindingFor(shadcnP), { name: "X", purpose: "data-collection" }, [])).toThrow(/purpose/);
  });

  it("is kept in its own project, and read back from it after a reload", async () => {
    const base = memory();
    const binding = bindingFor(shadcnP);
    const loaded = await loadLibrary(scopedStore(base, shadcnP), { binding });
    const def = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, loaded.library.entries.map((e) => e.id));
    const r = await createComposition(loaded, def, scopedStore(base, shadcnP));
    if (!r.ok) throw new Error(r.reason);
    expect(r.loaded.library.entries.map((e) => e.id)).toEqual(["notification-settings"]);
    expect(r.loaded.origin.get("notification-settings@1")).toBe("device");
    const again = await loadLibrary(scopedStore(base, shadcnP), { binding });
    expect(again.library.get("notification-settings", 1)?.name).toBe("Notification settings");
    // Not in the other project, and not in the sample.
    expect((await loadLibrary(scopedStore(base, astryxP), { binding: bindingFor(astryxP) })).library.entries).toEqual([]);
    expect((await loadLibrary(base, { world: "sample" })).library.get("notification-settings", 1)).toBeUndefined();
    // A second one with the same name gets the next id; nothing is overwritten.
    const second = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, r.loaded.library.entries.map((e) => e.id));
    const r2 = await createComposition(r.loaded, second, scopedStore(base, shadcnP));
    if (!r2.ok) throw new Error(r2.reason);
    expect(r2.loaded.library.entries.map((e) => e.id)).toEqual(["notification-settings", "notification-settings-2"]);
  });

  it("can be honestly incomplete: a blank Astryx data-collection screen is refused by the rule, in its own words", async () => {
    const binding = bindingFor(astryxP);
    const def = blankComposition(binding, { name: "Newsletter sign-up", purpose: "data-collection" }, []);
    const v = await validated(def, binding);
    if (!v.ok) throw new Error(v.issues.join("; "));
    const check = await checkVersion(await governorFor("none", undefined, undefined, binding), v.definition, null);
    expect(check.approval).toBeNull();
    expect(JSON.stringify(check.scenarios)).toContain("rule.data-collection-requires-input-and-action");
  });

  it("a blank shadcn preference screen passes shadcn's checks", async () => {
    const binding = bindingFor(shadcnP);
    const def = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, []);
    const v = await validated(def, binding);
    if (!v.ok) throw new Error(v.issues.join("; "));
    const check = await checkVersion(await governorFor("none", undefined, undefined, binding), v.definition, null);
    expect(check.scenarios.map((s) => s.outcome)).toEqual(["ok"]);
    expect(check.approval).not.toBeNull();
  });
});

describe("what each purpose asks for, and whether it can be completed here (D1.3a remediation, condition 1)", () => {
  const byId = (c: WorkspaceContext) => Object.fromEntries(purposeGuide(bindingFor(c)).map((p) => [p.id, p]));

  it("marks exactly the purposes the insert list cannot complete, as the review observed (section 3.3)", () => {
    expect(purposeGuide(bindingFor(shadcnP)).filter((p) => p.unavailable).map((p) => p.id)).toEqual(["destructive-action", "record-collection"]);
    expect(purposeGuide(bindingFor(astryxP)).filter((p) => p.unavailable).map((p) => p.id)).toEqual(["record-collection", "transactional-review"]);
    // Every purpose is still listed, in the contract's order: nothing is hidden, and nothing is renamed.
    expect(purposeGuide(bindingFor(shadcnP)).map((p) => p.id)).toEqual(purposesFor(bindingFor(shadcnP)).map((p) => p.id));
    expect(purposeGuide(bindingFor(astryxP)).map((p) => p.id)).toEqual(purposesFor(bindingFor(astryxP)).map((p) => p.id));
  });

  it("says in one line what each purpose's rule asks for, in a designer's words, and why an unavailable one cannot be completed", () => {
    const a = byId(astryxP);
    expect(a["data-collection"]!.needs).toBe("Needs a text field and a button.");
    expect(a["destructive-action"]!.needs).toBe("Needs a confirmation dialog.");
    expect(a["scheduling"]!.needs).toBe("");
    expect(a["record-collection"]!.unavailable).toBe("Needs a table, which can’t be added here yet.");
    expect(a["transactional-review"]!.unavailable).toBe("Needs a list, a selectable card and a button; a list can’t be added here yet.");
    const s = byId(shadcnP);
    expect(s["destructive-action"]!.unavailable).toBe("Needs an alert dialog, which can’t be added here yet.");
    expect(s["record-collection"]!.unavailable).toBe("Needs a table, which can’t be added here yet.");
    expect(s["structured-input"]!.needs).toBe("");
    for (const p of [...Object.values(a), ...Object.values(s)]) {
      // What it is for: the description's first sentence, never the whole agent-facing paragraph.
      expect(p.about.length, p.id).toBeGreaterThan(0);
      expect(p.about.split(/(?<=[.!?])\s/).length, p.id).toBe(1);
      for (const line of [p.needs, p.unavailable ?? ""]) expect(line, p.id).not.toMatch(/[a-z]+-[a-z]+(?:-[a-z]+)*(?![^“]*”)/);
    }
  });

  it("is truthful: a purpose offered as possible passes once what it needs is inserted, and one marked unavailable cannot be", async () => {
    for (const c of [shadcnP, astryxP]) {
      const binding = bindingFor(c);
      const palette = binding.referenceId === "shadcn" ? "shadcn" : "astryx";
      const governor = await governorFor("none", undefined, undefined, binding);
      for (const p of purposeGuide(binding)) {
        const def = blankComposition(binding, { name: "First screen", purpose: p.id }, []);
        const state = def.states[0]!.id;
        for (const component of p.requires) {
          const entry = paletteFor(palette).find((e) => e.requires.includes(component));
          if (!entry) {
            expect(p.unavailable, `${c.referenceId} ${p.id}: ${component} is not in the insert list`).toBeTruthy();
            continue;
          }
          const keys = [`${state}@`, `${state}@0`, `${state}@1`];
          const at = keys.find((key) => insertOptions(def, binding.contract, state, key, "inside", palette).some((o) => o.component === entry.component && !o.blocked));
          // In an unavailable purpose a part can have no place either (a selectable card goes in a list).
          if (!at && p.unavailable) continue;
          expect(at, `${c.referenceId} ${p.id}: ${entry.component} has a place`).toBeDefined();
          const r = applyInsert(def, { stateId: state, at: { key: at!, position: "inside" }, component: entry.component, label: entry.component === "alert-dialog" ? "Delete this item" : entry.label }, palette);
          if (!r.ok) throw new Error(`${c.referenceId} ${p.id} ${entry.component}: ${r.reason}`);
        }
        const v = await validated(def, binding);
        if (!v.ok) throw new Error(`${c.referenceId} ${p.id}: ${v.issues.join("; ")}`);
        const check = await checkVersion(governor, v.definition, null);
        if (p.unavailable) expect(check.approval, `${c.referenceId} ${p.id} cannot pass`).toBeNull();
        else expect(check.approval, `${c.referenceId} ${p.id}: ${JSON.stringify(check.scenarios)}`).not.toBeNull();
      }
    }
  });
});

describe("each design system's insert list (D1.3a, AC52)", () => {
  it("holds only its own contract's components", () => {
    const shadcn = contractNames(bindingFor(shadcnP).contract);
    const astryx = contractNames(bindingFor(astryxP).contract);
    for (const entry of paletteFor("shadcn")) for (const c of entry.requires) expect(shadcn.has(c), `${entry.component} needs ${c}`).toBe(true);
    for (const entry of paletteFor("astryx")) for (const c of entry.requires) expect(astryx.has(c), `${entry.component} needs ${c}`).toBe(true);
    // Nothing Astryx-only is offered in shadcn/ui, and nothing shadcn-only in Astryx.
    const shadcnNames = new Set(paletteFor("shadcn").flatMap((e) => e.requires));
    for (const name of ["text", "text-input", "selectable-card", "list", "metadata-list"]) expect(shadcnNames.has(name)).toBe(false);
    const astryxNames = new Set(paletteFor("astryx").flatMap((e) => e.requires));
    for (const name of ["card-content", "field", "switch", "checkbox", "select", "textarea", "separator", "alert"]) expect(astryxNames.has(name)).toBe(false);
  });

  it("every shadcn/ui insertable, placed in a blank composition, passes shadcn's checks", async () => {
    const binding = bindingFor(shadcnP);
    const governor = await governorFor("none", undefined, undefined, binding);
    const blank = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, []);
    const placed: string[] = [];
    for (const entry of paletteFor("shadcn")) {
      const def = structuredClone(blank);
      const state = def.states[0]!.id;
      // Where it belongs: a description in the header, a footer on the card, everything else in the content.
      const options = (["card-header", "card-content", "card"] as const).flatMap((parent) => {
        const key = parent === "card" ? `${state}@` : `${state}@${parent === "card-header" ? "0" : "1"}`;
        return insertOptions(def, binding.contract, state, key, "inside", "shadcn").filter((o) => o.component === entry.component && !o.blocked).map(() => key);
      });
      expect(options.length, `${entry.component} has a place in a blank composition`).toBeGreaterThan(0);
      const r = applyInsert(def, { stateId: state, at: { key: options[0]!, position: "inside" }, component: entry.component, label: entry.label }, "shadcn");
      if (!r.ok) throw new Error(`${entry.component}: ${r.reason}`);
      const v = await validated(def, binding);
      if (!v.ok) throw new Error(`${entry.component}: ${v.issues.join("; ")}`);
      const check = await checkVersion(governor, v.definition, null);
      expect(check.approval, `${entry.component}: ${JSON.stringify(check.scenarios)}`).not.toBeNull();
      placed.push(entry.component);
    }
    expect(placed.length).toBe(paletteFor("shadcn").length);
  });

  it("draws each shadcn/ui control with the label the designer gave it, never silently dropping it", async () => {
    const binding = bindingFor(shadcnP);
    const governor = await governorFor("none", undefined, undefined, binding);
    const expected: Record<string, string> = { "shadcn-text-field": "TextField", "shadcn-textarea": "Textarea", "shadcn-checkbox": "Checkbox", "shadcn-switch": "Switch", "shadcn-select": "Select" };
    for (const [insertable, a2ui] of Object.entries(expected)) {
      const def = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, []);
      const r = applyInsert(def, { stateId: "start", at: { key: "start@1", position: "inside" }, component: insertable, label: "How often" }, "shadcn");
      if (!r.ok) throw new Error(`${insertable}: ${r.reason}`);
      const v = await validated(def, binding);
      if (!v.ok) throw new Error(`${insertable}: ${v.issues.join("; ")}`);
      const host = await hostFor(governor, await checkVersion(governor, v.definition, null));
      const shown = await host.show(v.definition.id, { scenario: "example" } as never);
      if (!shown.ok) throw new Error(`${insertable}: not shown`);
      const drawn = shown.instance.messages.flatMap((m) => (m as { updateComponents?: { components?: Array<Record<string, unknown>> } }).updateComponents?.components ?? []).filter((c) => c.component === a2ui);
      expect(drawn.map((c) => c.label), insertable).toEqual(["How often"]);
    }
  });

  it("offers a shadcn/ui component's choices by their values, never as the contract's described objects", () => {
    const contract = bindingFor(shadcnP).contract;
    for (const component of ["switch", "button", "badge", "separator", "alert", "select"]) {
      for (const control of editableContent(contract, { kind: "element", component, key: "start@0" } as never)) {
        if (control.kind !== "enum") continue;
        expect(control.values!.length, `${component}.${control.name}`).toBeGreaterThan(0);
        for (const v of control.values!) expect(typeof v, `${component}.${control.name}`).toBe("string");
      }
    }
    const size = editableContent(contract, { kind: "element", component: "switch", key: "start@0" } as never).find((c) => c.name === "size");
    expect(size?.values).toEqual(["default", "sm"]);
  });

  it("says how each is drawn, from the registry the canvas uses: shadcn/ui's own renderers, or a wireframe", async () => {
    const binding = bindingFor(shadcnP);
    const catalog = (await governorFor("none", undefined, undefined, binding)).catalog("0.9.1");
    const drawn = Object.fromEntries(paletteFor("shadcn").map((e) => [e.component, drawnBy("shadcn", e.requires, catalog)]));
    // A button and a badge have shadcn/ui renderers here.
    expect(drawn.button).toEqual({ native: true, wireframe: [], drawn: ["Button"] });
    expect(drawn.badge).toEqual({ native: true, wireframe: [], drawn: ["Badge"] });
    // C5a: the workspace's registry draws catalog groups A1 and A2 natively (they were wireframes before, R17), so the
    // insert list says so. Only what the canvas draws counts: a field and its label fold into the control (its label),
    // so a labelled switch is wholly native; a select's trigger and options fold into the native Select.
    for (const [c, name] of [["shadcn-textarea", "Textarea"], ["shadcn-checkbox", "Checkbox"], ["shadcn-switch", "Switch"], ["separator", "Separator"]] as const) {
      expect(drawn[c], c).toEqual({ native: true, wireframe: [], drawn: [name] });
    }
    expect(drawn["shadcn-select"]).toEqual({ native: true, wireframe: [], drawn: ["Select"] });
    // The rule is unchanged: a name the workspace's registry has no render for is still a wireframe, and says so.
    const tabs = drawnBy("shadcn", ["Tabs"], catalog);
    expect(tabs).toEqual({ native: false, wireframe: ["Tabs"], drawn: ["Tabs"] });
    const astryxCatalog = (await governorFor("none", undefined, undefined, bindingFor(astryxP))).catalog("0.9.1");
    for (const e of paletteFor("astryx")) expect(drawnBy("astryx", e.requires, astryxCatalog).native, e.component).toBe(true);
  });
});

describe("shadcn/ui text, editable in place (D1.3a remediation, condition 5)", () => {
  /** A shadcn/ui form with every text-bearing insertable, as a designer would build it. */
  function form() {
    const binding = bindingFor(shadcnP);
    const def = blankComposition(binding, { name: "Notification settings", purpose: "preference-settings" }, []);
    const add = (at: string, component: string, label: string) => {
      const r = applyInsert(def, { stateId: "start", at: { key: at, position: "inside" }, component, label }, "shadcn");
      if (!r.ok) throw new Error(`${component}: ${r.reason}`);
    };
    add("start@0", "card-description", "Choose what we send you.");
    add("start@1", "shadcn-select", "How often");
    add("start@1", "shadcn-switch", "Email me a summary");
    add("start@1", "shadcn-text-field", "Work email");
    add("start@1", "alert", "Saved on this device only");
    add("start@1", "badge", "New");
    add("start@", "card-footer", "Save preferences");
    return { binding, def };
  }
  /** The Structure key of the first element a test picks, as the inspector names it. */
  function keyWhere(def: CompositionDefinition, test: (n: any) => boolean): string {
    const find = (n: any, path: string): string | null => {
      for (const [i, ch] of ((n.children ?? []) as any[]).entries()) {
        const p = path ? `${path}.${i}` : String(i);
        if (test(ch)) return elementKey("start", p, ch);
        const deeper = find(ch, p);
        if (deeper) return deeper;
      }
      return null;
    };
    return find(def.states[0]!.template, "")!;
  }
  const node = (def: CompositionDefinition, key: string) => ({ kind: "element", component: (() => {
    let found: any = null;
    const walk = (n: any, path: string) => ((n.children ?? []) as any[]).forEach((ch, i) => { const p = path ? `${path}.${i}` : String(i); if (elementKey("start", p, ch) === key) found = ch; walk(ch, p); });
    walk(def.states[0]!.template, "");
    return found?.component;
  })(), key, within: [] }) as never;
  async function drawn(binding: ReturnType<typeof bindingFor>, def: CompositionDefinition) {
    const governor = await governorFor("none", undefined, undefined, binding);
    const v = await validated(def, binding);
    if (!v.ok) throw new Error(v.issues.join("; "));
    const check = await checkVersion(governor, v.definition, null);
    expect(check.approval, JSON.stringify(check.scenarios)).not.toBeNull();
    const host = await hostFor(governor, check);
    // The example's own data, as the canvas shows it.
    const shown = await host.show(v.definition.id, { data: v.definition.scenarios[0]!.data as never });
    if (!shown.ok) throw new Error(`not shown: ${JSON.stringify(shown).slice(0, 600)}`);
    return JSON.stringify(shown.instance.messages);
  }

  it("offers a Text control, in a designer's words, for each shadcn/ui element that shows text, and none for Astryx's labelled props", () => {
    const { binding, def } = form();
    const label = (test: (n: any) => boolean) => editableContent(binding.contract, node(def, keyWhere(def, test))).find((c) => c.name === "text")?.label;
    expect(label((n) => n.component === "card-description")).toBe("Text");
    expect(label((n) => n.component === "field-label")).toBe("Label");
    expect(label((n) => n.component === "input")).toBe("Label");
    expect(label((n) => n.component === "select-item")).toBe("Option");
    // A select's placeholder is not drawn (the emitter shows its options and its label), so it is not offered.
    expect(label((n) => n.component === "select-value")).toBeUndefined();
    expect(label((n) => n.component === "alert-title")).toBe("Title");
    expect(label((n) => n.component === "alert-description")).toBe("Text");
    expect(label((n) => n.component === "button")).toBe("Label");
    expect(label((n) => n.component === "badge")).toBe("Text");
    expect(label((n) => n.component === "card-title")).toBe("Title");
    // Astryx's button and badge say what they show through their own label prop, which is edited as before.
    const astryx = bindingFor(astryxP).contract;
    for (const component of ["button", "badge"]) {
      const controls = editableContent(astryx, { kind: "element", component, key: "start@0", within: [] } as never);
      expect(controls.some((c) => c.name === "text"), component).toBe(false);
      expect(controls.some((c) => c.name === "label"), component).toBe(true);
    }
  });

  it("an edit changes what is drawn, and keeps every id, binding and declaration", async () => {
    const { binding, def } = form();
    const before = structuredClone(def);
    const set = (test: (n: any) => boolean, value: unknown) => {
      const change = { stateId: "start", key: keyWhere(def, test), field: "text", value };
      expect(contentProblem(def, binding.contract, change)).toBeNull();
      applyContent(def, change);
    };
    set((n) => n.component === "field-label" && n.text === "Email me a summary", "Weekly digest");
    set((n) => n.component === "select-item" && n.text === "Monthly", "Quarterly");
    set((n) => n.component === "alert-description", "Nothing leaves this browser.");
    set((n) => n.component === "button", "Save my choices");
    set((n) => n.component === "badge", "Beta");
    set((n) => n.component === "input", "Email for summaries");
    // A description can show a declared field beside fixed text.
    set((n) => n.component === "card-description", { $concat: ["Settings for ", { $prop: "title" }] });
    const shown = await drawn(binding, def);
    for (const now of ["Weekly digest", "Quarterly", "Nothing leaves this browser.", "Save my choices", "Beta", "Email for summaries", "Settings for Notification settings"]) expect(shown, now).toContain(now);
    for (const gone of ["Email me a summary", "Monthly", "Say what this means, and what to do next.", "Save preferences", "Work email"]) expect(shown, gone).not.toContain(gone);
    // The heading is still bound to the composition's data; ids, actions and inputs are as they were.
    expect(JSON.stringify(def.states[0]!.template)).toContain('{"component":"card-title","text":{"$prop":"title"}}');
    const ids = (d: CompositionDefinition) => JSON.stringify(d.states[0]!.template).match(/"id":"[^"]+"/g);
    expect(ids(def)).toEqual(ids(before));
    expect(def.actions).toEqual(before.actions);
    expect(def.inputs).toEqual(before.inputs);
    expect(def.data).toEqual(before.data);
  });

  it("refuses an empty label or option, and a field inside an option, in words", () => {
    const { binding, def } = form();
    const option = keyWhere(def, (n) => n.component === "select-item");
    expect(contentProblem(def, binding.contract, { stateId: "start", key: option, field: "text", value: "" })).toBe("An option cannot be empty: a person needs to know what this is. To show nothing here, remove the element.");
    expect(contentProblem(def, binding.contract, { stateId: "start", key: option, field: "text", value: { $prop: "title" } })).toBe("An option shows fixed text only.");
    const label = keyWhere(def, (n) => n.component === "field-label");
    expect(contentProblem(def, binding.contract, { stateId: "start", key: label, field: "text", value: "" })).toBe("A label cannot be empty: a person needs to know what this is. To show nothing here, remove the element.");
  });

  it("adds an option beside an option, and only there", async () => {
    const { binding, def } = form();
    const option = keyWhere(def, (n) => n.component === "select-item" && n.text === "Monthly");
    const after = insertOptions(def, binding.contract, "start", option, "after", "shadcn").find((o) => o.component === "select-option");
    expect(after).toMatchObject({ label: "Option" });
    expect(after!.blocked).toBeUndefined();
    expect(insertOptions(def, binding.contract, "start", option, "inside", "shadcn").find((o) => o.component === "select-option")?.blocked).toBeTruthy();
    expect(insertOptions(def, binding.contract, "start", "start@1", "inside", "shadcn").some((o) => o.component === "select-option")).toBe(false);
    const r = applyInsert(def, { stateId: "start", at: { key: option, position: "after" }, component: "select-option", label: "Yearly" }, "shadcn");
    if (!r.ok) throw new Error(r.reason);
    const shown = await drawn(binding, def);
    for (const o of ["Daily", "Weekly", "Monthly", "Yearly"]) expect(shown).toContain(o);
  });

  it("an approved version's text cannot be edited: a change needs a new draft", async () => {
    const base = memory();
    const { binding, def } = form();
    const loaded = await loadLibrary(scopedStore(base, shadcnP), { binding });
    const made = await createComposition(loaded, def, scopedStore(base, shadcnP));
    if (!made.ok) throw new Error(made.reason);
    const governor = await governorFor("none", undefined, undefined, binding);
    const draft = made.loaded.library.get(def.id, 1)!;
    const approved = await approveVersion(made.loaded, governor, def.id, 1, await checkVersion(governor, draft, null), scopedStore(base, shadcnP));
    if (!approved.ok) throw new Error(approved.reason);
    const frozen = JSON.stringify(approved.loaded.library.get(def.id, 1));
    const key = keyWhere(def, (n) => n.component === "badge");
    const r = await editDraft(approved.loaded, def.id, 1, (d) => applyContent(d, { stateId: "start", key, field: "text", value: "Changed" }), scopedStore(base, shadcnP));
    expect(r.ok).toBe(false);
    expect(JSON.stringify(approved.loaded.library.get(def.id, 1))).toBe(frozen);
  });
});

