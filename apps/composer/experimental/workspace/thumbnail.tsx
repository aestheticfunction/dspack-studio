"use client";

/**
 * V6a: one Thumbnail for every picture the workspace draws small (docs/repositioning/d1-publication/v6/V6.0.md,
 * section 8). Build's starting points, list, strip, Overview, picker and Inspector, the Compositions gallery, and the
 * Projects page's Sample pictures all draw through it, and so will Design system's specimens and the Agents cards. Each
 * site keeps its frame's size and scale in its own class; what a thumbnail is, is decided here once.
 *
 * Invariants (section 8):
 *  1. Real governed rendering: the surface is drawn by the canvas's own renderer and registry, never as an image.
 *  2. Inert: the frame has `inert`.
 *  3. Nothing focusable inside: besides `inert`, every descendant that could take focus leaves the tab order.
 *  4. Hidden from assistive technology: `aria-hidden` on the frame; the card outside names it.
 *  5. Silent: live regions and the status, alert and log roles are neutralized as they appear.
 *  6. No dialog semantics, no side effects: `dialog` and `alertdialog` roles and `aria-modal` are removed; a dialog is a
 *     picture. Nothing inside can take focus (inert), actions go nowhere, and nothing outside the frame is touched.
 *  7. Private data stays out: a thumbnail draws the messages its site gives it, the surface's own example data; it
 *     captures, caches and stores nothing.
 *  8. Honest states: a picture, preparing (a skeleton), refused, unavailable, a waiting step's sentence, or nothing.
 *     A corner tag says when part of a picture is a wireframe. Words are drawn only where the card beside the picture
 *     does not already say them.
 *  9. On demand: mounted only near the visible area, and at most four drawing at once, in view order.
 *
 * Fitting: a picture is drawn at its site's scale, fit to the frame's width and top-aligned. When what is drawn holds
 * a dialog, the picture is scaled and moved so that the dialog's drawn bounds, its actions included, fit inside the
 * frame, centred over a dimmed page. The bounds are measured from the drawing, never assumed. A site that shows one
 * component at a time (a design system's specimens) may ask for `fit="content"`: what is drawn is then scaled to fill
 * the frame, never beyond its own size, and centred, so a small control is not a speck in a large frame.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { ProtocolCanvas } from "./protocol-canvas";

/** What a thumbnail draws: a governed surface's messages, with the catalog and registry its canvas uses. */
export interface ThumbnailPicture {
  catalog: unknown;
  registry: Registry;
  messages: readonly unknown[];
  a2uiVersion?: "0.9.1" | "1.0";
  /** Changes when a different surface is drawn in the same place, so the canvas is drawn afresh. */
  drawingKey: string | number;
}

export type ThumbnailContent =
  | { kind: "picture"; picture: ThumbnailPicture; tag?: string | null }
  | { kind: "preparing" }
  | { kind: "refused"; words?: string; detail?: string }
  | { kind: "unavailable"; words?: string; detail?: string }
  | { kind: "waiting"; sentence: string }
  | { kind: "blank" };

export interface ThumbnailProps {
  content: ThumbnailContent;
  /** The site's frame class: its size, border and radius. */
  className: string;
  /** The site's scale class: how large the surface is laid out and how far it is scaled down. */
  scaleClassName: string;
  /** The site's class for a state without a picture (a refused hatch, a blank), with `--refused` and so on added. */
  blankClassName?: string;
  /** The site's class for a waiting step's sentence. */
  sentenceClassName?: string;
  /** `data-project-canvas` on the drawing, as each site has always named it. */
  canvas: string;
  /** The design system's canvas scope: its data attributes and background. */
  scope: { attrs: Record<string, string>; background?: string };
  testId?: string;
  /** How far beyond the visible area a picture is mounted, in px. */
  margin?: number;
  style?: CSSProperties;
  /** Further data attributes the site has always set on its frame (`data-state`, `data-showcase-frame`). */
  data?: Record<`data-${string}`, string | undefined>;
  /**
   * "width" (the default): drawn at the site's scale, fit to the frame's width and top-aligned. "content": what is
   * drawn is measured and scaled to fit the frame whole, at most at its own size, and centred. A dialog is framed
   * whole either way.
   */
  fit?: "width" | "content";
}

/**
 * A canvas draws the messages it was mounted with: given another surface's messages in place, it keeps the first. So
 * each drawing is keyed by the object it draws (a surface's messages, which each site caches per surface), and a
 * different surface in the same place is drawn afresh.
 */
const drawingKeys = new WeakMap<object, number>();
let lastDrawingKey = 0;
export function drawingKeyOf(drawn: object): number {
  let key = drawingKeys.get(drawn);
  if (key === undefined) drawingKeys.set(drawn, (key = ++lastDrawingKey));
  return key;
}

