"use client";

/**
 * A5: "Try it as an agent would" (docs/repositioning/d1-publication/functional/A5.md; PROJECT-AGENTS.md, section 3.3).
 * Four steps, each calling what an agent's request would call on this device, and nothing else:
 *
 * 1. What an agent finds: `discover()` and the exact version's agent-facing description (`describeComposition`), in words
 *    and, one disclosure deeper, as the machine-readable answer. No example value, private value or authoring record.
 * 2. Choosing it: discovery's eligible list (decision PG-3). The designer chooses, and the page says so. No model.
 * 3. Filling it: the composition's own examples in the existing example-data form, checked by its own data checks
 *    (decision PG-4). Nothing typed here is kept.
 * 4. Showing it: `resolve()`, which re-authorizes the exact reference at that moment and draws it through the governed
 *    host, or its refusal. A pressed action says what would be sent, after redaction; nothing is dispatched.
 *
 * The held reference is re-authorized whenever the workspace's revision changes (a withdrawal or restoration here or in
 * another tab, a lost approval): if it is no longer usable, the surface is cleared and the refusal said, and no other
 * version is used in its place.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { A2uiClientAction } from "@dspack-studio/a2ui-ingest";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { authorizeReference, discover, resolve, type CompositionReference, type DiscoveryContext, type DiscoveryResult, type Resolution } from "./discovery";
import { SHELL_CSS } from "../shell/shell-ui";
import { DataForm } from "./data-form";
import { DISCOVERY_CSS } from "./discovery-panel";
import { GALLERY_CSS } from "./gallery-view";
import { ProtocolCanvas } from "./protocol-canvas";
import { canvasScopeFor, registryFor } from "./registries";
import { shownSentence, useShownPress } from "./shown-note";
import {
  purposeBeyond,
  CONSEQUENTIAL,
  describedInWords,
  examplesOffered,
  fillIssues,
  MADE_FROM_NOTE,
  madeFromWords,
  NO_MODEL,
  NO_TASK,
  NOTHING_SENT,
  refusalSaid,
  SENDS_NOTHING,
  SIMULATION_BANNER,
  wouldSend,
  YOU_CHOOSE,
  type RefusalInput,
} from "./project-agents";

type Json = Record<string, any>;

const short = (sha: string) => `${sha.slice(0, 12)}…`;
const sameRef = (a: CompositionReference, b: CompositionReference) => a.composition === b.composition && a.version === b.version && a.definitionSha256 === b.definitionSha256;
const keyOf = (r: CompositionReference) => `${r.composition}-${r.version}`;

/** What a press said, for the note under the surface. */
type Note = { kind: "action"; words: string; consequential: boolean; context: Json } | { kind: "none"; label: string | null } | { kind: "shown"; press: ShownPress };

