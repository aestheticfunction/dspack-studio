"use client";

/**
 * V5-5: Build draws with the workspace's registry everywhere (V5.0 section 12, criteria 10 and 11; the V4.1 and C5
 * review's B2). Starting points, results, the artboard, the strip, the overview, the picker, the list and Walk through
 * all go through `drawScreen` and the registry Compositions draws with (../../workspace/registries.ts), so a shadcn/ui
 * switch, checkbox, radio group or text area is drawn as the design system's own control, in the shown mode where C5
 * says so, and a Select is operable only in the bound case C5 allows. No new renderer.
 *
 * Thumbnails follow the gallery's rule (gallery-view.tsx): inert and hidden from assistive technology, nothing
 * focusable inside, no announcement from inside (a live region drawn inside is silenced: see useHushed). They are
 * mounted only near the visible area.
 */
// The stylesheet of shadcn/ui's form controls, as Compositions loads it (library.tsx): the registry below draws them.
import "@dspack-studio/shadcn-form-renderers/styles.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { A2uiCanvas } from "@dspack-studio/a2ui-ingest";
import { useComposer, type BuildTurn } from "../../../app/state";
import { CanvasFrame } from "../../../app/canvas-frame";
import { browserEmit } from "../../../app/validation";
import { componentsIn, wireframeLabel } from "../../workspace/gallery";
import { canvasScopeFor, registryFor, wireframedNames } from "../../workspace/registries";

export type Emitted = { messages: unknown[]; catalog: unknown };
/** A screen as drawn: its messages, or why the design system refuses it now. */
export type Drawn = { ok: true; emitted: Emitted } | { ok: false; reason: string; casualties: string[] };

const drawnBy = new WeakMap<object, WeakMap<object, Map<string, Drawn>>>();

/**
 * Emit one screen through the browser's pipeline (the path a build's result is drawn with), once per contract,
 * profile and key. A screen the design system refuses (a declared casualty, or a gate that fails) is not drawn.
 */
export function drawScreen(contract: Record<string, unknown> | null | undefined, profile: Record<string, unknown> | null | undefined, key: string, surface: unknown): Drawn {
  if (!contract || !profile || !surface) return { ok: false, reason: "There is nothing to draw.", casualties: [] };
  let byProfile = drawnBy.get(contract);
  if (!byProfile) drawnBy.set(contract, (byProfile = new WeakMap()));
  let cache = byProfile.get(profile);
  if (!cache) byProfile.set(profile, (cache = new Map()));
  const hit = cache.get(key);
  if (hit) return hit;
  let drawn: Drawn;
  try {
    const result = browserEmit(contract, profile, [{ name: key, surface }]);
    const s = result.surfaces[0];
    if (s?.messages && s.messages.length) drawn = { ok: true, emitted: { messages: s.messages, catalog: result.catalog } };
    else {
      const error = String(s?.error ?? "");
      drawn = { ok: false, reason: error, casualties: [...error.matchAll(/component '([\w-]+)' is a declared casualty/g)].map((m) => m[1]!) };
    }
  } catch (e) {
    drawn = { ok: false, reason: e instanceof Error ? e.message : String(e), casualties: [] };
  }
  cache.set(key, drawn);
  return drawn;
}

/** Why a screen is refused, in plain words; the rule itself stays under Technical details. */
export function refusalWords(drawn: Drawn, system: string): string {
  if (drawn.ok) return "";
  if (drawn.casualties.length) return `It uses ${drawn.casualties.join(", ")}, which ${system} can’t draw here, so nothing is drawn.`;
  return `It doesn’t pass ${system}’s rules now, so nothing is drawn.`;
}

/**
 * The V5 review, condition V3: whether a screen is drawn natively, partly as a wireframe or wholly as one, in the words
 * Compositions' gallery uses (gallery.ts, wireframeLabel), so a dashed box is never taken for the design system's own
 * component. Read once per screen and registry.
 */
const drawnAsBy = new WeakMap<object, Map<string, ReturnType<typeof wireframeLabel>>>();
export function drawnAs(drawn: Drawn | null, registryId: string | undefined): ReturnType<typeof wireframeLabel> {
  if (!drawn?.ok) return null;
  const key = drawn.emitted.messages as object;
  let byRegistry = drawnAsBy.get(key);
  if (!byRegistry) drawnAsBy.set(key, (byRegistry = new Map()));
  const id = registryId ?? "";
  if (!byRegistry.has(id)) byRegistry.set(id, wireframeLabel(componentsIn(drawn.emitted.messages), new Set(wireframedNames(registryId, drawn.emitted.catalog))));
  return byRegistry.get(id)!;
}

/** What a wireframe note says beside a screen drawn partly or wholly as one. */
export function wireframeWords(label: NonNullable<ReturnType<typeof wireframeLabel>>, system: string): string {
  return label === "Drawn as a wireframe"
    ? `Drawn as a wireframe: ${system} has no drawing here for what this screen uses.`
    : `Partly a wireframe: the dashed boxes stand for components ${system} has no drawing for here.`;
}

/**
 * A canvas draws the messages it was mounted with: given another screen's messages in place, it keeps the first. So
 * each drawing is keyed by the screen it draws (its emitted messages, which are cached per screen), and a different
 * screen in the same place, such as the next step on the artboard, is drawn afresh.
 */
const drawingKeys = new WeakMap<object, number>();
let lastDrawingKey = 0;
function drawingKey(emitted: Emitted): number {
  let key = drawingKeys.get(emitted);
  if (key === undefined) drawingKeys.set(emitted, (key = ++lastDrawingKey));
  return key;
}

/** The project's preview registry: the same choice Compositions' canvas makes. */
export function useRegistryId(): string | undefined {
  return useComposer().manifest?.previewRegistry as string | undefined;
}

