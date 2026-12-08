/**
 * The stylesheet's cascade-layer order, read from the page, and a before-and-after comparison of computed styles.
 *
 * Composer's stylesheet combines shadcn/ui's compiled Tailwind sheet (layers `properties`, `theme`, `utilities`) and
 * Astryx's (`reset`, `astryx-base`). The order of those layers decides whether Astryx's reset or shadcn/ui's utilities
 * win on a shadcn/ui canvas. "Before" is emulated by declaring the order the application had before the correction in
 * a style element placed first in the document, which fixes the order for every sheet after it; removing it restores
 * the shipped order. Only computed styles are compared, so the emulation needs no second build.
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

/**
 * Every element's computed style (custom properties aside) under the shipped order and under `order`, declared first.
 * Returns the elements that differ, each with where it is: inside a shadcn/ui canvas, an Astryx canvas, or the
 * application's chrome; and whether it belongs to the experimental package's `sf:`-prefixed renders.
 *
 * The shipped order is read twice, before and after `order`. A value that differs between those two reads moved on its
 * own (a read not yet settled, or the page still changing), not because of the order, so it is not counted.
 */
export async function compareWithOrder(page: Page, order: readonly string[]): Promise<{ elements: number; changes: StyleChange[] }> {
  await settle(page);
  return page.evaluate(async (order) => {
    const snap = () =>
      [...document.body.querySelectorAll("*")].map((e) => {
        const cs = getComputedStyle(e);
        const o: Record<string, string> = {};
        for (let i = 0; i < cs.length; i++) {
          const k = cs[i]!;
          if (!k.startsWith("--")) o[k] = cs.getPropertyValue(k);
        }
        return o;
      });
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const els = [...document.body.querySelectorAll("*")];
    const shipped = snap();
    const st = document.createElement("style");
    st.id = "lo-order";
    st.textContent = `@layer ${order.join(", ")};`;
    document.head.insertBefore(st, document.head.firstChild);
    await frame();
    const other = snap();
    st.remove();
    await frame();
    const shippedAgain = snap();
    const changes = [];
    for (let i = 0; i < els.length; i++) {
      const a = shipped[i]!;
      const b = other[i];
      const again = shippedAgain[i];
      if (!b || !again) continue;
      const changed = Object.keys(a).filter((k) => a[k] !== b[k] && a[k] === again[k]);
      if (!changed.length) continue;
      const e = els[i]!;
      const ds = e.closest("[data-design-system]");
      const scope = ds?.getAttribute("data-design-system") === "shadcn" ? "shadcn" : e.closest("[data-astryx-canvas], [data-design-system]") ? "astryx" : "chrome";
      const path: string[] = [];
      for (let n: Element | null = e, d = 0; n && n !== document.body && d < 4; n = n.parentElement, d++)
        path.unshift(n.tagName.toLowerCase() + (n.getAttribute("data-testid") ? `#${n.getAttribute("data-testid")}` : ""));
      const cls = typeof (e as HTMLElement).className === "string" ? (e as HTMLElement).className : "";
      changes.push({
        scope,
        sf: /(^|\s)sf:/.test(cls) || !!e.closest('[class*="sf:"]'),
        holdsShadcn: !!e.querySelector('[data-design-system="shadcn"]'),
        path: path.join(">"),
        props: changed,
        changed: changed.slice(0, 8).map((k) => `${k}: ${a[k]} -> ${b[k]}`),
      });
    }
    return { elements: els.length, changes };
  }, order as string[]);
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