export function AgentSimulation({
  context,
  revision,
  start,
  a2uiVersion,
  reference,
  madeFrom,
  ruleLead,
  back,
}: {
  context: () => DiscoveryContext | null;
  /** The workspace's state: a new value re-evaluates discovery and re-authorizes the held reference. */
  revision: unknown;
  start: CompositionReference;
  a2uiVersion: "0.9.1" | "1.0";
  reference: "astryx" | "shadcn";
  /** A3's record of where a composition came from: the designer's own note, never sent and never authorizing. */
  madeFrom: (composition: string) => { screen: string; day: string } | null;
  ruleLead: (rule: string | undefined) => string | null;
  back: () => void;
}) {
  const [chosen, setChosen] = useState<CompositionReference>(start);
  const [found, setFound] = useState<DiscoveryResult | null>(null);
  /** The held reference as authorized now: null until asked; a refusal when it is no longer usable. */
  const [standing, setStanding] = useState<{ ok: true } | { ok: false; refusal: RefusalInput } | null>(null);
  const [example, setExample] = useState<string | null>(null);
  const [data, setData] = useState<Json>({});
  const [state, setState] = useState<string | undefined>(undefined);
  const [shown, setShown] = useState<{ key: string; input: { data: Json; state?: string }; resolution: Resolution } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const [said, setSaid] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const autoShown = useRef<string | null>(null);
  const actionSeen = useRef(false);

  useEffect(() => heading.current?.focus(), []);

  const ctxNow = () => context();
  const definition = ctxNow()?.loaded.library.get(chosen.composition, chosen.version);
  const described = found?.eligible.find((d) => sameRef(d.reference, chosen)) ?? null;
  const examples = useMemo(() => (definition ? examplesOffered(definition) : []), [definition]);
  const current = JSON.stringify({ ref: chosen, data, state: state ?? null });

  /** Re-evaluate discovery and the held reference now, from the authority as it is. */
  const evaluate = useCallback(async () => {
    const ctx = context();
    if (!ctx) return;
    const [d, auth] = await Promise.all([discover(ctx), authorizeReference(ctx, chosen)]);
    setFound(d);
    if (auth.ok) setStanding({ ok: true });
    else {
      // Never another version in its place: what was drawn from it is cleared, and why is said.
      setStanding({ ok: false, refusal: { code: auth.code, reason: auth.reason, ...(auth.reasons ? { reasons: auth.reasons } : {}) } });
      setShown(null);
      setNote(null);
      setSaid(`${auth.reason}. No other version is used in its place.`);
    }
  }, [chosen, context]);
  useEffect(() => void evaluate(), [revision, evaluate]);

  /** Load one of the composition's own examples into the form. */
  const load = (id: string | null) => {
    const e = examples.find((x) => x.id === id) ?? examples.find((x) => x.expect === "ok") ?? examples[0];
    setExample(e?.id ?? null);
    setData(e ? e.data : {});
    setState(e?.state);
  };
  // The first example of the version chosen, once it is known to be usable.
  useEffect(() => {
    if (standing?.ok && definition && example === null) load(null);
  }, [standing, definition]);

  /** Step 4: resolve the exact reference now, with this data, through the governed host. */
  const showIt = async () => {
    const ctx = context();
    if (!ctx || !definition) return;
    setBusy(true);
    const input = { data, ...(state ? { state } : {}) };
    const resolution = await resolve(ctx, chosen, input);
    setNote(null);
    if (!resolution.ok && resolution.code !== "refused") {
      // It stopped being usable between the last evaluation and this one: said as such, nothing drawn.
      setStanding({ ok: false, refusal: { code: resolution.code, reason: resolution.reason, ...(resolution.reasons ? { reasons: resolution.reasons } : {}) } });
      setShown(null);
    } else setShown({ key: current, input, resolution });
    setSaid(resolution.ok ? `Shown: ${definition.name} v${definition.version}, drawn by the governed host.` : `Not shown: ${resolution.reason}`);
    setBusy(false);
  };
  // Shown once when it opens with its example (decision D4); afterwards only Show it draws again.
  useEffect(() => {
    const k = keyOf(chosen);
    if (standing?.ok && example !== null && autoShown.current !== k) {
      autoShown.current = k;
      void showIt();
    }
  }, [standing, example, chosen]);

  const choose = (ref: CompositionReference) => {
    setChosen(ref);
    setStanding(null);
    setShown(null);
    setNote(null);
    setExample(null);
  };

  // A press on the drawn surface: what would be sent, after redaction. Nothing is dispatched or recorded.
  const onAction = useCallback(
    (action: A2uiClientAction) => {
      if (!definition) return;
      actionSeen.current = true;
      const a = action as unknown as { name: string; surfaceId: string; sourceComponentId: string; context?: Json };
      const pressed = frame?.querySelector(`[data-a2ui-id="${a.sourceComponentId}"]`)?.textContent?.trim() || lastLabel.current;
      const w = wouldSend(definition, { name: a.name, surfaceId: a.surfaceId, sourceComponentId: a.sourceComponentId, context: a.context ?? {} }, pressed || null);
      setNote({ kind: "action", words: w.words, consequential: w.consequential, context: w.context });
      setSaid(`${w.words} ${w.consequential ? `${CONSEQUENTIAL} ` : ""}${NOTHING_SENT}`);
    },
    [definition, frame],
  );
  const lastLabel = useRef<string | null>(null);
  /** A button that dispatches no action still says so (as the Library's canvas does). */
  const onClickCapture = (target: HTMLElement) => {
    const button = target.closest("button");
    if (!button) return;
    actionSeen.current = false;
    lastLabel.current = button.textContent?.trim() || null;
    setTimeout(() => {
      if (actionSeen.current) return;
      setNote({ kind: "none", label: lastLabel.current });
      setSaid(`${lastLabel.current ?? "That button"} ${SENDS_NOTHING}`);
    }, 0);
  };
  const onShownPress = useCallback((press: ShownPress) => {
    actionSeen.current = true;
    setNote({ kind: "shown", press });
    setSaid(shownSentence(press));
  }, []);
  useShownPress(frame, onShownPress);

  const ctx = ctxNow();
  const governor = ctx?.governor;
  const catalog = useMemo(() => governor?.catalog(a2uiVersion), [governor, a2uiVersion]);
  const registry = useMemo(() => (catalog ? registryFor(reference, catalog) : null), [reference, catalog]);
  const scope = canvasScopeFor(reference);
  const words = described ? describedInWords(described) : null;
  const issues = definition && standing?.ok ? fillIssues(definition, data) : [];
  const stale = !!shown && shown.key !== current;
  const unavailable = standing && !standing.ok ? standing.refusal : null;
  const made = madeFrom(chosen.composition);
  const others = found?.eligible ?? [];

  const refusal = shown && !shown.resolution.ok && definition ? refusalSaid(definition, shown.input, shown.resolution as RefusalInput, ruleLead) : null;

  return (
    <section className="cl-discovery ag-page as" aria-labelledby="as-title" data-testid="agent-simulation" data-reference={keyOf(chosen)}>
      <div className="ag-toolbar" data-testid="simulation-toolbar">
        <h1 className="ag-toolbar__title" id="as-title" tabIndex={-1} ref={heading}>
          Try it as an agent would
        </h1>
        <div className="ag-toolbar__end">
          <button className="cl-tool" onClick={back} data-testid="simulation-back">
            Back to Agents
          </button>
        </div>
      </div>
      <div className="ag-stage as-stage">
        <p className="as-banner" data-testid="simulation-banner">
          {SIMULATION_BANNER}
        </p>
        <p className="ag-lead">
          See what an agent&rsquo;s request would find, fill and get back for <strong>{definition?.name ?? chosen.composition}</strong>, in A2UI {a2uiVersion}. Four steps,
          each the real one on this device.
        </p>

        {unavailable && definition && (
          <div className="cl-refusal cl-refusal--bad" role="alert" data-testid="sim-unavailable" data-code={unavailable.code}>
            {(() => {
              const r = refusalSaid(definition, { data }, unavailable, ruleLead);
              return (
                <>
                  <p className="cl-refusal__title">{r.title}</p>
                  <ul className="cl-plain">
                    {r.lines.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                  <p>Nothing is drawn from it here. Back on Agents, it is listed with what is left to do.</p>
                </>
              );
            })()}
          </div>
        )}
        {unavailable && !definition && (
          <div className="cl-refusal cl-refusal--bad" role="alert" data-testid="sim-unavailable" data-code={unavailable.code}>
            <p className="cl-refusal__title">Refused: {unavailable.reason}.</p>
            <p>No other version is used in its place.</p>
          </div>
        )}

        <ol className="as-steps">
          {/* 1. What an agent finds */}
          <li className="as-step">
            <section aria-labelledby="as-find" data-testid="sim-step-find">
              <h2 className="as-step__title" id="as-find">
                <span className="as-step__n">1</span> What an agent finds
              </h2>
              {found && (
                <p className="cl-dim" data-testid="sim-found-count">
                  An agent on this device would find {found.eligible.length === 1 ? "1 composition" : `${found.eligible.length} compositions`} it could use now. This is how it would
                  read this one.
                </p>
              )}
              {words ? (
                <div className="as-desc" data-testid="sim-description">
                  <p className="as-desc__lead">
                    <strong>{words.title}</strong> <span className="cl-badge cl-badge--ok">v{words.version}</span>
                    {purposeBeyond(words.title, words.purpose) && (
                      <>
                        <br />
                        {words.purpose}
                      </>
                    )}
                  </p>
                  <h3 className="as-desc__h">Data an agent supplies</h3>
                  {words.data.length === 0 ? (
                    <p className="cl-dim">None: an agent fills nothing in.</p>
                  ) : (
                    <ul className="cl-plain as-desc__list">
                      {words.data.map((f) => (
                        <li key={f.name}>
                          <strong>{f.label}</strong> · {f.kind} · {f.required ? "always supplied" : "may be left out"}
                          {f.description ? ` · ${f.description}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                  {words.inputs.length > 0 && (
                    <>
                      <h3 className="as-desc__h">Typed on screen by a person</h3>
                      <ul className="cl-plain as-desc__list">
                        {words.inputs.map((i) => (
                          <li key={i.name}>
                            <strong>{i.label}</strong> · {i.kind} · {i.required ? "required" : "optional"}
                            {i.private ? " · private: its value is never shown or kept" : ""}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <h3 className="as-desc__h">What it can send</h3>
                  {words.actions.length === 0 ? (
                    <p className="cl-dim">Nothing: no button on it sends an action.</p>
                  ) : (
                    <ul className="cl-plain as-desc__list">
                      {words.actions.map((a) => (
                        <li key={a.name}>
                          <strong>{a.label}</strong>
                          {a.sends.length ? ` · sends ${a.sends.join(", ")}` : ""}
                          {a.carries.length ? ` · with what is typed in ${a.carries.map((x) => words!.inputs.find((i) => i.name === x)?.label.toLowerCase() ?? x).join(" and ")}` : ""}
                          {a.consequential ? " · commits something: asks for confirmation" : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                  <h3 className="as-desc__h">{words.states.length === 1 ? "Its one state" : "Its states"}</h3>
                  <ul className="cl-plain as-desc__list">
                    {words.states.map((s) => (
                      <li key={s.id}>
                        <strong>{s.label}</strong> · {s.when.toLowerCase() === "always" ? "always shown" : s.when}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                !unavailable && <p className="cl-dim">Asking what an agent finds…</p>
              )}
              {made && (
                <p className="as-made" data-testid="sim-made-from">
                  {madeFromWords(made.screen, made.day)} {MADE_FROM_NOTE}
                </p>
              )}
              {described && (
                <details className="cl-tech" data-testid="sim-description-json">
                  <summary>What an agent receives (machine-readable)</summary>
                  <pre className="cl-discovery__json" tabIndex={0}>
                    {JSON.stringify(described, null, 2)}
                  </pre>
                </details>
              )}
            </section>
          </li>

          {/* 2. Choosing it */}
          <li className="as-step">
            <section aria-labelledby="as-choose" data-testid="sim-step-choose">
              <h2 className="as-step__title" id="as-choose">
                <span className="as-step__n">2</span> Choosing it
              </h2>
              <p data-testid="sim-you-choose">
                {YOU_CHOOSE} {NO_MODEL}
              </p>
              {others.length > 0 && (
                <fieldset className="as-choices">
                  <legend className="cl-sr">What an agent could use now</legend>
                  {others.map((d) => (
                    <label key={keyOf(d.reference)} className="as-choice">
                      <input type="radio" name="as-choice" checked={sameRef(d.reference, chosen)} onChange={() => choose(d.reference)} data-testid={`sim-choice-${d.reference.composition}-${d.reference.version}`} />
                      <span>
                        <strong>
                          {d.title} v{d.reference.version}
                        </strong>
                        {purposeBeyond(d.title, d.purpose) && <span className="as-choice__purpose">{d.purpose}</span>}
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
            </section>
          </li>

          {/* 3. Filling it */}
          <li className="as-step">
            <section aria-labelledby="as-fill" data-testid="sim-step-fill">
              <h2 className="as-step__title" id="as-fill">
                <span className="as-step__n">3</span> Filling it
              </h2>
              {definition && standing?.ok ? (
                <>
                  <p>Its own example data, which you can change here as an agent&rsquo;s data would differ. Nothing you change is kept.</p>
                  {examples.length > 1 && (
                    <label className="cl-label as-example">
                      Start from its example
                      <select className="af-select cl-input" value={example ?? ""} onChange={(e) => load(e.target.value)} data-testid="sim-example">
                        {examples.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {definition.data.length === 0 ? <p className="cl-dim">It declares no data, so there is nothing to fill in.</p> : <DataForm specs={definition.data as Json[]} value={data} onChange={setData} path="sim" />}
                  {issues.length > 0 && (
                    <div className="cl-note cl-note--warn" data-testid="sim-fill-issues">
                      <p>Its data checks say:</p>
                      <ul className="cl-plain">
                        {issues.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                      <p className="cl-dim">Show it to see what the governed host does with it.</p>
                    </div>
                  )}
                  <div className="as-actions">
                    <button className="cl-tool cl-tool--primary" onClick={() => void (busy || showIt())} aria-disabled={busy || undefined} data-testid="sim-show">
                      {busy ? "Showing…" : "Show it"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="cl-dim">{unavailable ? "Nothing to fill: it is not usable now." : "Waiting for it to be authorized…"}</p>
              )}
            </section>
          </li>

          {/* 4. Showing it */}
          <li className="as-step">
            <section aria-labelledby="as-show" data-testid="sim-step-show">
              <h2 className="as-step__title" id="as-show">
                <span className="as-step__n">4</span> Showing it
              </h2>
              <p className="cl-dim">
                Drawn by the governed host for exactly this version and this data. What it draws, or refuses, is the answer: passing checks and an approval don&rsquo;t mean
                it suits every agent task.
              </p>
              {stale && (
                <p className="cl-note" data-testid="sim-stale">
                  This shows the data from before your change. Show it again to see the change.
                </p>
              )}
              {shown?.resolution.ok && catalog && registry ? (
                <div className={`cl-stage as-surface${stale ? " as-surface--stale" : ""}`}>
                  <div
                    {...scope.attrs}
                    className="cl-frame"
                    style={{ background: scope.background }}
                    data-project-canvas="simulation"
                    data-surface={shown.resolution.surfaceId}
                    data-testid="sim-surface"
                    ref={setFrame}
                    onClickCapture={(e) => onClickCapture(e.target as HTMLElement)}
                  >
                    <ProtocolCanvas key={`${shown.resolution.surfaceId}|${shown.key}`} a2uiVersion={a2uiVersion} catalog={catalog} registry={registry} messages={shown.resolution.messages as unknown[]} onAction={onAction} />
                  </div>
                </div>
              ) : refusal && shown && !shown.resolution.ok ? (
                <div className="cl-refusal cl-refusal--bad" role="status" data-testid="sim-refusal" data-stage={shown.resolution.stage ?? shown.resolution.code} data-code={shown.resolution.code}>
                  <p className="cl-refusal__title">{refusal.title}</p>
                  <ul className="cl-plain">
                    {refusal.lines.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                  <details className="cl-tech cl-tech--inline">
                    <summary>Technical details</summary>
                    <p>
                      Stage <code>{shown.resolution.stage ?? shown.resolution.code}</code>
                      {shown.resolution.rule ? (
                        <>
                          {" "}
                          · rule <code>{shown.resolution.rule}</code>
                        </>
                      ) : null}
                    </p>
                    <p>
                      <code>{shown.resolution.reason}</code>
                    </p>
                  </details>
                </div>
              ) : !unavailable ? (
                <p className="cl-dim">{busy ? "Showing…" : "Not shown yet."}</p>
              ) : null}
              {note && (
                <div className="cl-note as-note" data-testid="sim-action-note" data-kind={note.kind}>
                  {note.kind === "action" ? (
                    <>
                      <p>{note.words}</p>
                      {note.consequential && (
                        <p>
                          <strong data-testid="sim-consequential">{CONSEQUENTIAL}</strong> {NO_TASK}
                        </p>
                      )}
                    </>
                  ) : note.kind === "none" ? (
                    <p>
                      {note.label ? `“${note.label}”` : "That button"} {SENDS_NOTHING}
                    </p>
                  ) : (
                    <p>{shownSentence(note.press)}</p>
                  )}
                  <p className="cl-dim">{NOTHING_SENT}</p>
                </div>
              )}
              {shown?.resolution.ok && (
                <details className="cl-tech" data-testid="sim-technical">
                  <summary>Technical details</summary>
                  <dl className="cl-kv">
                    <div>
                      <dt>Exact reference</dt>
                      <dd>
                        {chosen.composition} v{chosen.version} · {short(chosen.definitionSha256)}
                      </dd>
                    </div>
                    <div>
                      <dt>State</dt>
                      <dd>{shown.resolution.state}</dd>
                    </div>
                    <div>
                      <dt>Components</dt>
                      <dd>{shown.resolution.components}</dd>
                    </div>
                    {found && (
                      <div>
                        <dt>Authorization record</dt>
                        <dd>generation {found.authorizationGeneration}</dd>
                      </div>
                    )}
                    {note?.kind === "action" && (
                      <div>
                        <dt>Would send (recordable form)</dt>
                        <dd>
                          <code data-testid="sim-action-raw">{JSON.stringify(note.context)}</code>
                        </dd>
                      </div>
                    )}
                  </dl>
                </details>
              )}
            </section>
          </li>
        </ol>
        <div className="cl-sr" aria-live="polite" data-testid="sim-said">
          {said}
        </div>
      </div>
      {/* The Agents page's own frame (its toolbar, stage and narrow-layout targets), then the simulation's steps. */}
      <style>{SHELL_CSS + GALLERY_CSS + DISCOVERY_CSS + SIMULATION_CSS}</style>
    </section>
  );
}

export const SIMULATION_CSS = `
.as { min-width: 0; }
.as-stage { max-width: 960px; }
.as-banner { margin: 0; display: inline-flex; align-self: start; justify-self: start; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--bg-1); font-size: 13px; font-weight: 600; color: var(--fg); }
.as-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; min-width: 0; }
.as-step { min-width: 0; border: 1px solid var(--line-soft, var(--line)); border-radius: 10px; padding: 14px 16px; background: var(--bg); }
.as-step > section { display: grid; gap: 10px; min-width: 0; }
.as-step p { margin: 0; font-size: 14px; line-height: 1.5; max-width: 72ch; overflow-wrap: anywhere; }
.as-step__title { margin: 0; display: flex; align-items: center; gap: 8px; font-family: var(--sans); font-size: 16px; font-weight: 600; color: var(--fg); text-transform: none; letter-spacing: 0; }
.as-step__n { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--bg-1); border: 1px solid var(--line); font-size: 13px; }
.as-desc { display: grid; gap: 6px; min-width: 0; }
.as-desc__h { margin: 6px 0 0; font-family: var(--sans); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fg-dim); }
.as-desc__list { margin: 0; display: grid; gap: 4px; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; }
.as-made { color: var(--fg-dim); }
.as-choices { border: 0; margin: 0; padding: 0; display: grid; gap: 8px; min-width: 0; }
.as-choice { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 1.45; min-width: 0; }
.as-choice input { margin-top: 3px; }
.as-choice__purpose { display: block; color: var(--fg-dim); overflow-wrap: anywhere; }
.as-example { display: grid; gap: 4px; max-width: 28rem; }
.as-actions { display: flex; gap: 8px; }
.as-surface { max-width: none; margin: 0; min-width: 0; }
.as-surface .cl-frame { overflow-x: auto; }
.as-surface--stale .cl-frame { opacity: 0.55; }
.as .cl-refusal { margin: 0; max-width: none; }
.as-note { display: grid; gap: 4px; }
.as .cl-discovery__json { max-height: 22rem; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.cl[data-layout="narrow"] .as-step { padding: 12px; }
.cl[data-layout="narrow"] .as .cl-tool, .cl[data-layout="narrow"] .as .cl-tech summary, .cl[data-layout="narrow"] .as .cl-input { min-height: 44px; }
.cl[data-layout="narrow"] .as-choice input { width: 24px; height: 24px; }
@media (forced-colors: active) { .as-surface--stale .cl-frame { opacity: 1; border-style: dashed; } }
`;
