"use client";

/**
 * V6c: a component's page in Design system (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criterion 10).
 *
 * The stage shows one specimen per treatment the project actually draws: the component's declared variants, emitted
 * through the project's profile and drawn by its renderer. Variants the profile emits alike are one treatment, named by
 * all of them (shadcn/ui's six Button variants are three today); variants the catalog keeps apart but the renderer draws
 * alike are merged once they are drawn, by comparing what was drawn, never by a list kept here. Nothing claims a
 * treatment the project does not draw. Keeping every source variant distinct is F2's work, not this page's.
 *
 * The Inspector says what the design system says about the component (Use it for, Not for), the rules that apply to it,
 * where the project uses it, and what a drawn control does here. Its Technical details hold the properties, the mapping
 * and the description editor, which saves exactly as the older component page does (app/views/component-view.tsx).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { shownValueWords, type ValueEntry } from "@dspack-studio/shadcn-form-renderers";
import { enumMembers, parseEnumValues } from "../../app/contract-enums";
import { saveIssue } from "../../app/save-outcome";
import { useComposer } from "../../app/state";
import { canvasScopeFor, registryFor } from "../workspace/registries";
import { Thumbnail, drawingKeyOf, type ThumbnailContent } from "../workspace/thumbnail";
import { allRules, behaviourOf, emittedTreatments, rulesFor, firstSentence, variantsOf, type ComponentEntry, type ComponentState, type RuleView } from "./model";
import { lookOf } from "./look";
import { specimenKey, specimensOf, type Specimen } from "./specimen";

type Json = Record<string, unknown>;

// The renderer package's value-entry controls (its `ValueEntry`), which it draws as shown, not operable, in a shadcn/ui project.
const SHOWN: ReadonlySet<string> = new Set<ValueEntry>(["Select", "Checkbox", "Switch", "RadioGroup", "Textarea"]);
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/**
 * What a specimen's frame draws: the picture, or why there is none. A gap is never drawn; an unverified component is
 * not claimed either way; a refused specimen is only this picture's absence, never a claim about what the component is.
 */
export function specimenContent(specimen: Specimen | null | undefined, registryId: string | undefined, state: ComponentState): ThumbnailContent {
  if (state === "gap") return { kind: "unavailable", words: "Not drawn" };
  if (state === "unverified") return { kind: "unavailable", words: "Not verified" };
  if (!specimen) return { kind: "preparing" };
  if (!specimen.ok) return { kind: "refused", words: "No specimen" };
  const { messages, catalog } = specimen.drawn.emitted;
  return { kind: "picture", picture: { catalog, registry: registryFor(registryId, catalog), messages, drawingKey: drawingKeyOf(messages as object) } };
}

/** What the project's renderer would draw for a component, for a refusal that is about the picture only. */
const WOULD_DRAW: Partial<Record<ComponentState, string>> = {
  drawn: "would draw it natively",
  wireframe: "would draw it as a wireframe",
  contents: "would draw what it holds",
};

/**
 * Why a component's page shows no specimen, when none of its treatments has one: what the catalog and renderer can do
 * with it, then what refused the picture. A rule is named by its meaning and leads to Rules; the catalog's own finding
 * is behind a disclosure. A rule's finding is not shown: it is worded for a screen's purpose, which a specimen has none of.
 */
