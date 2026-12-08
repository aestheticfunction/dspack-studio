/**
 * THE PRODUCTION CATALOG, RENDERED. Every other suite in this package reads a
 * corpus emitted from the ASTRYX contract — where a Table's body rows live in
 * `data`, a Button carries a `label`, and an AlertDialog's confirm label is
 * `actionLabel`. The catalog the hosted composer actually ships is
 * shadcn/ui v3, and it names those things `rows`, `child` and `confirmLabel`.
 * A renderer can therefore satisfy every Astryx-fed suite in this repo and
 * still draw an empty table, a wordless button and a blank confirm — which is
 * exactly what shipped.
 *
 * So this suite renders REAL SHIPPED MATERIAL under the REAL production
 * contract: the shadcn/ui v3 dspack document and profile in packages/contracts
 * (the drift-guarded copies of the composer's reference project), through the
 * real `emitSurface`, through the real registry, and asserts the text a user
 * is supposed to read comes out. Nothing here is a hand-written fixture; if
 * the contract's examples change, this suite renders whatever they now say.
 */
import { readFileSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { emitSurface, loadProfile } from "@aestheticfunction/dspack-emit";
import { shadcnRegistry } from "./registry";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

/** The shipped production contract + profile (byte-copies of the composer's
 *  shadcn-v3 reference project; the contracts build gates them on every run). */
const contract = read("../../contracts/shadcn-v3.dspack.json") as {
  examples: Array<{ id: string; surface?: unknown }>;
};
const profile = loadProfile(read("../../contracts/shadcn-v3.profile.json"));

/** Emit one shipped example (in A2UI 0.9.1 unless asked) and index its A2UI components by id. */
function emitExample(id: string, a2uiVersion: "0.9.1" | "1.0" = "0.9.1"): { byId: Map<string, any>; rootId: string } {
  const example = contract.examples.find((e) => e.id === id);
  if (!example?.surface) throw new Error(`shipped example '${id}' not found in the shadcn/ui v3 contract`);
  const { messages } = emitSurface(example.surface as never, contract as never, { profile, a2uiVersion });
  const byId = new Map<string, any>();
  let rootId = "";
  for (const message of messages as Array<Record<string, any>>) {
    for (const component of message.updateComponents?.components ?? []) {
      byId.set(component.id, component);
      if (!rootId) rootId = component.id;
    }
  }
  if (byId.size === 0) throw new Error(`example '${id}' emitted no components`);
  return { byId, rootId };
}

/**
 * Render an emitted surface through the registry the composer uses, resolving
 * ComponentId references the way A2UI's binder does: `buildChild` renders the
 * referenced component, recursively. Actions arrive as callables.
 */
function renderSurface(byId: Map<string, any>, rootId: string): string {
  const build = (id: string): ReactNode => {
    const component = byId.get(id);
    if (!component) return null;
    const Visual = (shadcnRegistry.custom as Record<string, any>)[component.component];
    if (!Visual) return createElement("div", { key: id }, `[unimplemented:${component.component}]`);
    const props: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(component)) {
      if (key === "id" || key === "component") continue;
      props[key] = key === "action" ? () => {} : value;
    }
    return createElement(Visual, {
      key: id,
      props,
      buildChild: build,
      context: { componentModel: { id }, dataContext: { path: "/" } },
    });
  };
  return renderToStaticMarkup(createElement("div", null, build(rootId)));
}

const renderExample = (id: string, a2uiVersion: "0.9.1" | "1.0" = "0.9.1") => {
  const { byId, rootId } = emitExample(id, a2uiVersion);
  return renderSurface(byId, rootId);
};

const bodyRows = (html: string): string[] => {
  const start = html.indexOf("<tbody>");
  const end = html.indexOf("</tbody>");
  if (start < 0 || end < 0) return [];
  const body = html.slice(start + "<tbody>".length, end);
  return body.split("<tr").slice(1);
};

const text = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/** The shipped examples this suite renders. */
const EXAMPLES = ["ex.support-ticket-queue", "ex.orders-table-loading", "ex.delete-project-confirmation"];

