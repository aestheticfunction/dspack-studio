/**
 * Server discovery (S3; docs/repositioning/s3): what an agent's credential may discover, evaluated in the request.
 *
 * An exact version is offered only if it is, at this request: in the credential's own project (the object is the
 * project's), published to the credential's audience in the requested A2UI version by a publication not revoked, and
 * that publication's approval is the one that stands for the definition under the current pins and toolchain epoch
 * (`publicationState`: not withdrawn, not reapproved, not superseded, not of an earlier epoch). A persisted publication
 * is never enough by itself. Versions that declare a private input are not offered (O7): a reference check names
 * why, and a task that needs one is not ready. Versions the safety gates refuse are not offered at all.
 *
 * Every operation is prepare, commit, respond (S0 6.1). Prepare reads the published versions and describes each from
 * its stored definition and the server's current pins (hashing awaits); it authorizes nothing. The commit authenticates
 * the credential, checks the discover scope, and re-checks every prepared version against the state as it is then:
 * unchanged, published to this audience, live. So a withdrawal, a revoked publication, a revoked credential or a
 * toolchain transition applies to the next request, and to one whose preparation it overtook.
 *
 * Readiness is declaration-based and deterministic (composer-core discovery: `stepReadiness`, the one selection rule).
 * A task is ready if every step resolves to exactly one exact version. It is executable only if, besides, its
 * consequential step's version has a reviewed confirmation contract in the server's registry (confirmation-contracts.ts),
 * the credential holds every scope carrying the task out needs (execution.ts `scopesFor`), and no toolchain transition
 * is pending (the barrier the session route checks): never otherwise (S3 remediation). Both are evaluated in the commit,
 * and are advice for this request, not a reservation. Nothing here plans, infers, writes a definition, enrols one in the
 * registry or substitutes another version.
 *
 * What an answer never holds: a private value, a credential or its hash, an unpublished definition, another audience's
 * publication, another credential's record, a diagnostic or reason text, an example, or anything a client sent.
 */
import { safetyIssues } from "@dspack-studio/composer-core/authority";
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { describeComposition, stepReadiness, type StepCandidate } from "@dspack-studio/composer-core/discovery";
import { contractOf, type DiscoveredComposition, type StepRequirement } from "@dspack-studio/composer-core/tasks";
import { contractFor } from "../confirmation-contracts";
import type { AgentPrincipal } from "../directory";
import { storedDefinition } from "../engine";
import { pinsText, PUBLICATION_COLS, scopesFor, type Core, type Gate, type PublicationRow } from "../execution";
import { log } from "../log";
import { Refusal } from "../refusals";
import { check, PROTOCOLS, read, type Protocol } from "../schema";
import type { Tx } from "../store";
import { SERVER_TASKS, stepsFor, taskFor, type ServerTask } from "../tasks";

/** The server's interface name and authority (S0 5): the same shapes as the local interface, said to be the server's. */
export const AGENT_INTERFACE = "composer.agent-interface/1";
export const SERVER_AUTHORITY = "server";

/** The task ids a path may name: closed. */
export const TASK_IDS: readonly string[] = [...new Set(Object.values(SERVER_TASKS).map((t) => t.contract.id))];

/** One exact version in one A2UI version, prepared outside the commit, as the commit re-checks it. */
export interface Prepared {
  composition: string;
  version: number;
  protocol: Protocol;
  definitionSha256: string;
  pins: string;
  definition: CompositionDefinition;
  description: DiscoveredComposition;
  privateInput: boolean;
  unsafe: boolean;
}

/** An offered version: the A2UI version is always explicit. */
const entry = (p: Prepared) => ({ protocolVersion: p.protocol, ...structuredClone(p.description) });

const reference = (v: unknown) => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return "type";
  return null;
};

export class Discovery {
  constructor(
    private readonly core: Core,
    private readonly gate: Gate,
  ) {}