function SpecimenRefusal({ entry, refusal, onRule }: { entry: ComponentEntry; refusal: Extract<Specimen, { ok: false }>; onRule: (id: string) => void }) {
  const { contract } = useComposer();
  const rule = refusal.kind === "rule" && refusal.rule ? allRules(contract).find((r) => r.id === refusal.rule) : undefined;
  const can = WOULD_DRAW[entry.state];
  const represented = can ? `The catalog represents ${entry.name}, and this project’s renderer ${can}` : null;
  return (
    <div className="ds-gap" data-testid="ds-specimen-refusal">
      {refusal.kind === "rule" ? (
        <p>
          <strong>No specimen is shown.</strong> {represented ? `${represented}, but a rule for every screen forbids it inside a screen:` : "A rule for every screen forbids it inside a screen:"}{" "}
          {rule ? (
            <button type="button" className="bw-link" onClick={() => onRule(rule.id)} data-testid={`ds-rule-link-${rule.id}`}>
              {firstSentence(rule.rationale) || rule.id}
            </button>
          ) : (
            <span className="ds-mono">{refusal.rule ?? "a rule"}</span>
          )}
        </p>
      ) : (
        <p>
          <strong>No specimen is shown.</strong> {represented ? `${represented}. ` : ""}
          {refusal.why.replace(/, so no specimen is shown\.$/, ".")}
        </p>
      )}
      {refusal.kind !== "rule" && refusal.detail && (
        <details>
          <summary>What the check found</summary>
          <p className="ds-mono">{refusal.detail}</p>
        </details>
      )}
    </div>
  );
}

export function Treatments({ entry, system, registryId, onRule }: { entry: ComponentEntry; system: string; registryId: string | undefined; onRule: (id: string) => void }) {
  const { contract, profile } = useComposer();
  const variants = useMemo(() => variantsOf(contract, entry.id).map((v) => v.value), [contract, entry.id]);
  const [specimens, setSpecimens] = useState<Map<string, Specimen> | null>(null);
  useEffect(() => {
    setSpecimens(null);
    if (entry.state === "gap" || entry.state === "unverified") return;
    // After the page is drawn: emitting each variant takes a moment, and the page should not wait for it.
    const t = setTimeout(() => setSpecimens(specimensOf(contract, profile, variants.length ? variants.map((variant) => ({ id: entry.id, variant })) : [{ id: entry.id }])), 0);
    return () => clearTimeout(t);
  }, [contract, profile, entry.id, entry.state, variants]);

  // The profile's treatments: variants whose specimens emit the same messages are one to the catalog.
  const statics = useMemo(() => {
    if (!specimens) return null;
    if (variants.length === 0) return [{ variants: [] as string[], specimen: specimens.get(specimenKey({ id: entry.id }))! }];
    const get = (v: string) => specimens.get(specimenKey({ id: entry.id, variant: v }))!;
    return emittedTreatments(variants, (v) => {
      const s = get(v);
      return s.ok ? s.drawn.emitted.messages : null;
    }).map((g) => ({ variants: g.variants, specimen: get(g.variants[0]!) }));
  }, [specimens, variants, entry.id]);

  // The renderer's treatments: once every picture is drawn, groups that look the same are merged.
  const list = useRef<HTMLUListElement>(null);
  const [merged, setMerged] = useState<number[][] | null>(null);
  useEffect(() => {
    setMerged(null);
    if (!statics) return;
    const el = list.current;
    if (!el) return;
    let done = false;
    const compare = () => {
      if (done) return;
      const frames = [...el.querySelectorAll<HTMLElement>("[data-ds-treatment] [data-thumbnail]")];
      const pictures = frames.filter((f) => f.dataset.thumbnail === "picture");
      if (pictures.some((f) => f.dataset.thumbnailPhase !== "drawn")) return;
      done = true;
      watch.disconnect();
      const looks = frames.map((f) => (f.dataset.thumbnail === "picture" ? lookOf(f) : null));
      const groups: number[][] = [];
      looks.forEach((look, i) => {
        const same = look === null ? undefined : groups.find((g) => looks[g[0]!] === look);
        if (same) same.push(i);
        else groups.push([i]);
      });
      setMerged(groups);
    };
    const watch = new MutationObserver(() => requestAnimationFrame(compare));
    watch.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-thumbnail-phase"] });
    requestAnimationFrame(compare);
    return () => {
      done = true;
      watch.disconnect();
    };
  }, [statics]);

  if (entry.state === "gap" || entry.state === "unverified") return null;
  const scope = canvasScopeFor(registryId);
  const shown = statics ? (merged ? merged.map((g) => ({ variants: g.flatMap((i) => statics[i]!.variants), specimen: statics[g[0]!]!.specimen })) : statics) : null;
  const n = variants.length;
  const note =
    !merged || !statics || n < 2
      ? null
      : merged.length < statics.length
        ? `The ${system} contract declares ${n} variants of ${entry.name}. The catalog keeps ${statics.length === n ? "each one" : `${statics.length} of them`} apart, but this project’s renderer draws them alike, so here they are ${merged.length} treatment${merged.length === 1 ? "" : "s"}.`
        : statics.length < n
          ? `The ${system} contract declares ${n} variants of ${entry.name}; this project’s catalog carries them as ${statics.length} treatments, so some variants look alike here. Keeping each one distinct is planned.`
          : null;
  // When no treatment has a specimen, the page says why once; when only some lack one, each says so under its frame.
  const refusals = (shown ?? []).map((t) => t.specimen).filter((x): x is Extract<Specimen, { ok: false }> => !!x && !x.ok);
  const noneDrawn = !!shown && shown.length > 0 && refusals.length === shown.length;
  return (
    <>
      {noneDrawn && <SpecimenRefusal entry={entry} refusal={refusals[0]!} onRule={onRule} />}
      <ul ref={list} className="ds-treatments" data-testid="ds-treatments" data-compared={merged ? "true" : undefined} aria-label={`${entry.name} as this project draws it`}>
        {(shown ?? [{ variants: variants.length ? [variants[0]!] : [], specimen: null as Specimen | null }]).map((t, i) => (
          <li key={t.variants.join(",") || i} className="ds-treatment" data-ds-treatment={i}>
            <Thumbnail content={specimenContent(t.specimen, registryId, entry.state)} className="ds-spec" scaleClassName="ds-spec__scale" canvas="ds-specimen" scope={scope} margin={2400} fit="content" testId={`ds-treatment-${i}`} />
            {/* "As drawn" names a picture; a frame with no specimen is not one. */}
            {(t.variants.length > 0 || !t.specimen || t.specimen.ok) && (
              <p className="ds-treatment__variants" data-testid={`ds-treatment-${i}-variants`}>
                {t.variants.length ? t.variants.map(cap).join(", ") : "As drawn"}
              </p>
            )}
            {t.specimen && !t.specimen.ok && !noneDrawn && <p className="ds-treatment__words">{t.specimen.why}</p>}
            {t.specimen?.ok && t.specimen.candidate.example && <p className="ds-treatment__words">From the example “{t.specimen.candidate.example.name}”.</p>}
          </li>
        ))}
      </ul>
      {note && (
        <p className="ds-note" data-testid="ds-collapse-note">
          {note}
        </p>
      )}
    </>
  );
}