describe("shipped shadcn/ui v3 examples render their real content", () => {
  it("ex.support-ticket-queue: one body row per emitted row, with every cell", () => {
    const html = renderExample("ex.support-ticket-queue");
    // The contract's example carries three tickets across four columns.
    expect(bodyRows(html)).toHaveLength(3);
    const visible = text(html);
    for (const header of ["Ticket", "Subject", "Status", "Priority"]) expect(visible).toContain(header);
    for (const cell of [
      "#4812", "Cannot export billing statement", "Urgent", "P1",
      "#4809", "Two-factor codes arrive late", "Waiting on customer", "P2",
      "#4801", "Dark mode contrast on invoices", "Open", "P3",
    ]) {
      expect(visible).toContain(cell);
    }
  });

  it("ex.orders-table-loading: the loading placeholder keeps its row structure", () => {
    // Every cell flattens to empty text (the Skeletons are a documented
    // casualty of the synthesized table shape), so ROW COUNT is the whole
    // property: a placeholder that renders no rows does not hold the shape of
    // what is coming, which is the only job a loading table has.
    const html = renderExample("ex.orders-table-loading");
    expect(bodyRows(html)).toHaveLength(3);
    for (const header of ["Order", "Customer", "Status", "Total"]) expect(text(html)).toContain(header);
  });

  it("ex.delete-project-confirmation: the buttons say what they do", () => {
    // The composer's flagship destructive-action surface. Its Button carries
    // its text as a `child` ComponentId (shadcn/ui v3's anatomy), and its
    // AlertDialog names the confirm action in `confirmLabel` and the opener in
    // `triggerLabel`. A blank button on a delete confirmation is the worst
    // possible place for dropped content.
    const visible = text(renderExample("ex.delete-project-confirmation"));
    expect(visible).toContain("Cancel");
    expect(visible).toContain("Delete project and all data");
    expect(visible).toContain("Keep project");
    expect(visible).toContain("Delete Northwind Checkout?");
  });

  it("draws the components under test natively, and names the one it does not", () => {
    // A guard on the guards above: if a component quietly lost its native
    // visual, the assertions would be measuring a placeholder. This registry
    // is a first-class PARTIAL cover of the production catalog, so the honest
    // statement is which name falls back, not that none does — in the
    // composer, wireframe fills that gap (apps/composer/app/registries.ts).
    // Spinner has a native render that only an experimental build activates
    // (native-loading.ts); the default, measured here, falls back as before P2b.
    const fallbacks = new Set<string>();
    for (const id of EXAMPLES) {
      for (const component of emitExample(id).byId.values()) {
        if (!(shadcnRegistry.custom as Record<string, unknown>)[component.component]) {
          fallbacks.add(component.component);
        }
      }
    }
    expect([...fallbacks]).toEqual(["Spinner"]);
    for (const name of ["Table", "Button", "AlertDialog", "Card", "Column", "Text", "Alert", "TextField"]) {
      expect(shadcnRegistry.custom[name]).toBeTypeOf("function");
    }
  });
});

/**
 * THE DIALOG AND THE BUTTONS' EMPHASIS (the dialog-rendering correction). The catalog's Dialog carries a trigger, a
 * description, a close control and a footer of actions besides its title and body; DialogRender drew the title and the
 * body alone, so the invitation dialog had no button at all, and nothing a journey could move on with. And the
 * catalog's Button carries the A2UI basic vocabulary (`default`, `primary`, `borderless`), into which the emitter
 * projects shadcn/ui's variants; ButtonRender knew only the neutral catalog's names, so every shadcn/ui button was
 * drawn as the primary one. Both A2UI versions, emitted from the same shipped example.
 */
const buttons = (html: string) => [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ attrs: m[1]!, text: text(m[2]!) }));
const attr = (attrs: string, name: string) => attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
/** A button's own ink: one of the theme's text colours, set on the button itself. Without one it takes the colour of
 *  whatever it is drawn in: "Open full profile", inside the Sheet the default build draws as a wireframe, came out in
 *  the wireframe's pale ink, 1.32:1 on white. */
const OWN_INK = /(^|\s)text-(foreground|primary-foreground|secondary-foreground|destructive-foreground)(\s|$)/;