  /**
   * Prepare: the exact versions with a publication not revoked (any audience; the commit narrows to the credential's),
   * in the A2UI versions asked for, each from its stored definition (its hash recomputed from the stored text) and the
   * server's current pins. Reads and hashes only.
   */
  private async prepare(protocols: readonly Protocol[], only?: { composition: string; version: number }): Promise<Prepared[]> {
    const rows = this.core.store.all<{ composition: string; version: number; message_version: string }>(
      `SELECT DISTINCT composition, version, message_version FROM publications WHERE revoked_seq IS NULL${only ? " AND composition = ? AND version = ?" : ""} ORDER BY composition, version, message_version`,
      ...(only ? [only.composition, only.version] : []),
    );
    const out: Prepared[] = [];
    const definitions = new Map<string, { sha: string; definition: CompositionDefinition }>();
    for (const r of rows) {
      const protocol = r.message_version as Protocol;
      if (!protocols.includes(protocol)) continue;
      const key = `${r.composition}@${r.version}`;
      let d = definitions.get(key);
      if (!d) {
        const row = this.core.definitionRow(this.core.store, r.composition, r.version);
        if (!row) continue;
        const stored = await storedDefinition(row.definition_json);
        if (stored.sha256 !== row.definition_sha256) {
          log("error", { errorClass: "StoredHashMismatch" });
          throw new Refusal("authority-unavailable");
        }
        d = { sha: row.definition_sha256, definition: stored.definition };
        definitions.set(key, d);
      }
      const pins = await this.core.engine.currentPins(d.definition, protocol);
      out.push({
        composition: r.composition,
        version: r.version,
        protocol,
        definitionSha256: d.sha,
        pins: pinsText(pins),
        definition: d.definition,
        description: describeComposition(d.definition, d.sha, pins),
        privateInput: d.definition.inputs.some((i) => i.sensitive),
        unsafe: safetyIssues(d.definition).length > 0,
      });
    }
    return out;
  }

  /** In the commit: the prepared versions that stand now for this credential's audience. */
  private live(tx: Tx, audienceId: string, prepared: Prepared[]): Prepared[] {
    return prepared.filter((p) => {
      const row = this.core.definitionRow(tx, p.composition, p.version);
      if (!row || row.definition_sha256 !== p.definitionSha256) return false;
      const pubs = tx.all<PublicationRow>(`SELECT ${PUBLICATION_COLS} FROM publications WHERE composition = ? AND version = ? AND message_version = ? AND audience_id = ? AND revoked_seq IS NULL ORDER BY seq DESC`, p.composition, p.version, p.protocol, audienceId);
      return pubs.some((pub) => this.core.publicationState(tx, pub, p.pins) === "live");
    });
  }

  private head() {
    return { interface: AGENT_INTERFACE, authority: SERVER_AUTHORITY, evaluated: "request" as const };
  }

  /** The MCP endpoint's own standing (server/discover, tools/list): an authenticated credential with the discover scope. */
  standing(a: AgentPrincipal) {
    this.gate.authenticateFirst(a, "discover", "mcp.standing");
    return { interface: AGENT_INTERFACE, authority: SERVER_AUTHORITY, protocolVersions: [...PROTOCOLS] };
  }

  /** The exact versions this credential may use now, each with its A2UI version; one A2UI version when asked for. */
  async compositions(a: AgentPrincipal, protocol?: Protocol) {
    const op = "discovery.compositions";
    this.gate.authenticateFirst(a, "discover", op);
    const prepared = await this.prepare(protocol ? [protocol] : PROTOCOLS);
    return this.gate.decide(
      a,
      "discover",
      op,
      null,
      (tx, c) => this.live(tx, c.audience_id, prepared).filter((p) => !p.privateInput && !p.unsafe),
      (_tx, _c, live: Prepared[]) => ({ result: { ...this.head(), ...(protocol ? { protocolVersion: protocol } : { protocolVersions: [...PROTOCOLS] }), compositions: live.map(entry) } }),
    );
  }

