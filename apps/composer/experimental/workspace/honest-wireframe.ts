/**
 * The V5 review, condition V3: a wireframe in the workspace shows no component ids, and no action names.
 *
 * The wireframe fallback (packages/wireframe-renderers) draws a component's declared child references as nested slots,
 * but a child referenced from inside a value, as each of shadcn/ui's Tabs sections holds its panel, is a value to it,
 * and its sketch prints the reference ("card", "activity_col", "card_5") with the section's key ("overview"). The
 * workspace draws such a component from a catalog in which that value is reshaped: each record keeps only its label,
 * and a value that only names one of those records (the tab shown first) is not printed. The panels are not drawn:
 * only A2UI 1.0's loader resolves a reference inside a value, so the renderer could draw them at 1.0 and never at
 * 0.9.1, and the sketch would differ by version, at 0.9.1 by an empty box. The ids stay in the screen's messages and
 * under Technical details, where the Inspector lists them.
 *
 * The fallback also labels each inert action with the event it sends ("send_invitations"). In Build an action's name is
 * shown only under Technical details (V5.0 section 7), so here the chip keeps its place, disabled, without the name: the
 * control's own words are drawn beside it.
 *
 * V6a (refinement R2, the final V5 review's item 2): a wireframe prints only what a person would see. A field's name
 * ("invitees"), a key that names an option ("member"), a style token ("caption") and a count (a text area's three rows)
 * are values to the component, not its text, so they are not printed (hiddenValuesOf). Visible text stays: a label, a
 * placeholder, a title, bindable text, and the text a person types into a field.
 *
 * Experimental only, and only for the names the workspace draws as a wireframe: the shared package, and so the
 * default build, are unchanged.
 */
import { createElement, type FC } from "react";
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { wireframeRegistryFor } from "@dspack-studio/wireframe-renderers";

type Schema = Record<string, unknown>;

/** One value prop whose records reference a child: which field labels a record, and which fields only key it. */
interface Slots {
  prop: string;
  child: string;
  label: string | null;
  keys: string[];
}

const isRef = (schema: unknown, tail: string) => typeof (schema as { $ref?: unknown })?.$ref === "string" && ((schema as { $ref: string }).$ref.split("/").at(-1) === tail);

function layersOf(component: Schema): Array<Record<string, Schema>> {
  const out: Array<Record<string, Schema>> = [];
  for (const layer of ((component.allOf as Schema[] | undefined) ?? [component]) as Schema[]) {
    const props = layer.properties as Record<string, Schema> | undefined;
    if (props) out.push(props);
  }
  return out;
}

/** The props of one component that hold an action, read from the catalog alone. */
export function actionsOf(component: Schema | undefined): string[] {
  if (!component) return [];
  const out: string[] = [];
  for (const props of layersOf(component)) for (const [prop, schema] of Object.entries(props)) if (isRef(schema, "Action") && !out.includes(prop)) out.push(prop);
  return out;
}

/** The value props of one component whose list items reference a child, read from the catalog alone. */
export function slotsOf(component: Schema | undefined): Slots[] {
  if (!component) return [];
  const out: Slots[] = [];
  for (const props of layersOf(component)) {
    for (const [prop, schema] of Object.entries(props)) {
      const item = (schema?.type === "array" ? schema.items : undefined) as Schema | undefined;
      const fields = item?.properties as Record<string, Schema> | undefined;
      if (!fields) continue;
      const child = Object.keys(fields).find((f) => isRef(fields[f], "ComponentId"));
      if (!child) continue;
      const text = Object.keys(fields).filter((f) => f !== child && (fields[f]?.type === "string" || isRef(fields[f], "DynamicString")));
      out.push({ prop, child, label: text[0] ?? null, keys: text.slice(1) });
    }
  }
  return out;
}

/** Props whose value is never the text a person sees, whatever the design system: names, ids and styling hooks. */
const NEVER_SHOWN = new Set(["name", "htmlFor", "className", "aria-label", "containerAriaLabel"]);
/** Props that hold a key, unless the component is a field a person types into, where the value is what they see. */
const KEY_VALUES = new Set(["value", "defaultValue"]);

/**
 * The value props of one component a wireframe does not print, read from the catalog alone: style tokens (an enum),
 * counts (a number), names and keys. Bindable text (A2UI's DynamicString), labels, titles and placeholders are kept,
 * as are flags, which the sketch draws as a state ("☑ required").
 */
