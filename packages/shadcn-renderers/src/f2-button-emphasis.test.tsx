/**
 * F2: BUTTON EMPHASIS, FROM THE SHIPPED CONTRACT TO WHAT IS DRAWN. shadcn/ui's Button has six variants; the catalog
 * carried three, so secondary and destructive were drawn as outline, and a dialog's trigger and confirm carried no
 * emphasis at all. F2 carries the six, the trigger's emphasis from the actual Button inside the trigger, and the
 * confirm's emphasis from the alert dialog's own declared `actionVariant` (decision F2-L, L1).
 *
 * Everything here reads the SHIPPED shadcn/ui 3.2.0 contract and profile (packages/contracts, the drift-guarded copies
 * of the reference project) through the installed emitter and the registry the product draws with. Variations are
 * made on copies of the shipped examples, in memory. Design: docs/repositioning/d1-publication/f2/F2.md (sections 3
 * and 7); the emitter's own tests for the same vocabulary are dspack-emit's src/f2-button-emphasis.test.ts.
 */
import { readFileSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { emitSurface, loadProfile, transform, EmitSurfaceError } from "@aestheticfunction/dspack-emit";
import { shadcnRegistry } from "./registry";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
const contract = read("../../contracts/shadcn-v3.dspack.json") as Record<string, any>;
const profileJson = read("../../contracts/shadcn-v3.profile.json") as Record<string, any>;
const profile = loadProfile(profileJson);

const VERSIONS = ["0.9.1", "1.0"] as const;
type Version = (typeof VERSIONS)[number];
/** The catalog's six, in the order the profile declares them. */
const SIX = ["primary", "secondary", "outline", "destructive", "ghost", "link"];
/** shadcn/ui's six source values. Only `default` is renamed: the catalog calls it `primary`. */
const SOURCE_SIX = ["default", "destructive", "outline", "secondary", "ghost", "link"];

const walk = (n: any, visit: (n: any) => void): void => {
  visit(n);
  for (const c of n.children ?? []) walk(c, visit);
};
const nodeOf = (root: any, component: string): any => {
  let hit: any;
  walk(root, (n) => {
    if (hit === undefined && n.component === component) hit = n;
  });
  return hit;
};
const example = (id: string) => structuredClone(contract.examples.find((e: any) => e.id === id).surface) as any;
const emit = (surface: unknown, a2uiVersion: Version = "0.9.1") => emitSurface(surface as never, contract as never, { profile, a2uiVersion });
const instances = (messages: unknown[]) => (messages as Array<Record<string, any>>).flatMap((m) => m.updateComponents?.components ?? []) as Array<Record<string, any>>;
const the = (messages: unknown[], component: string) => instances(messages).find((c) => c.component === component)!;
const refusal = (run: () => unknown): Error => {
  try {
    run();
  } catch (e) {
    return e as Error;
  }
  throw new Error("expected a refusal; the call succeeded");
};
/** The delete-account example with its alert-dialog handed to `mutate`. */
const deleteAccount = (mutate?: (dialog: any, root: any) => void) => {
  const surface = example("ex.delete-account-confirmation");
  mutate?.(nodeOf(surface.root, "alert-dialog"), surface.root);
  return surface;
};
const setEmphasis = (dialog: any, value: unknown) => {
  dialog.props = { ...(dialog.props ?? {}) };
  if (value === undefined) delete dialog.props.actionVariant;
  else dialog.props.actionVariant = value;
};
const setActionText = (dialog: any, text: string) => walk(dialog, (n) => void (n.component === "alert-dialog-action" && (n.text = text)));
const removeAction = (dialog: any) => walk(dialog, (n) => void (n.children && (n.children = n.children.filter((c: any) => c.component !== "alert-dialog-action"))));

/** A catalog entry's own properties: A2UI 0.9.1 wraps them in allOf beside ComponentCommon; 1.0 states them directly. */
const ownProps = (entry: any) => (entry.allOf ? entry.allOf.at(-1) : entry).properties as Record<string, any>;
const catalog = (v: Version) => transform(contract as never, v, { messages: [] } as never, profile);

/** Draw emitted messages through the registry, the way the canvas's binder does. */
function draw(messages: unknown[]): string {
  const byId = new Map<string, any>();
  let rootId = "";
  for (const c of instances(messages)) {
    byId.set(c.id, c);
    rootId ||= c.id;
  }
  const build = (id: string): ReactNode => {
    const c = byId.get(id);
    if (!c) return null;
    const Visual = (shadcnRegistry.custom as Record<string, any>)[c.component];
    if (!Visual) return createElement("div", { key: id }, `[unimplemented:${c.component}]`);
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) if (k !== "id" && k !== "component") props[k] = k === "action" ? () => {} : v;
    return createElement(Visual, { key: id, props, buildChild: build, context: { componentModel: { id }, dataContext: { path: "/" } } });
  };
  return renderToStaticMarkup(createElement("div", null, build(rootId)));
}
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
const buttons = (html: string) => [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ cls: m[1]!.match(/\sclass="([^"]*)"/)?.[1] ?? "", text: text(m[2]!) }));
const has = (cls: string, name: string) => cls.split(/\s+/).includes(name);
/** shadcn/ui's treatment, from the classes drawn. */
function treatment(cls: string): string {
  if (has(cls, "underline-offset-4")) return "link";
  if (has(cls, "bg-destructive")) return "destructive";
  if (has(cls, "bg-primary")) return "primary";
  if (has(cls, "bg-secondary")) return "secondary";
  if (has(cls, "border-input")) return "outline";
  if (has(cls, "hover:bg-accent")) return "ghost";
  return `?(${cls.slice(0, 40)})`;
}
const drawOne = (component: "Button" | "AlertDialog" | "Dialog", props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement((shadcnRegistry.custom as Record<string, any>)[component], { props, buildChild: () => null, context: { componentModel: { id: "x" } } }));
const button = (variant: string | undefined) => buttons(drawOne("Button", { label: "Go", variant, action: () => {} }))[0]!.cls;

