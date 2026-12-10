"use client";

/**
 * V6c: Design system's Rules and Checks (docs/repositioning/d1-publication/v6/V6.0.md, section 6; criterion 11).
 *
 * Rules (Governance's designer-facing name, owner decision O4) lead with what each rule means: the rules for every
 * screen, then each intent as a card that opens to its prose and its rules, rationale first. Identifiers and the rule
 * as written are under each rule's Technical details; adding and changing rules stays in the rule editor, an older page.
 *
 * Checks lead with the outcome: whether this project's examples pass, and what to look at if not. Run checks runs the
 * same checks the older Checks page's Validate ran (`runValidate`, with the catalog's gates from the project's emit), and
 * every finding, as the gates report it, is one disclosure down, with the same test ids. Passing, acknowledged, refused,
 * unavailable and not-yet-checked are told apart; nothing here changes a gate, a rule or what is enforced.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComposerFinding } from "@dspack-studio/composer-core";
import { useComposer } from "../../app/state";
import { everyScreenRules, firstSentence, intentsOf, allRules, type RuleView } from "./model";

/* ------------------------------------------------ Rules ------------------------------------------------ */

/** A rule pending focus: set by a component's Rules that apply, read once by the Rules page. */
let pendingRule: string | null = null;
export function showRule(id: string): void {
  pendingRule = id;
}

// A rule's severity is the contract's requirement: a "must" rule makes a
// breaking screen fail the rules gate (an error), a "should" rule warns.
const severityWords = (s: string) => (s === "must" ? "Refuses a screen that breaks it" : s === "should" ? "Warns, and lets the screen through" : "A note");

function RuleItem({ rule, focus }: { rule: RuleView; focus: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);
  return (
    <li ref={ref} tabIndex={focus ? -1 : undefined} data-focus={focus || undefined} data-testid={`ds-rule-${rule.id}`}>
      <p>{rule.rationale || rule.id}</p>
      <span className="ds-sev" data-severity={rule.severity}>
        {severityWords(rule.severity)}
      </span>
      <details className="ds-more">
        <summary>Technical details</summary>
        <p className="ds-rule__how">
          <span className="ds-mono">{rule.id}</span> · {rule.type} · {rule.severity}
        </p>
        <pre>{JSON.stringify(rule.raw, null, 2)}</pre>
      </details>
    </li>
  );
}

