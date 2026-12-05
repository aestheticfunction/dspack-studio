"use client";

/**
 * The Agents segment, connected to the local test authority (D1.2; docs/repositioning/d1-publication/d12/).
 *
 * The question it answers: does this group of agents have the experiences it needs to perform a task, what prevents
 * it, and which composition needs attention? One answer is for one agent group, one A2UI version and one test key,
 * asked at a moment through several requests in turn (never a snapshot), and drawn only for that identity.
 *
 * The five levels stay apart, each with its own source: the group's publication records (a record); the exact
 * versions discovery offers the group in the A2UI version asked; the version the authority selects for each step;
 * whether every step has a usable screen; and whether the key that asked may run the task. A result for one key is
 * never said of the group, and eligibility never promises that a run succeeds.
 *
 * Reads only. Publishing and stopping happen in a version's Publish panel, which a step or an offered version opens
 * exactly (its composition, number and content hash), or says why it can't. No agent session, action or settlement is
 * started from here, and nothing asked here is kept beyond this page.
 */
import { useState, type ReactNode } from "react";
import { GENERIC, KEY_WORDS, refusalSentence } from "./codes";
import type { Connection, ConnectionState, Outcome } from "./connection";
import { freshnessOf, groupViewOf, holdingOf, identityKey, identityOf, liveKey, timeOf, type Freshness, type GroupTask, type GroupView, type Identity, type KeyKind, type Protocol, type Reference } from "./model";

/** The group and key chosen here, for this page: kept when the workspace is drawn again for another A2UI version. */
let chosen: { group: string | null; key: KeyKind } = { group: null, key: "full" };
/** Open the Agents view on this group and key (from a version's Publish panel). */
export function chooseAgents(group: string, key: KeyKind) {
  chosen = { group, key };
}

/** "15:10:32", as the rest of the connected workspace writes times (timeOf, to the minute). */
const seconds = (iso: string) => {
  const d = new Date(iso);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
};

export interface AgentsProps {
  conn: Connection;
  state: ConnectionState;
  /** The A2UI version in view: the workspace's own control, shown in the ask row. */
  protocol: Protocol;
  protocolControl: ReactNode;
  names: (id: string) => string | undefined;
  /** This device's copy of a version: whether it is final, and its content hash. Null when the device has no such number. */
  device: (composition: string, version: number) => { status: string; sha?: string } | null;
  /** Open exactly this version, with its Publish panel. Called only when the device holds exactly that content. */
  open: (ref: Reference, why: string) => void;
}