export function hiddenValuesOf(component: Schema | undefined): string[] {
  if (!component) return [];
  const props: Record<string, Schema> = {};
  for (const layer of layersOf(component)) for (const [k, v] of Object.entries(layer)) if (!(k in props)) props[k] = v;
  const typedInto = "placeholder" in props;
  const out: string[] = [];
  for (const [prop, schema] of Object.entries(props)) {
    if (["ComponentId", "ChildList", "Action", "DynamicString"].some((t) => isRef(schema, t))) continue;
    const s = (schema ?? {}) as { enum?: unknown; oneOf?: unknown; type?: unknown };
    const type = Array.isArray(s.type) ? (s.type as unknown[]).find((t) => t !== "null") : s.type;
    const token = (Array.isArray(s.enum) && s.enum.length > 0) || (Array.isArray(s.oneOf) && s.oneOf.length > 0 && s.oneOf.every((o) => !!o && typeof o === "object" && "const" in (o as object)));
    const count = type === "number" || type === "integer" || isRef(schema, "DynamicNumber");
    if (token || count || NEVER_SHOWN.has(prop) || (KEY_VALUES.has(prop) && !typedInto)) out.push(prop);
  }
  return out;
}

/** What the workspace changes in one wireframed component: its slotted values, and its actions' names. */
interface Plan {
  slots: Slots[];
  actions: string[];
  hidden: string[];
}

/** The catalog the workspace draws a slotted component from: each slotted prop's records keep only their label. */
function reshaped(catalog: Schema, names: readonly string[]): { catalog: Schema; plans: Map<string, Plan> } {
  const components = (catalog.components ?? {}) as Record<string, Schema>;
  const plans = new Map<string, Plan>();
  const next: Record<string, Schema> = { ...components };
  for (const name of names) {
    const slots = slotsOf(components[name]);
    const actions = actionsOf(components[name]);
    const hidden = hiddenValuesOf(components[name]);
    if (slots.length === 0 && actions.length === 0 && hidden.length === 0) continue;
    plans.set(name, { slots, actions, hidden });
    if (slots.length === 0) continue;
    const reshape = (props: Record<string, Schema>) => {
      const out: Record<string, Schema> = { ...props };
      for (const s of slots) {
        if (!(s.prop in out)) continue;
        out[s.prop] = { type: "array", items: { type: "object", properties: s.label ? { [s.label]: { type: "string" } } : {} } };
      }
      return out;
    };
    const component = components[name]!;
    const layers = (component.allOf as Schema[] | undefined) ?? null;
    next[name] = layers
      ? { ...component, allOf: layers.map((l) => (l.properties ? { ...l, properties: reshape(l.properties as Record<string, Schema>) } : l)) }
      : { ...component, properties: reshape((component.properties ?? {}) as Record<string, Schema>) };
  }
  return { catalog: { ...catalog, components: next }, plans };
}

/** One component's props as the reshaped catalog expects them: no panel reference, and an action without its name. */
export function reshapeProps(props: Record<string, unknown> | undefined, slots: readonly Slots[], actions: readonly string[] = [], hidden: readonly string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(props ?? {}) };
  for (const h of hidden) delete out[h];
  const keys = new Set<string>();
  for (const s of slots) {
    const records = out[s.prop];
    if (!Array.isArray(records)) continue;
    out[s.prop] = records.map((r) => {
      const record = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
      for (const k of s.keys) if (typeof record[k] === "string") keys.add(record[k] as string);
      return s.label && record[s.label] !== undefined ? { [s.label]: record[s.label] } : {};
    });
  }
  // A value that only names one of the records (which tab shows first) is a key, not content.
  for (const [prop, value] of Object.entries(out)) if (typeof value === "string" && keys.has(value) && !slots.some((s) => s.prop === prop)) delete out[prop];
  for (const a of actions) if (out[a] !== undefined && out[a] !== null) out[a] = {};
  return out;
}

const honest = new WeakMap<Registry, Registry>();

/**
 * `base`, with every name in `wireframed` whose values reference children drawn from the reshaped catalog, and every
 * one with an action drawn without the action's name. One object per base registry, as the workspace's other
 * registries are.
 */
export function withHonestWireframes(base: Registry, catalog: unknown, wireframed: () => readonly string[]): Registry {
  const known = honest.get(base);
  if (known) return known;
  let registry = base;
  if (catalog && typeof catalog === "object") {
    const { catalog: shaped, plans } = reshaped(catalog as Schema, wireframed());
    if (plans.size > 0) {
      const drawn = [...plans.values()].some((p) => p.slots.length > 0) ? wireframeRegistryFor(shaped as never) : null;
      const custom = { ...base.custom };
      for (const [name, { slots, actions, hidden }] of plans) {
        // A slotted component is drawn from the reshaped catalog; any other is the fallback the base already draws.
        const Wire = slots.length > 0 ? drawn?.custom[name] : base.custom[name];
        if (!Wire) continue;
        const Honest: FC<any> = (p) => createElement(Wire, { ...p, props: reshapeProps(p?.props, slots, actions, hidden) });
        Honest.displayName = `Honest(${name})`;
        custom[name] = Honest;
      }
      registry = { reuseBasic: base.reuseBasic, custom };
    }
  }
  honest.set(base, registry);
  return registry;
}
