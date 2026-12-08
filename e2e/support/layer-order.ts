/**
 * The stylesheet's cascade-layer order, read from the page, and a before-and-after comparison of computed styles.
 *
 * Composer's stylesheet combines shadcn/ui's compiled Tailwind sheet (layers `properties`, `theme`, `utilities`) and
 * Astryx's (`reset`, `astryx-base`). The order of those layers decides whether Astryx's reset or shadcn/ui's utilities
 * win on a shadcn/ui canvas. "Before" is emulated by declaring the order the application had before the correction in
 * a style element placed first in the document, which fixes the order for every sheet after it; removing it restores
 * the shipped order. Only computed styles are compared, so the emulation needs no second build.
 *
 * Chromium does not restyle existing elements when a sheet holding only `@layer` statements is inserted or removed,
 * unless something else invalidates them: an `@property` rule anywhere in the document (Tailwind's sheet has many) or
 * a universal rule in the inserted sheet. So the inserted sheet carries an empty `* {}` (the V5 checkpoint review's
 * condition L1), and every comparison reads a canary, an element styled by two of the layers it reorders, under the
 * shipped order, the emulated order and the shipped order again (L2): a comparison whose order did not take effect, or
 * was not undone, fails instead of reporting nothing.
 */
import type { Page } from "@playwright/test";

/** The five layers, in the order the correction declares. */
export const CORRECTED_ORDER = ["properties", "theme", "reset", "astryx-base", "utilities"] as const;
/** The order the built stylesheet had before the correction: the first-declaration order of its imports. */
export const PREVIOUS_ORDER = ["properties", "theme", "utilities", "reset", "astryx-base"] as const;

/** The document's top-level cascade layers, in the order of their first declaration across every stylesheet. */
export async function layerOrder(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const names: string[] = [];
    const add = (n: string) => names.includes(n) || names.push(n);
    for (const sheet of [...document.styleSheets]) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const r of [...rules]) {
        if (r instanceof CSSLayerStatementRule) r.nameList.forEach(add);
        else if (r instanceof CSSLayerBlockRule && r.name) add(r.name);
      }
    }
    return names;
  });
}

/** Stop transitions and animations, and move the pointer away, so two snapshots differ only by the cascade. */
export async function settle(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    if (document.getElementById("lo-still")) return;
    const s = document.createElement("style");
    s.id = "lo-still";
    s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";
    document.head.appendChild(s);
  });
}

export type StyleChange = {
  scope: "shadcn" | "astryx" | "chrome";
  /** It is, or is inside, one of the experimental package's `sf:`-prefixed renders. */
  sf: boolean;
  /** It contains a shadcn/ui canvas, so its own size follows that canvas's content. */
  holdsShadcn: boolean;
  path: string;
  /** Every property that differs. */
  props: string[];
  /** The first few, with both values. */
  changed: string[];
};

/**
 * The properties an element's size alone decides. A container of a canvas whose content grows changes only these: its
 * size, the origins computed from it, and, for a shrink-to-fit artboard centred with automatic margins, those margins.
 */
export const SIZE_ONLY = new Set([
  "height",
  "block-size",
  "width",
  "inline-size",
  "perspective-origin",
  "transform-origin",
  "margin-left",
  "margin-right",
  "margin-inline-start",
  "margin-inline-end",
]);

/** The used position of an element placed after a canvas, which moves when the canvas's content grows. */
export const POSITION_ONLY = new Set(["top", "bottom", "inset-block-start", "inset-block-end"]);

/**
 * A change outside a canvas that only follows the canvas's content: a container's size (it holds a shadcn/ui canvas),
 * or an element's used position below it (for example Next.js's route announcer, placed at the end of the page). It is
 * a consequence of the canvas's content growing, not a restyling of Astryx or of the chrome.
 */
export const followsCanvas = (c: StyleChange) =>
  (c.holdsShadcn && c.props.every((p) => SIZE_ONLY.has(p))) || c.props.every((p) => POSITION_ONLY.has(p));

