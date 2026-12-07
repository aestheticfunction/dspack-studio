/**
 * C5a's emitted-prop parity (the catalog plan's section 2): what dspack-emit emits for A1 and A2, at A2UI 0.9.1 and
 * 1.0, against what these renders draw.
 *
 * 1. Coverage. Every property the shadcn/ui v3 catalog declares for Label, Separator, Textarea, Checkbox, Switch and
 *    RadioGroup is either drawn (changing it changes the markup) or listed below as not drawn, with the reason. A
 *    property added to the catalog fails this until it is decided.
 * 2. Not drawn means not drawn: giving one of those properties leaves the markup byte-identical. In particular no
 *    field `name` reaches the markup, so nothing on the canvas could be submitted by a form.
 * 3. The real corpus. Every instance of those names in the contract's examples, emitted at both versions, draws with
 *    all its text, its fixed state and its read-only presentation; and the shapes Composer's insert list places do too.
 * 4. The emitted messages are this package's input, never its output: drawing natively changes nothing emitted
 *    (C5.md, rule 8), which the e2e corpus test checks against the same messages in the browser.
 */
import { readFileSync } from "node:fs";
import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { emitSurface, loadProfile } from "@aestheticfunction/dspack-emit";
import { CheckboxRender, LabelRender, RadioGroupRender, SeparatorRender, SwitchRender, TextareaRender } from "./index";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
const contract = read("../../contracts/shadcn-v3.dspack.json");
const profile = loadProfile(read("../../contracts/shadcn-v3.profile.json"));
const VERSIONS = ["0.9.1", "1.0"] as const;
const CATALOGS = { "0.9.1": read("../../contracts/out/catalog.shadcn-v3.v0_9_1.json"), "1.0": read("../../contracts/out/catalog.shadcn-v3.v1_0.json") } as const;

const RENDERS: Record<string, FC<any>> = { Label: LabelRender, Separator: SeparatorRender, Textarea: TextareaRender, Checkbox: CheckboxRender, Switch: SwitchRender, RadioGroup: RadioGroupRender };
const draw = (name: string, props: Record<string, unknown>) => renderToStaticMarkup(createElement(RENDERS[name]!, { props }));

const FIELD_NAME = "A form field's name, for submission. Nothing on the canvas is submitted, and C5c decides collection.";
/** What these renders do not draw, and why. */
const NOT_DRAWN: Record<string, Record<string, string>> = {
  Label: {
    htmlFor: "The catalog's Label names a control by id; the controls here are labelled by their own label prop (the profile's field donation). A standalone Label is text.",
    asChild: "Merges the label onto a child element; a Label in the catalog has no child.",
  },
  Separator: {},
  Textarea: { name: FIELD_NAME, readOnly: "A shown Textarea is always read-only (C5.md, rule 2)." },
  Checkbox: { name: FIELD_NAME, value: "The value a ticked checkbox submits. Nothing is submitted." },
  Switch: { name: FIELD_NAME, value: "The value a switch that is on submits. Nothing is submitted." },
  RadioGroup: { name: FIELD_NAME },
};
const NOT_DRAWN_VALUES: Record<string, unknown> = { name: "digest", value: "on", htmlFor: "elsewhere", asChild: true, readOnly: false };

