/**
 * Task completeness (experimental, local and synthetic): whether a run accomplished what its task contract declares,
 * judged only from the run's own structured, redacted trace.
 *
 * Read-only. It never executes anything, never changes authorization, never approves a composition, and never reads
 * what the agent said: conversational wording, a confirmation screen being shown, or a number of steps visited prove
 * nothing here. Evidence is:
 * - tool records answered successfully in this run (a synthetic entry prerequisite is shown, never counted);
 * - actions the host accepted in this run (diagnostic, refused, stale and duplicate ones never count), on the exact
 *   composition the run used for the step;
 * - the outcome of the commitment that one of this run's accepted actions opened (a commitment recovered from an
 *   earlier run, or settled for another record, never counts).
 *
 * Every piece is correlated to one business entity (the record the consequential action was confirmed for), so a
 * success about another record cannot complete the task. Completion is independent of current authorization: a
 * valid outcome stays valid after a later withdrawal, and a success never makes an incomplete run complete.
 */
import type { CompletionRequirement, TaskContract } from "./contract";
import type { SessionRecord } from "./records";

type Json = Record<string, any>;

export type CompletionStatus = "not-started" | "in-progress" | "completed" | "incomplete" | "pending" | "unknown" | "failed" | "cancelled";

export interface RequirementResult {
  id: string;
  text: string;
  required: boolean;
  met: boolean;
  /** The trace records that satisfy it (record numbers). */
  evidence: number[];
  /** Records that look related but do not count, and why (synthetic prerequisites, other entities, earlier runs). */
  rejected: Array<{ n: number; why: string }>;
  note: string;
}

export interface Completeness {
  schema: "composer.task-completeness/1";
  task: { id: string; version: number };
  status: CompletionStatus;
  headline: string;
  /** The business record the evidence is about, when one is known. */
  entity: { name: string; value: string } | null;
  requirements: RequirementResult[];
  notes: string[];
}

const HEADLINE: Record<CompletionStatus, string> = {
  "not-started": "Not started.",
  "in-progress": "In progress: some requirements are still outstanding.",
  completed: "Completed: every requirement has evidence in this run.",
  incomplete: "Incomplete: the run stopped before every requirement had evidence.",
  pending: "Waiting for the outcome: the confirmed action has no outcome yet.",
  unknown: "Outcome unknown: the confirmed action waits to be reconciled.",
  failed: "Failed: the confirmed action did not go through.",
  cancelled: "Cancelled before anything was committed.",
};

type ActionRec = Extract<SessionRecord, { kind: "action" }>;
type ToolRec = Extract<SessionRecord, { kind: "tool" }>;
type CommitRec = Extract<SessionRecord, { kind: "commitment" }>;

/**
 * How a run's own commitments are recognised. Locally, a commitment is this run's if its key contains the session id
 * (its surfaces are named after the session). A server passes `owns`: an exact test against the commitments it holds
 * for this session (S2b), so no key's spelling is relied on.
 */
export interface CompletionOptions {
  owns?: (key: string) => boolean;
  /**
   * A server's further test of a succeeded commitment (the S2b review, B2): whether what it executed is exactly what was
   * confirmed from the server's own records. Opt-in: when omitted, as locally, nothing changes.
   */
  admissible?: (key: string) => boolean;
}

