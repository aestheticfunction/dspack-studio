/**
 * V6 close, B4: where a toast is said instead of floating.
 *
 * While a draft is on Build's stage, its Keep bar holds a place for the toast in the bar's own flow, so a toast (the
 * project's "Opened …", a confirmation) covers nothing: not the bar's buttons, not the artboard, not the Inspector, not
 * the focused control. The draft's stage registers that place here; the toast (notices.tsx) is drawn in it while it
 * exists, and floats at the window's foot otherwise.
 */
import { useEffect, useState } from "react";

type Listener = (el: HTMLElement | null) => void;
let dock: HTMLElement | null = null;
const listeners = new Set<Listener>();

/** The place a toast is said in, or null when there is none. */
export function setToastDock(el: HTMLElement | null): void {
  dock = el;
  for (const l of listeners) l(el);
}

/** Give the place up, only if it is still this one: a newer stage may have registered its own first. */
export function releaseToastDock(el: HTMLElement | null): void {
  if (el && dock === el) setToastDock(null);
}

export function useToastDock(): HTMLElement | null {
  const [el, setEl] = useState<HTMLElement | null>(dock);
  useEffect(() => {
    listeners.add(setEl);
    setEl(dock);
    return () => {
      listeners.delete(setEl);
    };
  }, []);
  return el;
}