describe("the contract (F2.md 3.1): the alert dialog declares its confirm's emphasis", () => {
  const prop = contract.components["alert-dialog"].props.actionVariant;

  it("alert-dialog declares actionVariant with Button's six source values, default `default`", () => {
    expect(prop, "alert-dialog.props.actionVariant").toBeDefined();
    expect(prop.values.map((v: { value: string }) => v.value)).toEqual(SOURCE_SIX);
    expect(prop.default).toBe("default");
    // The same six, in the same order, as Button's own variant.
    expect(prop.values.map((v: { value: string }) => v.value)).toEqual(contract.components.button.props.variant.values.map((v: { value: string }) => v.value));
  });

  it("says truthfully how shadcn/ui applies it: no such prop upstream, the action is styled with buttonVariants", () => {
    expect(prop["x-drift"]).toContain("buttonVariants({ variant })");
    expect(prop["x-drift"]).toContain("AlertDialogAction");
    expect(prop["x-drift"]).toMatch(/takes no such prop/);
  });

  it("both delete confirmations state a destructive confirm on their alert dialog, and no other example states one", () => {
    const stated = contract.examples.flatMap((e: any) => {
      const found: string[] = [];
      if (e.surface) walk(e.surface.root, (n) => void (n.component === "alert-dialog" && n.props?.actionVariant !== undefined && found.push(`${e.id}: ${n.props.actionVariant}`)));
      return found;
    });
    expect(stated.sort()).toEqual(["ex.delete-account-confirmation: destructive", "ex.delete-project-confirmation: destructive"]);
  });

  it("no sub-component carries a property in any example (the lint refuses one, at 0.7.1 as at 0.5.0)", () => {
    for (const e of contract.examples) {
      if (!e.surface) continue;
      walk(e.surface.root, (n) => {
        if (n.component === "alert-dialog-action") expect(n.props, `${e.id}: alert-dialog-action`).toBeUndefined();
      });
    }
  });

  it("the confirm is not described as destructive: its emphasis is declared, not assumed", () => {
    const action = contract.components["alert-dialog"].composition.subComponents.find((a: any) => a.id === "alert-dialog-action");
    expect(action.description).toBe("The button that confirms the action.");
    const alertPlan = (profileJson.components as Array<Record<string, any>>).find((c) => c.dspackId === "alert-dialog")!;
    expect(alertPlan.structural.confirmLabel.description).not.toMatch(/destructive/);
    expect(alertPlan.structural.action.description).not.toMatch(/destructive/);
  });
});