/* ------------------------------------------------ near view ------------------------------------------------ */

/**
 * Whether an element is within `margin` px of its scroller's visible area, kept current: what decides whether a
 * thumbnail is mounted. Without IntersectionObserver everything is near.
 */
export function useNear<T extends HTMLElement>(margin: number): [(el: T | null) => void, boolean] {
  const [el, setEl] = useState<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    let root: HTMLElement | null = el.parentElement;
    while (root && !/(auto|scroll)/.test(getComputedStyle(root).overflowX + getComputedStyle(root).overflowY)) root = root.parentElement;
    const io = new IntersectionObserver((entries) => setNear(entries.some((e) => e.isIntersecting)), { root, rootMargin: `${margin}px` });
    io.observe(el);
    return () => io.disconnect();
  }, [el, margin]);
  return [setEl, near];
}

/* ------------------------------------------------ the queue ------------------------------------------------ */

/** At most this many thumbnails draw at once (section 8, invariant 9); the rest wait in view order. */
export const DRAWING_AT_ONCE = 4;
/** A drawing that shows nothing after this long gives its place to the next, so one surface cannot hold the queue. */
const GIVE_WAY_MS = 1200;

type Ticket = { el: HTMLElement; grant: () => void };
const waiting = new Set<Ticket>();
let drawing = 0;

function inViewOrder(a: Ticket, b: Ticket) {
  const ra = a.el.getBoundingClientRect();
  const rb = b.el.getBoundingClientRect();
  return Math.round(ra.top) - Math.round(rb.top) || ra.left - rb.left;
}

/**
 * V6 close W5: whether a dialog is open over the page and `el` is behind it. A picture behind New… would only repeat what
 * the dialog shows, so it waits until the dialog closes; the dialog's own pictures draw. A dialog drawn inside a
 * thumbnail is a picture, not a dialog, and does not count.
 */
function behindOpenDialog(el: HTMLElement): boolean {
  for (const dialog of document.querySelectorAll<HTMLElement>('[aria-modal="true"]')) {
    if (dialog.closest("[data-thumbnail]") || dialog.getClientRects().length === 0) continue;
    if (!dialog.contains(el)) return true;
  }
  return false;
}

let recheck: ReturnType<typeof setTimeout> | null = null;

function pump() {
  let blocked = false;
  for (const next of [...waiting].sort(inViewOrder)) {
    if (drawing >= DRAWING_AT_ONCE) break;
    if (behindOpenDialog(next.el)) {
      blocked = true;
      continue;
    }
    waiting.delete(next);
    drawing++;
    next.grant();
  }
  // A picture held behind a dialog is looked at again shortly: the dialog closing changes nothing the queue sees.
  if (blocked && recheck === null)
    recheck = setTimeout(() => {
      recheck = null;
      pump();
    }, 250);
}

/** Ask for a place to draw. Returns a release that gives the place back (or leaves the queue), once. */
function requestDrawing(el: HTMLElement, onGrant: () => void): () => void {
  let granted = false;
  let done = false;
  const ticket: Ticket = {
    el,
    grant: () => {
      granted = true;
      onGrant();
    },
  };
  waiting.add(ticket);
  // Granting sets state in the thumbnail; never during another component's render.
  queueMicrotask(pump);
  return () => {
    if (done) return;
    done = true;
    if (granted) {
      drawing--;
      queueMicrotask(pump);
    } else waiting.delete(ticket);
  };
}

/* ------------------------------------------------ quiet ------------------------------------------------ */

const LIVE = '[aria-live]:not([aria-live="off"]), [role="alert"], [role="status"], [role="log"]';
const LIVE_ROLES = new Set(["alert", "status", "log"]);
const DIALOG = '[role="dialog"], [role="alertdialog"], [aria-modal]';
const TABBABLE = 'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"], audio[controls], video[controls]';

/** Invariants 3, 5 and 6 on everything drawn inside `root`; idempotent, so it can run on every change. */
function quieten(root: HTMLElement) {
  for (const el of root.querySelectorAll(LIVE)) {
    if (el.getAttribute("aria-live") !== "off") el.setAttribute("aria-live", "off");
    if (LIVE_ROLES.has(el.getAttribute("role") ?? "")) el.setAttribute("role", "none");
  }
  for (const el of root.querySelectorAll(DIALOG)) {
    const role = el.getAttribute("role");
    if (role === "dialog" || role === "alertdialog") {
      el.setAttribute("data-thumb-dialog", role);
      el.setAttribute("role", "none");
    }
    if (el.hasAttribute("aria-modal")) el.removeAttribute("aria-modal");
  }
  for (const el of root.querySelectorAll(TABBABLE)) if (el.getAttribute("tabindex") !== "-1") el.setAttribute("tabindex", "-1");
}