const OPTIONS = [
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Every week" },
];
/** For each drawn property: the markup for `base` and for `changed` must differ. */
const DRAWN: Record<string, Record<string, [Record<string, unknown>, Record<string, unknown>]>> = {
  Label: { text: [{ text: "Name" }, { text: "Full name" }] },
  Separator: {
    orientation: [{ orientation: "horizontal" }, { orientation: "vertical" }],
    decorative: [{ decorative: true }, { decorative: false }],
  },
  Textarea: {
    label: [{ label: "Notes" }, { label: "Anything else" }],
    value: [{ label: "x" }, { label: "x", value: "Typed by the design" }],
    defaultValue: [{ label: "x" }, { label: "x", defaultValue: "A default" }],
    placeholder: [{ label: "x" }, { label: "x", placeholder: "A hint" }],
    rows: [{ label: "x", rows: 3 }, { label: "x", rows: 6 }],
    maxLength: [{ label: "x" }, { label: "x", maxLength: 200 }],
    disabled: [{ label: "x" }, { label: "x", disabled: true }],
    required: [{ label: "x" }, { label: "x", required: true }],
  },
  Checkbox: {
    label: [{ label: "Include weekends" }, { label: "Include holidays" }],
    disabled: [{ label: "x" }, { label: "x", disabled: true }],
    required: [{ label: "x" }, { label: "x", required: true }],
  },
  Switch: {
    checked: [{ label: "x" }, { label: "x", checked: true }],
    defaultChecked: [{ label: "x" }, { label: "x", defaultChecked: true }],
    label: [{ label: "Email me" }, { label: "Text me" }],
    disabled: [{ label: "x" }, { label: "x", disabled: true }],
    required: [{ label: "x" }, { label: "x", required: true }],
    size: [{ label: "x", size: "default" }, { label: "x", size: "sm" }],
  },
  RadioGroup: {
    label: [{ options: OPTIONS }, { options: OPTIONS, label: "How often" }],
    options: [{ options: OPTIONS }, { options: [...OPTIONS, { value: "monthly", label: "Every month" }] }],
    defaultValue: [{ options: OPTIONS }, { options: OPTIONS, defaultValue: "weekly" }],
  },
};

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Every emitted instance of an A1 or A2 name in the contract's examples, at one version. */
function emitted(version: (typeof VERSIONS)[number]): Array<{ example: string; component: Record<string, any> }> {
  const out: Array<{ example: string; component: Record<string, any> }> = [];
  for (const example of contract.examples as any[]) {
    let messages: any[];
    try {
      messages = emitSurface(example.surface, contract, { profile, a2uiVersion: version }).messages as any[];
    } catch {
      continue; // an example the emitter refuses is the emitter's report, not this package's input
    }
    for (const c of messages.flatMap((m) => m.updateComponents?.components ?? [])) if (RENDERS[c.component]) out.push({ example: example.id, component: c });
  }
  return out;
}
const propsOf = ({ id: _id, component: _c, ...props }: Record<string, any>) => props;

/** The shapes Composer's insert list places (apps/composer/experimental/workspace/template-editing.ts), in a card. */
const INSERTED = {
  dspackSurface: "0.1",
  system: "shadcn/ui",
  intent: "structured-input",
  root: {
    component: "card",
    children: [
      { component: "card-content", children: [
        { component: "field", children: [{ component: "field-label", text: "Anything else" }, { component: "textarea", props: { rows: 3 } }] },
        { component: "field", children: [{ component: "field-label", text: "Include weekends" }, { component: "checkbox", props: { defaultChecked: false } }] },
        { component: "field", children: [{ component: "field-label", text: "Email me a summary" }, { component: "switch", props: { defaultChecked: false } }] },
        { component: "separator", props: { decorative: true, orientation: "horizontal" } },
      ] },
    ],
  },
};