  /**
   * One exact reference in one A2UI version: offered only as it is published to this credential's audience and live
   * now. Anything else is one answer, whatever the reason (unknown, unpublished, another audience's, withdrawn,
   * unapproved, superseded): `ineligible`. A version this credential may discover under another hash is `altered`; a
   * live version that declares a private input is `private-input-unsupported`. Never another version in its place.
   */
  async checkReference(a: AgentPrincipal, raw: unknown) {
    const op = "discovery.reference";
    this.gate.authenticateFirst(a, "discover", op);
    const b = read<{ protocolVersion: Protocol; reference: unknown }>(raw, { protocolVersion: check.protocol, reference });
    const ref = read<{ composition: string; version: number; definitionSha256: string }>(b.reference, { composition: check.composition, version: check.version, definitionSha256: check.sha });
    const prepared = await this.prepare([b.protocolVersion], { composition: ref.composition, version: ref.version });
    return this.gate.decide(
      a,
      "discover",
      op,
      null,
      (tx, c) => {
        const found = this.live(tx, c.audience_id, prepared).find((p) => p.protocol === b.protocolVersion && !p.unsafe);
        if (!found) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }]);
        if (found.definitionSha256 !== ref.definitionSha256) throw new Refusal("altered", [{ field: "definitionSha256", code: "mismatch" }]);
        if (found.privateInput) throw new Refusal("private-input-unsupported", [{ field: "reference", code: "private-unmasked" }]);
        return found;
      },
      (_tx, _c, p: Prepared) => ({ subject: `${p.composition}@${p.version}`, result: { ...this.head(), protocolVersion: p.protocol, reference: { ...p.description.reference }, eligible: true, composition: entry(p) } }),
    );
  }

  /** The declared tasks: their contracts (declarations only), and what an agent may call for each. */
  async tasks(a: AgentPrincipal) {
    const op = "discovery.tasks";
    this.gate.authenticateFirst(a, "discover", op);
    return this.gate.decide(
      a,
      "discover",
      op,
      null,
      () => null,
      () => ({ result: { ...this.head(), tasks: Object.values(SERVER_TASKS).map(taskEntry) } }),
    );
  }

  /**
   * Whether a task can run now for this credential, in one A2UI version: each step's exact version by the one
   * selection rule over what this credential may discover (`ready`), and whether this credential could carry it out
   * now (`executable`: a reviewed confirmation contract, the scopes, no pending transition). Only when executable is
   * `session` exactly what opens a session for it. The commit reads the credential's scopes and the transition state as
   * the execution routes do; a discover-only credential still reads every declaration.
   */
  async checkTask(a: AgentPrincipal, taskId: string | undefined, raw: unknown) {
    const op = "discovery.task";
    this.gate.authenticateFirst(a, "discover", op);
    const b = read<{ protocolVersion: Protocol; version: number }>(raw, { protocolVersion: check.protocol, version: check.version });
    const task = taskFor(taskId ?? null, b.version);
    if (!task) throw new Refusal("unknown", [{ field: "task", code: "unknown" }]);
    const prepared = await this.prepare([b.protocolVersion]);
    return this.gate.decide(
      a,
      "discover",
      op,
      null,
      (tx, c) => ({ live: this.live(tx, c.audience_id, prepared).filter((p) => !p.unsafe), standing: { scopes: JSON.parse(c.scopes_json) as string[], transition: a.toolchain.transition } }),
      (_tx, _c, now: { live: Prepared[]; standing: ExecutionStanding }) => ({ subject: `${task.contract.id}@${task.contract.version}`, result: { ...this.head(), ...readiness(task, b.protocolVersion, now.live, now.standing) } }),
    );
  }
}

