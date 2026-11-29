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
import { Catalog } from "@a2ui/web_core/v0_9";
import { createComponentImplementation, type ReactComponentImplementation } from "@a2ui/react/v0_9";
import { buildComponentApi } from "./buildComponentApi";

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
export function catalogFor(catalog: Record<string, any>, registry: Registry): BuiltCatalog {
  let byContent = built.get(registry);
  if (!byContent) built.set(registry, (byContent = new Map()));
  const key = JSON.stringify(catalog);
  let entry = byContent.get(key);
  if (!entry) byContent.set(key, (entry = buildCatalog(catalog, registry)));
  return entry;
}
