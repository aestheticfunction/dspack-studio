/**
 * The V5 review, condition V3: a wireframe in the workspace shows no component ids (honest-wireframe.tsx). shadcn/ui's
 * Tabs is the one catalog entry whose values reference children; its sketch in the workspace shows each section's
 * title, and neither prints nor draws a panel (only A2UI 1.0 could draw it), nor prints a section's key. An inert action keeps its
 * disabled chip without the event's name. The application's own wireframe, which the default build draws with, is
 * unchanged.
 */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { wireframeRegistryFor } from "@dspack-studio/wireframe-renderers";
import { registryFor as applicationRegistryFor } from "../../app/registries";
import { actionsOf, reshapeProps, slotsOf, withHonestWireframes } from "./honest-wireframe";
import { registryFor } from "./registries";

const catalog = (v: "v0_9_1" | "v1_0") => JSON.parse(readFileSync(new URL(`../../../../packages/contracts/out/catalog.shadcn-v3.${v}.json`, import.meta.url), "utf8"));

/** The settings screen's Tabs, as the shadcn/ui contract's example emits it. */
const tabs = {
  sections: [
    { title: "Overview", value: "overview", child: "card_5" },
    { title: "Activity", value: "activity", child: "activity_col" },
  ],
  defaultValue: "overview",
};

/** The sketch's markup, and every child it asked the renderer to draw. */
const built: string[] = [];
const draw = (Component: unknown) => {
  built.length = 0;
  return renderToStaticMarkup(
    createElement(Component as never, {
      props: tabs,
      buildChild: (id: string) => {
        built.push(id);
        return createElement("em", { key: id, "data-panel": "" }, "a panel");
      },
    }),
  );
};

describe.each(["v0_9_1", "v1_0"] as const)("an honest wireframe, shadcn/ui catalog %s", (v) => {
  const cat = catalog(v);

  it("reads which values reference a child from the catalog alone", () => {
    expect(slotsOf(cat.components.Tabs)).toEqual([{ prop: "sections", child: "child", label: "title", keys: ["value"] }]);
    // Nothing else in the catalog references a child from inside a value.
    const others = Object.keys(cat.components).filter((n) => n !== "Tabs" && slotsOf(cat.components[n]).length > 0);
    expect(others).toEqual([]);
  });

  it("keeps each section's title, and drops the panel it references and the key that only names a section", () => {
    const slots = slotsOf(cat.components.Tabs);
    expect(reshapeProps(tabs, slots)).toEqual({ sections: [{ title: "Overview" }, { title: "Activity" }] });
    // A value that names no section is content, and stays.
    expect(reshapeProps({ ...tabs, defaultValue: "billing" }, slots).defaultValue).toBe("billing");
  });

  it("draws Tabs in the workspace with its titles, and no panel, id or key, at either version", () => {
    const html = draw(registryFor("shadcn", cat).custom.Tabs);
    expect(html).toContain("Overview");
    expect(html).toContain("Activity");
    // No panel is asked for, so none is drawn, and no empty box stands for one.
    expect(built).toEqual([]);
    expect(html).not.toContain("data-panel");
    expect(html).not.toContain('data-wire="block"');
    for (const raw of ["card_5", "activity_col", "overview", "activity\"", "__panels"]) expect(html, raw).not.toContain(raw);
  });

  it("leaves the application's wireframe, and so the default build, as it was", () => {
    const html = draw(applicationRegistryFor("shadcn", cat).custom.Tabs);
    expect(html).toContain("card_5");
    expect(registryFor("shadcn", cat).custom.Tabs).not.toBe(applicationRegistryFor("shadcn", cat).custom.Tabs);
  });

  it("draws a wireframed control's action as a disabled chip without the event's name, beside the control's own words", () => {
    expect(actionsOf(cat.components.Button)).toEqual(["action"]);
    // shadcn/ui's Button draws its words as a child Text.
    const button = { child: "send_label", action: { event: { name: "send_invitations", context: {} } } };
    const render = (Component: unknown) => renderToStaticMarkup(createElement(Component as never, { props: button, buildChild: (id: string) => createElement("span", { key: id }, "Send invitations") }));
    // A project with no native registry draws everything as a wireframe.
    const html = render(registryFor(undefined, cat).custom.Button);
    expect(html).toContain("Send invitations");
    expect(html).toMatch(/<button[^>]*disabled[^>]*data-wire="action"/);
    expect(html).not.toContain("send_invitations");
    // The application's wireframe, the default build's, still prints it.
    expect(render(applicationRegistryFor(undefined, cat).custom.Button)).toContain("send_invitations");
  });

  it("returns a registry unchanged when nothing it draws as a wireframe holds a child reference or an action", () => {
    const base = wireframeRegistryFor(cat);
    const plain = Object.keys(cat.components).filter((n) => slotsOf(cat.components[n]).length === 0 && actionsOf(cat.components[n]).length === 0);
    expect(plain.length).toBeGreaterThan(1);
    expect(withHonestWireframes(base, cat, () => plain)).toBe(base);
  });
});