/** A task as an agent sees it: the contract, and which of its tools an agent may call (the consequential one never). */
function taskEntry(t: ServerTask) {
  return {
    ...contractOf(t.contract),
    agent: {
      tools: Object.entries(t.tools).map(([name, tool]) => ({ name, input: { required: Object.keys(tool.input.required), optional: Object.keys(tool.input.optional ?? {}) } })),
      consequential: { action: t.contract.consequential.action, tool: t.contract.consequential.tool, runBy: "authority" as const },
    },
  };
}

type StepAnswer = { step: string; title: string; select: StepRequirement["select"]; composition?: string; ok: boolean; reference?: DiscoveredComposition["reference"]; code?: string; candidates: StepCandidate[] };

/** What carrying a task out needs of this request beyond its declarations, as the commit read it. */
export interface ExecutionStanding {
  scopes: readonly string[];
  transition: boolean;
}

/**
 * Readiness from what stands now: pure over the live versions (composer-core's rule), the task, the registry and the
 * credential's execution standing. When several things stop a ready task, the code names the first, in this order: no
 * reviewed confirmation contract, a missing scope (`forbidden`), a pending transition (`authority-unavailable`).
 */
export function readiness(task: ServerTask, protocol: Protocol, live: Prepared[], standing: ExecutionStanding) {
  const usable = live.filter((p) => !p.privateInput);
  const catalog = { compositions: usable.map((p) => p.description) };
  const restricted = live.filter((p) => p.privateInput).map((p) => p.description);
  const steps: StepAnswer[] = Object.entries(task.contract.steps).map(([step, req]) => {
    const r = stepReadiness(catalog, req, req.title, restricted);
    const head = { step, title: req.title, select: req.select, ...(req.select === "fixed" ? { composition: req.composition } : {}) };
    return r.ok ? { ...head, ok: true, reference: r.chosen, candidates: r.candidates } : { ...head, ok: false, code: r.code, candidates: r.candidates };
  });
  const { action, tool } = task.contract.consequential;
  const consequentialStep = Object.entries(task.contract.steps).find(([, req]) => req.actions.some((x) => x.name === action && x.consequential))?.[0] ?? null;
  let code: string | undefined = steps.find((s) => !s.ok)?.code;
  let ready = code === undefined;
  if (ready) {
    // The session would refuse references whose steps are not one each (stepsFor): the same rule, here.
    const chosen = steps.map((s) => usable.find((p) => p.composition === s.reference!.composition && p.version === s.reference!.version)!);
    try {
      stepsFor(task, chosen);
    } catch {
      ready = false;
      code = "ambiguous";
    }
  }
  const ref = steps.find((s) => s.step === consequentialStep)?.reference;
  const p = ref ? usable.find((x) => x.composition === ref.composition && x.version === ref.version) : undefined;
  const declaredStates = p?.definition.actions.find((x) => x.name === action && x.consequential)?.states ?? [];
  const contract = p ? declaredStates.map((state) => contractFor({ task: { id: task.contract.id, version: task.contract.version, action }, composition: p.composition, version: p.version, definitionSha256: p.definitionSha256, actions: p.definition.actions, state })).find((x) => x !== null) : null;
  const confirmation = !p ? "unresolved" : contract ? "reviewed" : "missing";
  const missing = scopesFor(task).filter((s) => !standing.scopes.includes(s));
  const stopped = confirmation !== "reviewed" ? "no-confirmation-contract" : missing.length > 0 ? "forbidden" : standing.transition ? "authority-unavailable" : null;
  const executable = ready && stopped === null;
  if (ready && stopped !== null) code = stopped;
  return {
    task: { id: task.contract.id, version: task.contract.version },
    protocolVersion: protocol,
    ready,
    executable,
    ...(code ? { code } : {}),
    steps,
    consequential: { action, tool, step: consequentialStep, reference: ref ?? null, confirmation, ...(contract ? { contract: contract.id } : {}), runBy: "authority" as const },
    session: executable ? { protocolVersion: protocol, task: { id: task.contract.id, version: task.contract.version }, references: steps.map((s) => ({ ...s.reference! })) } : null,
  };
}
