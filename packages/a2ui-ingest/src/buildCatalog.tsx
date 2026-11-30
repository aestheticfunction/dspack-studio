/**
 * Construct a renderable `Catalog<ReactComponentImplementation>` from a generated A2UI
 * catalog JSON plus a name to React-visual registry.
 *
 * The component VOCABULARY and the per-component ACCEPTED SCHEMA come entirely from the
 * catalog JSON (via `buildComponentApi`): this function iterates `catalog.components` and
 * has no hardcoded component-name list. The registry supplies only the hand-authored
 * visual layer:
 *   - `custom`: a hand-authored React render function.
 *   - `reuseBasic`: must be empty. `@a2ui/react` 0.13 and later publish no React implementation of the basic
 *     catalog (it became W3C custom elements in `@a2ui/web_core`), so there is nothing to delegate to. Every registry
 *     in this repository draws every component itself; a non-empty set is refused rather than rendered as nothing.
 * A catalog component with neither still enters the Catalog (so it is part of the accepted
 * vocabulary) but renders a visible "unimplemented" placeholder, which is distinct from the
 * renderer's "Unknown component" state (a name absent from the Catalog entirely).
 */
import { createElement, type FC } from "react";
import { Catalog } from "@a2ui/web_core";
import { V10_STANDARD_DEFS } from "@a2ui/web_core/v1_0";
import { createComponentImplementation, type ReactComponentImplementation } from "@a2ui/react";
import { buildComponentApi } from "./buildComponentApi";
import { catalogVersion, isRenderVersion, type RenderVersion } from "./version";

export interface Registry {
  /** Must be empty: no React basic catalog is published any more (see above). Kept so registries keep their shape. */
  reuseBasic: Set<string>;
  /** Component name to hand-authored React render function. */
  custom: Record<string, FC<any>>;
}

export interface BuiltCatalog {
  catalog: Catalog<ReactComponentImplementation>;
  /** Catalog names with no visual (rendered as the placeholder). */
  unimplemented: string[];
  /** Every component name the Catalog accepts, in catalog order. */
  names: string[];
}

function makeUnimplemented(name: string): FC<any> {
  const Placeholder: FC<any> = () => (
    <span style={{ color: "#b91c1c", fontFamily: "monospace", fontSize: 12 }}>
      [unimplemented: {name}]
    </span>
  );
  return Placeholder;
}

/**
 * The binder (`@a2ui/web_core` GenericBinder, pinned and at upstream head
 * alike) gives every DYNAMIC property a setter (`value` -> `setValue`) and
 * that setter writes ONLY when the raw property is a data binding
 * (`{path}`, or `{"@path"}` in A2UI 1.0); otherwise it does nothing. A
 * renderer cannot tell the two apart, so a controlled input that trusts the
 * setter drops every keystroke on an unbound field.
 *
 * Keep a setter only where it can write. A renderer then sees a setter for a
 * bound property (two-way binding, unchanged) and none for an unbound one,
 * where it keeps the typed value itself for the surface's lifetime and sends
 * nothing: the behaviour of upstream's own text fields, which bind their
 * value one way and keep what is typed in the input (R0 decision 16).
 */
export function onlyBoundSetters(props: Record<string, unknown>, raw: Record<string, unknown> | undefined): Record<string, unknown> {
  let out = props;
  for (const key of Object.keys(props)) {
    const match = /^set([A-Z].*)$/.exec(key);
    if (!match || typeof props[key] !== "function") continue;
    const name = match[1]!.charAt(0).toLowerCase() + match[1]!.slice(1);
    const value = raw?.[name];
    const bound = !!value && typeof value === "object" && ("path" in value || "@path" in value);
    if (bound) continue;
    if (out === props) out = { ...props };
    delete out[key];
  }
  return out;
}

