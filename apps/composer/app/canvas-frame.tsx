"use client";

/**
 * The frame around a canvas that draws a governed surface (Preview's and Build's). It contains what it draws: a
 * surface wider than the frame, which at a phone's width can happen (a row of buttons a design system will not wrap,
 * a form row), scrolls sideways inside the frame instead of pushing the whole page wider (F1).
 *
 * Only while it overflows. A frame whose surface fits is exactly the frame it was: no scroll box, no tab stop, no
 * landmark. That is deliberate, not an economy: a scroll box paints its content snapped to whole pixels, so making
 * every frame one would shift hairlines by a pixel wherever a frame sits at a fractional position, on surfaces that
 * need no correction. The overflow is set on the element directly, from the observers, which run before the browser
 * paints, so a wide surface is never drawn uncontained first.
 *
 * Content inside the frame stays reachable. A control that takes focus is scrolled fully into the frame's view, focus
 * ring included: Chromium leaves a focused control where it is when part of it already shows, which would leave the
 * end of a wide button clipped. Only the frame's own sideways scroll moves. Where the overflow holds no control (a line
 * of text, a figure), the frame itself is a named, focusable region while it overflows, so a keyboard can reach it and
 * scroll it with the arrow keys. The frame's padding keeps a design system's focus rings and shadows inside the box.
 *
 * docs/repositioning/d1-publication/f1/F1.md.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

type FrameProps = Omit<HTMLAttributes<HTMLDivElement>, "style" | "children" | "tabIndex" | "role" | "aria-label"> & {
  /** What the region is called while it scrolls, e.g. "Order summary canvas". */
  label: string;
  /** The frame's look. Its sideways overflow is the frame's own to set, so `overflowX` is not accepted. */
  style?: Omit<CSSProperties, "overflow" | "overflowX">;
  children: ReactNode;
  /** Data attributes (the design system's canvas scope) pass through unchanged. */
  [data: `data-${string}`]: string | undefined;
};

/** Room kept beside a focused control for its focus ring (shadcn/ui's is 3px). */
const FOCUS_MARGIN = 4;

export function CanvasFrame({ label, style, children, ...rest }: FrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    // The width the content needs reads the same whether or not the frame scrolls.
    const check = () => {
      const wide = frame.scrollWidth > frame.clientWidth;
      frame.style.overflowX = wide ? "auto" : "";
      setOverflows(wide);
    };
    check();
    // The frame's width follows the window; its content's width follows what the canvas draws.
    const resize = new ResizeObserver(check);
    resize.observe(frame);
    const watchChildren = () => {
      for (const child of frame.children) resize.observe(child);
    };
    watchChildren();
    const mutation = new MutationObserver(() => {
      watchChildren();
      check();
    });
    mutation.observe(frame, { childList: true, subtree: true, characterData: true });
    // A web font arriving can widen text without changing the DOM.
    document.fonts?.addEventListener("loadingdone", check);
    // A control inside takes focus: show all of it, its focus ring too, by scrolling the frame alone.
    const reveal = (event: FocusEvent) => {
      const target = event.target;
      if (target === frame || !(target instanceof Element) || frame.scrollWidth <= frame.clientWidth) return;
      const box = frame.getBoundingClientRect();
      const control = target.getBoundingClientRect();
      const left = box.left + frame.clientLeft + FOCUS_MARGIN;
      const right = box.left + frame.clientLeft + frame.clientWidth - FOCUS_MARGIN;
      // A control wider than the frame shows its start.
      const by = control.left < left ? control.left - left : control.right > right ? Math.min(control.right - right, control.left - left) : 0;
      if (by) frame.scrollLeft += by;
    };
    frame.addEventListener("focusin", reveal);
    return () => {
      resize.disconnect();
      mutation.disconnect();
      document.fonts?.removeEventListener("loadingdone", check);
      frame.removeEventListener("focusin", reveal);
    };
  }, []);

  return (
    <div ref={ref} {...rest} style={style} {...(overflows ? { tabIndex: 0, role: "region", "aria-label": label } : {})}>
      {children}
    </div>
  );
}
