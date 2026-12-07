/**
 * The shown mode for a render this package does not own (C5b): the existing shadcn/ui Select, wrapped and never
 * changed, so the default build's renderer stays byte-identical.
 *
 * The guard is layout-neutral (`display: contents`) and works on the native control inside it:
 * - it marks the control read-only for assistive technology (`aria-readonly`), and leaves it focusable and enabled;
 * - a press focuses the control and does nothing else: the browser's default (opening the list) is prevented;
 * - a key that would change the value or open the list is prevented; Tab, Escape and shortcuts pass;
 * - a change made anyway (a script choosing for the person, as assistive technology may) is stopped before React
 *   sees it, and the control is put back to the state the design gives it.
 * Nothing is stopped from propagating except that change: the canvas's own selection and the workspace still see
 * every press. Each attempt is said once (SHOWN_PRESS), so the workspace can say why nothing changed.
 */
import { useLayoutEffect, useRef, type FC, type ReactNode } from "react";
import { changesValue, sayShown, type ValueEntry } from "./presentation";

export const ShownGuard: FC<{ component: ValueEntry; label: string | null; restore: (control: HTMLElement) => void; children: ReactNode }> = ({ component, label, restore, children }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const latest = useRef({ component, label, restore });
  latest.current = { component, label, restore };

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const control = () => root.querySelector<HTMLElement>("select, input, textarea");
    const el = control();
    el?.setAttribute("aria-readonly", "true");
    el?.setAttribute("data-presentation", "shown");
    const within = (t: EventTarget | null) => !!el && t instanceof Node && el.contains(t);
    const say = () => sayShown(control(), { component: latest.current.component, label: latest.current.label });

    const press = (e: Event) => {
      if (!within(e.target)) return;
      e.preventDefault();
      control()?.focus({ preventScroll: true });
    };
    const click = (e: Event) => {
      if (!within(e.target)) return;
      e.preventDefault();
      say();
    };
    const key = (e: KeyboardEvent) => {
      if (!within(e.target) || !changesValue(e)) return;
      e.preventDefault();
      say();
    };
    const change = (e: Event) => {
      if (!within(e.target)) return;
      e.stopPropagation();
      const c = control();
      if (c) latest.current.restore(c);
    };
    const opts = { capture: true, passive: false } as const;
    root.addEventListener("pointerdown", press, opts);
    root.addEventListener("mousedown", press, opts);
    root.addEventListener("touchstart", press, opts);
    root.addEventListener("click", click, opts);
    root.addEventListener("keydown", key, opts);
    for (const t of ["beforeinput", "input", "change"]) root.addEventListener(t, change, opts);
    return () => {
      root.removeEventListener("pointerdown", press, opts);
      root.removeEventListener("mousedown", press, opts);
      root.removeEventListener("touchstart", press, opts);
      root.removeEventListener("click", click, opts);
      root.removeEventListener("keydown", key, opts);
      for (const t of ["beforeinput", "input", "change"]) root.removeEventListener(t, change, opts);
    };
  }, []);

  return (
    <span ref={ref} style={{ display: "contents" }} data-presentation="shown" data-shown-component={component}>
      {children}
    </span>
  );
};