function withBoundSetters(Render: FC<any>): FC<any> {
  const Wrapped: FC<any> = (args) => {
    const props = onlyBoundSetters(args.props ?? {}, args.context?.componentModel?.properties);
    return createElement(Render, props === args.props ? args : { ...args, props });
  };
  Wrapped.displayName = `WithBoundSetters(${Render.displayName ?? Render.name ?? "Render"})`;
  return Wrapped;
}

export function buildCatalog(catalog: Record<string, any>, registry: Registry): BuiltCatalog {
  if (registry.reuseBasic.size > 0) {
    throw new Error(
      `reuseBasic is not supported: @a2ui/react publishes no React basic catalog (since 0.13), so ${[...registry.reuseBasic].join(", ")} would have no visual. Give each a custom render.`,
    );
  }
  const names = Object.keys(catalog.components ?? {});
  const impls: ReactComponentImplementation[] = [];
  const unimplemented: string[] = [];

  for (const name of names) {
    // Accepted schema is derived from the catalog, regardless of how it is rendered.
    const api = buildComponentApi(catalog, name);

    const customRender = registry.custom[name];
    if (customRender) {
      impls.push(createComponentImplementation(api, withBoundSetters(customRender) as any));
      continue;
    }

    unimplemented.push(name);
    impls.push(createComponentImplementation(api, makeUnimplemented(name) as any));
  }

  return { catalog: new Catalog(catalog.catalogId, impls), unimplemented, names };
}

/** The `$id` of the pinned specification's 1.0 common types, whose definitions the renderer holds. */
export const COMMON_TYPES_V1_0_ID = "https://a2ui.org/specification/v1_0/common_types.json";

