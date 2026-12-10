"use client";

/**
 * The connected workspace's own interface (D1.1b): the scope and the signed-in person, the Publish panel's sections
 * organized by the designer's questions (critique §6.2), and the confirmations for Send, Approve, Publish, Stop
 * publishing, Withdraw and Restore. Every authority state shown here comes from an authority answer, dated where it
 * is an observation; device state keeps its device words.
 *
 * Nothing here offers to review, certify or mark a confirmation step as reviewed (AC9). The publish confirmation
 * states the rule, what is not known and what was last observed, and makes no statement about the review status of
 * the version being published (AC25).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KEY_WORDS, knownRefusal, rolesText } from "./codes";
import type { Connection, ConnectionState, Outcome } from "./connection";
import { validationKey } from "./connection";
import {
  approvalOf,
  approvalRequest,
  capitalized,
  engineeringRequest,
  levelsOf,
  liveKey,
  observedElsewhere,
  openWithdrawals,
  pendingWhat,
  PROTOCOLS,
  recordsOf,
  recordText,
  slugOf,
  timeOf,
  type KeyKind,
  type Levels,
  type Observation,
  type Place,
  type Protocol,
  type PublicationRecord,
} from "./model";

export const SCOPE_LABEL = "Local test authority (synthetic)";

export type DialogSpec =
  | { kind: "send"; next?: number }
  | { kind: "approve"; protocol: Protocol; again?: boolean }
  | { kind: "publish"; protocol: Protocol }
  | { kind: "stop"; record: PublicationRecord }
  | { kind: "withdraw" }
  | { kind: "restore"; protocol: Protocol };

const REASONS: Array<[string, string]> = [
  ["incorrect", "It is incorrect"],
  ["superseded", "A newer version replaces it"],
  ["safety", "A safety problem"],
  ["requested", "Someone asked for it"],
  ["other", "Another reason"],
];
const otherProtocol = (p: Protocol): Protocol => (p === "1.0" ? "0.9.1" : "1.0");
const seconds = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Copy text for a handoff. The page never sends it anywhere; a refused clipboard selects the text instead. */
export async function copyText(text: string, fallback: () => void): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    fallback();
    return false;
  }
}

// ---- The header: one scope label, which also says who is signed in -----------------------------------------

/** Inside the one scope label, so the header keeps D1.1a's rows (AC15, AC24). The roles are in the Publish panel,
 *  beside the actions they govern (PersonRoles). */
export function PersonLabel({ state }: { state: ConnectionState | null }) {
  if (!state?.session) return null;
  return (
    <>
      {/* A no-break space keeps the "·" with the word before it (D1.1a). */}
      <span className="cl-head__sep">{"\u00a0· "}</span>
      <span className="cl-head__person" data-testid="person-label" title="Chosen in the demonstration harness, outside the product">
        signed in as {state.session.person.name}
      </span>
    </>
  );
}

// ---- The Publish panel, connected ------------------------------------------------------------------------

interface PanelProps {
  conn: Connection;
  state: ConnectionState;
  def: { id: string; version: number; status: string; actions: Array<{ consequential?: boolean }> };
  name: string;
  place: Place;
  protocol: Protocol;
  asksPrivate: boolean;
  /** This device's content hash of a final version: what "Check now" compares a lost send against. */
  deviceSha?: string;
  /** The device's own words about a draft (what changed, its checks), shown under "This version". */
  draftDetails: ReactNode;
  versionsList: ReactNode;
  names: (id: string) => string | undefined;
  open: (spec: DialogSpec) => void;
  notify: (o: Outcome) => void;
  onOpenVersion: (v: number) => void;
  /** Show this group's answer, for this key, in the Agents view (D1.2): every task, not only this version's. */
  onAgents?: (group: string, key: KeyKind) => void;
}

function Section({ title, children, testid }: { title: string; children: ReactNode; testid?: string }) {
  return (
    <section className="cl-section" data-testid={testid}>
      <h3 className="cl-label">{title}</h3>
      {children}
    </section>
  );
}

