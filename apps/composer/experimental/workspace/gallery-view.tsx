"use client";

/**
 * V4: the Compositions gallery. Every composition in the context as a card: a thumbnail drawn by the canvas's own
 * pipeline and registry, inert and hidden from assistive technology (it repeats nothing a person needs), its name,
 * summary and versions, and, where nothing is drawn, why not (gallery.ts says what may be drawn). A card opens the
 * composition in the editor; the editor's toolbar comes back here.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { instantiate, surfaceIdFor, versionKey, type CompositionDefinition, type Governor, type Instance } from "@dspack-studio/composer-core/compositions";
import { cardPlan, cardVersion, componentsIn, thumbNote, wireframeLabel, type ThumbState } from "./gallery";
import { SHELL_CSS } from "../shell/shell-ui";
import { Thumbnail, drawingKeyOf, type ThumbnailContent } from "./thumbnail";
import { canvasScopeFor, registryFor, wireframeFallbackNames } from "./registries";

type Entry = { id: string; approved?: CompositionDefinition | null; versions: readonly CompositionDefinition[] };
type Drawn = { state: ThumbState; instance?: Instance; wire?: string | null };

/** One session name for every thumbnail: its surfaces are the gallery's own, never a host's. */
const SESSION = "gallerythumbnails";

/** What a version's card shows: its picture's content for the shared Thumbnail, why nothing is drawn, and its wireframe tag. */
export interface CardPicture {
  content: ThumbnailContent;
  state: ThumbState;
  wire: string | null;
}

/**
 * The pictures of composition versions' cards, shared by the Compositions gallery and Agents (V6d): each version that
 * may be drawn (gallery.ts) is drawn, one after another, through the canvas's own pipeline (`instantiate`) under the
 * packaged rules, with the canvas's registry. What a picture is, and when it mounts, is the shared Thumbnail's.
 */