/** Evaluate a run's completeness. `ended` is the run's stop reason, if it stopped. */
export function evaluateCompletion(task: TaskContract, trace: { session: string; records: SessionRecord[] }, state: { ended: string | null }, options: CompletionOptions = {}): Completeness {
  const owns = options.owns ?? ((key: string) => key.includes(trace.session));
  const records = trace.records;
  const notes: string[] = [];
  const base = { schema: "composer.task-completeness/1" as const, task: { id: task.id, version: task.version } };
  if (!records.some((r) => r.kind !== "request" && r.kind !== "agent")) {
    return { ...base, status: "not-started", headline: HEADLINE["not-started"], entity: null, notes, requirements: task.completion.requirements.map((q) => ({ id: q.id, text: q.text, required: !q.informational, met: false, evidence: [], rejected: [], note: "No evidence yet." })) };
  }

  // The exact composition this run used for each step.
  const stepComposition = new Map<string, string>();
  for (const r of records) if (r.kind === "discovered" && r.chosen) stepComposition.set(r.step, r.chosen.composition);
  const accepted = records.filter((r): r is ActionRec => r.kind === "action" && r.accepted && !r.diagnostic);
  const tools = records.filter((r): r is ToolRec => r.kind === "tool");
  const commitments = records.filter((r): r is CommitRec => r.kind === "commitment" && !r.diagnostic);
  // This run's accepted consequential actions, with the keys their commitments carry.
  const consequential = accepted.filter((a) => a.event.name === task.consequential.action && a.key && owns(a.key));

  // The entity: what the latest accepted consequential action was confirmed for; before that, the latest entity a
  // requirement's tool evidence names.
  const entityField = task.completion.requirements.find((q) => q.entity)?.entity;
  let entity: string | null = null;
  const lastCommitAction = consequential[consequential.length - 1];
  if (entityField && lastCommitAction) entity = String(lastCommitAction.event.context[entityField] ?? "") || null;
  if (entityField && !entity) {
    for (const q of task.completion.requirements) {
      if (q.kind !== "tool" || !q.entity) continue;
      const t = [...tools].reverse().find((x) => x.tool === q.tool && x.ok && !x.synthetic && matchesWhere(x.output, q.where));
      if (t?.output?.[q.entity] !== undefined) entity = String(t.output[q.entity]);
    }
  }

  const results = task.completion.requirements.map((q) => check(q, { records, tools, accepted, commitments, consequential, stepComposition, entity, session: trace.session, admissible: options.admissible }));

  // Commitments settled in this run that this run did not accept: recovered from an earlier run; never evidence here.
  for (const c of commitments) if (!owns(c.key)) notes.push(`Step ${c.n}: a commitment accepted in an earlier run was settled here. It is not evidence for this run.`);
  if (records.some((r) => r.kind === "authorization")) notes.push("An approval stopped being current during this run. That does not change what was completed before it, and it never completes anything.");

  // Status, from the outcome of this run's latest consequential commitment, then from the requirements.
  const required = results.filter((r) => r.required);
  const allMet = required.every((r) => r.met);
  const latestKey = lastCommitAction?.key;
  const latestOutcome = latestKey ? [...commitments].reverse().find((c) => c.key === latestKey && !c.refused)?.status : undefined;
  const cancelled = records.some((r) => r.kind === "task" && r.event === "cancelled" && (!lastCommitAction || r.n > lastCommitAction.n));
  let status: CompletionStatus;
  if (allMet) status = "completed";
  else if (cancelled) status = "cancelled";
  else if (latestOutcome === "pending") status = "pending";
  else if (latestOutcome === "unknown") status = "unknown";
  else if (latestOutcome === "failed") status = "failed";
  else if (state.ended) status = "incomplete";
  else status = "in-progress";
  if (latestOutcome === "succeeded" && !allMet) notes.push("The confirmed action succeeded, but the evidence does not show that the task's own requirements were met. A success alone does not complete it.");
  const headline = status === "incomplete" && latestOutcome === "succeeded" ? "Incomplete: the confirmed action succeeded, but not every requirement has evidence." : HEADLINE[status];
  return { ...base, status, headline, entity: entityField && entity ? { name: entityField, value: entity } : null, requirements: results, notes };
}

function matchesWhere(output: Json | undefined, where: Record<string, unknown> | undefined): boolean {
  if (!where) return true;
  if (!output) return false;
  return Object.entries(where).every(([k, v]) => output[k] === v);
}

