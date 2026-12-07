"use client";

/**
 * V4.1 (K2): what Composer makes, shown rather than described. Projects draws screens from the Sample, live, with the
 * Compositions gallery's own path (C5.md, rules 5 to 8): each picture is the composition's own first example drawn by
 * `instantiate` under Astryx's packaged rules and the canvas's own registry, so it is never better than the canvas. Where
 * a picture cannot be drawn, nothing is drawn in its place.
 *
 * - **A journey** (`ShowcaseJourney`, a first visit): three screens of the Sample's estimate-to-project journey, in
 *   order, as a storyboard. The journey's steps are named in text; the pictures are inert and hidden from assistive
 *   technology, as the gallery's thumbnails are, and nothing in them can be pressed, typed in or focused.
 * - **One screen** (`ShowcaseScreen`, the Sample's card once there are projects): the same, for one composition.
 *
 * The pictures make no claim about a version's standing on this device (approved, withdrawn): they show what the
 * packaged definitions draw. The Sample itself says where each version stands.
 */
import { useEffect, useState } from "react";
import { instantiate, surfaceIdFor, type CompositionDefinition, type Instance } from "@dspack-studio/composer-core/compositions";
import { cardPlan, cardVersion } from "../workspace/gallery";
import { ProtocolCanvas } from "../workspace/protocol-canvas";
import { canvasScopeFor, registryFor } from "../workspace/registries";
import { governorFor, loadLibrary } from "../workspace/runtime";

/** The Sample's estimate-to-project journey, in its order: the Playground's "Convert an estimate to a project" walks it. */
export const JOURNEY = ["estimate-review", "project-setup", "conversion-review"] as const;
const SESSION = "projectsshowcase";
const VERSION = "0.9.1" as const;

type Drawn = { id: string; name: string; instance: Instance };
type Drawing = { catalog: unknown; registry: unknown; drawn: Drawn[] };

/** Draw the named compositions, in order, each by its own first example. Ones that cannot be drawn are left out. */
async function draw(ids: readonly string[]): Promise<Drawing> {
  const governor = await governorFor("none", undefined, VERSION);
  const loaded = await loadLibrary(null, { world: "sample" });
  const catalog = governor.catalog(VERSION);
  const drawn: Drawn[] = [];
  let n = 0;
  for (const id of ids) {
    const entry = loaded.library.entries.find((e) => e.id === id);
    if (!entry) continue;
    const version: CompositionDefinition = cardVersion(entry);
    const plan = cardPlan(version, { withdrawn: false, checksPass: undefined });
    if (!plan.draw || !plan.scenario) continue;
    const r = await instantiate(governor, version, { surfaceId: surfaceIdFor(version.id, SESSION, ++n), data: plan.scenario.data as never });
    if (r.ok) drawn.push({ id, name: version.name, instance: r.instance });
  }
  return { catalog, registry: registryFor("astryx", catalog), drawn };
}

