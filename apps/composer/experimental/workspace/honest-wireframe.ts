/**
 * The V5 review, condition V3: a wireframe in the workspace shows no component ids.
 *
 * The wireframe fallback (packages/wireframe-renderers) draws a component's declared child references as nested slots,
 * but a child referenced from inside a value, as each of shadcn/ui's Tabs sections holds its panel, is a value to it,
 * and its sketch prints the reference ("card", "activity_col", "card_5") with the section's key ("overview"). The
 * workspace draws such a component from a catalog in which that value is reshaped: each record keeps only its label,
 * the panels it referenced become one declared child list, drawn as the fallback draws any child list, and a value
 * that only names one of those records (the tab shown first) is not printed. The ids stay in the screen's messages and
 * under Technical details, where the Inspector lists them.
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

/** The synthetic child list the reshaped catalog declares; never printed (the fallback draws a child list unnamed). */
export const PANELS = "__panels";

const isRef = (schema: unknown, tail: string) => typeof (schema as { $ref?: unknown })?.$ref === "string" && ((schema as { $ref: string }).$ref.split("/").at(-1) === tail);

function layersOf(component: Schema): Array<Record<string, Schema>> {
  const out: Array<Record<string, Schema>> = [];
  for (const layer of ((component.allOf as Schema[] | undefined) ?? [component]) as Schema[]) {
    const props = layer.properties as Record<string, Schema> | undefined;
    if (props) out.push(props);
  }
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

/** The catalog the workspace draws a slotted component from: each slotted prop's records keep only their label. */
function reshaped(catalog: Schema, names: readonly string[]): { catalog: Schema; plans: Map<string, Slots[]> } {
  const components = (catalog.components ?? {}) as Record<string, Schema>;
  const plans = new Map<string, Slots[]>();
  const next: Record<string, Schema> = { ...components };
  for (const name of names) {
    const slots = slotsOf(components[name]);
    if (slots.length === 0) continue;
    plans.set(name, slots);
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
      ? { ...component, allOf: [...layers.map((l) => (l.properties ? { ...l, properties: reshape(l.properties as Record<string, Schema>) } : l)), { properties: { [PANELS]: { $ref: "#/$defs/ChildList" } } }] }
      : { ...component, properties: { ...reshape((component.properties ?? {}) as Record<string, Schema>), [PANELS]: { $ref: "#/$defs/ChildList" } } };
  }
  return { catalog: { ...catalog, components: next }, plans };
}

/** One component's props as the reshaped catalog expects them. */
export function reshapeProps(props: Record<string, unknown> | undefined, slots: readonly Slots[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(props ?? {}) };
  const panels: string[] = [];
  const keys = new Set<string>();
  for (const s of slots) {
    const records = out[s.prop];
    if (!Array.isArray(records)) continue;
    out[s.prop] = records.map((r) => {
      const record = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
      const child = record[s.child];
      if (typeof child === "string") panels.push(child);
      for (const k of s.keys) if (typeof record[k] === "string") keys.add(record[k] as string);
      return s.label && record[s.label] !== undefined ? { [s.label]: record[s.label] } : {};
    });
  }
  // A value that only names one of the records (which tab shows first) is a key, not content.
  for (const [prop, value] of Object.entries(out)) if (typeof value === "string" && keys.has(value) && !slots.some((s) => s.prop === prop)) delete out[prop];
  out[PANELS] = panels;
  return out;
}

const honest = new WeakMap<Registry, Registry>();

/**
 * `base`, with every name in `wireframed` whose values reference children drawn from the reshaped catalog. One object
 * per base registry, as the workspace's other registries are.
 */
export function withHonestWireframes(base: Registry, catalog: unknown, wireframed: () => readonly string[]): Registry {
  const known = honest.get(base);
  if (known) return known;
  let registry = base;
  if (catalog && typeof catalog === "object") {
    const { catalog: shaped, plans } = reshaped(catalog as Schema, wireframed());
    if (plans.size > 0) {
      const drawn = wireframeRegistryFor(shaped as never);
      const custom = { ...base.custom };
      for (const [name, slots] of plans) {
        const Wire = drawn.custom[name];
        if (!Wire) continue;
        const Honest: FC<any> = (p) => createElement(Wire, { ...p, props: reshapeProps(p?.props, slots) });
        Honest.displayName = `Honest(${name})`;
        custom[name] = Honest;
      }
      registry = { reuseBasic: base.reuseBasic, custom };
    }
  }
  honest.set(base, registry);
  return registry;
}