/** Rules that apply to the component, meaning first; each leads to it on the Rules page. */
function RulesThatApply({ rules, onRule }: { rules: RuleView[]; onRule: (id: string) => void }) {
  if (rules.length === 0) return <p>No rule names it.</p>;
  return (
    <ul>
      {rules.map((r) => (
        <li key={r.id} className="ds-rule">
          <button type="button" className="bw-link" onClick={() => onRule(r.id)} data-testid={`ds-rule-link-${r.id}`}>
            {firstSentence(r.rationale) || r.id}
          </button>
          <span className="ds-rule__how">{r.intents.length ? `On screens for ${r.intents.length === 1 ? "one intent" : `${r.intents.length} intents`}` : "On every screen"} · {r.severity === "must" ? "refuses a screen that breaks it" : r.severity === "should" ? "warns" : "notes"}</span>
        </li>
      ))}
    </ul>
  );
}

export interface InUse {
  screens: Array<{ id: string; name: string }>;
  compositions: Array<{ id: string; version: number; name: string }>;
  examples: number;
}

function Section({ title, testId, children }: { title: string; testId: string; children: ReactNode }) {
  return (
    <section className="ds-section" data-testid={testId}>
      <h2 className="bw-label">{title}</h2>
      {children}
    </section>
  );
}

