/**
 * C5a's renders, as static markup: what each writes for assistive technology and for the stylesheet, and that a
 * shown control is announced read-only, keeps its fixed state, stays focusable and enabled, and is never inert or
 * hidden (C5.md, rule 3). What a press, a key or a script does is checked in the browser (e2e/composer-c5.spec.ts):
 * this repository's unit tests run without a DOM.
 */
import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheckboxRender, LabelRender, presentedSelect, RadioGroupRender, SeparatorRender, SwitchRender, TextareaRender } from "./index";

const html = (Render: FC<any>, props: Record<string, unknown>) => renderToStaticMarkup(createElement(Render, { props }));
/** The value of one attribute on the first element matching a tag and attribute. */
const attr = (markup: string, selector: RegExp, name: string) => {
  const tag = markup.match(selector)?.[0];
  return tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
};

/** What every shown control must be, whatever it is. */
function expectShown(markup: string, role: string) {
  const tag = markup.match(new RegExp(`<[a-z]+[^>]*role="${role}"[^>]*>`))?.[0] ?? markup.match(/<textarea[^>]*>/)?.[0];
  expect(tag, `a ${role}`).toBeDefined();
  // A native text field is read-only natively (assistive technology reads it so); a button-based control says so.
  if (tag!.startsWith("<textarea")) expect(tag).toMatch(/\sreadonly=""/i);
  else expect(tag).toContain('aria-readonly="true"');
  expect(tag).toContain('data-presentation="shown"');
  // Not disabled-looking, not removed from the tab order, not hidden from assistive technology.
  expect(tag).not.toMatch(/\sdisabled(=|\s|>)/);
  expect(tag).not.toContain('tabindex="-1"');
  expect(markup).not.toMatch(/\sinert(=|\s|>)/);
  expect(markup).not.toContain("aria-hidden");
  // Nothing in it could be submitted by a form: no field name.
  expect(markup).not.toMatch(/\sname="/);
}

describe("Switch", () => {
  it("is shadcn/ui's switch: a button with the switch role, labelled, read-only, in the state the design gives it", () => {
    const m = html(SwitchRender, { label: "Email me a summary", defaultChecked: true });
    expectShown(m, "switch");
    expect(attr(m, /<button[^>]*>/, "aria-checked")).toBe("true");
    expect(attr(m, /<button[^>]*>/, "data-state")).toBe("checked");
    expect(m).toContain("bg-primary");
    expect(m).toContain("translate-x-4");
    expect(attr(m, /<label[^>]*>/, "for")).toBe(attr(m, /<button[^>]*>/, "id"));
    expect(m).toContain(">Email me a summary</label>");
  });

  it("off when the design says nothing; `checked` wins over `defaultChecked`; the small size is drawn small", () => {
    expect(attr(html(SwitchRender, { label: "x" }), /<button[^>]*>/, "aria-checked")).toBe("false");
    expect(attr(html(SwitchRender, { label: "x", checked: false, defaultChecked: true }), /<button[^>]*>/, "aria-checked")).toBe("false");
    const small = html(SwitchRender, { label: "x", size: "sm" });
    expect(small).toContain('data-size="sm"');
    expect(small).toContain("sf:h-4 sf:w-7");
    expect(small).not.toContain("sf:h-5 sf:w-9");
  });

  it("a switch the design marks disabled is drawn disabled: that is its design, not its presentation", () => {
    expect(html(SwitchRender, { label: "x", disabled: true })).toMatch(/<button[^>]*\sdisabled=""/);
  });
});

describe("Checkbox", () => {
  it("is shadcn/ui's checkbox, unticked (the catalog carries no ticked state), labelled and read-only", () => {
    const m = html(CheckboxRender, { label: "Include weekends" });
    expectShown(m, "checkbox");
    expect(attr(m, /<button[^>]*>/, "aria-checked")).toBe("false");
    expect(attr(m, /<label[^>]*>/, "for")).toBe(attr(m, /<button[^>]*>/, "id"));
    expect(html(CheckboxRender, { label: "x", required: true })).toContain('aria-required="true"');
  });
});

describe("Textarea", () => {
  it("is shadcn/ui's textarea: a real, read-only text field, labelled, with its placeholder and rows", () => {
    const m = html(TextareaRender, { label: "Anything else", placeholder: "A note for the team", rows: 4 });
    expectShown(m, "textbox");
    const tag = m.match(/<textarea[^>]*>/)![0];
    expect(tag).toMatch(/\sreadonly=""/i);
    expect(tag).toContain('placeholder="A note for the team"');
    expect(tag).toContain('rows="4"');
    expect(attr(m, /<label[^>]*>/, "for")).toBe(attr(m, /<textarea[^>]*>/, "id"));
  });

  it("shows the text the design gives it (`value`, else `defaultValue`), and none otherwise", () => {
    expect(html(TextareaRender, { label: "x", defaultValue: "Draft" })).toContain(">Draft</textarea>");
    expect(html(TextareaRender, { label: "x", value: "Set", defaultValue: "Draft" })).toContain(">Set</textarea>");
    expect(html(TextareaRender, { label: "x" })).toContain("></textarea>");
  });
});

describe("RadioGroup", () => {
  const options = [
    { value: "daily", label: "Every day" },
    { value: "weekly", label: "Every week" },
  ];

  it("is shadcn/ui's radio group: a labelled, read-only group of radios, the design's option drawn chosen", () => {
    const m = html(RadioGroupRender, { label: "How often", options, defaultValue: "weekly" });
    const group = m.match(/<div[^>]*role="radiogroup"[^>]*>/)![0];
    expect(group).toContain('aria-readonly="true"');
    expect(group).toContain('data-presentation="shown"');
    const labelId = attr(m, /<span[^>]*>/, "id");
    expect(attr(group, /<div[^>]*>/, "aria-labelledby")).toBe(labelId);
    const radios = m.match(/<button[^>]*role="radio"[^>]*>/g)!;
    expect(radios).toHaveLength(2);
    expect(radios.map((r) => r.match(/aria-checked="(\w+)"/)![1])).toEqual(["false", "true"]);
    // One option in the tab order, as a radio group has: the chosen one.
    expect(radios.map((r) => r.match(/tabindex="(-?\d)"/)![1])).toEqual(["-1", "0"]);
    expect(m).toContain(">Every day</label>");
    expect(m).not.toMatch(/\sname="/);
    expect(m).not.toContain("aria-hidden");
  });

  it("when the design's value matches no option, none is drawn chosen, and the first takes focus", () => {
    const m = html(RadioGroupRender, { options, defaultValue: "monday" });
    const radios = m.match(/<button[^>]*role="radio"[^>]*>/g)!;
    expect(radios.every((r) => r.includes('aria-checked="false"'))).toBe(true);
    expect(radios.map((r) => r.match(/tabindex="(-?\d)"/)![1])).toEqual(["0", "-1"]);
    expect(m).not.toContain("aria-labelledby");
  });
});

describe("Separator and Label", () => {
  it("a decorative separator is presentation only; a semantic one is a separator, vertical when it says so", () => {
    const decorative = html(SeparatorRender, { decorative: true, orientation: "horizontal" });
    expect(decorative).toContain('role="none"');
    expect(decorative).toContain('data-orientation="horizontal"');
    expect(decorative).toContain("sf:h-px sf:w-full");
    expect(html(SeparatorRender, {})).toContain('role="none"');
    const vertical = html(SeparatorRender, { decorative: false, orientation: "vertical" });
    expect(vertical).toContain('role="separator"');
    expect(vertical).toContain('aria-orientation="vertical"');
    expect(vertical).toContain("sf:h-full sf:w-px");
  });

  it("a label is shadcn/ui's label text", () => {
    expect(html(LabelRender, { text: "Display name" })).toBe('<label data-slot="label" class="sf:flex sf:select-none sf:items-center sf:gap-2 sf:text-sm sf:font-medium sf:leading-none">Display name</label>');
  });
});

describe("class names", () => {
  it("every class this package writes is prefixed sf:, so its stylesheet can never restyle another render on the canvas", () => {
    const all = [
      html(SwitchRender, { label: "x", defaultChecked: true, size: "sm" }),
      html(SwitchRender, { label: "x" }),
      html(CheckboxRender, { label: "x" }),
      html(TextareaRender, { label: "x" }),
      html(RadioGroupRender, { label: "x", options: [{ value: "a", label: "A" }], defaultValue: "a" }),
      html(SeparatorRender, {}),
      html(SeparatorRender, { orientation: "vertical" }),
      html(LabelRender, { text: "x" }),
    ].join("");
    const tokens = [...all.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/)).filter(Boolean);
    expect(tokens.length).toBeGreaterThan(40);
    expect(tokens.filter((t) => !t.startsWith("sf:"))).toEqual([]);
  });
});

describe("the presented Select", () => {
  const Base: FC<any> = ({ props }) => createElement("select", { "data-base": "select", defaultValue: props?.defaultValue }, createElement("option", { value: "daily" }, "Daily"));

  it("bound to the data model (the binder gave it a setter), it is the registry's own Select, unchanged", () => {
    const props = { label: "How often", setValue: () => {} };
    expect(renderToStaticMarkup(createElement(presentedSelect(Base), { props }))).toBe(renderToStaticMarkup(createElement(Base, { props })));
  });

  it("unbound, it is the same Select, inside a layout-neutral guard that marks it shown", () => {
    const props = { label: "How often" };
    const m = renderToStaticMarkup(createElement(presentedSelect(Base), { props }));
    expect(m).toBe(`<span style="display:contents" data-presentation="shown" data-shown-component="Select">${renderToStaticMarkup(createElement(Base, { props }))}</span>`);
  });
});