describe.each(VERSIONS)("the catalog, A2UI %s (F2.md 3.2, test 2)", (v) => {
  const out = catalog(v);
  const components = out.catalog.components as Record<string, any>;

  it("A: Button.variant carries the six, one to one, default primary; `default` and `borderless` are retired", () => {
    const variant = ownProps(components.Button).variant;
    expect(variant.enum).toEqual(SIX);
    expect(variant.default).toBe("primary");
    expect(variant["x-dspack-source"].valueMap).toEqual({ default: "primary", secondary: "secondary", outline: "outline", destructive: "destructive", ghost: "ghost", link: "link" });
  });

  it("B: Dialog and AlertDialog declare triggerVariant, a plain enumerated string", () => {
    for (const name of ["Dialog", "AlertDialog"]) {
      const slot = ownProps(components[name]).triggerVariant;
      expect(slot, `${name}.triggerVariant`).toMatchObject({ type: "string", enum: SIX });
      expect(JSON.stringify(slot)).not.toMatch(/Dynamic|path/);
    }
  });

  it("C: AlertDialog declares confirmVariant, a plain enumerated string, never bindable", () => {
    const slot = ownProps(components.AlertDialog).confirmVariant;
    expect(slot, "AlertDialog.confirmVariant").toMatchObject({ type: "string", enum: SIX });
    expect(JSON.stringify(slot)).not.toMatch(/Dynamic|path/);
    // The source property is not projected under its own name: the catalog's word is confirmVariant.
    expect(ownProps(components.AlertDialog).actionVariant).toBeUndefined();
  });

  it("every catalog gate passes, and the report no longer classes Button.variant lossy", () => {
    expect(out.validation.pass).toBe(true);
    const fidelity = out.mapping.fidelity.find((f: any) => f.source === "button.variant");
    expect(fidelity?.class).not.toBe("lossy");
  });
});