export function ComponentInspector({
  entry,
  catalog,
  registryId,
  inUse,
  onRule,
  onScreen,
  onComposition,
}: {
  entry: ComponentEntry;
  catalog: unknown;
  registryId: string | undefined;
  inUse: InUse;
  onRule: (id: string) => void;
  onScreen: (id: string) => void;
  onComposition: (id: string, version: number) => void;
}) {
  const { contract } = useComposer();
  const rules = useMemo(() => rulesFor(contract, entry.id), [contract, entry.id]);
  const shown = registryId === "shadcn" && entry.a2ui && SHOWN.has(entry.a2ui) ? shownValueWords(entry.a2ui as ValueEntry) : undefined;
  const behaviour = entry.state === "drawn" ? behaviourOf(catalog, entry.a2ui, shown, entry.id) : null;
  return (
    <>
      {entry.whenToUse && (
        <section className="ds-section">
          <h2 className="bw-label">Use it for</h2>
          <p data-testid="ds-use-for">{entry.whenToUse}</p>
        </section>
      )}
      {entry.whenNotToUse && (
        <section className="ds-section">
          <h2 className="bw-label">Not for</h2>
          <p data-testid="ds-not-for">{entry.whenNotToUse}</p>
        </section>
      )}
      {behaviour && (
        <Section title="What it does here" testId="ds-behaviour-section">
          <p data-testid="ds-behaviour">{behaviour.words}</p>
        </Section>
      )}
      <Section title="Rules that apply" testId="ds-rules-apply">
        <RulesThatApply rules={rules} onRule={onRule} />
      </Section>
      <Section title="In use" testId="ds-in-use">
        {inUse.screens.length === 0 && inUse.compositions.length === 0 ? (
          <p>No screen or composition in this project uses it yet.</p>
        ) : (
          <ul>
            {inUse.screens.map((s) => (
              <li key={s.id}>
                <button type="button" className="bw-link" onClick={() => onScreen(s.id)} data-testid={`ds-used-screen-${s.id}`}>
                  {s.name}
                </button>{" "}
                <span className="ds-rule__how">Screen</span>
              </li>
            ))}
            {inUse.compositions.map((c) => (
              <li key={`${c.id}@${c.version}`}>
                <button type="button" className="bw-link" onClick={() => onComposition(c.id, c.version)} data-testid={`ds-used-composition-${c.id}`}>
                  {c.name}
                </button>{" "}
                <span className="ds-rule__how">Composition, v{c.version}</span>
              </li>
            ))}
          </ul>
        )}
        {inUse.examples > 0 && (
          <p className="ds-rule__how" style={{ marginTop: 8 }}>
            The design system’s own examples use it {inUse.examples} time{inUse.examples === 1 ? "" : "s"}.
          </p>
        )}
      </Section>
      <details className="ds-technical" data-testid="ds-technical">
        <summary>Technical details</summary>
        <TechnicalDetails entry={entry} />
      </details>
    </>
  );
}

/**
 * The properties, the mapping, and the description editor. The editor saves as the older component page does: the same
 * fields, on blur, through `saveContract` (the ledger-honouring save), with the same messages.
 */
