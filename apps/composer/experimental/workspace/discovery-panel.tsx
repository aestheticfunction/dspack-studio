"use client";

/**
 * What a local agent can discover (experimental): the designer's view of `discovery.ts`. Human-readable first,
 * with the machine-readable answer one disclosure deeper. Every list is evaluated on request from the
 * authorization authority, never from what the interface last showed.
 *
 * V6d (docs/repositioning/d1-publication/v6/V6.0.md, section 7): the same evaluation, words and actions, drawn as the
 * sample's other views are. Each version a simulated agent could use now is a card with its picture (the shared
 * Thumbnail, drawn as the Compositions gallery draws it), its name, version and standing; its one action is Open, and
 * More holds Test in Playground and Resolve as a local agent. Each version not usable yet is a card with its reasons
 * and a way to where they can be addressed. On the device-only build this is the Agents page itself, with its toolbar
 * and one sentence; connected (D1.2), it is the device's own evaluation, kept closed under the authority's answer.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CompositionDefinition, Governor } from "@dspack-studio/composer-core/compositions";
import { discover, resolve, type CompositionReference, type DiscoveryContext, type DiscoveryResult, type Resolution } from "./discovery";
import { cardPath, purposeBeyond, reasonPath, type ReasonPlace } from "./project-agents";
import { ActionMenu, SHELL_CSS } from "../shell/shell-ui";
import { GALLERY_CSS, useCardPictures, type CardPicture } from "./gallery-view";
import { Thumbnail, type ThumbnailContent } from "./thumbnail";

const short = (sha: string) => `${sha.slice(0, 8)}…`;

export type LastResolution = { ref: CompositionReference; title: string; resolution: Resolution } | null;

/** The one sentence the Agents page says about itself (section 7). */
export const AGENTS_SENTENCE = "Evaluated from this device’s approvals when asked; nothing is published, and no agent outside this page sees it.";

export interface DiscoveryPictures {
  /** The definition of an exact version, to draw. */
  version: (composition: string, version: number) => CompositionDefinition | undefined;
  facts: (v: CompositionDefinition) => { withdrawn: boolean; checksPass: boolean | undefined; unreadable?: boolean };
  governor: Governor;
  a2uiVersion: "0.9.1" | "1.0";
  reference: "astryx" | "shadcn";
}

/** A picture's words where nothing is drawn: short, since the card beside it gives the reasons. */
function withWords(p: CardPicture): ThumbnailContent {
  if (p.content.kind === "refused") return { kind: "refused", words: "Refused now" };
  if (p.content.kind !== "unavailable") return p.content;
  const words = p.state === "withdrawn" ? "Withdrawn here" : p.state === "needs-check" ? "Checks don’t pass" : p.state === "no-example" ? "No example to draw" : "Not drawn";
  return { kind: "unavailable", words };
}

/**
 * A5: what an own project's Agents page adds (A5.md, section 5). The Sample passes none of it, and its page is drawn as
 * before. A project's eligible card offers "Try it as an agent would" in place of the Sample's More menu (it has no
 * Playground, PG-2); each reason on a card that is not usable yet says where the project addresses it, or that nothing
 * in the project changes it; and the toolbar has the way back to Compositions.
 */
export interface ProjectAgents {
  tryIt: (ref: CompositionReference, title: string) => void;
  /** Open an exact version where a reason is addressed. */
  go: (composition: string, version: number, place: ReasonPlace) => void;
  back: () => void;
  /** The Try button to focus once the cards are drawn: the one the designer left the simulation from. */
  returnTo?: string | null;
}