function useDrawing(ids: readonly string[]): Drawing | null | "failed" {
  const [drawing, setDrawing] = useState<Drawing | null | "failed">(null);
  const key = ids.join("|");
  useEffect(() => {
    let live = true;
    draw(key.split("|")).then(
      (d) => live && setDrawing(d),
      () => live && setDrawing("failed"),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return drawing;
}

/** One inert picture: the canvas, scaled down inside a frame. */
function Picture({ drawing, item }: { drawing: Drawing; item: Drawn }) {
  const scope = canvasScopeFor("astryx");
  return (
    <div className="sc-pic__scale" data-project-canvas="showcase" {...scope.attrs} style={{ background: scope.background }}>
      <ProtocolCanvas a2uiVersion={VERSION} catalog={drawing.catalog as never} registry={drawing.registry as never} messages={item.instance.messages as unknown[]} />
    </div>
  );
}

/** A first visit's picture: the Sample's estimate-to-project journey as a storyboard of three screens. */
export function ShowcaseJourney({ onPlayground }: { onPlayground: () => void }) {
  const drawing = useDrawing(JOURNEY);
  const ready = drawing && drawing !== "failed" ? drawing : null;
  const scope = canvasScopeFor("astryx");
  return (
    <figure className="sc" data-testid="projects-showcase" data-state={drawing === null ? "loading" : drawing === "failed" ? "failed" : "shown"}>
      <style>{SHOWCASE_CSS}</style>
      <div className="sc-board">
        {JOURNEY.map((id, i) => {
          const item = ready?.drawn.find((d) => d.id === id);
          return (
            <div key={id} className={`sc-frame sc-frame--${i + 1}`} data-showcase-frame={id} aria-hidden="true" inert style={item ? { background: scope.background } : undefined}>
              {item && ready ? <Picture drawing={ready} item={item} /> : <span className="sc-frame__wait" />}
            </div>
          );
        })}
      </div>
      <figcaption className="sc-cap" data-testid="projects-showcase-caption">
        <ol className="sc-steps" aria-label="The journey's screens">
          {JOURNEY.map((id, i) => (
            <li key={id}>
              <span className="sc-steps__n" aria-hidden="true">
                {i + 1}
              </span>
              {ready?.drawn.find((d) => d.id === id)?.name ?? STEP_NAMES[id]}
            </li>
          ))}
        </ol>
        <p className="sc-cap__text">
          A journey from the Sample, drawn just now with Astryx&rsquo;s own components: an estimate becomes a project. Pictures only; nothing in them runs.{" "}
          <button type="button" className="sc-link" onClick={onPlayground} data-testid="projects-showcase-playground">
            Walk it in the Playground
          </button>
        </p>
      </figcaption>
    </figure>
  );
}

/** The Sample card's picture, once there are projects: one screen, inert. */
export function ShowcaseScreen({ id = "hotel-results" }: { id?: string }) {
  const drawing = useDrawing([id]);
  const ready = drawing && drawing !== "failed" ? drawing : null;
  const item = ready?.drawn[0];
  const scope = canvasScopeFor("astryx");
  return (
    <div className="sc-thumb" data-testid="projects-sample-thumb" aria-hidden="true" inert style={item ? { background: scope.background } : undefined}>
      <style>{SHOWCASE_CSS}</style>
      {item && ready ? <Picture drawing={ready} item={item} /> : <span className="sc-frame__wait" />}
    </div>
  );
}

/** The journey's step names before the pictures arrive (the compositions' own names, as packaged). */
const STEP_NAMES: Record<(typeof JOURNEY)[number], string> = { "estimate-review": "Estimate review", "project-setup": "Project setup", "conversion-review": "Conversion review" };

export const SHOWCASE_CSS = `
.sc { margin: 0; min-width: 0; }
.sc-board { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; padding: 26px 22px 40px; border: 1px solid var(--line); border-radius: 16px; background-color: var(--bg-1); background-image: radial-gradient(color-mix(in srgb, var(--fg-faint) 55%, transparent) 1px, transparent 1px); background-size: 16px 16px; overflow: hidden; }
.sc-frame { --sc: 0.34; position: relative; height: 250px; overflow: hidden; border: 1px solid var(--line); border-radius: 10px; background: var(--bg-2); box-shadow: 0 18px 40px rgba(0,0,0,.28), 0 2px 6px rgba(0,0,0,.16); }
.sc-frame--1 { margin-right: -14%; transform: rotate(-2.5deg); z-index: 1; }
.sc-frame--2 { margin-top: 20px; z-index: 2; }
.sc-frame--3 { margin-top: 40px; margin-left: -14%; transform: rotate(2.5deg); z-index: 3; }
.sc-pic__scale { width: calc(100% / var(--sc, 0.34)); min-height: calc(100% / var(--sc, 0.34)); padding: 26px; box-sizing: border-box; transform: scale(var(--sc, 0.34)); transform-origin: top left; pointer-events: none; }
.sc [data-project-canvas][data-astryx-canvas] > *, .sc-thumb [data-project-canvas][data-astryx-canvas] > * { --fg: currentColor; --line: color-mix(in srgb, currentColor 32%, transparent); --bg-1: color-mix(in srgb, currentColor 5%, transparent); }
.sc-frame__wait { position: absolute; inset: 18px; border-radius: 8px; background: color-mix(in srgb, var(--fg-faint) 16%, transparent); animation: sc-pulse 1.4s ease-in-out infinite; }
@keyframes sc-pulse { 50% { opacity: .45; } }
.sc-cap { margin-top: 14px; display: grid; gap: 8px; }
.sc-steps { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.sc-steps li { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 4px; font-size: 13px; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-radius: 999px; }
.sc-steps li + li::before { content: ""; }
.sc-steps__n { display: inline-grid; place-items: center; width: 20px; height: 20px; font-size: 11px; font-weight: 600; color: var(--green-bright); background: var(--green-glow); border-radius: 50%; }
.sc-cap__text { margin: 0; max-width: 64ch; font-size: 13px; line-height: 1.55; color: var(--fg-dim); }
.sc-link { display: inline; padding: 0; font: inherit; color: var(--green-bright); background: none; border: 0; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.sc-link:hover { color: var(--fg); }
.sc-link:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; border-radius: 2px; }
.sc-thumb { --sc: 0.4; position: relative; height: 150px; margin: -18px -20px 6px; overflow: hidden; border-bottom: 1px solid var(--line); border-radius: 9px 9px 0 0; background: var(--bg-2); }
@media (max-width: 720px) {
  .sc-board { padding: 18px 14px 44px; }
  .sc-frame { --sc: 0.22; height: 180px; }
  .sc-frame--2 { margin-top: 14px; }
  .sc-frame--3 { margin-top: 28px; }
}
@media (max-width: 480px) {
  .sc-steps li { font-size: 12px; }
  .sc-link { display: flex; align-items: center; width: fit-content; min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) { .sc-frame__wait { animation: none; } }
@media (forced-colors: active) { .sc-frame { border: 1px solid CanvasText; } }
`;