describe.each(VERSIONS)("A2UI %s", (version) => {
  it("every catalog property of A1 and A2 is drawn or declared not drawn, with a reason", () => {
    for (const name of Object.keys(RENDERS)) {
      const spec = CATALOGS[version].components[name];
      // 1.0 declares a component's properties directly; 0.9.1 inside allOf, after the common ones (id, accessibility).
      const properties = spec.properties ?? spec.allOf.find((x: any) => x.properties).properties;
      const declared = Object.keys(properties).filter((k) => k !== "component").sort();
      expect([...Object.keys(DRAWN[name]!), ...Object.keys(NOT_DRAWN[name]!)].sort(), name).toEqual(declared);
    }
  });

  it("a drawn property changes the markup", () => {
    for (const [name, props] of Object.entries(DRAWN))
      for (const [prop, [base, changed]] of Object.entries(props)) expect(draw(name, changed), `${name}.${prop}`).not.toBe(draw(name, base));
  });

  it("a property not drawn leaves the markup byte-identical, so no field name reaches the canvas", () => {
    for (const [name, props] of Object.entries(NOT_DRAWN)) {
      const base = Object.values(DRAWN[name]!)[0]?.[0] ?? {};
      for (const prop of Object.keys(props)) expect(draw(name, { ...base, [prop]: NOT_DRAWN_VALUES[prop] }), `${name}.${prop}`).toBe(draw(name, base));
    }
  });

  it("the contract's examples draw with all their text, their fixed state and their presentation", () => {
    const corpus = emitted(version);
    // The examples that carry A1 and A2 today: notification preferences, the expense report, invite teammates, and
    // three with a separator. If one disappears the corpus shrinks silently, so its size is pinned.
    expect(corpus.map((x) => x.component.component).sort()).toEqual(["Checkbox", "RadioGroup", "RadioGroup", "Separator", "Separator", "Separator", "Switch", "Switch", "Switch", "Switch", "Textarea", "Textarea"]);
    for (const { example, component } of corpus) {
      const props = propsOf(component);
      const m = draw(component.component, props);
      const at = `${example} ${component.id}`;
      expect(m, at).not.toBe("");
      for (const text of [props.label, props.placeholder, props.text, ...(props.options ?? []).map((o: any) => o.label)].filter((t) => typeof t === "string")) expect(m, `${at}: ${text}`).toContain(escape(text));
      expect(m, at).not.toMatch(/\sname="/);
      switch (component.component) {
        case "Switch":
          expect(m, at).toContain(`aria-checked="${props.checked ?? props.defaultChecked ?? false}"`);
          expect(m, at).toContain('aria-readonly="true"');
          break;
        case "Checkbox":
          expect(m, at).toContain('aria-checked="false"');
          expect(m, at).toContain('aria-readonly="true"');
          break;
        case "Textarea":
          expect(m, at).toMatch(/<textarea[^>]*\sreadonly=""/i);
          expect(m, at).toContain(`rows="${props.rows}"`);
          break;
        case "RadioGroup":
          expect(m.match(/role="radio"/g), at).toHaveLength(props.options.length);
          expect(m, at).toContain('aria-readonly="true"');
          break;
        case "Separator":
          expect(m, at).toContain(`data-orientation="${props.orientation}"`);
          expect(m, at).toContain(props.decorative === false ? 'role="separator"' : 'role="none"');
          break;
      }
    }
  });

  it("the emitted example data is drawn as given, even where it names no option (a limitation of the example data)", () => {
    // ex.notification-preferences' digest says defaultValue "monday" over options "digest-*", and the expense
    // report's says "payroll" over "reimbursement-*": no option is drawn chosen, which is what the data says. This is
    // upstream example data (C5-RECORD.md, limitations), not corrected here.
    for (const { example, component } of emitted(version).filter((x) => x.component.component === "RadioGroup")) {
      const props = propsOf(component);
      expect(props.options.some((o: any) => o.value === props.defaultValue), example).toBe(false);
      expect(draw("RadioGroup", props), example).not.toContain('aria-checked="true"');
    }
  });

  it("the shapes Composer's insert list places draw natively, labelled by the field's label", () => {
    const messages = emitSurface(INSERTED as any, contract, { profile, a2uiVersion: version }).messages as any[];
    const components = messages.flatMap((m) => m.updateComponents?.components ?? []).filter((c: any) => RENDERS[c.component]);
    expect(components.map((c: any) => c.component).sort()).toEqual(["Checkbox", "Separator", "Switch", "Textarea"]);
    const byName = Object.fromEntries(components.map((c: any) => [c.component, propsOf(c)]));
    expect(byName.Switch.label).toBe("Email me a summary");
    expect(byName.Checkbox.label).toBe("Include weekends");
    expect(byName.Textarea.label).toBe("Anything else");
    expect(draw("Switch", byName.Switch)).toContain('aria-checked="false"');
    expect(draw("Checkbox", byName.Checkbox)).toContain(">Include weekends</label>");
    expect(draw("Textarea", byName.Textarea)).toContain('rows="3"');
  });
});