/* ------------------------------------------------ fitting ------------------------------------------------ */

type Fit = { x: number; y: number; s: number; mode: "dialog" | "content" } | null;

/** A box drawn inside `scale`, in its own layout units, whatever transform it is drawn with. */
type Box = { x: number; y: number; w: number; h: number };

/** The transform that frames `box` (in `scale`'s layout units) whole inside `frame`, centred, never above `cap`. */
function frameBox(frame: HTMLElement, box: Box, cap: number, mode: "dialog" | "content"): Fit {
  const fw = frame.clientWidth;
  const fh = frame.clientHeight;
  if (!fw || !fh || box.w < 1 || box.h < 1) return null;
  const pad = Math.max(4, Math.min(fw, fh) * 0.06);
  const s = Math.min((fw - 2 * pad) / box.w, (fh - 2 * pad) / box.h, cap);
  return { s, x: (fw - s * box.w) / 2 - s * box.x, y: (fh - s * box.h) / 2 - s * box.y, mode };
}

/** How far `scale` is drawn from its layout size just now, or 0 when it is not laid out. */
function drawnScale(scale: HTMLElement): number {
  const sRect = scale.getBoundingClientRect();
  return scale.offsetWidth && sRect.width ? sRect.width / scale.offsetWidth : 0;
}

/**
 * The transform that fills `frame` with what is drawn in `scale`, at most at its own size: the union of the drawn
 * elements' bounds, measured from the drawing.
 */
function contentFit(frame: HTMLElement, scale: HTMLElement): Fit {
  const now = drawnScale(scale);
  if (!now) return null;
  const sRect = scale.getBoundingClientRect();
  let l = Infinity;
  let t = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (const el of scale.children) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    l = Math.min(l, rect.left);
    t = Math.min(t, rect.top);
    r = Math.max(r, rect.right);
    b = Math.max(b, rect.bottom);
  }
  if (!Number.isFinite(l)) return null;
  return frameBox(frame, { x: (l - sRect.left) / now, y: (t - sRect.top) / now, w: (r - l) / now, h: (b - t) / now }, 1, "content");
}

/**
 * The transform that frames the largest dialog drawn in `scale` whole inside `frame`, or null when nothing drawn is a
 * dialog. Measured from the drawing: the scale element's own layout width against its drawn width gives its scale, so
 * the result is the same whatever transform is applied when it is measured.
 */
function dialogFit(frame: HTMLElement, scale: HTMLElement): Fit {
  const dialogs = [...scale.querySelectorAll<HTMLElement>("[data-thumb-dialog]")];
  const now = drawnScale(scale);
  if (!now) return null;
  const sRect = scale.getBoundingClientRect();
  let best: Box | null = null;
  for (const d of dialogs) {
    const r = d.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const box = { x: (r.left - sRect.left) / now, y: (r.top - sRect.top) / now, w: r.width / now, h: r.height / now };
    if (!best || box.w * box.h > best.w * best.h) best = box;
  }
  return best ? frameBox(frame, best, 1, "dialog") : null;
}

const sameFit = (a: Fit, b: Fit) => (a === null || b === null ? a === b : a.mode === b.mode && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.s - b.s) < 0.001);

/* ------------------------------------------------ the Thumbnail ------------------------------------------------ */

type Phase = "far" | "queued" | "drawing" | "drawn";

/** Whether anything has been drawn yet: text, or more than the canvas's own wrappers. */
const hasDrawn = (scale: HTMLElement) => (scale.textContent ?? "").trim().length > 0 || scale.querySelector("input, textarea, select, svg, img, [data-wire]") !== null;