export function ConnectedAgents(p: AgentsProps) {
  const { conn, state, protocol } = p;
  const groups = state.session?.groups ?? [];
  const [picked, setPicked] = useState<string | null>(chosen.group);
  const [key, setKeyState] = useState<KeyKind>(chosen.key);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const group = picked && groups.some((g) => g.slug === picked) ? picked : (groups[0]?.slug ?? picked ?? "");
  const setGroup = (g: string) => {
    chosen = { ...chosen, group: g };
    setPicked(g);
    setOutcome(null);
  };
  const setKey = (k: KeyKind) => {
    chosen = { ...chosen, key: k };
    setKeyState(k);
    setOutcome(null);
  };
  const identity: Identity = { group, key, protocol };
  const keyInfo = groups.find((g) => g.slug === group)?.keys.find((k) => k.kind === key);
  const label = keyInfo?.label ?? `${group}-${key}`;
  const held = identityOf(state.observations, identity);
  const ask = state.asks[identityKey(identity)] ?? null;
  const fresh = freshnessOf({ identity, observation: held, ask, liveKey: liveKey(state.publications), stale: !!state.stale, sessionChanged: state.sessionChanged });
  const view = held && fresh.kind !== "session-changed" ? groupViewOf(held, state.publications, p.names) : null;
  const asking = state.busy === "observe";
  const busy = state.busy !== null || state.sessionChanged || !state.session;
  const answered = state.sessionChanged ? [] : state.observations;
  // One ask at a time: when it is for another group, key or A2UI version, say which, so a disabled Ask now has a reason.
  const inFlight = asking ? (Object.values(state.asks).find((a) => a.result === "asking") ?? null) : null;
  const askingOther = inFlight && identityKey(inFlight) !== identityKey(identity) ? inFlight : null;
  const labelOf = (i: Identity) => groups.find((g) => g.slug === i.group)?.keys.find((k) => k.kind === i.key)?.label ?? `${i.group}-${i.key}`;

  return (
    <div className="cl-ag" data-testid="agents-connected" data-group={group} data-key={key} data-a2ui={protocol} data-freshness={fresh.kind}>
      <h1 className="cl-h cl-agents__title" id="cl-agents-title">
        Agents on the local test authority
      </h1>
      <p className="cl-dim" data-testid="agents-scope">
        What one group’s agents are told, asked now by the local runner with a test key it keeps. The page never sees a key. Each answer is for one agent group, one test key and one A2UI version. To publish or stop publishing, open a version: its Publish panel does that.
      </p>

      <div className="cl-agents-ask cl-ag__ask" role="group" aria-label="What to ask">
        <label>
          <span>Agent group</span>
          <select className="af-select cl-input" value={group} onChange={(e) => setGroup(e.target.value)} data-testid="agents-group" disabled={groups.length === 0}>
            {groups.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.slug}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Test key</span>
          <select className="af-select cl-input" value={key} onChange={(e) => setKey(e.target.value as KeyKind)} data-testid="agents-key">
            {(["full", "find-only"] as KeyKind[]).map((k) => (
              <option key={k} value={k}>
                {groups.find((g) => g.slug === group)?.keys.find((x) => x.kind === k)?.label ?? k} ({KEY_WORDS[k]})
              </option>
            ))}
          </select>
        </label>
        {p.protocolControl}
        <button
          className="cl-tool cl-tool--primary cl-ag__asknow"
          disabled={busy}
          onClick={() => {
            setOutcome(null);
            void conn.ask(group, key, protocol).then((o) => setOutcome(o.tone === "ok" ? null : o));
          }}
          data-testid="agents-ask"
        >
          {asking && fresh.kind === "loading" ? "Asking…" : "Ask now"}
        </button>
      </div>
      <p className="cl-ag__keyfact" data-testid="agents-key-fact">
        Test key <strong>{label}</strong>: {KEY_WORDS[key]}
        {keyInfo ? ` (scopes: ${keyInfo.scopes.join(", ")})` : ""}. What it is told holds for this key only, not for every agent in {group || "the group"}.
      </p>

      {askingOther && (
        <p className="cl-ag__state" role="status" data-testid="agents-asking-other">
          Asking {askingOther.group} with {labelOf(askingOther)} in A2UI {askingOther.protocol} now. Ask now waits until that answer arrives.
        </p>
      )}

      {answered.length > 0 && <HeldAnswers state={state} current={identity} onPick={(i) => {
            setGroup(i.group);
            setKey(i.key);
          }} protocol={protocol} />}

      <Freshness f={fresh} identity={identity} label={label} held={held} fromAsk={ask?.result === "refused"} outcome={outcome} readAt={state.readAt} onRetry={() => void conn.refresh()} />

      {view && <Answer view={view} p={p} readAt={state.readAt} />}

      <details className="cl-tech cl-ag__staging" data-testid="agents-staging">
        <summary>Trying a version in staging first</summary>
        <ol className="cl-plain">
          <li>Open the version and publish it to concierge-staging, in the A2UI version you mean.</li>
          <li>Ask here, with concierge-staging chosen: each task’s steps, the exact versions selected, and what stops it.</li>
          <li>Open the exact version the answer names, from its step.</li>
          <li>Publish that same version to concierge-test. It is a separate publication: nothing moves from staging by itself, and staging keeps its own.</li>
          <li>Ask here again, with concierge-test chosen. Its answer can differ from staging’s: each group is offered only what is published to it.</li>
        </ol>
        <p className="cl-dim">An answer here is what a key was told. Nothing was run or confirmed by asking.</p>
      </details>
    </div>
  );
}