function TechnicalDetails({ entry }: { entry: ComponentEntry }) {
  const { contract, saveContract } = useComposer();
  const [newProp, setNewProp] = useState({ name: "", type: "string", values: "", required: false, description: "" });
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => setSaved(null), [entry.id]);
  const raw = ((contract?.components ?? {}) as Record<string, Json>)[entry.id];
  if (!contract || !raw) return null;
  const update = async (mutate: (draft: Json) => void) => {
    const draft = structuredClone(contract);
    mutate((draft.components as Record<string, Json>)[entry.id]!);
    const result = await saveContract(draft, { label: `the change to '${entry.id}'` });
    setSaved(result.saved ? (result.inMemory ? "saved for this session (browser)" : "saved") : result.reason === "refused" ? `not saved: ${result.messages[0]}` : saveIssue(result));
  };
  const addProp = () =>
    void update((c) => {
      const props = ((c.props as Record<string, unknown> | undefined) ??= {}) as Record<string, unknown>;
      props[newProp.name] = {
        type: newProp.type,
        ...(newProp.type === "enum" ? { values: parseEnumValues(newProp.values) } : {}),
        ...(newProp.required ? { required: true } : {}),
        ...(newProp.description ? { description: newProp.description } : {}),
      };
    });
  const mapping =
    entry.state === "gap"
      ? `The catalog cannot represent it: ${entry.coverage || entry.reason}`
      : entry.state === "unverified"
        ? `Not verified: ${entry.reason}${entry.coverage ? ` (the emitter says “${entry.coverage}”)` : ""}`
        : entry.state === "contents"
        ? `It has no A2UI component of its own: its contents are emitted (${entry.coverage}).`
        : `The catalog maps it to ${entry.a2ui} for both A2UI 0.9.1 and 1.0. Composer draws its screens with 0.9.1 messages.`;
  return (
    <div key={entry.id}>
      <p className="ds-rule__how" style={{ margin: "6px 0 10px" }} data-testid="ds-mapping">
        <span className="ds-mono">{entry.id}</span> · {mapping}
      </p>
      {/* Derived as the catalog table derives it (app/views/inventory-view.tsx), never stored. */}
      <p className="ds-rule__how" style={{ margin: "0 0 10px" }} data-testid="ds-lifecycle">
        Lifecycle: {raw.whenToUse ? "described" : "bare (no “Use it for” yet)"}
        {Object.keys((raw.props ?? {}) as object).length === 0 && " · needs props (it declares none)"}
      </p>
      {(["description", "whenToUse", "whenNotToUse"] as const).map((key) => (
        <label key={key} className="ds-field">
          <span>{key === "description" ? "Description" : key === "whenToUse" ? "Use it for" : "Not for"}</span>
          <textarea
            defaultValue={String(raw[key] ?? "")}
            data-testid={`field-${key}`}
            onBlur={(e) => {
              if (e.target.value !== String(raw[key] ?? "")) void update((c) => (c[key] = e.target.value));
            }}
          />
        </label>
      ))}
      <h3 className="bw-label" style={{ marginTop: 14 }}>
        Properties
      </h3>
      <table className="ds-props">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Type</th>
            <th scope="col">About</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries((raw.props ?? {}) as Record<string, Json>).map(([name, p]) => {
            const members = enumMembers(p as never);
            return (
              <tr key={name} data-testid={`prop-${name}`}>
                <td>
                  <code>{name}</code>
                </td>
                <td>
                  <code>
                    {String(p.type)}
                    {members.length > 0 && ` [${members.map((m) => m.value).join(", ")}]`}
                    {p.required ? " · required" : ""}
                  </code>
                </td>
                <td>{String(p.description ?? "")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="ds-add">
        <input aria-label="New property's name" placeholder="property name" value={newProp.name} onChange={(e) => setNewProp({ ...newProp, name: e.target.value })} data-testid="new-prop-name" />
        <select aria-label="New property's type" value={newProp.type} onChange={(e) => setNewProp({ ...newProp, type: e.target.value })}>
          {["string", "boolean", "number", "enum", "array"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input
          aria-label={newProp.type === "enum" ? "New property's values" : "New property's description"}
          placeholder={newProp.type === "enum" ? "values, comma separated" : "description"}
          value={newProp.type === "enum" ? newProp.values : newProp.description}
          onChange={(e) => setNewProp(newProp.type === "enum" ? { ...newProp, values: e.target.value } : { ...newProp, description: e.target.value })}
        />
        <label>
          <input type="checkbox" checked={newProp.required} onChange={(e) => setNewProp({ ...newProp, required: e.target.checked })} /> Required
        </label>
        <button type="button" className="bw-tool" disabled={!newProp.name} onClick={addProp} data-testid="add-prop">
          Add property
        </button>
      </div>
      {saved && (
        <p className="ds-saved" role="status" data-testid="save-state">
          {saved}
        </p>
      )}
    </div>
  );
}
