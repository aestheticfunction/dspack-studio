/**
 * The workspace shell's layout rules, shared by Compositions (library.tsx) and, from V5, Build's journeys
 * (shell/journeys/workspace.tsx), so both have the same three layouts and the same panel behaviour
 * (docs/repositioning/d1-publication/v5/V5.0.md, section 7 and criterion 8):
 *
 * - wide, 1440 px and up: both side panels may be open beside the stage;
 * - medium, 900 to 1439 px: one side panel at a time;
 * - narrow, below 900 px: a panel is a modal sheet over a scrim. Everything behind it is inert, Tab stays inside it, and
 *   Escape closes it, unless Escape closes a dialog opened from inside it, whose opener must stay to take focus back.
 *
 * Moved here from library.tsx, with one correction: a sheet's Tab no longer counts a closed disclosure's content as a
 * stop (`reachable`), which let Tab leave a sheet whose last section was closed. `usePageTop` is new, for Build.
 */
import { useEffect, useState } from "react";

export type Layout = "wide" | "medium" | "narrow";

/** Whether the window is at least this wide, kept current. */
export function useMinWidth(px: number): boolean {
  const q = `(min-width: ${px}px)`;
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const update = () => setOn(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, [q]);
  return on;
}

export function useLayout(): Layout {
  const read = (): Layout => (typeof window === "undefined" ? "medium" : window.matchMedia("(min-width: 1440px)").matches ? "wide" : window.matchMedia("(min-width: 900px)").matches ? "medium" : "narrow");
  const [layout, setLayout] = useState<Layout>(read);
  useEffect(() => {
    const queries = ["(min-width: 1440px)", "(min-width: 900px)"].map((q) => window.matchMedia(q));
    const update = () => setLayout(read());
    queries.forEach((q) => q.addEventListener("change", update));
    return () => queries.forEach((q) => q.removeEventListener("change", update));
  }, []);
  return layout;
}

/**
 * The height of what sits above a fixed frame, so the frame can fill exactly the rest of the window: the app header,
 * and, where a place has one, its own bar (`also`, a selector).
 */
export function useHeaderHeight(also?: string): number {
  const [height, setHeight] = useState(60);
  useEffect(() => {
    const parts = [document.querySelector<HTMLElement>(".af-top"), also ? document.querySelector<HTMLElement>(also) : null].filter((el): el is HTMLElement => !!el);
    if (parts.length === 0 || typeof ResizeObserver === "undefined") return;
    const update = () => setHeight(parts.reduce((sum, el) => sum + el.offsetHeight, 0));
    update();
    const observer = new ResizeObserver(update);
    parts.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [also]);
  return height;
}

/**
 * Where an element starts on the page, kept current: what sits above a fixed frame, whatever it is (the bars, and a
 * notice the shell shows above a place's page). The page's height changes whenever something above it does.
 */
export function usePageTop<T extends HTMLElement>(fallback = 60): [(el: T | null) => void, number] {
  const [el, setEl] = useState<T | null>(null);
  const [top, setTop] = useState(fallback);
  useEffect(() => {
    if (!el) return;
    const update = () => setTop(Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY)));
    update();
    window.addEventListener("resize", update);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(document.body);
    const bar = document.querySelector<HTMLElement>(".af-top");
    if (bar) observer?.observe(bar);
    return () => {
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [el]);
  return [setEl, top];
}

export function useTallEnough(): boolean {
  const read = () => typeof window === "undefined" || window.matchMedia("(min-height: 600px)").matches;
  const [tall, setTall] = useState(read);
  useEffect(() => {
    const q = window.matchMedia("(min-height: 600px)");
    const update = () => setTall(q.matches);
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return tall;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Whether Tab can reach an element: it is drawn, not inside something inert, and not inside a closed disclosure (other
 * than the disclosure's own summary). Chrome gives a closed disclosure's content boxes, so being drawn is not enough:
 * without this, the sheet's last stop was taken to be a hidden one, and Tab left the sheet from the real last stop.
 */
function reachable(el: HTMLElement): boolean {
  if (el.getClientRects().length === 0 || el.closest("[inert]")) return false;
  const closed = el.closest("details:not([open])");
  return !closed || (el.tagName === "SUMMARY" && el.parentElement === closed);
}

/**
 * A narrow layout's open panel is a modal sheet: everything outside it is inert (except the scrim, live regions,
 * scripts and styles), and Tab and Shift+Tab stay inside it. `open` names the open panel, or is null when none is;
 * `sheetOf` finds its element once it is drawn.
 */
export function useModalSheet(narrow: boolean, open: string | null, sheetOf: (which: string) => HTMLElement | null, scrimClass: string): void {
  useEffect(() => {
    const sheet = narrow && open ? sheetOf(open) : null;
    if (!sheet) return;
    const changed: Array<[HTMLElement, boolean]> = [];
    let node: HTMLElement = sheet;
    while (node.parentElement && node !== document.body) {
      for (const sibling of Array.from(node.parentElement.children) as HTMLElement[]) {
        if (sibling === node || sibling.classList.contains(scrimClass) || sibling.hasAttribute("aria-live") || ["SCRIPT", "STYLE"].includes(sibling.tagName)) continue;
        changed.push([sibling, sibling.inert]);
        sibling.inert = true;
      }
      node = node.parentElement;
    }
    const focusable = () => Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(reachable);
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === sheet || !sheet.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !sheet.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onTab);
    return () => {
      document.removeEventListener("keydown", onTab);
      for (const [el, was] of changed) el.inert = was;
    };
    // The element is found when the panel opens; `sheetOf` is a lookup, not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, open, scrimClass]);
}

/** Escape closes the narrow layout's open sheet; not when it closes a dialog opened from the sheet. */
export function useSheetEscape(narrow: boolean, close: (() => void) | null): void {
  useEffect(() => {
    if (!narrow || !close) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (e.target instanceof Element && e.target.closest("dialog[open]")) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