describe.each(VERSIONS)("the shipped examples, A2UI %s", (v) => {
  it("both delete confirmations: destructive trigger, destructive confirm, each explicit", () => {
    for (const id of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
      const dialog = the(emit(example(id), v).messages, "AlertDialog");
      expect(dialog.triggerVariant, `${id} trigger`).toBe("destructive");
      expect(dialog.confirmVariant, `${id} confirm`).toBe("destructive");
      const drawn = buttons(draw(emit(example(id), v).messages));
      expect(treatment(drawn.find((b) => b.text === dialog.triggerLabel)!.cls), `${id} trigger drawn`).toBe("destructive");
      expect(treatment(drawn.find((b) => b.text === dialog.confirmLabel)!.cls), `${id} confirm drawn`).toBe("destructive");
      // The cancel stays outline, as shadcn/ui's AlertDialogCancel is.
      expect(treatment(drawn.find((b) => b.text === dialog.cancelLabel)!.cls), `${id} cancel drawn`).toBe("outline");
    }
  });

  it("test 4: Invite people's trigger, whose Button states no variant, is emitted and drawn primary", () => {
    const { messages } = emit(example("ex.invite-teammates-dialog"), v);
    expect(the(messages, "Dialog").triggerVariant).toBe("primary");
    expect(treatment(buttons(draw(messages)).find((b) => b.text === "Invite people")!.cls)).toBe("primary");
  });

  it("test 4: a dialog without a label-bearing trigger component is emitted without triggerVariant", () => {
    const surface = example("ex.invite-teammates-dialog");
    const trigger = nodeOf(surface.root, "dialog-trigger");
    trigger.children = [];
    trigger.text = "Invite people";
    const dialog = the(emit(surface, v).messages, "Dialog");
    expect("triggerVariant" in dialog).toBe(false);
  });

  it("order detail and the customer sheet: a secondary button is emitted secondary, and an outline one outline", () => {
    const variants = (id: string) => instances(emit(example(id), v).messages).filter((c) => c.component === "Button").map((c) => c.variant);
    expect(variants("ex.order-detail-summary")).toEqual(["outline", "secondary"]);
    expect(variants("ex.customer-context-sheet")).toContain("secondary");
    expect(variants("ex.expense-report-form")).toContain("outline");
    // Nothing is emitted in the retired vocabulary.
    for (const e of contract.examples) {
      if (!e.surface) continue;
      let messages: unknown[];
      try {
        messages = emit(structuredClone(e.surface), v).messages;
      } catch (err) {
        if (err instanceof EmitSurfaceError) continue; // the three declared casualties
        throw err;
      }
      for (const c of instances(messages)) if (c.component === "Button" && c.variant !== undefined) expect(SIX, `${e.id} ${c.id}`).toContain(c.variant);
    }
  });

  it("test 3: labels never decide. `Delete` with no declared emphasis is primary; `Continue` declared destructive is destructive", () => {
    const worded = deleteAccount((d) => {
      setEmphasis(d, undefined);
      setActionText(d, "Delete");
    });
    const wordedOut = emit(worded, v).messages;
    expect(the(wordedOut, "AlertDialog").confirmVariant).toBe("primary");
    expect(treatment(buttons(draw(wordedOut)).find((b) => b.text === "Delete")!.cls)).toBe("primary");

    const declared = deleteAccount((d) => {
      setEmphasis(d, "destructive");
      setActionText(d, "Continue");
    });
    const declaredOut = emit(declared, v).messages;
    expect(the(declaredOut, "AlertDialog").confirmVariant).toBe("destructive");
    expect(treatment(buttons(draw(declaredOut)).find((b) => b.text === "Continue")!.cls)).toBe("destructive");
  });

  it("test 3: shadcn/ui's `default` is the catalog's primary; each of the six lands as itself", () => {
    for (const source of SOURCE_SIX) {
      const out = emit(deleteAccount((d) => setEmphasis(d, source)), v).messages;
      expect(the(out, "AlertDialog").confirmVariant, source).toBe(source === "default" ? "primary" : source);
    }
  });

  it("tests 3 and 5: a value outside the vocabulary is refused at emission, naming the route and the value", () => {
    const error = refusal(() => emit(deleteAccount((d) => setEmphasis(d, "fancy")), v));
    expect(error).toBeInstanceOf(EmitSurfaceError);
    expect(error.message).toContain("self.props.actionVariant");
    expect(error.message).toContain("confirmVariant");
    expect(error.message).toContain('"fancy"');
    // `primary` is the catalog's word, not the source's. The emitter holds a stated value to the destination's
    // vocabulary, so one that is already there passes through as itself; it is the contract's own closed enum, at the
    // lint gate, that refuses it as a source value (apps/composer/app/f2-source-vocabulary.test.ts).
    expect(the(emit(deleteAccount((d) => setEmphasis(d, "primary")), v).messages, "AlertDialog").confirmVariant).toBe("primary");
    // The trigger's Button: a value outside the six is refused the same way.
    const trigger = refusal(() => emit(deleteAccount((d) => void (nodeOf(d, "button").props.variant = "fancy")), v));
    expect(trigger).toBeInstanceOf(EmitSurfaceError);
    expect(trigger.message).toContain('"fancy"');
    expect(trigger.message).toContain("triggerVariant");
  });

  it("test 3: a binding is refused. Emphasis is the design's, not data an agent supplies", () => {
    expect(refusal(() => emit(deleteAccount((d) => setEmphasis(d, { path: "/emphasis" })), v))).toBeInstanceOf(EmitSurfaceError);
  });

  it("test 3: with no confirm action a stated emphasis writes nothing, warns, and synthesizes no confirm", () => {
    const stated = emit(deleteAccount(removeAction), v);
    const unstated = emit(
      deleteAccount((d) => {
        removeAction(d);
        setEmphasis(d, undefined);
      }),
      v,
    );
    expect(stated.messages).toEqual(unstated.messages);
    const dialog = the(stated.messages, "AlertDialog");
    expect("confirmVariant" in dialog).toBe(false);
    expect("confirmLabel" in dialog).toBe(false);
    const said = stated.warnings.filter((w) => w.code === "surface-prop-dropped" && w.message.includes("actionVariant"));
    expect(said).toHaveLength(1);
    expect(said[0]!.message).toContain("alert-dialog-action");
  });

  it("test 3: sibling dialogs each carry their own emphasis; a nested dialog never lends its own to the one around it", () => {
    const surface = example("ex.delete-account-confirmation");
    const dialog = nodeOf(surface.root, "alert-dialog");
    const second = structuredClone(dialog);
    setEmphasis(second, undefined);
    setActionText(second, "Second confirm");
    const third = structuredClone(dialog);
    setEmphasis(third, "outline");
    setActionText(third, "Third confirm");
    surface.root.children.push(second, third);
    const byLabel = Object.fromEntries(instances(emit(surface, v).messages).filter((c) => c.component === "AlertDialog").map((c) => [c.confirmLabel, c.confirmVariant]));
    expect(byLabel).toEqual({ "Delete account": "destructive", "Second confirm": "primary", "Third confirm": "outline" });

    const nest = (outer: string | undefined, inner: string) =>
      deleteAccount((d) => {
        const nested = structuredClone(d);
        nested.props = { actionVariant: inner };
        setActionText(nested, "Nested confirm");
        setEmphasis(d, outer);
        nodeOf(d, "alert-dialog-content").children.push(nested);
      });
    const emitted = (s: unknown) => instances(emit(s, v).messages).filter((c) => c.component === "AlertDialog");
    expect(emitted(nest(undefined, "destructive"))[0]!.confirmVariant).toBe("primary");
    expect(emitted(nest("secondary", "destructive"))[0]!.confirmVariant).toBe("secondary");
  });

  it("test 10: the confirm's action is unchanged. Emphasis is a property of the component, never of the action", () => {
    // Recorded from main at 07b6cdf, before F2, the same at both versions: each delete confirmation's whole instance.
    const before: Record<string, Record<string, unknown>> = {
      "ex.delete-account-confirmation": {
        id: "alertdialog",
        component: "AlertDialog",
        triggerLabel: "Delete account",
        title: "Delete your account?",
        description: "This will permanently delete your account and all associated data. This action cannot be undone.",
        cancelLabel: "Cancel",
        confirmLabel: "Delete account",
        action: { event: { name: "delete_account", context: {} } },
      },
      "ex.delete-project-confirmation": {
        id: "alertdialog",
        component: "AlertDialog",
        triggerLabel: "Delete project",
        title: "Delete Northwind Checkout?",
        description: "The project, its three environments, and every deploy log are deleted immediately. Anyone with a link to a preview deploy will get a 404.",
        cancelLabel: "Keep project",
        confirmLabel: "Delete project and all data",
        action: { event: { name: "delete_project_and_all_data", context: {} } },
      },
    };
    for (const [id, was] of Object.entries(before)) {
      const { triggerVariant: _t, confirmVariant: _c, ...rest } = the(emit(example(id), v).messages, "AlertDialog");
      // The action, and every other property but the two emphases, is what the dialog carried before.
      expect(rest.action, id).toEqual(was.action);
      expect(rest, id).toEqual(was);
    }
  });
});