describe.each(["0.9.1", "1.0"] as const)("the dialog and the buttons' emphasis, A2UI %s", (version) => {
  it("ex.invite-teammates-dialog: the trigger, the description, the close control and the footer's action are drawn", () => {
    const html = renderExample("ex.invite-teammates-dialog", version);
    // Every control the dialog declares, in the order a person meets them: the trigger, then the close control and
    // the footer's action, in the footer.
    expect(buttons(html).map((b) => b.text)).toEqual(["Invite people", "Cancel", "Send invitations"]);
    const [trigger, close, send] = buttons(html);
    // The trigger says what it opens, and that it is open.
    expect(attr(trigger!.attrs, "aria-haspopup")).toBe("dialog");
    expect(attr(trigger!.attrs, "aria-expanded")).toBe("true");
    const dialog = html.match(/<div([^>]*role="dialog"[^>]*)>/)?.[1] ?? "";
    expect(attr(dialog, "id"), "the trigger names the dialog it controls").toBe(attr(trigger!.attrs, "aria-controls"));
    // The description is drawn, and is the dialog's accessible description.
    const describedBy = attr(dialog, "aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(text(html.match(new RegExp(`<p[^>]*id="${describedBy}"[^>]*>([\\s\\S]*?)</p>`))?.[1] ?? "")).toBe(
      "Each person receives an email invitation that expires in seven days.",
    );
    // The close control and the footer's action are inside the dialog, after its body.
    const panel = html.slice(html.indexOf('role="dialog"'));
    expect(panel.indexOf("Email addresses")).toBeLessThan(panel.indexOf(">Cancel<"));
    expect(panel.indexOf(">Cancel<")).toBeLessThan(panel.indexOf("Send invitations"));
    // Emphasis: the close control is not the primary action; the footer's action, which declares no variant, is
    // the catalog's default, primary.
    expect(close!.attrs).not.toContain("bg-primary");
    expect(send!.attrs).toContain("bg-primary");
    // The trigger and the close control set their own ink, as the footer's action does.
    for (const b of [trigger!, close!, send!]) expect(attr(b.attrs, "class"), b.text).toMatch(OWN_INK);
  });

  it("ex.expense-report-form: a `default` button is not drawn as the primary one", () => {
    const html = renderExample("ex.expense-report-form", version);
    const byText = new Map(buttons(html).map((b) => [b.text, b.attrs]));
    // shadcn/ui's outline "Save draft" reaches the catalog as `default`; "Submit for approval" declares no variant,
    // the catalog's default, `primary`.
    expect(byText.get("Save draft")).toBeDefined();
    expect(byText.get("Save draft")).not.toContain("bg-primary");
    expect(byText.get("Save draft")).toContain("border-input");
    expect(byText.get("Submit for approval")).toContain("bg-primary");
  });
});

describe("the catalog's Button vocabulary keeps each emphasis distinct", () => {
  const draw = (variant: string | undefined) => {
    const Visual = (shadcnRegistry.custom as Record<string, any>).Button;
    return renderToStaticMarkup(createElement(Visual, { props: { label: "Go", variant, action: () => {} }, buildChild: () => null, context: { componentModel: { id: "b" } } }));
  };

  it("shadcn/ui v3 (A2UI basic): default, primary and borderless are three different buttons; omitted is primary", () => {
    const [def, primary, borderless] = ["default", "primary", "borderless"].map(draw);
    expect(new Set([def, primary, borderless]).size).toBe(3);
    expect(primary).toContain("bg-primary");
    expect(def).not.toContain("bg-primary");
    expect(borderless).not.toContain("bg-primary");
    expect(borderless).not.toContain("border-input");
    expect(draw(undefined)).toBe(primary);
  });

  it("the neutral catalog's names keep the emphasis they had: primary, secondary, ghost and destructive", () => {
    const [primary, secondary, ghost, destructive] = ["primary", "secondary", "ghost", "destructive"].map(draw);
    expect(new Set([primary, secondary, ghost, destructive]).size).toBe(4);
    expect(primary).toContain("bg-primary");
    expect(secondary).toContain("bg-secondary");
    expect(ghost).toContain("hover:bg-accent");
    expect(destructive).toContain("bg-destructive");
  });

  it("every emphasis sets its own ink, so none takes the colour of what it is drawn in", () => {
    for (const variant of ["primary", "default", "borderless", "secondary", "ghost", "destructive", undefined]) {
      expect(attr(buttons(draw(variant))[0]!.attrs, "class"), String(variant)).toMatch(OWN_INK);
    }
  });
});