/** The answers held in this page, one per group, key and A2UI version: choose one to show it. */
function HeldAnswers({ state, current, onPick, protocol }: { state: ConnectionState; current: Identity; onPick: (i: Identity) => void; protocol: Protocol }) {
  const now = liveKey(state.publications);
  return (
    <div className="cl-ag__held" data-testid="agents-held">
      <span className="cl-label">Answers in this page</span>
      <ul className="cl-ag__chips">
        {state.observations.map((o) => {
          const i: Identity = { group: o.group, key: o.key.kind, protocol: o.protocolVersion };
          const on = identityKey(i) === identityKey(current);
          const other = o.protocolVersion !== protocol;
          return (
            <li key={identityKey(i)}>
              <button
                className={`cl-ag__chip${on ? " cl-ag__chip--on" : ""}`}
                aria-pressed={on}
                disabled={other}
                title={other ? `Switch to A2UI ${o.protocolVersion} to show it` : undefined}
                onClick={() => onPick(i)}
                data-testid={`agents-held-${o.group}-${o.key.kind}-${o.protocolVersion}`}
              >
                {o.group} · {o.key.label} · A2UI {o.protocolVersion} · {timeOf(o.askedAt)}
                {o.liveKey !== now ? " · from before a change" : ""}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** How far to trust what is shown for this identity, said first (PD20, per identity). */
function Freshness({ f, identity, label, held, fromAsk, outcome, readAt, onRetry }: { f: Freshness; identity: Identity; label: string; held: { askedAt: string } | null; fromAsk: boolean; outcome: Outcome | null; readAt: string | null; onRetry: () => void }) {
  const { group, protocol } = identity;
  const earlier = held ? ` The answer shown is from ${timeOf(held.askedAt)}.` : "";
  let tone: "ok" | "warn" | "bad" | null = null;
  let text: ReactNode = null;
  switch (f.kind) {
    case "not-asked":
      text = `Not asked for ${group} with ${label} in A2UI ${protocol} in this page.`;
      break;
    case "loading":
      text = `Asking ${group}’s agents with ${label}, in A2UI ${protocol}…${held ? ` Until it answers, the answer shown is from ${timeOf(held.askedAt)}.` : ""}`;
      break;
    case "current":
      return outcome ? <p className={`cl-notice cl-notice--${outcome.tone}`} role="status" data-testid="agents-outcome">{outcome.text}</p> : null;
    case "old":
      tone = "warn";
      text = "Asked before the latest change to the publication records. Ask again for what the group’s agents are told now.";
      break;
    case "disconnected":
      tone = "warn";
      text = f.at ? (
        `No answer arrived from the runner at ${timeOf(f.at)}: whether it asked the authority is not known.${earlier || " Nothing has been answered for this group, key and A2UI version in this page."}`
      ) : (
        <>
          Can’t reach the authority{readAt ? ` · showing what it said at ${timeOf(readAt)}` : ""}. What is shown may not be current.{" "}
          <button className="cl-link" onClick={onRetry} data-testid="agents-retry">
            Try again
          </button>
        </>
      );
      break;
    case "refused":
      tone = "bad";
      text = fromAsk ? `${refusalSentence(f.code)}${earlier}` : `This key’s answer: ${f.code === "unauthenticated" ? "not authorized" : "refused"}. That is true of this key, not of the group.`;
      break;
    case "unavailable":
      tone = "warn";
      text = `${refusalSentence(f.code)}${earlier}`;
      break;
    case "session-changed":
      tone = "warn";
      text = "The demonstration was reset, or the test person changed, since this page loaded. Nothing asked before is shown. Reload to continue.";
      break;
  }
  return (
    <div className={tone ? `cl-notice cl-notice--${tone}` : "cl-ag__state"} role="status" data-testid="agents-state" data-kind={f.kind}>
      {text}
      {"code" in f && (
        <details className="cl-tech cl-tech--inline">
          <summary>Technical details</summary>
          <p>
            Code: <code>{f.code}</code>
          </p>
        </details>
      )}
    </div>
  );
}

/** One identity's answer: where it came from, the tasks, what is offered, and the group's records. */
function Answer({ view, p, readAt }: { view: GroupView; p: AgentsProps; readAt: string | null }) {
  const { identity, credential } = view;
  const live = view.records.filter((r) => r.state === "live");
  return (
    <div className="cl-ag__answer" data-testid="agents-answer" data-group={identity.group} data-key={identity.key} data-a2ui={identity.protocol}>
      <p className="cl-observation__source" data-testid="agents-source">
        Asked at {seconds(view.askedAt)} with the test key <strong>{credential.label}</strong>, in A2UI {identity.protocol} · local test authority.
        {readAt ? ` Publication records as read at ${seconds(readAt)}.` : ""} Put together from separate requests, one after another: not one snapshot.
      </p>

      <section className="cl-section" aria-labelledby="cl-ag-tasks" data-testid="agents-tasks">
        <h2 className="cl-label" id="cl-ag-tasks">
          Tasks, for {identity.group} with {credential.label}
        </h2>
        {view.tasks.length === 0 && <p className="cl-dim">The authority listed no task for this key.</p>}
        <ul className="cl-ag__tasks">
          {view.tasks.map((t) => (
            <TaskCard key={t.task} t={t} view={view} p={p} />
          ))}
        </ul>
      </section>

      <section className="cl-section" aria-labelledby="cl-ag-offered" data-testid="agents-offered">
        <h2 className="cl-label" id="cl-ag-offered">
          Offered to {identity.group} in A2UI {identity.protocol} · this key’s answer
        </h2>
        {view.offered === null ? (
          <p className="cl-text" data-testid="agents-offered-refused">
            This key’s answer: {view.offeredRefused === "unauthenticated" ? "not authorized" : "refused"}. Which versions are offered to the group is not known from it.
          </p>
        ) : view.offered.length === 0 ? (
          <p className="cl-text" data-testid="agents-offered-none">
            Nothing is offered to {identity.group} in A2UI {identity.protocol}.
            {live.some((r) => r.protocol !== identity.protocol) ? ` Its live records are for another A2UI version: a version published for one A2UI version is offered only in that one.` : ""}
          </p>
        ) : (
          <ul className="cl-plain cl-ag__offered">
            {view.offered.map((c) => (
              <li key={c.composition} data-composition={c.composition}>
                <strong>{c.name}</strong>:{" "}
                {c.versions.map((r, i) => (
                  <span key={r.version}>
                    {i > 0 ? ", " : ""}
                    <VersionLink r={r} p={p} short why={`offered to ${identity.group} in A2UI ${identity.protocol}`} />
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
        {view.offered && view.offered.some((c) => c.versions.length > 1) && <p className="cl-dim">For each step the authority selects the highest-numbered matching version it offers. An agent that names an older exact version may still use it.</p>}
      </section>

      <section className="cl-section" aria-labelledby="cl-ag-records" data-testid="agents-records">
        <h2 className="cl-label" id="cl-ag-records">
          Publication records for {identity.group}
        </h2>
        {view.records.length === 0 ? (
          <p className="cl-dim">No publication to {identity.group} is recorded.</p>
        ) : (
          <ul className="cl-plain">
            {view.records.map((r) => (
              <li key={r.publicationId} data-record={r.state} data-composition={r.composition} data-version={r.version} data-a2ui={r.protocol}>
                <span className="cl-record">Record</span> {r.name} v{r.version} · A2UI {r.protocol} · {r.text}
              </li>
            ))}
          </ul>
        )}
        <p className="cl-dim">A record says what was published to the group. What its agents are offered also depends on the A2UI version asked and on each version’s approval now.</p>
      </section>
    </div>
  );
}

function TaskCard({ t, view, p }: { t: GroupTask; view: GroupView; p: AgentsProps }) {
  const { identity, credential } = view;
  if (t.refused)
    return (
      <li className="cl-ag__task" data-task={t.task} data-refused={t.refused}>
        <h3 className="cl-ag__task-title">{t.title}</h3>
        <p className="cl-text" data-level="refused">
          The authority would not answer this task for this key ({t.refused === "unauthenticated" ? "not authorized" : "refused"}). That is true of this key, not of the group. Which compositions it involves is not known from a refusal.
        </p>
      </li>
    );
  return (
    <li className="cl-ag__task" data-task={t.task} data-ready={t.ready} data-executable={t.executable}>
      <h3 className="cl-ag__task-title">{t.title}</h3>
      <p className="cl-ag__marks">
        <span className={`cl-ag__mark cl-ag__mark--${t.ready ? "ok" : "no"}`} data-level="screens" data-value={t.ready}>
          {t.ready ? "Screens in place" : t.blocking.length > 1 ? `${t.blocking.length} steps missing a screen` : "A step is missing a screen"}
        </span>
        <span className={`cl-ag__mark cl-ag__mark--${t.executable ? "ok" : "no"}`} data-level="eligible" data-value={t.executable}>
          {t.executable ? `Eligible to run, for ${credential.label}` : `Not eligible to run, for ${credential.label}`}
        </span>
      </p>
      <ol className="cl-ag__steps">
        {t.steps.map((s) => (
          <li key={s.step} data-step={s.step} data-ok={s.ok} data-selected={s.selected ? `${s.selected.composition}@${s.selected.version}` : "none"}>
            <span className="cl-ag__step-title">{s.title}</span>
            {s.selected ? (
              <span>
                {" "}
                · selected: <VersionLink r={s.selected} p={p} short={p.names(s.selected.composition) === s.title} why={`selected for “${s.title}” in ${t.title}, for ${identity.group} in A2UI ${identity.protocol}`} />
              </span>
            ) : (
              <span className="cl-ag__blocked" data-testid="agents-blocking">
                {" "}
                · {s.sentence ?? GENERIC}
              </span>
            )}
          </li>
        ))}
      </ol>
      {t.ready && !t.executable && (
        <p className="cl-text" data-testid="agents-why-not">
          {t.eligibility ?? "The authority gave no reason."}
        </p>
      )}
      {!t.ready && <p className="cl-dim">Not eligible to run while a step is missing a screen.</p>}
      {/* Said once: when the authority's stop reason is the missing review, it already names the confirmation step. */}
      {t.confirmation && !(t.eligibility && t.code === "no-confirmation-contract") && (
        <p className="cl-text" data-level="confirmation" data-value={t.confirmation.state}>
          {t.confirmation.text}.
        </p>
      )}
      {t.executable && <p className="cl-dim">The authority would let this key start it now. A run can still be refused.</p>}
    </li>
  );
}

/** "v4", opening exactly that version when this device holds it; otherwise it says why it can't. Never another version. */
function VersionLink({ r, p, why, short = false }: { r: Reference; p: AgentsProps; why: string; short?: boolean }) {
  const name = p.names(r.composition) ?? r.composition;
  const text = short ? `v${r.version}` : `${name} v${r.version}`;
  const holding = holdingOf(r, p.device(r.composition, r.version));
  const id = `${r.composition}-${r.version}`;
  if (holding === "exact")
    return (
      <button className="cl-link" onClick={() => p.open(r, why)} data-testid={`agents-open-${id}`} aria-label={`Open ${name} v${r.version}`}>
        {text}
      </button>
    );
  return (
    <span data-testid={`agents-cannot-open-${id}`} data-holding={holding}>
      {text}{" "}
      <span className="cl-dim">({holding === "absent" ? `this device doesn’t hold v${r.version}` : `this device holds a different v${r.version}, so it isn’t opened`})</span>
    </span>
  );
}

export const AGENTS_CSS = `
.cl-ag { display: grid; gap: 4px; min-width: 0; }
.cl-ag > * { min-width: 0; }
.cl-ag__ask { align-items: end; }
.cl-ag__ask .cl-preview-protocol { display: grid; gap: 4px; font-size: 13px; color: var(--fg-dim); }
.cl-ag__ask select, .cl-ag__asknow { min-height: max(40px, var(--cl-target)); }
.cl-ag__asknow { min-width: 112px; }
.cl-ag__keyfact { font-size: 13px; color: var(--fg-dim); margin: 0 0 8px; overflow-wrap: anywhere; }
.cl-ag__state { font-size: 14px; color: var(--fg-dim); margin: 8px 0; }
.cl-ag__held { margin: 4px 0 8px; }
.cl-ag__chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.cl-ag__chip { min-height: var(--cl-target); padding: 0 10px; font: inherit; font-size: 13px; color: var(--fg-body); background: transparent; border: 1px solid var(--line); border-radius: 999px; cursor: pointer; text-align: left; overflow-wrap: anywhere; }
.cl-ag__chip--on { border-color: var(--green-bright); color: var(--fg); }
.cl-ag__chip:disabled { cursor: default; opacity: 0.6; }
.cl-ag__tasks { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.cl-ag__task { padding: 10px 12px; border: 1px solid var(--line-soft); border-left-width: 3px; border-radius: 4px; min-width: 0; overflow-wrap: anywhere; }
.cl-ag__task[data-executable="true"] { border-left-color: var(--green-deep); }
.cl-ag__task[data-ready="false"] { border-left-color: var(--err, #d9826b); }
.cl-ag__task[data-ready="true"][data-executable="false"] { border-left-color: var(--warn, #c9a35a); }
.cl-ag__task-title { font-size: 15px; font-weight: 600; color: var(--fg); margin: 0 0 6px; }
.cl-ag__marks { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 8px; }
.cl-ag__mark { font-size: 12px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--fg-body); }
.cl-ag__mark--ok { border-color: var(--green-deep); }
.cl-ag__mark--no { border-style: dashed; }
.cl-ag__steps { margin: 0 0 6px; padding-left: 20px; font-size: 14px; line-height: 1.55; display: grid; gap: 4px; }
.cl-ag__step-title { font-weight: 500; color: var(--fg); }
.cl-ag__blocked { color: var(--fg-body); }
.cl-ag__ask .cl-preview-protocol select { min-height: max(40px, var(--cl-target)); font-size: 14px; padding: 0 10px; }
.cl-ag__steps .cl-link, .cl-ag__offered .cl-link { display: inline-flex; align-items: center; justify-content: center; min-height: 24px; min-width: 24px; padding: 0 2px; }
.cl-ag__staging > summary::before, .cl-agents__device > summary::before { content: "▸"; display: inline-block; width: 1.2em; color: var(--fg-dim); }
.cl-ag__staging[open] > summary::before, .cl-agents__device[open] > summary::before { content: "▾"; }
@media (max-width: 899px) {
  .cl-ag__steps .cl-link, .cl-ag__offered .cl-link { min-height: 44px; min-width: 44px; }
  .cl-ag__ask > label, .cl-ag__ask .cl-preview-protocol { flex: 1 1 100%; }
  .cl-ag__ask .cl-input { width: 100%; }
  .cl-ag__asknow { flex: 1 1 100%; }
}
`;