describe("the renderers (F2.md 3.4)", () => {
  it("Button draws the six, each shadcn/ui's own treatment, all different", () => {
    for (const variant of SIX) expect(treatment(button(variant)), variant).toBe(variant);
    expect(new Set(SIX.map(button)).size).toBe(6);
    // An omitted variant is the catalog's default, primary.
    expect(button(undefined)).toBe(button("primary"));
  });

  it("a disabled button is disabled on the element, whatever its emphasis, and keeps its treatment; one not disabled is not", () => {
    for (const variant of SIX) {
      const html = drawOne("Button", { label: "Go", variant, isDisabled: true, action: () => {} });
      expect(html, variant).toMatch(/<button[^>]*\sdisabled=""/);
      const cls = buttons(html)[0]!.cls;
      expect(cls, variant).toBe(button(variant));
      // What the stylesheet does with it: half opacity and no pointer (measured in the browser, composer-f2-buttons.spec.ts).
      expect(has(cls, "disabled:opacity-50") && has(cls, "disabled:pointer-events-none"), variant).toBe(true);
      expect(drawOne("Button", { label: "Go", variant, action: () => {} }), variant).not.toMatch(/\sdisabled=""/);
    }
  });

  it("link is its own treatment, not ghost's: primary-coloured text, underlined on hover, the same height and padding as the others", () => {
    const link = button("link");
    expect(has(link, "text-primary")).toBe(true);
    expect(has(link, "hover:underline")).toBe(true);
    expect(has(link, "underline-offset-4")).toBe(true);
    expect(has(link, "hover:bg-accent")).toBe(false);
    // The full target: the default size's height and padding, as every other variant has.
    for (const size of ["h-9", "px-4", "py-2"]) expect(has(link, size), size).toBe(true);
    // And it is still a button that dispatches its action, not a navigation link.
    const html = drawOne("Button", { label: "Open", variant: "link", action: () => {} });
    expect(html).toMatch(/<button type="button"/);
    expect(html).not.toMatch(/<a\s/);
  });

  it("test 6: a surface emitted under the old catalog still draws. `default` outlined, `borderless` ghost", () => {
    expect(treatment(button("default"))).toBe("outline");
    expect(treatment(button("borderless"))).toBe("ghost");
  });

  it("test 6: a trigger without triggerVariant (the old catalog) is outlined, as before", () => {
    const alert = buttons(drawOne("AlertDialog", { triggerLabel: "Delete project", title: "T", description: "D", confirmLabel: "Delete", cancelLabel: "Cancel", action: () => {} }));
    expect(treatment(alert.find((b) => b.text === "Delete project")!.cls)).toBe("outline");
    const dialog = buttons(drawOne("Dialog", { triggerLabel: "Invite people", title: "T" }));
    expect(treatment(dialog.find((b) => b.text === "Invite people")!.cls)).toBe("outline");
  });

  it("the triggers draw each of the six", () => {
    for (const variant of SIX) {
      const alert = buttons(drawOne("AlertDialog", { triggerLabel: "Open", triggerVariant: variant, title: "T", description: "D", confirmLabel: "Confirm", action: () => {} }));
      expect(treatment(alert.find((b) => b.text === "Open")!.cls), `AlertDialog ${variant}`).toBe(variant);
      const dialog = buttons(drawOne("Dialog", { triggerLabel: "Open", triggerVariant: variant, title: "T" }));
      expect(treatment(dialog.find((b) => b.text === "Open")!.cls), `Dialog ${variant}`).toBe(variant);
    }
  });

  it("the confirm draws confirmVariant, then the neutral catalog's actionVariant, then primary", () => {
    const confirm = (props: Record<string, unknown>) => treatment(buttons(drawOne("AlertDialog", { title: "T", description: "D", confirmLabel: "Confirm", action: () => {}, ...props })).find((b) => b.text === "Confirm")!.cls);
    for (const variant of SIX) expect(confirm({ confirmVariant: variant }), variant).toBe(variant);
    expect(confirm({ confirmVariant: "secondary", actionVariant: "destructive" })).toBe("secondary");
    expect(confirm({ actionVariant: "destructive" })).toBe("destructive");
    expect(confirm({})).toBe("primary");
  });

  it("no treatment is inferred from a label: `Delete everything` with no emphasis is primary, on the confirm and on a Button", () => {
    const html = drawOne("AlertDialog", { triggerLabel: "Delete account", title: "Delete?", description: "D", confirmLabel: "Delete everything", cancelLabel: "Cancel", action: () => {} });
    expect(treatment(buttons(html).find((b) => b.text === "Delete everything")!.cls)).toBe("primary");
    expect(treatment(buttons(drawOne("Button", { label: "Delete", action: () => {} }))[0]!.cls)).toBe("primary");
  });

  it("test 8: every button shows a 2px focus ring in the foreground colour, offset 2px over the canvas, never the 1px ring", () => {
    const all = [
      ...[...SIX, "default", "borderless", undefined].map((variant) => ({ what: `Button ${variant}`, cls: button(variant) })),
      ...SIX.flatMap((variant) => [
        ...buttons(drawOne("AlertDialog", { triggerLabel: "Open", triggerVariant: variant, title: "T", description: "D", confirmLabel: "Confirm", confirmVariant: variant, cancelLabel: "Cancel", action: () => {} })).map((b) => ({ what: `AlertDialog ${variant} ${b.text}`, cls: b.cls })),
        ...buttons(drawOne("Dialog", { triggerLabel: "Open", triggerVariant: variant, title: "T", closeLabel: "Close" })).map((b) => ({ what: `Dialog ${variant} ${b.text}`, cls: b.cls })),
      ]),
      // The old catalog's dialogs, with no emphasis stated.
      ...buttons(drawOne("AlertDialog", { triggerLabel: "Open", title: "T", description: "D", confirmLabel: "Confirm", cancelLabel: "Cancel", action: () => {} })).map((b) => ({ what: `AlertDialog (old) ${b.text}`, cls: b.cls })),
      ...buttons(drawOne("Dialog", { triggerLabel: "Open", title: "T", closeLabel: "Close" })).map((b) => ({ what: `Dialog (old) ${b.text}`, cls: b.cls })),
    ];
    expect(all.length).toBeGreaterThan(40);
    for (const { what, cls } of all) {
      for (const name of ["focus-visible:outline-none", "focus-visible:ring-2", "focus-visible:ring-foreground", "focus-visible:ring-offset-2", "focus-visible:ring-offset-background"]) expect(has(cls, name), `${what}: ${name}`).toBe(true);
      expect(has(cls, "focus-visible:ring-1"), `${what}: the 1px ring`).toBe(false);
      // `--ring` is 2.62:1 on the light canvas; the foreground colour is 19.9:1 light and 17 to 19:1 dark.
      expect(has(cls, "focus-visible:ring-ring"), `${what}: the pale ring colour`).toBe(false);
    }
  });

  it("test 8: destructive softens its fill in the dark theme, so its white label keeps its contrast, on every destructive button", () => {
    const destructive = [
      button("destructive"),
      buttons(drawOne("AlertDialog", { triggerLabel: "Open", triggerVariant: "destructive", title: "T", description: "D", confirmLabel: "Confirm", confirmVariant: "destructive", action: () => {} })).find((b) => b.text === "Open")!.cls,
      buttons(drawOne("AlertDialog", { triggerLabel: "Open", triggerVariant: "destructive", title: "T", description: "D", confirmLabel: "Confirm", confirmVariant: "destructive", action: () => {} })).find((b) => b.text === "Confirm")!.cls,
      buttons(drawOne("Dialog", { triggerLabel: "Open", triggerVariant: "destructive", title: "T" })).find((b) => b.text === "Open")!.cls,
    ];
    // `bg-destructive-soft` is the dark theme's 60%, opaque (styles.css): the same red on a card and in a dialog.
    for (const cls of destructive) {
      expect(has(cls, "in-data-[mode=dark]:bg-destructive-soft"), cls).toBe(true);
      // No alpha fill is left: one would paint a different red on each surface, and a paler one under the pointer.
      expect(cls.split(/\s+/).filter((name) => /(^|:)bg-destructive\/\d+$/.test(name)), cls).toEqual([]);
    }
  });

  it("every emphasis sets its own ink, so none takes the colour of what it is drawn in", () => {
    const OWN_INK = /(^|\s)text-(foreground|primary|primary-foreground|secondary-foreground|destructive-foreground)(\s|$)/;
    for (const variant of SIX) {
      expect(button(variant), `Button ${variant}`).toMatch(OWN_INK);
      for (const b of buttons(drawOne("AlertDialog", { triggerLabel: "Open", triggerVariant: variant, title: "T", description: "D", confirmLabel: "Confirm", confirmVariant: variant, cancelLabel: "Cancel", action: () => {} }))) expect(b.cls, `AlertDialog ${variant} ${b.text}`).toMatch(OWN_INK);
    }
  });
});