/** An element whose computed style differed between the two reads of the shipped order, before and after the emulation. */
export type Unsettled = {
  scope: StyleChange["scope"];
  path: string;
  /** The caller named it as moving on its own (`opts.moving`). */
  named: boolean;
  /** Every property whose two shipped reads differ. None of them is counted as a change. */
  props: string[];
  /** Of those, the ones the emulated read also differs on: what the comparison would otherwise have counted. */
  excluded: string[];
  /** Each property with its three reads: shipped, emulated, shipped again. */
  values: string[];
};

/** The canary's three reads, each the name of the layer whose rule won. */
export type Canary = { pair: [string, string]; shipped: string; emulated: string; restored: string };

export type Comparison = { elements: number; changes: StyleChange[]; unsettled: Unsettled[]; canary: Canary };

/**
 * Every element's computed style (custom properties aside) under the shipped order, under `order` declared first, and
 * under the shipped order again. Returns the elements that differ, each with where it is: inside a shadcn/ui canvas, an
 * Astryx canvas, or the application's chrome; and whether it belongs to the experimental package's `sf:`-prefixed
 * renders.
 *
 * It fails, saying why, when:
 * - the canary shows the order did not take effect, or the shipped order was not restored (L2);
 * - elements were added to or removed from the page while it was read;
 * - a value moved on its own between the two shipped reads, unless its element matches one of `opts.moving` and only
 *   its size or position moved (L3). Such values are never counted: a property counts only when the emulated read
 *   differs and the two shipped reads agree. They are returned in `unsettled`, with what they would have counted.
 */