export function RulesView({ system, onEditor }: { system: string; onEditor: () => void }) {
  const { contract } = useComposer();
  const intents = useMemo(() => intentsOf(contract), [contract]);
  const every = useMemo(() => everyScreenRules(contract), [contract]);
  const total = useMemo(() => allRules(contract).length, [contract]);
  const [focusRule] = useState(() => {
    const id = pendingRule;
    pendingRule = null;
    return id;
  });
  const holder = focusRule ? (every.some((r) => r.id === focusRule) ? "every" : (intents.find((i) => i.rules.some((r) => r.id === focusRule))?.id ?? null)) : null;
  return (
    <>
      <p className="ds-lead" data-testid="governance-summary">
        {system} has {total} rule{total === 1 ? "" : "s"}. {every.length} apply to every screen; the others apply to screens made for one of its {intents.length} intents, the purpose a
        screen is for. Every screen Composer draws, and every check, is held to them.
      </p>
      <section className="ds-group" data-testid="ds-every-screen" aria-labelledby="ds-every-screen-h">
        <h2 className="ds-h2" id="ds-every-screen-h">
          Rules for every screen
        </h2>
        <details className="ds-intent" open={holder === "every" || undefined}>
          <summary>
            <span className="ds-intent__name">Whatever a screen is for</span>
            <span className="ds-intent__count">
              {every.length} rule{every.length === 1 ? "" : "s"}
            </span>
            <span className="ds-intent__gist">What no screen may do in {system}, and what every screen must have.</span>
          </summary>
          <div className="ds-intent__body">
            <ul className="ds-rules" style={{ marginTop: 10 }}>
              {every.map((r) => (
                <RuleItem key={r.id} rule={r} focus={r.id === focusRule} />
              ))}
            </ul>
          </div>
        </details>
      </section>
      <section className="ds-group" aria-labelledby="ds-intents-h">
        <h2 className="ds-h2" id="ds-intents-h">
          Rules by intent
        </h2>
        <ul className="ds-cards">
          {intents.map((i) => (
            <li key={i.id}>
              <details className="ds-intent" data-testid={`ds-intent-${i.id}`} open={holder === i.id || undefined}>
                <summary>
                  <span className="ds-intent__name">{i.name}</span>
                  <span className="ds-intent__count" data-testid={`ds-intent-${i.id}-count`}>
                    {i.rules.length} rule{i.rules.length === 1 ? "" : "s"}
                  </span>
                  <span className="ds-intent__gist">{firstSentence(i.description)}</span>
                </summary>
                <div className="ds-intent__body">
                  {i.description.trim() !== firstSentence(i.description).trim() && <p>{i.description}</p>}
                  {i.rules.length > 0 ? (
                    <ul className="ds-rules">
                      {i.rules.map((r) => (
                        <RuleItem key={r.id} rule={r} focus={r.id === focusRule} />
                      ))}
                    </ul>
                  ) : (
                    <p className="ds-rule__how">Only the rules for every screen apply.</p>
                  )}
                  <p className="ds-rule__how">
                    <button type="button" className="bw-link" onClick={onEditor}>
                      Edit in the rule editor
                    </button>
                    . Saving re-checks every surface in the project.
                  </p>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/* ------------------------------------------------ Checks ------------------------------------------------ */

const RANK = { error: 0, warn: 1, info: 2 } as const;
const SEVERITY = { error: "Refused", warn: "Warning", info: "Note" } as const;

/** The findings a designer should look at: errors and warnings, not acknowledged, not fidelity notes. */
export function toLookAt(findings: readonly ComposerFinding[]): ComposerFinding[] {
  return findings.filter((f) => f.gate !== "fidelity" && !f.acknowledged && (f.severity === "error" || f.severity === "warn"));
}

/** What the rail says beside Checks. */
export function checksStatus(validate: { ok: boolean; findings: ComposerFinding[] } | null | undefined, emit: { ok: boolean; findings?: ComposerFinding[] } | null | undefined): { words: string; tone?: "ok" | "warn" } {
  if (!validate) return { words: "Not run yet" };
  const n = toLookAt([...validate.findings, ...(emit?.findings ?? [])]).length;
  return n === 0 && validate.ok && emit?.ok !== false ? { words: "All pass", tone: "ok" } : { words: `${n} to look at`, tone: "warn" };
}

function FindingRow({ f }: { f: ComposerFinding }) {
  return (
    <tr data-testid={`finding-${f.gate}-${f.code}`}>
      <td className="ds-mono">
        {f.gate} <span style={{ color: "var(--fg-dim)" }}>{f.code}</span>
      </td>
      <td className="ds-mono">
        {f.severity}
        {f.acknowledged && (
          <span data-testid={`acknowledged-${f.target}`} title={`Declared a ${f.acknowledged.class} casualty of ${f.acknowledged.componentId}`} style={{ display: "block", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--fg-body)" }}>
            acknowledged
          </span>
        )}
      </td>
      <td className="ds-mono">{f.target || "—"}</td>
      <td>
        {f.message}
        {f.evidence && f.evidence.length > 0 && (
          <details style={{ marginTop: 4 }}>
            <summary style={{ cursor: "pointer", fontSize: 11, color: "var(--fg-dim)" }}>
              full gate output ({f.evidence.length} error{f.evidence.length === 1 ? "" : "s"})
            </summary>
            <pre data-testid={`finding-evidence-${f.gate}-${f.code}`} style={{ fontFamily: "var(--mono)", fontSize: 11, whiteSpace: "pre-wrap", maxHeight: 200, overflow: "auto", color: "var(--fg-dim)", margin: "4px 0 0" }}>
              {f.evidence.join("\n")}
            </pre>
          </details>
        )}
      </td>
    </tr>
  );
}

/** The gates' table, as the older Checks page draws it: a named region that is a tab stop only while it scrolls. */
function FindingsTable({ rows, label }: { rows: ComposerFinding[]; label: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rows]);
  return (
    <div ref={scroller} role="region" aria-label={label} tabIndex={scrolls ? 0 : undefined} data-testid="findings-scroll" style={{ maxWidth: "100%", overflowX: "auto" }}>
      <table className="ds-table">
        <thead>
          <tr>
            <th>gate</th>
            <th>severity</th>
            <th>target</th>
            <th>finding</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f, i) => (
            <FindingRow key={i} f={f} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChecksView({ names }: { names: ReadonlyMap<string, string> }) {
  const { emit, validate, runEmit, runValidate, busy, mode, flows, contract } = useComposer();
  const findings = [...(validate?.findings ?? []), ...(emit?.findings ?? [])];
  const look = toLookAt(findings).sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  const acknowledged = findings.filter((f) => f.acknowledged).length;
  const examples = ((contract?.examples ?? []) as unknown[]).length;
  const fidelity = findings.filter((f) => f.gate === "fidelity");
  const actionable = findings.filter((f) => f.gate !== "fidelity").sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  const flowSteps = flows.reduce((n, f) => n + f.steps.length, 0);
  const flowErrors = (validate?.findings ?? []).filter((f) => f.gate === "flow" && f.severity === "error").length;

  let tone: "ok" | "warn" | "err" | undefined;
  let big: string;
  let more: string;
  if (!emit) {
    big = "Checks are unavailable";
    more = "The catalog has not been emitted for this project, so nothing can be checked against it yet.";
  } else if (!validate) {
    big = "This project’s examples are not checked yet";
    more = `Run checks to hold every one of its ${examples} examples to the design system’s rules and the catalog’s gates.`;
  } else if (look.length === 0 && validate.ok && emit.ok) {
    tone = "ok";
    big = `All ${examples} examples pass every check`;
    more = acknowledged
      ? `${acknowledged} finding${acknowledged === 1 ? " is" : "s are"} acknowledged: what the profile declares the catalog cannot carry, listed with every finding below.`
      : "Every rule and every catalog gate passes.";
  } else if (look.length === 0) {
    tone = "err";
    big = "A gate fails";
    more = "Nothing is listed to look at, but the gates report a failure: every finding is below, as they report it.";
  } else {
    tone = look.some((f) => f.severity === "error") || !validate.ok || !emit.ok ? "err" : "warn";
    big = `${look.length} to look at`;
    more = look.some((f) => f.severity === "error")
      ? "A refused screen is not drawn until what it breaks is changed: the screen, or the rule in Rules."
      : "Warnings let a screen through; each says what the design system expects instead.";
  }

  return (
    <>
      <div className="ds-outcome" data-tone={tone} data-testid="ds-checks-outcome">
        <p className="ds-outcome__big">{big}</p>
        <p>{more}</p>
      </div>
      <div className="ds-actions">
        <button type="button" className="sh-btn sh-btn--primary" disabled={busy !== null} onClick={() => void runValidate()} data-testid="run-validate">
          Run checks
        </button>
        {mode === "agent" ? (
          <button type="button" className="bw-tool" disabled={busy !== null} onClick={() => void runEmit()} data-testid="run-emit">
            Emit catalog
          </button>
        ) : (
          <span className="ds-rule__how" style={{ maxWidth: "60ch" }}>
            The checks run in this browser. Writing the emitted files to disk, and the contract’s full harness, need the local agent.
          </span>
        )}
      </div>
      {look.length > 0 && (
        <ul className="ds-cards" aria-label="To look at">
          {look.map((f, i) => (
            <li key={i} className="ds-finding" data-severity={f.severity} data-testid={`ds-finding-card-${i}`}>
              <span className="ds-finding__where">
                {SEVERITY[f.severity]} · {f.target ? (names.get(f.target) ?? f.target) : "The design system"}
              </span>
              <p>{f.message}</p>
            </li>
          ))}
        </ul>
      )}
      <details className="ds-all" data-testid="ds-show-findings">
        <summary>Every finding, as the gates report it</summary>
        {emit && (
          <p className="ds-gate-line" data-ok={emit.ok} data-testid="emit-status">
            catalog gates (A1/A2/A3, both A2UI versions): {emit.ok ? "PASS" : "FAIL"}
          </p>
        )}
        {validate && (
          <p className="ds-gate-line" data-ok={validate.ok} data-testid="validate-status">
            contract + surface gates: {validate.ok ? "PASS" : "FAIL"}
          </p>
        )}
        {flows.length > 0 && (
          <p className="ds-gate-line" data-ok={!validate ? undefined : flowErrors === 0} data-testid="flows-summary">
            {flows.length} flow{flows.length === 1 ? "" : "s"} · {flowSteps} step{flowSteps === 1 ? "" : "s"} · flow checks {!validate ? "not run yet" : flowErrors === 0 ? "PASS" : "FAIL"}
          </p>
        )}
        {findings.length === 0 ? (
          <p className="ds-rule__how">No findings yet. Run checks.</p>
        ) : (
          <>
            {actionable.length > 0 ? (
              <FindingsTable rows={actionable} label="Findings" />
            ) : (
              <p className="ds-rule__how" data-testid="findings-clear">
                No error or warning findings; only fidelity notes below.
              </p>
            )}
            {fidelity.length > 0 && (
              <details data-testid="fidelity-notes" style={{ marginTop: 14 }}>
                <summary style={{ cursor: "pointer", fontSize: 12, color: "var(--fg-dim)" }}>
                  {fidelity.length} fidelity note{fidelity.length === 1 ? "" : "s"}: how this contract projects onto A2UI
                </summary>
                <FindingsTable rows={fidelity} label="Fidelity notes" />
              </details>
            )}
          </>
        )}
      </details>
    </>
  );
}