/**
 * SURFACES EMITTED UNDER THE OLD CATALOG (F2.md 3.5, tests 6 and 7). Composer stores source surfaces and emits them
 * again each time, so no device record holds old-catalog messages; an older local agent, or a transcript, can. What
 * such messages were is exact: the same instances with outline, secondary and destructive collapsed to `default`,
 * ghost and link to `borderless`, and no emphasis on a dialog. They are still drawn (above); checked against the new
 * catalog they fail closed, on the retired value by name, and are never silently reinterpreted.
 */
describe.each(VERSIONS)("surfaces emitted under the old catalog, A2UI %s", (v) => {
  const OLD: Record<string, string> = { outline: "default", secondary: "default", destructive: "default", ghost: "borderless", link: "borderless" };
  const asOldCatalog = (messages: unknown[]) => {
    const copy = structuredClone(messages) as Array<Record<string, any>>;
    for (const c of instances(copy)) {
      if (c.component === "Button" && typeof c.variant === "string" && OLD[c.variant]) c.variant = OLD[c.variant];
      delete c.triggerVariant;
      delete c.confirmVariant;
    }
    return copy;
  };
  const instanceGate = (messages: unknown[]) => {
    const out = transform(contract as never, v, { messages } as never, profile);
    const gate = out.validation.gates.find((g: any) => !g.name.startsWith("schema-compile") && g.name !== "catalog-shape")!;
    return { pass: gate.pass, said: JSON.stringify(gate) };
  };

  it("the new catalog's own messages pass its instance gate", () => {
    for (const id of ["ex.order-detail-summary", "ex.delete-project-confirmation", "ex.invite-teammates-dialog"]) expect(instanceGate(emit(example(id), v).messages).pass, id).toBe(true);
  });

  it("a retired Button value fails the new catalog's instance gate, and the gate names the value", () => {
    const old = asOldCatalog(emit(example("ex.order-detail-summary"), v).messages);
    expect(instances(old).filter((c) => c.component === "Button").map((c) => c.variant)).toEqual(["default", "default"]);
    const gate = instanceGate(old);
    expect(gate.pass).toBe(false);
    expect(gate.said).toContain("variant");
    expect(gate.said).toMatch(/primary.*secondary.*outline.*destructive.*ghost.*link/);
  });

  it("a dialog with no stated emphasis is still a valid instance: the new slots are never required", () => {
    for (const id of ["ex.delete-account-confirmation", "ex.invite-teammates-dialog"]) {
      const old = asOldCatalog(emit(example(id), v).messages);
      const dialog = instances(old).find((c) => c.component === "AlertDialog" || c.component === "Dialog")!;
      expect("triggerVariant" in dialog || "confirmVariant" in dialog).toBe(false);
      expect(instanceGate(old).pass, id).toBe(true);
    }
  });

  it("and it is still drawn: the old values keep the treatment they had, the dialogs their outlined trigger and primary confirm", () => {
    const order = buttons(draw(asOldCatalog(emit(example("ex.order-detail-summary"), v).messages)));
    expect(order.map((b) => treatment(b.cls))).toEqual(["outline", "outline"]);
    const del = buttons(draw(asOldCatalog(emit(example("ex.delete-project-confirmation"), v).messages)));
    expect(Object.fromEntries(del.map((b) => [b.text, treatment(b.cls)]))).toMatchObject({ "Delete project": "outline", "Delete project and all data": "primary", "Keep project": "outline" });
  });
});