export function ConnectedPanel(p: PanelProps) {
  const { state, def, place, protocol, name } = p;
  const v = def.version;
  const stored = place.kind === "stored" ? place.sha : null;
  const roles = state.session?.roles ?? [];
  const busy = state.busy !== null || state.sessionChanged;
  const consequential = def.actions.some((a) => a.consequential);
  const stale = state.stale && state.readAt ? (
    <p className="cl-notice cl-notice--warn" data-testid="connected-stale" role="status">
      Can’t reach the authority · showing what it said at {timeOf(state.readAt)}. Records and observations below are from then, not now. Nothing can be sent until it answers.{" "}
      <button className="cl-link" onClick={() => void p.conn.refresh()} data-testid="connected-retry">
        Try again
      </button>
    </p>
  ) : state.stale ? (
    <p className="cl-notice cl-notice--warn" data-testid="connected-stale" role="status">
      Can’t reach the authority. Nothing from it can be shown, and nothing can be sent until it answers.{" "}
      <button className="cl-link" onClick={() => void p.conn.refresh()} data-testid="connected-retry">
        Try again
      </button>
    </p>
  ) : null;
  const pending = state.pending[`${def.id}@${v}`];

  return (
    <div data-testid="connected-panel" data-place={place.kind}>
      {state.session && (
        <p className="cl-dim" data-testid="person-roles">
          Signed in as {state.session.person.name} · {rolesText(state.session.roles)} (as last reported), chosen in the demonstration harness.
        </p>
      )}
      {stale}
      {state.sessionChanged && (
        <p className="cl-notice cl-notice--warn" data-testid="connected-session-changed">
          The demonstration was reset, or the test person changed, after this page loaded. Nothing more is sent from this page.{" "}
          <button className="cl-link" onClick={() => location.reload()}>
            Reload
          </button>
        </p>
      )}
      {pending?.kind === "uncertain" && (
        <p className="cl-notice cl-notice--warn" data-testid="connected-uncertain">
          {pending.restored ? "Before this page reloaded: " : ""}
          {capitalized(pendingWhat(pending))} was sent at {timeOf(pending.at)}, and no answer came: the outcome is not known.{" "}
          {state.sessionChanged ? (
            "Its outcome stays unknown: Composer doesn’t read it from another demonstration or as another person."
          ) : (
            <>
              Nothing else is sent for v{v} until Check now has read the authority.{" "}
              <button className="cl-link" disabled={busy} onClick={() => void p.conn.checkNow({ id: def.id, version: v }).then(p.notify)} data-testid="connected-check-now">
                Check now
              </button>
            </>
          )}
          {state.unkept ? " This browser doesn’t let Composer keep it across a reload: after one, this page won’t know it was sent." : ""}
        </p>
      )}
      {state.earlier.length > 0 && (
        <details className="cl-tech" data-testid="connected-earlier" open>
          <summary>Sent before the demonstration or the test person changed · outcome not known</summary>
          <ul className="cl-plain">
            {state.earlier.map((m) => (
              <li key={`${m.target.id}@${m.target.version}:${m.at}`}>
                {p.names(m.target.id) ?? m.target.id} · {capitalized(pendingWhat(m))} was sent at {timeOf(m.at)}, and no answer came. Its outcome stays unknown: Composer doesn’t read it from another demonstration or as another person.
              </li>
            ))}
          </ul>
        </details>
      )}
      <Section title="This version" testid="connected-this-version">
        <p className="cl-text" data-testid="publish-this-version">
          {place.kind === "draft"
            ? place.stored
              ? `v${v} is a draft ${place.from === "device" ? "on this device" : "in the sample"}. The authority already stores a different v${v}, so this draft can’t be sent as v${v}; sending it makes the next number from it.`
              : `v${v} is a draft ${place.from === "device" ? "on this device" : "in the sample"}. The authority doesn’t have it. Sending it makes it final: it can’t change after that.`
            : place.kind === "not-sent"
              ? `v${v} is final ${place.from === "sample" ? "in the sample" : "on this device"} and not sent: the authority doesn’t have it. An approval on this device isn’t shown while connected; it is not the authority’s.`
              : place.kind === "conflict"
                ? `v${v} is final on this device, and the authority stores a different v${v}. Yours is kept here, unchanged; nothing was overwritten. It can be sent under the next number.`
                : place.kind === "stored"
                  ? `v${v} is stored on the authority with exactly this content${place.here ? "" : " (this device didn’t make it; it came from the authority)"}. It can’t change; a further change needs a new draft.`
                  : state.stale
                    ? `Whether the authority stores v${v} isn’t known: it hasn’t answered since this page opened.`
                    : "Asking the authority…"}
        </p>
        {p.asksPrivate && (
          <p className="cl-dim" data-testid="connected-private">
            {place.kind === "stored"
              ? `It declares a private input. The authority stores v${v} as shown above; agents aren’t offered a definition that asks for a private value.`
              : "A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents."}
          </p>
        )}
        {p.draftDetails}
        {p.versionsList}
        {(place.kind === "stored" || place.kind === "conflict") && (
          <details className="cl-tech" data-testid="connected-identity">
            <summary>Technical details</summary>
            <dl className="cl-kv">
              <div>
                <dt>Composition</dt>
                <dd>{def.id}</dd>
              </div>
              {place.kind === "stored" ? (
                <div>
                  <dt>Content</dt>
                  <dd>{place.sha.slice(0, 16)}</dd>
                </div>
              ) : (
                <>
                  <div>
                    <dt>This device’s</dt>
                    <dd>{place.mine.slice(0, 16)}</dd>
                  </div>
                  <div>
                    <dt>The authority’s</dt>
                    <dd>{place.theirs.slice(0, 16)}</dd>
                  </div>
                </>
              )}
            </dl>
          </details>
        )}
      </Section>

      <Section title="Approved for" testid="connected-approved-for">
        {place.kind === "unknown" ? (
          <p className="cl-dim" data-testid="connected-not-known">
            {state.stale ? "Not known until the authority answers." : "Asking the authority…"}
          </p>
        ) : !stored ? (
          <p className="cl-dim" data-testid="connected-not-on-authority">
            Not on the authority, so nothing is approved there. Approval happens on the authority, per A2UI version, after the version is sent.
          </p>
        ) : (
          <ApprovedFor {...p} sha={stored} roles={roles} busy={busy} />
        )}
      </Section>

      <Section title="Published to" testid="connected-published-to">
        {place.kind === "unknown" ? (
          <p className="cl-dim">{state.stale ? "Not known until the authority answers." : "Asking the authority…"}</p>
        ) : !stored ? (
          <p className="cl-dim">Only a version approved on the authority can be published to an agent group.</p>
        ) : (
          <PublishedTo {...p} sha={stored} roles={roles} busy={busy} />
        )}
      </Section>

      {consequential && (
        <Section title="Confirmation step" testid="connected-confirmation">
          <p className="cl-text" data-testid="confirmation-rule">
            This screen commits something. Engineering reviews the confirmation step of every exact version, outside Composer, before agents may run a task with it. Every new version needs its own review, even for a wording change. Composer can’t review it, and approval doesn’t cover it.
          </p>
          <ConfirmationAnswer state={state} def={def} sha={stored} names={p.names} />
          {stored && (
            <button
              className="cl-tool"
              onClick={() =>
                void copyText(engineeringRequest({ name, id: def.id, version: v, sha: stored }), () => undefined).then((ok) =>
                  p.notify(ok ? { tone: "ok", text: "Copied a request for engineering’s review of this exact version. Composer sends it nowhere." } : { tone: "warn", text: `The clipboard refused. The request names ${def.id} v${v} and its content hash ${stored}.` }),
                )
              }
              data-testid="copy-engineering-request"
            >
              Copy request for engineering
            </button>
          )}
        </Section>
      )}

      <Section title="What agents get" testid="connected-agents">
        <WhatAgentsGet {...p} sha={stored} busy={busy} />
      </Section>

      <details className="cl-tech" data-testid="how-versions-reach-agents">
        <summary>How a version reaches agents</summary>
        <ol className="cl-plain cl-steps">
          <li>A draft’s checks pass here, on this device.</li>
          <li>It is sent for approval: it becomes final, and the authority stores that exact content under its number.</li>
          <li>The authority runs its own checks, per A2UI version. Passing here is not passing there.</li>
          <li>An approver approves it for an A2UI version.</li>
          <li>A publisher publishes it to an agent group.</li>
          <li>What the group’s agents get is asked with a test key, through several requests in turn: it is not one snapshot, and holds only for when it was asked.</li>
        </ol>
        <p className="cl-dim">This is a local test authority with synthetic people and agents. Nothing here is live.</p>
      </details>
    </div>
  );
}