export function DiscoveryPanel({
  context,
  revision,
  open,
  openAny,
  test,
  last,
  setLast,
  standing,
  approvedWhere,
  pictures,
  page,
  project,
}: {
  context: () => DiscoveryContext | null;
  revision: unknown;
  open: (composition: string, version: number) => void;
  openAny?: (composition: string, version: number) => void;
  test?: (composition: string, version: number) => void;
  last: LastResolution;
  setLast: (l: LastResolution) => void;
  standing?: (composition: string, version: number) => string;
  approvedWhere?: (composition: string, version: number) => "sample" | "device" | null;
  pictures: DiscoveryPictures;
  /** The Agents page itself (the device-only build): its toolbar holds this A2UI version control and Ask again. */
  page?: { protocol: ReactNode };
  /** A5: an own project's page. */
  project?: ProjectAgents;
}) {
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  // A5: back from the simulation, focus returns to the Try button it was opened from, once the cards are drawn again.
  const returned = useRef(false);
  // A5 corrections (S7): once, when the cards are first drawn, and only while focus is nowhere (the Back button pressed is
  // gone): never from a control the designer has chosen since. If that version can no longer be tried (it stopped being
  // usable), its Try button is gone, and the page's heading takes focus instead.
  useEffect(() => {
    if (!project?.returnTo || !result || returned.current) return;
    returned.current = true;
    const now = document.activeElement;
    if (now && now !== document.body) return;
    (document.querySelector<HTMLElement>(`[data-testid="agents-try-${project.returnTo}"]`) ?? document.getElementById("cl-agents-title"))?.focus();
  }, [result, project?.returnTo]);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const ctx = context();
    if (!ctx) return;
    setBusy(true);
    setResult(await discover(ctx));
    setBusy(false);
  };
  useEffect(() => void refresh(), [revision]);

  /** Resolve an exact reference as a local agent would: with the composition's first example, synthetic. */
  const run = async (ref: CompositionReference, title: string) => {
    const ctx = context();
    if (!ctx) return;
    const def = ctx.loaded.library.get(ref.composition, ref.version);
    const example = def?.scenarios.find((s) => s.expect === "ok");
    const resolution = await resolve(ctx, ref, { data: (example?.data ?? {}) as Record<string, unknown>, ...(example?.state ? { state: example.state } : {}) });
    setLast({ ref, title, resolution });
    await refresh();
  };

  // Every version listed, usable or not, is drawn as the Compositions gallery draws it.
  const listed = result ? [...result.eligible, ...result.excluded].map((e) => pictures.version(e.reference.composition, e.reference.version)).filter((v): v is CompositionDefinition => !!v) : [];
  const { pictureOf, scope } = useCardPictures({ versions: listed, facts: pictures.facts, governor: pictures.governor, a2uiVersion: pictures.a2uiVersion, reference: pictures.reference });
  const thumb = (composition: string, version: number) => {
    const def = pictures.version(composition, version);
    const p = def ? pictureOf(def) : null;
    return (
      <Thumbnail
        content={p ? withWords(p) : { kind: "unavailable", words: "Not drawn" }}
        className="cg-thumb ag-thumb"
        scaleClassName="cg-thumb__scale"
        blankClassName="cg-thumb__blank"
        canvas="agents"
        scope={scope}
        testId={`agents-thumb-${composition}-${version}`}
        data={{ "data-state": p?.state }}
      />
    );
  };

  // Headings by place: the page's groups are h2 under its h1; inside the connected page's disclosure, a level lower.
  const Group = page ? "h2" : "h4";
  const Name = page ? "h3" : "h5";

  // While it asks, Ask again says so and cannot be pressed twice, but it is never disabled: a disabled button gives up
  // focus, so a keyboard press, or the page asking again on its own after a change, would drop the designer's focus to
  // the page (WCAG 2.2 SC 2.4.3).
  const refreshButton = (
    <button className="cl-tool" onClick={() => void (busy || refresh())} aria-disabled={busy || undefined} data-testid="discovery-refresh">
      {busy ? "Checking…" : "Ask again"}
    </button>
  );

  const resolution = last && (
    <div className={`cl-eligibility${last.resolution.ok ? " cl-eligibility--ok" : ""}`} role="status" data-testid="discovery-resolution" data-ok={last.resolution.ok}>
      <p className="cl-eligibility__headline">
        {last.resolution.ok
          ? `Resolved ${last.title} v${last.ref.version} (${short(last.ref.definitionSha256)}) through the governed pipeline: ${last.resolution.state} state, ${last.resolution.components} components.`
          : `Refused: ${last.resolution.reason}.`}
      </p>
      {!last.resolution.ok && last.resolution.reasons && (
        <ul className="cl-plain">
          {last.resolution.reasons.map((r) => (
            <li key={r.kind + r.text}>{r.text}</li>
          ))}
        </ul>
      )}
      <button className="cl-tool" onClick={() => void run(last.ref, last.title)} data-testid="discovery-resolve-again">
        Resolve this exact reference again
      </button>
    </div>
  );

  const groups = result && (
    <>
      {project && result.eligible.length === 0 && result.excluded.length === 0 && (
        <p className="ag-empty" data-testid="agents-empty">
          This project has no compositions yet. Once one is approved on this device, a simulated agent here can use it, and you can try it as one would.
        </p>
      )}
      <section className="ag-group" aria-labelledby="ag-could-title" data-testid="agents-could">
        <Group className="ag-group__title" id="ag-could-title">
          Could use now · {result.eligible.length}
        </Group>
        {result.eligible.length === 0 ? (
          <p className="cl-dim" data-testid="discovery-none">
            Nothing is eligible now.
          </p>
        ) : (
          <ul className="cg-grid ag-grid">
            {result.eligible.map((e) => {
              const { composition: c, version: n } = e.reference;
              const where = approvedWhere?.(c, n);
              return (
                <li key={`${c}@${n}`} className="cg-card ag-card ag-card--ok" data-testid={`discovery-eligible-${c}-${n}`}>
                  {thumb(c, n)}
                  <div className="cg-card__body">
                    <Name className="cg-card__name">
                      {e.title} <span className="cl-badge cl-badge--ok">v{n}</span>
                    </Name>
                    <p className="ag-card__standing">{where === "sample" ? "Approved in the sample" : where === "device" ? "Approved on this device" : "Exact approved version"} · not published</p>
                    {project && purposeBeyond(e.title, e.purpose) && <p className="ag-card__purpose">{e.purpose}</p>}
                    <div className="ag-card__actions">
                      <button className="cl-tool" aria-label={`Open ${e.title} v${n}`} onClick={() => open(c, n)} data-testid={`agents-open-${c}-${n}`}>
                        Open
                      </button>
                      {project ? (
                        <button className="cl-tool cl-tool--primary" aria-label={`Try ${e.title} v${n} as an agent would`} onClick={() => project.tryIt(e.reference, e.title)} data-testid={`agents-try-${c}-${n}`}>
                          Try it as an agent would
                        </button>
                      ) : (
                      <ActionMenu
                        label={`More for ${e.title} v${n}`}
                        testId={`agents-more-${c}-${n}`}
                        className="ag-more"
                        returnFocus
                        actions={[
                          ...(test ? [{ id: `discovery-test-${c}-${n}`, label: "Test in Playground", run: () => test(c, n) }] : []),
                          { id: `discovery-resolve-${c}-${n}`, label: "Resolve as a local agent", run: () => void run(e.reference, e.title) },
                        ]}
                      />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="ag-group" aria-labelledby="ag-not-yet-title" data-testid="agents-not-yet">
        <Group className="ag-group__title" id="ag-not-yet-title">
          Not yet · {result.excluded.length}
        </Group>
        <ul className="cg-grid ag-grid">
          {result.excluded.map((x) => {
            const { composition: c, version: n } = x.reference;
            return (
              <li key={`${c}@${n}`} className="cg-card ag-card ag-card--not-yet" data-testid={`discovery-excluded-${c}-${n}`}>
                {thumb(c, n)}
                <div className="cg-card__body">
                  <Name className="cg-card__name">
                    {/* R17: the Library's own words for a version's standing, so a withdrawn version never reads "Approved". A6.1 (G1):
                        in a project, a version's status alone never reads as an approval either. */}
                    {x.title} <span className="cl-badge">v{n} · {standing?.(c, n) || (x.status === "draft" ? "Draft" : project ? "Finalized" : "Approved")}</span>
                  </Name>
                  {project && purposeBeyond(x.title, pictures.version(c, n)?.summary) && <p className="ag-card__purpose">{pictures.version(c, n)!.summary}</p>}
                  <ul className="cl-plain ag-card__reasons">
                    {x.reasons.map((r) => (
                      <li key={r.kind + r.text} data-kind={r.kind}>
                        {r.text}
                        {/* A5: where the project addresses it, or that nothing in the project changes it. */}
                        {project && reasonPath(r, x.status).words && (
                          <span className="ag-card__path" data-testid="agents-reason-path" data-place={reasonPath(r, x.status).place ?? "none"}>
                            {reasonPath(r, x.status).words}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {/* T10: a version that is not eligible opens where its reasons can be addressed. */}
                  {(() => {
                    const path = project ? cardPath(x.reasons, x.status) : null;
                    return (
                      <button className="cl-link ag-card__go" onClick={() => (path ? project!.go(c, n, path.place) : (openAny ?? open)(c, n))} data-testid={`discovery-open-${c}-${n}`}>
                        {path ? `${path.label} (v${n})` : `Open v${n} in Compositions`}
                      </button>
                    );
                  })()}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );

  const machine = result && (
    <details className="cl-tech" data-testid="discovery-machine">
      <summary>Machine-readable result</summary>
      <pre className="cl-discovery__json" data-testid="discovery-json" tabIndex={0}>
        {JSON.stringify(result, null, 2)}
      </pre>
    </details>
  );

  const css = <style>{SHELL_CSS + GALLERY_CSS + DISCOVERY_CSS}</style>;

  if (page)
    return (
      <div className="cl-discovery ag-page" data-testid="discovery" data-generation={result?.authorizationGeneration}>
        {css}
        <div className="ag-toolbar" data-testid="agents-toolbar">
          <h1 className="ag-toolbar__title" id="cl-agents-title" tabIndex={-1}>
            Agents on this device
          </h1>
          <div className="ag-toolbar__end">
            {project && (
              <button className="cl-tool" onClick={project.back} data-testid="agents-back">
                Back to compositions
              </button>
            )}
            {page.protocol}
            {refreshButton}
          </div>
        </div>
        <div className="ag-stage">
          {project && (
            <p className="ag-lead" data-testid="agents-lead">
              Which of this project&rsquo;s compositions a simulated agent on this device could use now, and why the others can&rsquo;t yet. Try one as an agent
              would: you choose it and its data, and the governed host draws it here.
            </p>
          )}
          <p className="ag-scope" data-testid="agents-scope">
            {AGENTS_SENTENCE}
          </p>
          {resolution}
          {result ? groups : <p className="cl-dim">Asking what a local agent can discover…</p>}
          {machine}
        </div>
      </div>
    );

  if (!result) return <p className="cl-dim">Asking what a local agent can discover…</p>;
  return (
    <section className="cl-discovery" aria-labelledby="cl-discovery-title" data-testid="discovery" data-generation={result.authorizationGeneration}>
      {css}
      <h3 className="cl-label" id="cl-discovery-title">
        What a local agent can discover
      </h3>
      <p className="cl-dim">Evaluated now, from this device's approvals, each time it is asked. Not published: no external agent can see any of this.</p>
      {refreshButton}
      {resolution}
      {groups}
      {machine}
    </section>
  );
}

/** The Agents page's frame and cards; the cards themselves are the Compositions gallery's (GALLERY_CSS). */
export const DISCOVERY_CSS = `
.cl-agents.cl-agents--page { padding: 0; }
.cl-agents.cl-agents--page > * { max-width: none; }
.ag-toolbar { position: sticky; top: 0; z-index: 6; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-height: 48px; padding: 6px max(16px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px)); background: var(--bg); border-bottom: 1px solid var(--line-soft); }
.cl[data-layout="narrow"] .ag-toolbar { position: static; }
.ag-toolbar__title { flex: 1 1 auto; min-width: 0; margin: 0; font-family: var(--sans); font-size: 17px; font-weight: 600; line-height: 1.25; color: var(--fg); text-transform: none; letter-spacing: 0; }
.ag-toolbar__title:focus { outline: none; }
.ag-toolbar__title:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.ag-toolbar__end { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-left: auto; }
.cl-discovery .cl-tool[aria-disabled="true"] { opacity: 0.6; cursor: progress; }
.ag-toolbar .cl-preview-protocol { margin: 0; }
.ag-stage { box-sizing: border-box; max-width: 1180px; margin: 0 auto; padding: 16px max(24px, env(safe-area-inset-right, 0px)) 48px max(24px, env(safe-area-inset-left, 0px)); display: grid; gap: 20px; min-width: 0; }
.cl[data-layout="narrow"] .ag-stage { padding-inline: max(16px, env(safe-area-inset-left, 0px)) max(16px, env(safe-area-inset-right, 0px)); gap: 16px; }
.ag-stage > * { min-width: 0; margin: 0; }
.ag-scope { margin: 0; max-width: 72ch; font-size: 14px; line-height: 1.5; color: var(--fg-dim); }
.ag-group { display: grid; gap: 12px; min-width: 0; }
.ag-group__title { margin: 0; font-family: var(--sans); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fg-dim); }
.cl-discovery:not(.ag-page) .ag-group { margin-top: 8px; }
.cl-discovery:not(.ag-page) .ag-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.ag-card .cg-card__name { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
.ag-card__standing { margin: 0; font-size: 13px; line-height: 1.45; color: var(--fg-dim); }
.ag-card__actions { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
.ag-card__reasons { margin: 0; display: grid; gap: 4px; font-size: 13px; line-height: 1.45; color: var(--fg-body); overflow-wrap: anywhere; }
.ag-card__path { display: block; margin-top: 2px; color: var(--fg-dim); }
.ag-card__purpose { margin: 0; font-size: 13px; line-height: 1.45; color: var(--fg-body); }
.ag-card__actions { flex-wrap: wrap; }
.ag-lead { margin: 0; max-width: 72ch; font-size: 15px; line-height: 1.55; color: var(--fg-body); }
.ag-empty { margin: 0; max-width: 72ch; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.ag-card__go { justify-self: start; text-align: left; margin-top: 2px; font-size: 13px; }
.ag-card--not-yet .ag-thumb { opacity: 0.55; filter: grayscale(0.6); }
/* The card's More menu opens past the card's edge, so the card does not clip; its picture keeps the card's corners. */
.ag-card { overflow: visible; }
/* Where the whole window scrolls (a phone, a short window), the toolbar scrolls with the page, as Build's does there: held
   at the window's top it would cover the cards beneath it and what is focused there (WCAG 2.2 SC 2.4.11). */
.cl[data-frame="flow"] .ag-toolbar { position: static; }
.ag-card .ag-thumb { border-radius: 9px 9px 0 0; }
.ag-card .sh-menu__pop { left: 0; right: auto; }
.cl[data-layout="narrow"] .ag-page .cl-tool, .cl[data-layout="narrow"] .ag-page .ag-card__go, .cl[data-layout="narrow"] .ag-page .cl-tech summary { min-height: 44px; min-width: 44px; }
.cl[data-layout="narrow"] .ag-page .ag-card__go { display: inline-flex; align-items: center; }
.cl[data-layout="narrow"] .ag-page .cl-input { min-height: 44px; }
.cl[data-layout="narrow"] .ag-card .sh-menu__item { min-height: 44px; }
.cl[data-layout="narrow"] .ag-card .sh-icon-btn { width: 44px; height: 44px; }
@media (prefers-reduced-motion: reduce) { .ag-card { transition: none; } }
@media (forced-colors: active) { .ag-card--not-yet .ag-thumb { opacity: 1; filter: none; } }
`;