/**
 * One screen, drawn at its real size. `operable` false draws it inert: readable, never pressed or typed into.
 *
 * The V5 review's integration checks: the frame is F1's (../../../app/canvas-frame.tsx), as Preview's and Build's are,
 * so a screen wider than the stage (at 320 px, the invitation dialog's row of buttons) scrolls sideways inside its
 * frame, a control taking focus there is scrolled fully into view, and a frame whose overflow holds no control is a
 * named region a keyboard can reach. A screen that fits is a plain frame. In Walk through the screen is also a group
 * named for it, around the frame.
 */
export function ScreenCanvas({
  emitted,
  registryId,
  operable,
  onAction,
  testId,
  label,
}: {
  emitted: Emitted;
  registryId: string | undefined;
  operable: boolean;
  onAction?: (action: unknown) => void;
  testId?: string;
  label?: string;
}) {
  const scope = canvasScopeFor(registryId);
  const frame = (
    <CanvasFrame
      className="bw-canvas"
      data-testid={testId}
      data-project-canvas="build"
      {...scope.attrs}
      label={`${label ?? "Screen"} canvas`}
      style={{ background: scope.background }}
      inert={!operable || undefined}
    >
      <A2uiCanvas key={drawingKey(emitted)} catalog={emitted.catalog as never} registry={registryFor(registryId, emitted.catalog)} messages={emitted.messages as never} onAction={(a: unknown) => onAction?.(a)} />
    </CanvasFrame>
  );
  return label ? (
    <div role="group" aria-label={label} className="bw-screen">
      {frame}
    </div>
  ) : (
    frame
  );
}

/**
 * A thumbnail: the screen drawn live by the same registry, scaled, inert and hidden from assistive technology. `near`
 * says whether it is close enough to the visible area to be mounted; otherwise only its frame is drawn.
 */
const LIVE = '[aria-live]:not([aria-live="off"]), [role="alert"], [role="status"], [role="log"]';
const LIVE_ROLES = new Set(["alert", "status", "log"]);

/**
 * A picture says nothing. A design system's Alert or status message is a live region where it is used; drawn in a
 * thumbnail it is silenced as it appears (its role removed, its live setting off), on top of the thumbnail being
 * hidden and inert, so no browser or assistive technology can announce it.
 */
function useHushed() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const hush = () => {
      for (const el of root.querySelectorAll(LIVE)) {
        el.setAttribute("aria-live", "off");
        if (LIVE_ROLES.has(el.getAttribute("role") ?? "")) el.setAttribute("role", "none");
      }
    };
    hush();
    const watch = new MutationObserver(hush);
    watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "aria-live"] });
    return () => watch.disconnect();
  }, []);
  return ref;
}

export function Thumb({ drawn, registryId, near = true, sentence, style, testId }: { drawn: Drawn | null; registryId: string | undefined; near?: boolean; sentence?: string; style?: CSSProperties; testId?: string }) {
  const scope = canvasScopeFor(registryId);
  const hushed = useHushed();
  return (
    <div ref={hushed} className="bw-thumb" aria-hidden="true" inert data-testid={testId} data-mounted={drawn?.ok && near ? "true" : "false"} style={drawn?.ok ? { background: scope.background, ...style } : style}>
      {drawn?.ok && near ? (
        <div className="bw-thumb__scale" data-project-canvas="thumb" {...scope.attrs} style={{ background: scope.background }}>
          <A2uiCanvas key={drawingKey(drawn.emitted)} catalog={drawn.emitted.catalog as never} registry={registryFor(registryId, drawn.emitted.catalog)} messages={drawn.emitted.messages as never} onAction={() => undefined} />
        </div>
      ) : sentence ? (
        <p className="bw-thumb__sentence">{sentence}</p>
      ) : (
        <div className={`bw-thumb__blank${drawn && !drawn.ok ? " bw-thumb__blank--refused" : ""}`} />
      )}
    </div>
  );
}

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

/** A lazily mounted thumbnail: its frame is always drawn; the picture only near the visible area. */
export function LazyThumb(props: { drawn: Drawn | null; registryId: string | undefined; sentence?: string; margin?: number; testId?: string; children?: ReactNode }) {
  const [ref, near] = useNear<HTMLDivElement>(props.margin ?? 160);
  return (
    <div ref={ref} className="bw-lazy">
      <Thumb drawn={props.drawn} registryId={props.registryId} near={near} sentence={props.sentence} testId={props.testId} />
    </div>
  );
}

/**
 * A build's result, drawn by the workspace's registry (V5.0 criterion 10). The default build's Build keeps its own
 * canvas; an experimental build's TurnBlock draws this one instead. Same test id and frame as the default's.
 */
export function TurnCanvas({ turn }: { turn: BuildTurn }) {
  const { contract, profile } = useComposer();
  const registryId = useRegistryId();
  const drawn = turn.progress.surface ? drawScreen(contract, profile, `build-${turn.id}`, turn.progress.surface) : null;
  if (!drawn?.ok) return null;
  const scope = canvasScopeFor(registryId);
  return (
    <CanvasFrame
      data-testid={`build-canvas-${turn.id}`}
      data-project-canvas="build"
      {...scope.attrs}
      label={`Turn ${turn.id} result canvas`}
      style={{ border: "1px solid var(--line)", borderRadius: 4, padding: 16, marginTop: 8, background: scope.background }}
    >
      <A2uiCanvas catalog={drawn.emitted.catalog as never} registry={registryFor(registryId, drawn.emitted.catalog)} messages={drawn.emitted.messages as never} onAction={() => undefined} />
    </CanvasFrame>
  );
}