export async function compareWithOrder(page: Page, order: readonly string[], opts: { moving?: readonly string[] } = {}): Promise<Comparison> {
  await settle(page);
  const shippedOrder = await layerOrder(page);
  if (shippedOrder.length < 2) throw new Error(`compareWithOrder: the page declares ${shippedOrder.length} cascade layer(s), so there is no order to compare`);
  // The emulated order: `order`, then the page's other layers in their own order, as the browser resolves them.
  const effective = [...order, ...shippedOrder.filter((n) => !order.includes(n))];
  const present = effective.filter((n) => shippedOrder.includes(n));
  // The canary's pair: the first two of the page's layers that `order` puts the other way round. When it reorders none,
  // the comparison should change nothing, and the canary checks that the shipped order holds throughout.
  let pair: [string, string] | undefined;
  for (let i = 0; i < present.length && !pair; i++)
    for (let j = i + 1; j < present.length && !pair; j++)
      if (shippedOrder.indexOf(present[i]!) > shippedOrder.indexOf(present[j]!)) pair = [present[i]!, present[j]!];
  pair ??= shippedOrder.includes("utilities") && shippedOrder.includes("reset") ? ["utilities", "reset"] : [shippedOrder[0]!, shippedOrder[1]!];
  const p = pair;
  const winner = (o: readonly string[]) => (o.indexOf(p[0]) > o.indexOf(p[1]) ? p[0] : p[1]);
  const expected = { shipped: winner(shippedOrder), emulated: winner(effective) };

  const r = await page.evaluate(
    async ({ order, pair, moving }) => {
      if (document.getElementById("lo-order")) throw new Error("compareWithOrder: an earlier comparison's sheet (#lo-order) is still in the page");
      const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      // The canary: one rule in each of the pair's layers, on an element drawn (not display: none, which Chromium may
      // compute afresh on demand) outside the body, so no selector over the page's own elements can match it.
      const canarySheet = document.createElement("style");
      canarySheet.id = "lo-canary-sheet";
      canarySheet.textContent = `@layer ${pair[0]} { #lo-canary { z-index: 1 } }\n@layer ${pair[1]} { #lo-canary { z-index: 2 } }`;
      document.head.appendChild(canarySheet);
      const canary = document.createElement("div");
      canary.id = "lo-canary";
      canary.setAttribute("aria-hidden", "true");
      canary.style.cssText = "position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none";
      document.documentElement.appendChild(canary);
      const read = () => {
        const z = getComputedStyle(canary).zIndex;
        return z === "1" ? pair[0] : z === "2" ? pair[1] : `neither (z-index ${z})`;
      };
      // L1: the empty universal rule makes inserting and removing the sheet restyle every element.
      const st = document.createElement("style");
      st.id = "lo-order";
      st.textContent = `@layer ${order.join(", ")};\n* {}`;
      const els = [...document.body.querySelectorAll("*")];
      const snap = () =>
        els.map((e) => {
          const cs = getComputedStyle(e);
          const o: Record<string, string> = {};
          for (let i = 0; i < cs.length; i++) {
            const k = cs[i]!;
            if (!k.startsWith("--")) o[k] = cs.getPropertyValue(k);
          }
          return o;
        });
      try {
        await frame();
        const shipped = snap();
        const c0 = read();
        document.head.insertBefore(st, document.head.firstChild);
        await frame();
        const emulated = snap();
        const c1 = read();
        st.remove();
        await frame();
        const again = snap();
        const c2 = read();
        const known = new Set(els);
        const added = [...document.body.querySelectorAll("*")].filter((e) => !known.has(e));
        const removed = els.filter((e) => !document.body.contains(e));

        const where = (e: Element) => {
          const ds = e.closest("[data-design-system]");
          const scope: "shadcn" | "astryx" | "chrome" =
            ds?.getAttribute("data-design-system") === "shadcn" ? "shadcn" : e.closest("[data-astryx-canvas], [data-design-system]") ? "astryx" : "chrome";
          const path: string[] = [];
          for (let n: Element | null = e, d = 0; n && n !== document.body && d < 4; n = n.parentElement, d++)
            path.unshift(n.tagName.toLowerCase() + (n.getAttribute("data-testid") ? `#${n.getAttribute("data-testid")}` : ""));
          return { scope, path: path.join(">") };
        };
        const changes = [];
        const unsettled = [];
        for (let i = 0; i < els.length; i++) {
          const a = shipped[i]!;
          const b = emulated[i]!;
          const c = again[i]!;
          const keys = [...new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c)])];
          const moved = keys.filter((k) => a[k] !== c[k]);
          const counted = keys.filter((k) => a[k] !== b[k] && a[k] === c[k]);
          if (!moved.length && !counted.length) continue;
          const e = els[i]!;
          const { scope, path } = where(e);
          if (moved.length)
            unsettled.push({
              scope,
              path,
              named: moving.some((s) => e.matches(s)),
              props: moved,
              excluded: moved.filter((k) => a[k] !== b[k]),
              values: moved.map((k) => `${k}: ${a[k]} -> ${b[k]} -> ${c[k]}`),
            });
          if (!counted.length) continue;
          const cls = typeof (e as HTMLElement).className === "string" ? (e as HTMLElement).className : "";
          changes.push({
            scope,
            sf: /(^|\s)sf:/.test(cls) || !!e.closest('[class*="sf:"]'),
            holdsShadcn: !!e.querySelector('[data-design-system="shadcn"]'),
            path,
            props: counted,
            changed: counted.slice(0, 8).map((k) => `${k}: ${a[k]} -> ${b[k]}`),
          });
        }
        // What the page added or removed while it was read, outermost first (a removed element is described as it was).
        const outermost = (list: Element[]) => list.filter((e) => !list.some((o) => o !== e && o.contains(e)));
        const named = (e: Element) => e.tagName.toLowerCase() + (e.getAttribute("data-testid") ? `#${e.getAttribute("data-testid")}` : "");
        const pageChange = {
          added: added.length,
          removed: removed.length,
          seen: [
            ...outermost(added).slice(0, 4).map((e) => `added ${where(e).path}`),
            ...outermost(removed).slice(0, 4).map((e) => `removed ${named(e)}`),
          ],
        };
        return { elements: els.length, changes, unsettled, reads: [c0, c1, c2], pageChange };
      } finally {
        st.remove();
        canary.remove();
        canarySheet.remove();
      }
    },
    { order: [...order], pair: p, moving: [...(opts.moving ?? [])] },
  );

  const [shipped, emulated, restored] = r.reads as [string, string, string];
  const canary: Canary = { pair: p, shipped, emulated, restored };
  const said = `the canary (a rule in ${p[0]} and one in ${p[1]}) read`;
  if (shipped !== expected.shipped)
    throw new Error(`compareWithOrder: ${said} "${shipped}" under the shipped order, where the page's order (${shippedOrder.join(", ")}) gives "${expected.shipped}"`);
  if (emulated !== expected.emulated)
    throw new Error(`compareWithOrder: the order ${order.join(", ")} did not take effect: ${said} "${emulated}", where that order gives "${expected.emulated}"`);
  if (restored !== expected.shipped)
    throw new Error(`compareWithOrder: the shipped order was not restored: ${said} "${restored}" after the comparison, where the shipped order gives "${expected.shipped}"`);
  if (r.pageChange.added || r.pageChange.removed)
    throw new Error(
      `compareWithOrder: the page changed while it was compared (${r.pageChange.added} element(s) added, ${r.pageChange.removed} removed); ` +
        `wait for it to settle first:\n  ${r.pageChange.seen.join("\n  ")}`,
    );
  const unexplained = r.unsettled.filter((u) => !u.named || u.props.some((k) => !SIZE_ONLY.has(k) && !POSITION_ONLY.has(k)));
  if (unexplained.length)
    throw new Error(
      `compareWithOrder: ${unexplained.length} element(s) moved on its own between the two reads of the shipped order. ` +
        `Only an element named in opts.moving may, and only its size or position:\n` +
        unexplained.map((u) => `  ${u.path}${u.named ? " (named as moving)" : ""}: ${u.values.slice(0, 6).join("; ")}`).join("\n"),
    );
  return { elements: r.elements, changes: r.changes, unsettled: r.unsettled, canary };
}