const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`
  : JSON.stringify(v);

function refsOf(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) for (const n of node) refsOf(n, out);
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === "$ref" && typeof v === "string") out.push(v);
      else refsOf(v, out);
    }
  }
  return out;
}

/**
 * Why a 1.0 catalog's references cannot be resolved by this renderer, or an empty list.
 *
 * A 1.0 catalog refers to the common types by the relative reference `common_types.json#/$defs/…`; the emitter
 * ships that document beside it as a companion (dspack-emit's `catalogCompanionSchemas`), under the `$id` the
 * reference resolves to from the catalog's own. The renderer resolves those references against its own copy,
 * `@a2ui/web_core`'s 1.0 standard definitions, and fetches nothing. So it checks:
 *  - every external reference names `common_types.json`, and every definition it names is one the renderer has;
 *  - each companion given is the document those references resolve to (its `$id` is `common_types.json` beside the
 *    catalog's `$id`), and every definition the catalog uses is the same in it as in the renderer. A catalog
 *    emitted against other common types (a 0.9 copy, an edited one) is refused, never rendered with the
 *    renderer's own in their place.
 */
export function companionIssues(catalog: Record<string, unknown>, companions?: ReadonlyArray<Record<string, unknown>>): string[] {
  const issues: string[] = [];
  const used = new Set<string>();
  for (const ref of refsOf(catalog)) {
    const hash = ref.indexOf("#");
    const document = hash < 0 ? ref : ref.slice(0, hash);
    if (document === "") continue;
    const m = /^\/\$defs\/([^/]+)$/.exec(hash < 0 ? "" : ref.slice(hash + 1));
    if (document !== "common_types.json" || !m) issues.push(`reference ${JSON.stringify(ref)} is not to a 1.0 common type`);
    else if (!Object.prototype.hasOwnProperty.call(V10_STANDARD_DEFS, m[1]!)) issues.push(`reference ${JSON.stringify(ref)} names a common type this renderer does not have`);
    else used.add(m[1]!);
  }
  const base = typeof catalog.$id === "string" ? catalog.$id : typeof catalog.catalogId === "string" ? catalog.catalogId : undefined;
  let resolved: string | undefined;
  try {
    resolved = base ? new URL("common_types.json", base).href : undefined;
  } catch {
    resolved = undefined;
  }
  for (const companion of companions ?? []) {
    if (!resolved || companion.$id !== resolved) {
      issues.push(`companion ${JSON.stringify(companion.$id)} is not the document the catalog's common_types.json references resolve to (${resolved ?? "the catalog has no $id"})`);
      continue;
    }
    const defs = (companion.$defs ?? {}) as Record<string, unknown>;
    for (const name of used) {
      if (canonical(defs[name]) !== canonical((V10_STANDARD_DEFS as Record<string, unknown>)[name])) {
        issues.push(`the companion's common type ${name} differs from this renderer's A2UI 1.0 definition`);
      }
    }
  }
  return issues;
}

/**
 * The renderable Catalog of a 1.0 catalog document.
 *
 * Loaded by `@a2ui/web_core`'s own 1.0 loader (`Catalog.fromJson(doc, "1.0")`), which reads each component's
 * definition as written, `@`-prefixed reserved properties included, and resolves the common types itself. Each
 * component then gets its visual from the registry, exactly as at 0.9.1: a custom render, or the placeholder. Like
 * the 0.9.1 catalog, it registers no functions.
 */
export function buildCatalogV1_0(catalog: Record<string, any>, registry: Registry, companions?: ReadonlyArray<Record<string, unknown>>): BuiltCatalog {
  if (registry.reuseBasic.size > 0) {
    throw new Error(`reuseBasic is not supported: @a2ui/react publishes no React basic catalog (since 0.13), so ${[...registry.reuseBasic].join(", ")} would have no visual. Give each a custom render.`);
  }
  const declared = catalogVersion(catalog);
  if (!declared.ok) throw new Error(declared.reason);
  if (declared.version !== "1.0") throw new Error(`the catalog is A2UI ${declared.version}, not 1.0`);
  const issues = companionIssues(catalog, companions);
  if (issues.length > 0) throw new Error(`the 1.0 catalog's references cannot be resolved: ${issues.join("; ")}`);
  const api = Catalog.fromJson(catalog, "1.0");
  const names = [...api.components.keys()];
  const unimplemented: string[] = [];
  const impls: ReactComponentImplementation[] = [];
  for (const name of names) {
    const component = api.components.get(name)!;
    const customRender = registry.custom[name];
    if (!customRender) unimplemented.push(name);
    impls.push(createComponentImplementation(component as any, (customRender ? withBoundSetters(customRender) : makeUnimplemented(name)) as any));
  }
  return { catalog: api.withEntries(impls, []) as unknown as Catalog<ReactComponentImplementation>, unimplemented, names };
}

const built = new WeakMap<Registry, Map<string, BuiltCatalog>>();

/**
 * The renderable Catalog for this catalog and registry, built once per page for each registry and catalog content.
 *
 * `@a2ui/react` (0.13 and later) gives every component implementation its own custom element, and custom elements
 * can never be undefined, so each fresh build defines a new element per component (`a2ui-react-card-2`, `-3`, ...).
 * The canvas remounts on every surface replacement and every return to a view, and some views derive a new but equal
 * catalog object on every edit. Building per mount, or per object, would grow the page's element registry without
 * bound. A Catalog is an immutable definition and the registry's renders hold no per-mount state, so one build is
 * shared by every surface that uses the same registry and the same catalog content.
 */
export function catalogFor(catalog: Record<string, any>, registry: Registry, version: RenderVersion = "0.9.1", companions?: ReadonlyArray<Record<string, unknown>>): BuiltCatalog {
  if (!isRenderVersion(version)) throw new Error(`unsupported A2UI version ${JSON.stringify(version)}`);
  let byContent = built.get(registry);
  if (!byContent) built.set(registry, (byContent = new Map()));
  // The 0.9.1 key is the catalog's content alone, as before; another version's names it, with its companions.
  const key = version === "0.9.1" ? JSON.stringify(catalog) : `${version}\n${JSON.stringify(catalog)}\n${JSON.stringify(companions ?? null)}`;
  let entry = byContent.get(key);
  if (!entry) byContent.set(key, (entry = version === "1.0" ? buildCatalogV1_0(catalog, registry, companions) : buildCatalog(catalog, registry)));
  return entry;
}