export function useCardPictures({
  versions,
  facts,
  governor,
  a2uiVersion,
  reference,
}: {
  versions: readonly CompositionDefinition[];
  facts: (v: CompositionDefinition) => { withdrawn: boolean; checksPass: boolean | undefined; unreadable?: boolean };
  governor: Governor;
  a2uiVersion: "0.9.1" | "1.0";
  reference: "astryx" | "shadcn";
}): { pictureOf: (v: CompositionDefinition) => CardPicture; scope: ReturnType<typeof canvasScopeFor> } {
  const catalog = governor.catalog(a2uiVersion);
  const [drawn, setDrawn] = useState<Map<string, Drawn>>(new Map());
  const counter = useRef(0);
  const plans = new Map(versions.map((v) => [versionKey(v.id, v.version), cardPlan(v, facts(v))]));
  const planKey = [...plans.entries()].map(([k, plan]) => `${k}:${plan.state}:${plan.scenario?.id ?? ""}`).join("|");

  useEffect(() => {
    let live = true;
    const fallback = new Set(wireframeFallbackNames(reference, catalog));
    void (async () => {
      for (const [k, plan] of plans) {
        if (!plan.draw || !plan.scenario) continue;
        const r = await instantiate(governor, plan.version, { surfaceId: surfaceIdFor(plan.version.id, SESSION, ++counter.current), data: plan.scenario.data as never });
        if (!live) return;
        const next: Drawn = r.ok ? { state: "shown", instance: r.instance, wire: wireframeLabel(componentsIn(r.instance.messages), fallback) } : { state: "refused" };
        setDrawn((was) => new Map(was).set(k, next));
      }
    })();
    return () => {
      live = false;
    };
    // The plans are recomputed each render; their key says when what is drawn would change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey, governor, a2uiVersion, reference]);

  const scope = canvasScopeFor(reference);
  const registry = registryFor(reference, catalog);
  const pictureOf = (v: CompositionDefinition): CardPicture => {
    const k = versionKey(v.id, v.version);
    const plan = plans.get(k) ?? cardPlan(v, facts(v));
    const d: Drawn = plan.draw ? (drawn.get(k) ?? { state: "loading" }) : { state: plan.state };
    const content: ThumbnailContent = d.instance
      ? { kind: "picture", picture: { catalog, registry, messages: d.instance.messages as unknown[], a2uiVersion, drawingKey: drawingKeyOf(d.instance) } }
      : d.state === "loading"
        ? { kind: "preparing" }
        : d.state === "refused"
          ? { kind: "refused" }
          : { kind: "unavailable" };
    return { content, state: d.state, wire: d.wire ?? null };
  };
  return { pictureOf, scope };
}

export function CompositionGallery({
  entries,
  reference,
  label,
  governor,
  a2uiVersion,
  facts,
  versionBadges,
  open,
  newButton,
  heading,
  intro,
  scopeNote,
  empty,
  headingRef,
}: {
  entries: readonly Entry[];
  reference: "astryx" | "shadcn";
  label: string;
  governor: Governor;
  a2uiVersion: "0.9.1" | "1.0";
  facts: (v: CompositionDefinition) => { withdrawn: boolean; checksPass: boolean | undefined; unreadable?: boolean };
  /** The versions' badges, as the Compositions list draws them. */
  versionBadges: (entry: Entry) => ReactNode;
  open: (id: string) => void;
  newButton: ReactNode;
  heading: string;
  intro: ReactNode;
  scopeNote?: ReactNode;
  empty?: ReactNode;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}) {
  // Draw each card that may be drawn, one after another, through the canvas's own pipeline under the packaged rules.
  const cards = entries.map((entry) => ({ entry, version: cardVersion(entry) }));
  const { pictureOf, scope } = useCardPictures({ versions: cards.map((c) => c.version), facts, governor, a2uiVersion, reference });
  return (
    <section className="cg" data-testid="composition-gallery" aria-labelledby="cg-title">
      <header className="cg-head">
        <div className="cg-head__text">
          <h1 className="cg-title" id="cg-title" tabIndex={-1} ref={headingRef}>
            {heading}
          </h1>
          <p className="cg-intro">{intro}</p>
        </div>
        <div className="cg-head__actions">{newButton}</div>
      </header>
      {scopeNote}
      {entries.length === 0 ? (
        empty
      ) : (
        <ul className="cg-grid" aria-label={heading}>
          {cards.map(({ entry, version: v }) => {
            const d = pictureOf(v);
            const note = thumbNote(d.state);
            return (
              <li key={entry.id} className="cg-card" data-testid={`gallery-card-${entry.id}`}>
                {/* V6a: the shared Thumbnail, mounted near view. The card's text says what a picture without
                    words cannot: its wireframe tag and its note, so the picture repeats neither. */}
                <Thumbnail
                  content={d.content}
                  className="cg-thumb"
                  scaleClassName="cg-thumb__scale"
                  blankClassName="cg-thumb__blank"
                  canvas="gallery"
                  scope={scope}
                  testId={`gallery-thumb-${entry.id}`}
                  data={{ "data-state": d.state }}
                />
                <div className="cg-card__body">
                  <h2 className="cg-card__name">
                    <button className="cg-card__open" onClick={() => open(entry.id)} data-testid={`gallery-open-${entry.id}`}>
                      {v.name}
                    </button>
                  </h2>
                  {v.summary && <p className="cg-card__summary">{v.summary}</p>}
                  <p className="cg-card__meta">
                    {versionBadges(entry)}
                    {d.wire && (
                      <span className="cg-tag" data-testid={`gallery-wireframe-${entry.id}`} title={`Some parts have no ${label} renderer here yet; the canvas draws them as wireframes.`}>
                        {d.wire}
                      </span>
                    )}
                  </p>
                  {note && (
                    <p className="cg-card__note" data-testid={`gallery-note-${entry.id}`}>
                      {note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <style>{SHELL_CSS + GALLERY_CSS}</style>
    </section>
  );
}

export const GALLERY_CSS = `
.cl-body > .cg { grid-column: 1 / -1; width: 100%; box-sizing: border-box; padding-inline: max(24px, env(safe-area-inset-left, 0px)) max(24px, env(safe-area-inset-right, 0px)); }
.cl[data-layout="narrow"] .cl-body > .cg { padding-inline: max(16px, env(safe-area-inset-left, 0px)) max(16px, env(safe-area-inset-right, 0px)); }
.cg { max-width: 1180px; margin: 0 auto; padding: 20px 0 48px; font-family: var(--sans); color: var(--fg-body); }
.cg-head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 24px; margin: 0 0 14px; }
.cg-head__text { flex: 1 1 28rem; min-width: 0; }
.cg-head__actions { display: flex; gap: 8px; }
.cg-title { margin: 0 0 6px; font-family: var(--sans); font-size: 26px; font-weight: 600; line-height: 1.2; letter-spacing: -0.01em; color: var(--fg); text-transform: none; }
.cg-title:focus { outline: none; }
.cg-title:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.cg-intro { margin: 0; max-width: 68ch; font-size: 15px; line-height: 1.55; color: var(--fg-dim); }
.cg-scope { margin: 0 0 20px; max-width: 86ch; font-size: 13px; line-height: 1.5; color: var(--fg-dim); }
.cg-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
.cg-card { position: relative; display: flex; flex-direction: column; min-width: 0; background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; transition: border-color .12s, transform .12s, box-shadow .12s; }
.cg-card:hover { border-color: var(--fg-faint); box-shadow: 0 6px 20px rgba(0,0,0,.18); }
.cg-card:focus-within { border-color: var(--green); box-shadow: 0 0 0 3px var(--green-glow, rgba(126,150,82,.25)); }
.cg-thumb { position: relative; height: 176px; overflow: hidden; border-bottom: 1px solid var(--line); background: var(--bg-2); }
.cg-thumb::after { content: ""; position: absolute; inset: auto 0 0 0; height: 32px; background: linear-gradient(to bottom, transparent, rgba(0,0,0,.07)); pointer-events: none; }
.cg-thumb__scale { width: 250%; min-height: 250%; padding: 28px; transform: scale(0.4); transform-origin: top left; pointer-events: none; }
.cg-thumb [data-project-canvas][data-design-system] > *, .cg-thumb [data-project-canvas][data-astryx-canvas] > * { --fg: currentColor; --line: color-mix(in srgb, currentColor 32%, transparent); --bg-1: color-mix(in srgb, currentColor 5%, transparent); }
.cg-thumb__blank { position: absolute; inset: 0; display: grid; place-items: center; background: repeating-linear-gradient(135deg, transparent 0 10px, color-mix(in srgb, var(--fg-faint) 14%, transparent) 10px 11px); }
.cg-thumb__blank--loading, .cg-thumb__blank--preparing { background: var(--bg-2); }
@keyframes cg-pulse { 50% { opacity: .45; } }
.cg-card__body { display: grid; gap: 6px; padding: 12px 14px 14px; }
.cg-card__name { margin: 0; font-family: var(--sans); font-size: 15px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; }
.cg-card__open { padding: 0; font: inherit; color: inherit; text-align: left; background: none; border: 0; cursor: pointer; }
.cg-card__open::after { content: ""; position: absolute; inset: 0; border-radius: 10px; }
.cg-card__open:focus { outline: none; }
.cg-card__summary { margin: 0; font-size: 13px; line-height: 1.5; color: var(--fg-dim); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.cg-card__meta { display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 2px 0 0; }
.cg-card__note { margin: 0; font-size: 13px; line-height: 1.45; color: var(--fg-body); }
.cg-tag { display: inline-flex; align-items: center; min-height: 22px; padding: 0 8px; font-size: 12px; color: var(--fg-dim); border: 1px dashed var(--line); border-radius: 999px; }
.cg-empty { display: grid; gap: 8px; justify-items: start; padding: 32px; border: 1px dashed var(--line); border-radius: 12px; background: var(--bg-1); }
.cg-empty__title { margin: 0; font-family: var(--sans); font-size: 18px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; }
.cg-empty p { margin: 0; max-width: 62ch; font-size: 14px; line-height: 1.55; color: var(--fg-dim); }
.cg-empty .cg-empty__bridge { margin-top: 4px; color: var(--fg-body); }
.cg-empty .cg-empty__go { display: inline; min-height: 0; padding: 0; font: inherit; color: var(--green-bright); background: none; border: 0; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.cg-empty .cg-empty__go:hover { color: var(--fg); }
.cg-empty .cg-empty__go:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; border-radius: 2px; }
@media (max-width: 600px) { .cg { padding-top: 12px; } .cg-title { font-size: 22px; } .cg-grid { grid-template-columns: 1fr; gap: 14px; } .cg-thumb { height: 156px; } .cg-head__actions { width: 100%; } .cg-head__actions > * { flex: 1 1 auto; } .cg-empty { padding: 20px; } }
@media (prefers-reduced-motion: reduce) { .cg-card { transition: none; animation: none; } }
@media (forced-colors: active) { .cg-card { border: 1px solid CanvasText; } .cg-card:focus-within { outline: 2px solid Highlight; } }
`;