export function Thumbnail({ content, className, scaleClassName, blankClassName, sentenceClassName, canvas, scope, testId, margin = 160, style, data, fit: fitMode = "width" }: ThumbnailProps) {
  const [nearRef, near] = useNear<HTMLDivElement>(margin);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef<HTMLDivElement | null>(null);
  const picture = content.kind === "picture" ? content.picture : null;
  const key = picture ? picture.drawingKey : null;
  const [state, setState] = useState<{ key: string | number | null; phase: Phase }>({ key: null, phase: "far" });
  const phase: Phase = !picture || !near ? "far" : state.key === key ? state.phase : "queued";
  const [fit, setFit] = useState<Fit>(null);

  const setFrame = useCallback(
    (el: HTMLDivElement | null) => {
      frameRef.current = el;
      nearRef(el);
    },
    [nearRef],
  );

  // Invariant 9: a picture near view asks for a place to draw ...
  const releaseRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const el = frameRef.current;
    if (!picture || !near || !el) return;
    let live = true;
    const release = requestDrawing(el, () => {
      if (live) setState({ key, phase: "drawing" });
    });
    releaseRef.current = release;
    return () => {
      live = false;
      release();
      releaseRef.current = null;
      // Out of view, or another surface: drawn afresh, through the queue, when it comes back.
      setState({ key: null, phase: "far" });
    };
    // The picture is identified by its key; a new object with the same key is the same drawing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, near]);

  // ... and gives it back once something is drawn, or after a while if nothing shows.
  useEffect(() => {
    const scale = scaleRef.current;
    if (phase !== "drawing" || !scale) return;
    let given = false;
    const finish = () => {
      if (given) return;
      given = true;
      watch.disconnect();
      clearTimeout(timer);
      releaseRef.current?.();
      setState({ key, phase: "drawn" });
    };
    const watch = new MutationObserver(() => {
      if (hasDrawn(scale)) finish();
    });
    watch.observe(scale, { subtree: true, childList: true, characterData: true });
    const timer = setTimeout(finish, GIVE_WAY_MS);
    if (hasDrawn(scale)) finish();
    return () => {
      given = true;
      watch.disconnect();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, key]);

  // Invariants 3, 5 and 6, and the dialog's framing, kept true as the drawing changes.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let frameReq = 0;
    const refit = () => {
      cancelAnimationFrame(frameReq);
      frameReq = requestAnimationFrame(() => {
        const scale = scaleRef.current;
        const next = scale ? (dialogFit(frame, scale) ?? (fitMode === "content" ? contentFit(frame, scale) : null)) : null;
        setFit((was) => (sameFit(was, next) ? was : next));
      });
    };
    const apply = () => {
      quieten(frame);
      refit();
    };
    apply();
    const watch = new MutationObserver(apply);
    watch.observe(frame, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "aria-live", "aria-modal", "tabindex"] });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refit);
    resize?.observe(frame);
    // A drawing measured before the design system's font arrives is measured again when it has.
    let live = true;
    if (fitMode === "content") void document.fonts?.ready.then(() => live && refit());
    return () => {
      live = false;
      watch.disconnect();
      resize?.disconnect();
      cancelAnimationFrame(frameReq);
    };
    // The fit mode is the site's, fixed for the thumbnail's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mounted = phase === "drawing" || phase === "drawn";
  const kind = content.kind;
  const blank = (modifier: string, children?: ReactNode) => (
    <div className={`${blankClassName ? `${blankClassName} ${blankClassName}--${modifier} ` : ""}th__state th__state--${modifier}`}>{children}</div>
  );

  let inside: ReactNode;
  if (content.kind === "picture") {
    inside = (
      <>
        {mounted && picture ? (
          <div
            ref={scaleRef}
            className={`th__scale ${scaleClassName}`}
            data-project-canvas={canvas}
            {...scope.attrs}
            style={{ background: scope.background, ...(fit ? { transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})`, transformOrigin: "0 0" } : null) }}
          >
            <ProtocolCanvas key={picture.drawingKey} a2uiVersion={picture.a2uiVersion ?? "0.9.1"} catalog={picture.catalog as never} registry={picture.registry} messages={picture.messages as unknown[]} onAction={() => undefined} />
          </div>
        ) : (
          blank("preparing", near ? <span className="th__skeleton" /> : null)
        )}
        {content.tag && (
          <span className="th__tag" data-thumbnail-tag="">
            {content.tag}
          </span>
        )}
      </>
    );
  } else if (content.kind === "preparing") inside = blank("loading", <span className="th__skeleton" />);
  else if (content.kind === "refused" || content.kind === "unavailable")
    inside = blank(
      content.kind,
      content.words ? (
        <>
          <span className="th__words">{content.words}</span>
          {content.detail && <span className="th__detail">{content.detail}</span>}
        </>
      ) : null,
    );
  else if (content.kind === "waiting") inside = <p className={`${sentenceClassName ?? ""} th__sentence`}>{content.sentence}</p>;
  else inside = blank("blank");

  return (
    <div
      ref={setFrame}
      className={`th ${className}`}
      aria-hidden="true"
      inert
      data-testid={testId}
      data-thumbnail={kind}
      data-thumbnail-phase={kind === "picture" ? phase : undefined}
      data-mounted={mounted ? "true" : "false"}
      data-thumb-fit={fit ? fit.mode : undefined}
      {...data}
      style={kind === "picture" ? { background: scope.background, ...style } : style}
    >
      {inside}
    </div>
  );
}
