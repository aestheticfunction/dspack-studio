/**
 * What a person cannot see at first sight inside a drawing (F2 review finding S1). Each run of text is measured by its
 * own line boxes (a Range), not by its element's box, so a block as wide as its container does not count as cut; each
 * button by its own box. Both are compared with every ancestor that clips them and with the window. A button's focus
 * ring (2 px wide, 2 px off the button) is compared the same way, so a ring that would be cut is reported too.
 *
 * Text a renderer hides on purpose (a 1 px visually-hidden label) is not counted.
 */
import type { Locator } from "@playwright/test";

export interface Cut {
  what: string;
  left: number;
  right: number;
}
export interface Fit {
  /** How far the drawing's root scrolls sideways (0 when it fits). */
  overflow: number;
  /** Text and buttons not fully inside what clips them. */
  cut: Cut[];
  /** Buttons whose focus ring would be cut. */
  ringCut: Cut[];
}

export function whatIsCut(root: Locator): Promise<Fit> {
  return root.evaluate((node) => {
    const RING = 4;
    const round = (n: number) => Math.round(n * 10) / 10;
    const clipOf = (from: Element) => {
      let left = 0;
      let right = window.innerWidth;
      for (let p: Element | null = from; p; p = p.parentElement) {
        if (getComputedStyle(p).overflowX === "visible") continue;
        const b = p.getBoundingClientRect();
        left = Math.max(left, b.left);
        right = Math.min(right, b.right);
      }
      return { left, right };
    };
    const hiddenOnPurpose = (el: Element) => {
      // A visually-hidden label: a box of 1 px or less that clips what it holds. A `display: contents` wrapper has no
      // box of its own and hides nothing.
      for (let p: Element | null = el; p && p !== node.parentElement; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.display === "contents" || cs.overflowX === "visible") continue;
        const b = p.getBoundingClientRect();
        if (b.width <= 1 || b.height <= 1) return true;
      }
      return false;
    };
    const measure = (what: string, box: { left: number; right: number }, clip: { left: number; right: number }, margin = 0): Cut | null => {
      const left = round(Math.max(0, clip.left - (box.left - margin)));
      const right = round(Math.max(0, box.right + margin - clip.right));
      return left > 0.5 || right > 0.5 ? { what, left, right } : null;
    };

    const cut: Cut[] = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const text = (t.textContent ?? "").trim();
      const parent = t.parentElement;
      if (!text || !parent || hiddenOnPurpose(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(t);
      const clip = clipOf(parent);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        const c = measure(`text "${text.slice(0, 40)}"`, r, clip);
        if (c) cut.push(c);
      }
    }
    const ringCut: Cut[] = [];
    for (const b of node.querySelectorAll("button")) {
      const r = b.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || hiddenOnPurpose(b)) continue;
      const name = `button "${(b.textContent ?? "").trim().slice(0, 40)}"`;
      const clip = clipOf(b.parentElement ?? b);
      const c = measure(name, r, clip);
      if (c) cut.push(c);
      const ring = measure(name, r, clip, RING);
      if (ring) ringCut.push(ring);
    }
    const el = node as HTMLElement;
    return { overflow: Math.max(0, el.scrollWidth - el.clientWidth), cut, ringCut };
  });
}