function check(
  q: CompletionRequirement,
  c: { records: SessionRecord[]; tools: ToolRec[]; accepted: ActionRec[]; commitments: CommitRec[]; consequential: ActionRec[]; stepComposition: Map<string, string>; entity: string | null; session: string; admissible?: (key: string) => boolean },
): RequirementResult {
  const r: RequirementResult = { id: q.id, text: q.text, required: !q.informational, met: false, evidence: [], rejected: [], note: "" };
  if (q.kind === "tool") {
    for (const t of c.tools.filter((x) => x.tool === q.tool)) {
      if (t.synthetic) r.rejected.push({ n: t.n, why: "a synthetic prerequisite for a run started midway, not collected in this run" });
      else if (!t.ok) r.rejected.push({ n: t.n, why: "the tool did not answer successfully" });
      else if (!matchesWhere(t.output, q.where)) r.rejected.push({ n: t.n, why: `its answer was not ${Object.entries(q.where ?? {}).map(([k, v]) => `${k} ${String(v)}`).join(", ")}` });
      else if (q.entity && c.entity && String(t.output?.[q.entity]) !== c.entity) r.rejected.push({ n: t.n, why: `it is about ${String(t.output?.[q.entity])}, not ${c.entity}` });
      else r.evidence.push(t.n);
    }
  } else if (q.kind === "action") {
    const composition = c.stepComposition.get(q.step);
    for (const a of c.records.filter((x): x is ActionRec => x.kind === "action" && x.event.name === q.action)) {
      if (a.diagnostic) r.rejected.push({ n: a.n, why: "a negative test, not part of the journey" });
      else if (!a.accepted) r.rejected.push({ n: a.n, why: `refused by the host (${a.code ?? "refused"})` });
      else if (!composition || a.reference.composition !== composition) r.rejected.push({ n: a.n, why: "not on the composition this run used for that step" });
      else if ((q.carries ?? []).some((k) => typeof a.event.context[k] !== "string" || a.event.context[k] === "" || a.event.context[k] === "[sensitive]")) r.rejected.push({ n: a.n, why: "a required value was missing" });
      else if (q.entity && c.entity && String(a.event.context[q.entity]) !== c.entity) r.rejected.push({ n: a.n, why: `it is about ${String(a.event.context[q.entity])}, not ${c.entity}` });
      else r.evidence.push(a.n);
    }
  } else {
    const keys = new Set(c.consequential.map((a) => a.key!));
    for (const s of c.commitments) {
      if (s.refused) continue;
      if (!keys.has(s.key)) {
        if (s.status === "succeeded") r.rejected.push({ n: s.n, why: "a commitment this run did not accept (recovered from an earlier run)" });
        continue;
      }
      if (s.status !== "succeeded") continue;
      if (c.admissible && !c.admissible(s.key)) {
        r.rejected.push({ n: s.n, why: "what it executed does not match what was confirmed" });
        continue;
      }
      // The outcome must be about the same entity: the commitment's tool answer names what was actually done.
      // A commitment reconciled by its key, with no tool answer, is about the record its own accepted action named.
      const tool = [...c.tools].reverse().find((t) => t.tool === q.tool && t.input?.idempotencyKey === s.key && t.ok);
      const own = c.consequential.find((a) => a.key === s.key);
      const named = tool?.output?.[q.entity ?? ""] ?? (s.note.startsWith("Reconciled") ? own?.event.context[q.entity ?? ""] : undefined);
      const done = q.entity ? (named !== undefined ? String(named) : null) : null;
      if (q.entity && (!done || (c.entity && done !== c.entity))) r.rejected.push({ n: s.n, why: done ? `it succeeded for ${done}, not ${c.entity}` : "its outcome does not say which record it was for" });
      else r.evidence.push(s.n, ...(tool ? [tool.n] : []));
    }
  }
  r.evidence.sort((x, y) => x - y);
  r.met = r.evidence.length > 0;
  r.note = r.met ? `Evidence: step ${r.evidence.join(", ")}.` : r.rejected.length ? `No evidence: ${r.rejected.map((x) => `step ${x.n}, ${x.why}`).join("; ")}.` : "No evidence yet.";
  return r;
}