function ApprovedFor(p: PanelProps & { sha: string; roles: string[]; busy: boolean }) {
  const { state, def, name } = p;
  const v = def.version;
  const approver = p.roles.includes("approver");
  const withdrawn = openWithdrawals(state.authority, def.id, v).length > 0;
  const anyApproved = PROTOCOLS.some((x) => approvalOf(state.authority, def.id, v, p.sha, x)?.state === "approved");
  const canWrite = !p.busy && !state.stale && state.pending[`${def.id}@${v}`]?.kind !== "uncertain";
  const lines = PROTOCOLS.map((line) => ({ line, a: approvalOf(state.authority, def.id, v, p.sha, line) ?? { state: "none" as const } }));
  // V6d (section 7): the Inspector's grammar, facts first as labelled lines, then actions. Each action names the A2UI
  // version it is for, so it reads the same away from its line.
  const steps = lines.filter(({ a }) => a.state !== "approved");
  return (
    <>
      <dl className="cl-kv cl-approvals cl-approvals--lines" data-testid="authority-approval-by-version">
        {lines.map(({ line, a }) => {
          const check = state.validations[validationKey({ id: def.id, version: v, sha: p.sha }, line)];
          const words = { approved: "Approved on the authority", withdrawn: "Withdrawn", "needs-recheck": "Rules changed: needs checking again", voided: "Voided: approve again", none: "Not approved" }[a.state];
          return (
            <div key={line} data-a2ui={line} data-approval={a.state}>
              <dt>A2UI {line}</dt>
              <dd>
                {words}
                <span className="cl-dim" data-testid={`authority-checks-${line}`}>
                  {" · "}
                  {check ? `the authority’s checks ${check.ok ? "pass" : "fail"} (this session, ${timeOf(check.at)})` : "the authority’s checks: not held in this session"}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="cl-dim">Each A2UI version is approved separately. An approval on this device is not shown while connected: it is not the authority’s.</p>
      {(steps.length > 0 || (!withdrawn && anyApproved)) && (
        <div className="cl-pub-actions" data-testid="approved-for-actions">
          {steps.map(({ line, a }) =>
            a.state === "withdrawn" ? (
              <button key={line} className="cl-tool" disabled={!canWrite} onClick={() => p.open({ kind: "restore", protocol: line })} data-testid={`restore-${line}`}>
                Restore for A2UI {line}…
              </button>
            ) : (
              <button key={line} className="cl-tool" disabled={!canWrite} onClick={() => p.open({ kind: "approve", protocol: line, again: a.state === "needs-recheck" })} data-testid={`authority-approve-${line}`}>
                Approve for A2UI {line}…
              </button>
            ),
          )}
          {!withdrawn && anyApproved && (
            <button className="cl-tool" disabled={!canWrite} onClick={() => p.open({ kind: "withdraw" })} data-testid="authority-withdraw">
              Withdraw approval…
            </button>
          )}
        </div>
      )}
      {!approver && (
        <div className="cl-eligibility" data-testid="approval-handoff">
          <p className="cl-text">
            Your roles here, as last reported: {rolesText(p.roles)}. Approving is an approver’s step; the authority decides, and that report can lag.
          </p>
          <button
            className="cl-tool"
            onClick={() =>
              void copyText(approvalRequest({ name, id: def.id, version: v, sha: p.sha, protocol: p.protocol, from: state.session?.person.name ?? "a test person" }), () => undefined).then((ok) =>
                p.notify(ok ? { tone: "ok", text: `Copied an approval request for ${name} v${v}, A2UI ${p.protocol}, with its exact content hash. Composer sends it nowhere.` } : { tone: "warn", text: `The clipboard refused. Ask an approver to approve ${def.id} v${v} for A2UI ${p.protocol}, content ${p.sha}.` }),
              )
            }
            data-testid="copy-approval-request"
          >
            Copy approval request
          </button>
        </div>
      )}
    </>
  );
}

function PublishedTo(p: PanelProps & { sha: string; roles: string[]; busy: boolean }) {
  const { state, def } = p;
  const v = def.version;
  const records = recordsOf(state.publications, def.id, v, p.sha);
  const groups = state.publications?.audiences ?? [];
  const approved = approvalOf(state.authority, def.id, v, p.sha, p.protocol)?.state === "approved";
  const canWrite = !p.busy && !state.stale && state.pending[`${def.id}@${v}`]?.kind !== "uncertain";
  return (
    <>
      <p className="cl-dim">From the authority’s publication records{state.readAt ? `, read at ${timeOf(state.readAt)}` : ""}. A record says what is published, not what an agent is offered.</p>
      <ul className="cl-plain cl-pub-records" data-testid="publication-records">
        {groups.flatMap((g) =>
          PROTOCOLS.map((line) => {
            const live = records.find((r) => r.audienceId === g.audienceId && r.protocolVersion === line && r.state === "live");
            return (
              <li key={`${g.slug}-${line}`} data-group={g.slug} data-a2ui={line} data-record={live ? "live" : "none"}>
                <span className="cl-record">Record</span> {live ? `Published to ${g.slug} for A2UI ${line}` : `Not published to ${g.slug} for A2UI ${line}`}
                {live && (
                  <button className="cl-tool cl-tool--inline" disabled={!canWrite} onClick={() => p.open({ kind: "stop", record: live })} data-testid={`stop-${g.slug}-${line}`}>
                    Stop publishing…
                  </button>
                )}
              </li>
            );
          }),
        )}
        {records
          .filter((r) => r.state !== "live")
          .map((r) => (
            <li key={r.publicationId} data-record={r.state} data-reason={r.revokeReason ?? undefined}>
              <span className="cl-record">Record</span> {slugOf(state.publications, r.audienceId) ?? "a group"} · A2UI {r.protocolVersion} · {recordText(r)}
            </li>
          ))}
      </ul>
      {groups.length === 0 && <p className="cl-dim">This project has no agent groups. Creating one is a publisher’s step outside Composer.</p>}
      {p.asksPrivate ? (
        <p className="cl-dim" data-testid="publish-private">Not offered for publishing: it asks for a private value.</p>
      ) : approved ? (
        <div className="cl-pub-actions">
          <button className="cl-tool" disabled={!canWrite || groups.length === 0} onClick={() => p.open({ kind: "publish", protocol: p.protocol })} data-testid="authority-publish">
            Publish to an agent group for A2UI {p.protocol}…
          </button>
        </div>
      ) : (
        <p className="cl-dim">Publishing for A2UI {p.protocol} needs v{v} approved for A2UI {p.protocol} on the authority first.</p>
      )}
    </>
  );
}

/** The confirmation-step answer, only as an agent's key was told it, dated, with the key. Never Composer's own. */
function ConfirmationAnswer({ state, def, sha, names }: { state: ConnectionState; def: { id: string; version: number }; sha: string | null; names: (id: string) => string | undefined }) {
  for (const o of state.observations) {
    for (const t of o.tasks) {
      const ref = t.answer.ok ? (t.answer.result?.consequential?.reference as { composition: string; version: number; definitionSha256: string } | null) : null;
      if (!ref || ref.composition !== def.id || ref.version !== def.version || (sha && ref.definitionSha256 !== sha)) continue;
      const levels = levelsOf(o, def, sha, state.publications, names);
      const task = levels.tasks.find((x) => x.task === t.task);
      if (!task?.confirmation) continue;
      return (
        <p className="cl-text" data-testid="confirmation-answer" data-confirmation={task.confirmation.state}>
          As the authority answered the test key {o.key.label} at {timeOf(o.askedAt)}, for {task.title}: {task.confirmation.text}.
        </p>
      );
    }
  }
  return (
    <p className="cl-dim" data-testid="confirmation-answer" data-confirmation="not-asked">
      Composer can’t see the reviewed list. The authority says whether this version’s confirmation step is reviewed only in its answer to an agent’s key, for a version it selects for a task.
    </p>
  );
}

function WhatAgentsGet(p: PanelProps & { sha: string | null; busy: boolean }) {
  const { state, def, protocol } = p;
  const groups = state.session?.groups ?? [];
  const live = p.sha ? recordsOf(state.publications, def.id, def.version, p.sha).filter((r) => r.state === "live" && r.protocolVersion === protocol) : [];
  const firstLive = live.length ? slugOf(state.publications, live[0]!.audienceId) : null;
  const [group, setGroup] = useState<string>(firstLive ?? groups[0]?.slug ?? "concierge-test");
  const [key, setKey] = useState<KeyKind>("full");
  useEffect(() => {
    if (firstLive) setGroup(firstLive);
  }, [firstLive]);
  const o = state.observations.find((x) => x.group === group && x.key.kind === key && x.protocolVersion === protocol);
  return (
    <>
      <p className="cl-dim">Asked by the runner with a test key it keeps; the page never sees a key. Each answer is gathered through several requests in turn, not as one snapshot, and holds only for when it was asked. Whether an agent may start and act holds for that key only.</p>
      <div className="cl-agents-ask">
        <label>
          <span>Agent group</span>
          <select className="af-select cl-input" value={group} onChange={(e) => setGroup(e.target.value)} data-testid="observe-group">
            {groups.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.slug}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Test key</span>
          <select className="af-select cl-input" value={key} onChange={(e) => setKey(e.target.value as KeyKind)} data-testid="observe-key">
            {(["full", "find-only"] as KeyKind[]).map((k) => (
              <option key={k} value={k}>
                {groups.find((g) => g.slug === group)?.keys.find((x) => x.kind === k)?.label ?? k} ({KEY_WORDS[k]})
              </option>
            ))}
          </select>
        </label>
        <button className="cl-tool" disabled={p.busy || !!state.stale} onClick={() => void p.conn.observe(group, key, protocol).then(p.notify)} data-testid="observe-ask">
          {state.busy === "observe" ? "Asking…" : `Ask now, in A2UI ${protocol}`}
        </button>
      </div>
      {o ? <ObservationView o={o} levels={levelsOf(o, def, p.sha, state.publications, p.names)} current={o.liveKey === liveKey(state.publications)} def={def} stale={!!state.stale} onOpenVersion={p.onOpenVersion} /> : <p className="cl-dim" data-testid="observation-none">Not asked for {group} with this key in A2UI {protocol} in this session.</p>}
      {p.onAgents && (
        <p className="cl-dim" data-testid="observation-agents">
          This shows only the tasks this version can fill.{" "}
          <button className="cl-link" onClick={() => p.onAgents!(group, key)} data-testid="open-agents">
            See every task for {group} in Agents
          </button>
        </p>
      )}
    </>
  );
}

export function ObservationView({ o, levels, current, def, stale, onOpenVersion }: { o: Observation; levels: Levels; current: boolean; def: { id: string; version: number }; stale: boolean; onOpenVersion: (v: number) => void }) {
  const v = def.version;
  return (
    <div className="cl-eligibility cl-observation" data-testid="observation" data-group={o.group} data-key={o.key.kind} data-a2ui={o.protocolVersion} data-current={current && !stale}>
      <p className="cl-observation__source" data-testid="observation-source">
        Asked at {seconds(o.askedAt)} with the test key <strong>{o.key.label}</strong> ({KEY_WORDS[o.key.kind]}), in A2UI {o.protocolVersion} · local test authority
      </p>
      {(!current || stale) && (
        <p className="cl-dim" data-testid="observation-old">
          {stale ? "From before the authority stopped answering." : "Asked before the latest change to the publications: ask again for what agents get now."}
        </p>
      )}
      <ul className="cl-plain cl-levels">
        <li data-level="published" data-value={levels.published.length > 0}>
          <span className="cl-record">Record</span> {levels.published.length > 0 ? `v${v} is published to ${o.group} for A2UI ${o.protocolVersion}.` : `v${v} is not published to ${o.group} for A2UI ${o.protocolVersion}.`}
        </li>
        <li data-level="offered" data-value={levels.offered ?? "refused"}>
          {levels.offered === null
            ? `This key’s answer: ${levels.discoveryRefused && knownRefusal(levels.discoveryRefused) && levels.discoveryRefused !== "unauthenticated" ? "refused" : "not authorized"}. That is true of this key, not of the group.`
            : levels.offered
              ? `Offered to ${o.group}: v${v}, exactly this version.`
              : `Not offered to ${o.group}: v${v}.`}
          {levels.offered !== null && levels.offeredVersions.length > 0 && (
            <span className="cl-dim"> Versions of this composition listed to the group: {levels.offeredVersions.map((x) => `v${x}`).join(", ")}. An agent that names an older exact version may still use it.</span>
          )}
        </li>
        {levels.tasks.map((t) => (
          <li key={t.task} data-task={t.task} className="cl-level-task">
            <strong>{t.title}</strong>
            {(
              <ul className="cl-plain">
                {t.step && (
                  <li data-level="selected" data-value={t.selected?.version ?? "none"}>
                    {t.selected ? (
                      t.selectedThis ? (
                        `Selected for “${t.step.title}”: v${t.selected.version}, this version.`
                      ) : (
                        <>
                          Selected for “{t.step.title}”: v{t.selected.version}, not v{v}.{" "}
                          <button className="cl-link" onClick={() => onOpenVersion(t.selected!.version)} data-testid={`open-selected-${t.selected.version}`}>
                            Open v{t.selected.version}
                          </button>
                        </>
                      )
                    ) : (
                      `Nothing selected for “${t.step.title}”.`
                    )}
                  </li>
                )}
                <li data-level="screens" data-value={t.ready}>
                  {t.ready ? (
                    "Screens in place: every step has exactly one usable screen."
                  ) : t.blocking.length > 1 ? (
                    <>
                      {t.blocking.length} steps are missing a screen:
                      <ul className="cl-plain" data-testid="blocking-steps">
                        {t.blocking.map((b) => (
                          <li key={b.step} data-step={b.step}>
                            {b.sentence}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    (t.blocking[0]?.sentence ?? t.why ?? "Missing a screen.")
                  )}
                </li>
                <li data-level="eligible" data-value={t.executable}>
                  {t.executable ? "Eligible to run, for this key, when asked. A run can still be refused." : t.ready ? `Not eligible to run, for this key: ${t.why ?? "the authority gave no reason."}` : "Not eligible to run: a screen is missing."}
                </li>
                {t.confirmation && t.confirmation.state !== "unresolved" && (
                  <li data-level="confirmation" data-value={t.confirmation.state}>
                    {t.confirmation.text}.
                  </li>
                )}
              </ul>
            )}
          </li>
        ))}
        {levels.tasks.length === 0 && <li className="cl-dim">No task this group can be asked about has a step this composition can fill.</li>}
        {levels.unanswered.length > 0 && (
          <li className="cl-dim" data-level="unanswered" data-value={levels.unanswered.length}>
            This key’s answer: {levels.unanswered.length === 1 ? "1 task was" : `${levels.unanswered.length} tasks were`} not answered for it. Whether {levels.unanswered.length === 1 ? "it involves" : "they involve"} this composition is not known from a refusal, so {levels.unanswered.length === 1 ? "it isn’t" : "they aren’t"} listed here.
          </li>
        )}
      </ul>
    </div>
  );
}

// ---- The confirmations -----------------------------------------------------------------------------------

interface DialogProps {
  spec: DialogSpec;
  state: ConnectionState;
  def: { id: string; version: number; status: string; actions: Array<{ consequential?: boolean }> };
  name: string;
  sha: string | null;
  protocol: Protocol;
  names: (id: string) => string | undefined;
  busy: boolean;
  confirm: (extra: { group?: string; reason?: string }) => void;
  cancel: () => void;
}

export function ConnectedDialog(d: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const groups = d.state.publications?.audiences ?? [];
  const [group, setGroup] = useState(groups[0]?.slug ?? "");
  const [reason, setReason] = useState("");
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    cancelRef.current?.focus();
    return () => {
      if (el?.open) el.close();
    };
  }, []);
  const v = d.def.version;
  const consequential = d.def.actions.some((a) => a.consequential);
  const spec = d.spec;
  let title = "";
  let body: ReactNode = null;
  let button = "";
  let ready = true;
  switch (spec.kind) {
    case "send": {
      const n = spec.next ?? v;
      title = spec.next ? `Send as v${n}?` : `Send v${v} for approval?`;
      button = spec.next ? `Send as v${n}` : `Send v${v}`;
      body = (
        <ul className="cl-plain">
          {spec.next ? (
            <li>
              A different v{v} is stored on the authority. Yours stays on this device as it is. v{n} is made from it with the same content, checked here, made final, and sent.
            </li>
          ) : d.def.status === "draft" ? (
            <li>v{v} becomes final on this device: it can’t change after this. A further change needs a new draft.</li>
          ) : null}
          <li>
            The authority stores exactly this content as {d.name} v{n}. That number can never hold other content.
          </li>
          <li>Then the authority runs its own checks for A2UI {d.protocol}. Checks here don’t count there.</li>
          <li>Sending doesn’t approve it. An approver approves it, per A2UI version; nothing is published.</li>
        </ul>
      );
      break;
    }
    case "approve": {
      const p = spec.protocol;
      title = spec.again ? `Check and approve v${v} again for A2UI ${p}?` : `Approve v${v} for A2UI ${p} on the authority?`;
      button = `Approve for A2UI ${p}`;
      const ran = d.sha ? d.state.validations[validationKey({ id: d.def.id, version: v, sha: d.sha }, p)] : undefined;
      body = (
        <ul className="cl-plain">
          {spec.again && <li>The rules changed since v{v} was approved, so its approval no longer counts. This approves it again under the rules in force.</li>}
          <li>{ran?.ok ? `The authority’s checks for A2UI ${p} passed in this session (${timeOf(ran.at)}).` : `The authority runs its own checks for A2UI ${p} first; approval needs them to pass there.`}</li>
          <li>
            This records an approval of exactly this content, for A2UI {p} only. A2UI {otherProtocol(p)} is approved separately.
          </li>
          <li>Nothing is published: no agent gets it until it is published to a group.</li>
          {consequential && <li>This screen commits something. Approving doesn’t cover its confirmation step: engineering reviews that, outside Composer.</li>}
        </ul>
      );
      break;
    }
    case "publish": {
      const p = spec.protocol;
      title = `Publish v${v} to an agent group for A2UI ${p}?`;
      button = group ? `Publish to ${group}` : "Publish";
      ready = !!group;
      const audience = groups.find((g) => g.slug === group);
      const others = (d.state.publications?.publications ?? []).filter((r) => r.composition === d.def.id && r.version !== v && r.state === "live" && r.protocolVersion === p && r.audienceId === audience?.audienceId);
      const newest = others.reduce((m, r) => Math.max(m, r.version), 0);
      const seen = d.state.observations.find((o) => o.group === group && o.protocolVersion === p);
      const seenLevels = seen ? levelsOf(seen, d.def, d.sha, d.state.publications, d.names) : null;
      const seenTask = seenLevels?.tasks.find((t) => t.selected);
      // Publish what you tested (D1.2, a concept only): what another group's agents were told about exactly this version.
      const elsewhere = d.sha ? observedElsewhere(d.state.observations, { id: d.def.id, version: v, sha: d.sha }, group, p, liveKey(d.state.publications)) : [];
      body = (
        <>
          <label className="cl-field">
            <span>Agent group</span>
            <select className="af-select cl-input" value={group} onChange={(e) => setGroup(e.target.value)} data-testid="publish-group">
              {groups.map((g) => (
                <option key={g.audienceId} value={g.slug}>
                  {g.slug}
                </option>
              ))}
            </select>
          </label>
          <dl className="cl-voices" data-testid="publish-voices">
            <div data-voice="rule">
              <dt>Rule</dt>
              <dd>
                For each task step, the authority selects the highest-numbered matching version among those it actually offers the group.{" "}
                {newest > v
                  ? `v${newest} is also published to ${group} for A2UI ${p}: where the authority offers v${newest} for a step, it selects v${newest}, not v${v}.`
                  : newest > 0
                    ? `v${newest} is also published to ${group} for A2UI ${p}: where the authority offers v${v} for a step, it selects v${v} over v${newest}; where it doesn’t, publishing v${v} changes nothing there.`
                    : `Nothing else of ${d.name} is published to ${group} for A2UI ${p}.`}
              </dd>
            </div>
            <div data-voice="not-known">
              <dt>Not known</dt>
              <dd>{consequential ? `Whether engineering has reviewed v${v}’s confirmation step. Composer can’t check that before publishing.` : "What the group’s agents are told until someone asks."}</dd>
            </div>
            <div data-voice="observed">
              <dt>Last observed</dt>
              <dd>
                {seen && seenTask
                  ? `${timeOf(seen.askedAt)}, with ${seen.key.label}: ${seenTask.title} ${seenTask.executable ? "was eligible to run" : seenTask.ready ? "was not eligible to run" : "was missing a screen"}, with v${seenTask.selected!.version}.`
                  : seen
                    ? `${timeOf(seen.askedAt)}, with ${seen.key.label}: no task selected ${d.name}.`
                    : `Nothing asked for ${group} in A2UI ${p} in this session.`}
              </dd>
            </div>
            {elsewhere.length > 0 && (
              <div data-voice="observed-elsewhere" data-testid="publish-observed-elsewhere">
                <dt>Observed elsewhere</dt>
                <dd>
                  {elsewhere.map((e) => (
                    <span key={e.group} className="cl-voice-line">
                      In {e.group} at {timeOf(e.askedAt)}, with {e.label}: {e.tasks.map((t) => `${t.title} selected exactly v${v}, ${t.executable ? "eligible to run for that key" : t.ready ? "screens in place, not eligible for that key" : "a step missing a screen"}`).join("; ")}.
                      {e.current ? "" : " Asked before the latest change to the publications."}{" "}
                    </span>
                  ))}
                  Observed only: nothing was run or confirmed. {group} is a separate group, and may be told something different; ask it after publishing.
                </dd>
              </div>
            )}
          </dl>
          <p className="cl-dim">Agents that follow the authority’s answer are told what it selects. An agent that names an older exact version may still use it.</p>
        </>
      );
      break;
    }
    case "stop": {
      const slug = slugOf(d.state.publications, spec.record.audienceId) ?? "the group";
      title = `Stop publishing v${v} to ${slug} for A2UI ${spec.record.protocolVersion}?`;
      button = "Stop publishing";
      body = (
        <ul className="cl-plain">
          <li>The publication record ends now. v{v}’s approval stands.</li>
          <li>If an older version is still published to {slug}, the authority answers with the newest one that is.</li>
          <li>Publishing again later makes a new record.</li>
        </ul>
      );
      break;
    }
    case "withdraw": {
      const live = d.sha ? recordsOf(d.state.publications, d.def.id, v, d.sha).filter((r) => r.state === "live").length : 0;
      title = `Withdraw v${v}’s approval on the authority?`;
      button = "Withdraw approval";
      ready = reason !== "";
      body = (
        <>
          <ul className="cl-plain">
            <li>It covers every A2UI version.</li>
            <li>{live ? `Every publication of v${v} ends now (${live} live), and none comes back by itself.` : `v${v} has no live publication.`}</li>
            <li>v{v} itself doesn’t change.</li>
            <li>Restoring it needs the authority’s checks again, one A2UI version at a time.</li>
          </ul>
          <label className="cl-field">
            <span>Reason (the authority requires one)</span>
            <select className="af-select cl-input" value={reason} onChange={(e) => setReason(e.target.value)} data-testid="withdraw-reason" required>
              <option value="">Choose a reason</option>
              {REASONS.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </>
      );
      break;
    }
    case "restore": {
      const p = spec.protocol;
      title = `Restore v${v}’s approval for A2UI ${p}?`;
      button = `Run checks and restore for A2UI ${p}`;
      body = (
        <ul className="cl-plain">
          <li>The authority runs its checks for A2UI {p} again now; it is restored only if they pass.</li>
          <li>A2UI {otherProtocol(p)} stays voided until it is approved again.</li>
          <li>Publications don’t come back: publish again.</li>
        </ul>
      );
      break;
    }
  }
  return (
    <dialog
      ref={ref}
      className="cl-dialog"
      aria-labelledby="cl-connected-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!d.busy) d.cancel();
      }}
      data-testid="connected-dialog"
      data-kind={spec.kind}
    >
      <h2 className="cl-bar__title" id="cl-connected-title">
        {title}
      </h2>
      <p className="cl-dim cl-dialog__where">Local test authority (synthetic) · signed in as {d.state.session?.person.name ?? "a test person"}</p>
      {body}
      <div className="cl-bar__actions">
        <button className={`cl-tool ${spec.kind === "withdraw" || spec.kind === "stop" ? "cl-tool--danger" : "cl-tool--primary"}`} onClick={() => d.confirm({ group, reason })} disabled={d.busy || !ready} data-testid="connected-confirm">
          {d.busy ? "Working…" : button}
        </button>
        <button className="cl-tool" ref={cancelRef} onClick={d.cancel} disabled={d.busy} data-testid="connected-cancel">
          Cancel
        </button>
      </div>
    </dialog>
  );
}

export const CONNECTED_CSS = `
.cl-head__person { white-space: nowrap; }
/* V1: the local scope label is the Sample's chip in the application bar. Under its name, two short lines at every
   width, where these compositions are kept and who is signed in, so where it wraps never depends on the type's metrics
   (O8). The separator stays in the text, read but not drawn; the dashed edge says the authority is a local one. */
.ab-chip:has([data-scope="local-runner"]) { border-style: dashed; max-width: 280px; }
[data-scope="local-runner"] .ab-chip__meta { display: grid; }
[data-scope="local-runner"] .ab-chip__meta > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-scope="local-runner"] .cl-head__sep { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.cl-record { display: inline-block; font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--fg-dim); border: 1px solid var(--line); border-radius: 3px; padding: 0 4px; margin-right: 4px; }
.cl-tool--inline { margin-left: 8px; min-height: 32px; }
/* V6d (section 7): the Publish tab's sections read as the Inspector's others do, facts first as labelled lines, then a
   row of actions. A record keeps its own Stop publishing…, at the end of its line. */
.cl-pub-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0 4px; }
.cl-pub-records { display: grid; gap: 6px; margin: 8px 0; }
/* Each A2UI version is one labelled line: its label and its words in the list's two columns, one line under the other.
   (Each line's wrapper had been one cell of the two-column list, so the lines sat side by side, the second squeezed.) */
.cl-approvals--lines > div { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; }
.cl-pub-records > li { line-height: 1.5; }
.cl-agents-ask { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; margin: 8px 0; }
.cl-agents-ask label, .cl-field { display: grid; gap: 4px; font-size: 13px; color: var(--fg-dim); }
.cl-field { margin: 8px 0 12px; }
.cl-observation__source { font-size: 13px; color: var(--fg-body); margin: 0; }
.cl-levels > li { margin: 4px 0; }
.cl-level-task > ul { margin: 4px 0 0 12px; }
.cl-voices { display: grid; gap: 8px; margin: 8px 0; }
.cl-voices > div { display: grid; grid-template-columns: 96px 1fr; gap: 8px; }
.cl-voices dt { font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--fg-dim); padding-top: 2px; }
.cl-voices dd { margin: 0; }
.cl-dialog__where { margin: 0 0 8px; font-size: 13px; }
.cl-status--approved .cl-status__dot, .cl-status--live .cl-status__dot, .cl-status--published .cl-status__dot { background: var(--green-bright); }
.cl-status--not-sent .cl-status__dot, .cl-status--not-approved .cl-status__dot, .cl-status--loading .cl-status__dot { background: transparent; border: 1.5px solid var(--fg-dim); }
.cl-status--stale .cl-status__dot, .cl-status--conflict .cl-status__dot, .cl-status--uncertain .cl-status__dot, .cl-status--partial .cl-status__dot, .cl-status--needs-recheck .cl-status__dot, .cl-status--not-eligible .cl-status__dot, .cl-status--superseded .cl-status__dot, .cl-status--session-changed .cl-status__dot { background: var(--warn, #c9a35a); }
.cl-status--checks-fail .cl-status__dot { background: var(--err, #d9826b); }
@media (max-width: 899px) {
  .cl-tool--inline { min-height: 44px; }
  .cl-pub-actions .cl-tool { min-height: 44px; }
  .cl-voices > div { grid-template-columns: 1fr; gap: 2px; }
}
`;