/** The computed values a shadcn/ui render's classes ask for, read from one element. */
export async function computed(page: Page, selector: string, props: string[]): Promise<Record<string, string>> {
  return page.locator(selector).first().evaluate((e, props) => {
    const cs = getComputedStyle(e);
    return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]));
  }, props);
}

/**
 * Emulate a browser without `@property` (older Safari and Firefox), which takes Tailwind's fallback path: the
 * `properties` layer's `@supports (…)` block applies, giving every element the `--tw-*` initial values. Chromium does
 * not match that condition, so the block's rules are moved out of the `@supports` rule, into the same layer. Returns
 * how many rules were moved and whether Chromium matched the condition (it must not, or the emulation adds nothing).
 */
export async function emulateFallbackPath(page: Page): Promise<{ moved: number; matched: boolean[] }> {
  return page.evaluate(() => {
    let moved = 0;
    const matched: boolean[] = [];
    for (const sheet of [...document.styleSheets]) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const layer of [...rules]) {
        if (!(layer instanceof CSSLayerBlockRule) || layer.name !== "properties") continue;
        for (let i = layer.cssRules.length - 1; i >= 0; i--) {
          const r = layer.cssRules[i];
          if (!(r instanceof CSSSupportsRule)) continue;
          matched.push(CSS.supports(r.conditionText));
          const inner = [...r.cssRules].map((x) => x.cssText);
          layer.deleteRule(i);
          inner.forEach((t, j) => layer.insertRule(t, i + j));
          moved += inner.length;
        }
      }
    }
    return { moved, matched };
  });
}

/**
 * The rendered style of every element in shadcn/ui's canvases (computed properties, not custom properties), in document
 * order. Custom properties are left out: the fallback values are themselves custom properties, set on every element,
 * and what matters is whether anything drawn changes.
 */
export async function shadcnStyles(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-design-system="shadcn"] *')].map((e) => {
      const cs = getComputedStyle(e);
      const o: string[] = [];
      for (let i = 0; i < cs.length; i++) if (!cs[i]!.startsWith("--")) o.push(`${cs[i]}:${cs.getPropertyValue(cs[i]!)}`);
      return o.join(";");
    }),
  );
}
