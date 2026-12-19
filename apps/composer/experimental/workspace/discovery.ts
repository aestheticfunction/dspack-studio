/**
 * Local agent-facing discovery (experimental, local and synthetic): what a simulated agent on this device can
 * find, and how it resolves an exact composition version.
 *
 * Nothing here is published, and nothing is reachable from outside this page: there is no endpoint. The one
 * authoritative decision is `agentEligibility`; discovery adds no rule of its own. Every call reads the
 * authorization authority as it is at that moment, never state held by the interface, so a withdrawal applies
 * to the next call.
 *
 * What is exposed is the minimum an agent needs to choose and fill a composition: its stable id, exact version
 * and definition hash, its title and purpose, its data declarations, its inputs and actions (names and kinds,
 * never values), its states and their intended transitions, and compatibility pins. Synthetic example data is
 * included only when asked for (local evaluation). Private input values, action payload values, diagnostics
 * and authoring records are never included.
 *
 * Resolution takes an exact reference (composition, version, definition hash). It re-evaluates eligibility,
 * refuses a reference that no longer matches the definition, never substitutes another version, and returns the
 * surface through the existing governed host and pipeline (createHost, show), not a renderer of its own.
 */
import { createHost, pinsFor, type CompositionDefinition, type Governor, type Host } from "@dspack-studio/composer-core/compositions";
import { describeComposition } from "@dspack-studio/composer-core/discovery";
import type { Authority } from "./authority";
import { agentEligibility, type EligibilityReason } from "./eligibility";
import { originOf, ownProject, promotionBlockers, promotionState, type LoadedLibrary, type VersionCheck } from "./runtime";
import { shaOf } from "./withdrawal";

type Json = Record<string, any>;

// The agent-facing description of an exact version: in composer-core since S2a (catalog.ts), unchanged.
import { DISCOVERY_SCHEMA, type AgentCatalog, type CompositionReference, type DiscoveredComposition } from "@dspack-studio/composer-core/tasks";
export { DISCOVERY_SCHEMA, type AgentCatalog, type CompositionReference, type DiscoveredComposition } from "@dspack-studio/composer-core/tasks";

export interface DiscoveryResult {
  schema: typeof DISCOVERY_SCHEMA;
  scope: "local-synthetic";
  published: false;
  /** The authorization generation this answer was evaluated under. */
  authorizationGeneration: number;
  eligible: DiscoveredComposition[];
  excluded: Array<{ reference: CompositionReference; title: string; status: "draft" | "approved"; reasons: EligibilityReason[] }>;
}

/** What discovery reads, each time it is called. */
export interface DiscoveryContext {
  loaded: LoadedLibrary;
  hosts: Map<string, Host>;
  checks: Map<string, VersionCheck>;
  governor: Governor;
  authority: Authority;
  approvalGen: Map<string, number>;
}

const keyOf = (c: { id: string; version: number }) => `${c.id}@${c.version}`;

async function eligibilityOf(ctx: DiscoveryContext, c: CompositionDefinition, record: Awaited<ReturnType<Authority["read"]>>) {
  const k = keyOf(c);
  return agentEligibility({ definition: c, host: ctx.hosts.get(k), check: ctx.checks.get(k), governor: ctx.governor, authority: ctx.authority, record, approvalGeneration: ctx.approvalGen.get(k), promotionBlockers: await promotionBlockers(ctx.loaded, c), origin: originOf(ctx.loaded, k), own: ownProject(ctx.loaded) });
}

/**
 * The minimum an agent needs, from the definition alone: names and kinds, never values. The description itself is
 * composer-core's (S3, discovery/): the server describes a version the same way, from its own pins.
 */
async function describe(ctx: DiscoveryContext, c: CompositionDefinition, examples: boolean): Promise<DiscoveredComposition> {
  const pins = await pinsFor(ctx.governor, c);
  return describeComposition(c, pins.compositionSha256, pins, { examples });
}

/**
 * What a local agent can discover now: every eligible exact version, and every other version with why it is
 * not eligible. Evaluated from the authority as it is at this call.
 */
export async function discover(ctx: DiscoveryContext, options: { examples?: boolean } = {}): Promise<DiscoveryResult> {
  const record = await ctx.authority.read();
  const result: DiscoveryResult = { schema: DISCOVERY_SCHEMA, scope: "local-synthetic", published: false, authorizationGeneration: record.generation, eligible: [], excluded: [] };
  for (const entry of ctx.loaded.library.entries) {
    for (const c of entry.versions) {
      const e = await eligibilityOf(ctx, c, record);
      if (e.eligible) result.eligible.push(await describe(ctx, c, !!options.examples));
      else result.excluded.push({ reference: { composition: c.id, version: c.version, definitionSha256: await shaOf(c) }, title: c.name, status: c.status, reasons: e.reasons });
    }
  }
  return result;
}

export function agentCatalog(result: DiscoveryResult): AgentCatalog {
  return { schema: result.schema, scope: result.scope, published: false, authorizationGeneration: result.authorizationGeneration, compositions: structuredClone(result.eligible) };
}

/** Whether an exact reference is usable by an agent now: the same checks resolve() makes before it renders. */
export type ReferenceAuthorization =
  | { ok: true; definition: CompositionDefinition; generation: number }
  | { ok: false; code: "unknown" | "altered" | "ineligible"; reason: string; reasons?: EligibilityReason[]; generation?: number };

/**
 * Read the authority now and evaluate an exact reference: it must name a version here (never another in its
 * place), its definition must still hash as referenced, and it must be eligible at this moment.
 *
 * L-2: eligibility reads two records other tabs share, the authority and the promotion gate's, and awaits between
 * them, so either can change while it is evaluated. An eligible answer is therefore confirmed: the authority is read
 * again and the gate's state taken again, and `ok` is answered only if both are what the evaluation used (the whole
 * record, since a protocol approval does not raise its generation; the gate's own reading of its record). On a
 * difference it is evaluated once more from what holds then, with its own confirmation; a second difference refuses.
 * A refusal is not confirmed: the next call decides again. Nothing is written. A writer that commits after these
 * final reads is not seen by this call (L-2.md, RL-1).
 */
export async function authorizeReference(ctx: DiscoveryContext, ref: CompositionReference): Promise<ReferenceAuthorization> {
  const c = ctx.loaded.library.get(ref.composition, ref.version);
  if (!c) return { ok: false, code: "unknown", reason: `there is no ${ref.composition} v${ref.version} here; no other version is used in its place` };
  if ((await shaOf(c)) !== ref.definitionSha256) return { ok: false, code: "altered", reason: `${ref.composition} v${ref.version} here is not the definition this reference names` };
  let record = await ctx.authority.read();
  for (let evaluation = 1; ; evaluation++) {
    // Taken in the same synchronous task as the evaluation’s own gate read, which it makes before its first await.
    const gate = JSON.stringify(promotionState(ctx.loaded));
    const e = await eligibilityOf(ctx, c, record);
    if (!e.eligible) return { ok: false, code: "ineligible", reason: `${c.name} v${c.version} is not eligible for agents now`, reasons: e.reasons, generation: record.generation };
    const late = await ctx.authority.read();
    if (JSON.stringify(late) === JSON.stringify(record) && JSON.stringify(promotionState(ctx.loaded)) === gate) return { ok: true, definition: c, generation: record.generation };
    if (evaluation === 2) return { ok: false, code: "ineligible", reason: `${c.name} v${c.version} is not authorized now: this device’s approvals or block information changed while it was being checked`, generation: late.generation };
    record = late;
  }
}

export type Resolution =
  | { ok: true; reference: CompositionReference; state: string; surfaceId: string; components: number; messages: Json[] }
  | { ok: false; code: "unknown" | "altered" | "ineligible" | "refused"; reason: string; reasons?: EligibilityReason[]; stage?: string; rule?: string };

/**
 * Resolve an exact reference for a local agent, at this moment: the exact version (never another), only if its
 * definition still hashes as referenced and it is eligible now, rendered through the governed pipeline.
 */
export async function resolve(ctx: DiscoveryContext, ref: CompositionReference, input: { data: Json; state?: string }): Promise<Resolution> {
  const auth = await authorizeReference(ctx, ref);
  if (!auth.ok) return { ok: false, code: auth.code, reason: auth.reason, ...(auth.reasons ? { reasons: auth.reasons } : {}) };
  const c = auth.definition;
  // A host of its own for this resolution, approved with the version's current check: the Library's canvas is
  // left as it is, and nothing outlives the call.
  const host = await createHost({ governor: ctx.governor, compositions: [c] });
  const approval = ctx.checks.get(keyOf(c))?.approval;
  if (!approval || !host.approve(c.id, approval).approved) return { ok: false, code: "ineligible", reason: "its current check could not authorize it" };
  const shown = await host.show(c.id, { data: input.data, ...(input.state ? { state: input.state } : {}) });
  // L-2: rendering is asynchronous. Authorize again before the host's answer is looked at (session.ts's order), so
  // nothing rendered across a change is returned. This host is the call's own and is discarded with it.
  const after = await authorizeReference(ctx, ref);
  if (!after.ok) return { ok: false, code: after.code, reason: after.reason, ...(after.reasons ? { reasons: after.reasons } : {}) };
  if (!shown.ok) {
    // A5 (R6): the host's own stage and first refusing rule, reported as it gave them, so a designer can be told what
    // refused it. Informational only: nothing decides anything from them.
    const refusal = shown.refusal as Json;
    const rule = refusal.failures?.[0]?.rule;
    return { ok: false, code: "refused", reason: refusal.reason ?? String(refusal.stage), stage: String(refusal.stage), ...(typeof rule === "string" ? { rule } : {}) };
  }
  const components = shown.instance.messages.reduce((n, m) => n + (((m as Json).updateComponents?.components ?? []) as unknown[]).length, 0);
  return { ok: true, reference: ref, state: shown.instance.state, surfaceId: shown.instance.surfaceId, components, messages: shown.instance.messages as Json[] };
}

/**
 * A deterministic simulated agent for local evaluation: it discovers with examples, takes the first eligible
 * composition whose purpose matches what it was asked for (or the first eligible one), and resolves it with
 * that composition's first example. No model is involved.
 */
export async function simulatedAgent(ctx: DiscoveryContext, want?: { composition?: string }): Promise<{ discovered: DiscoveryResult; chosen: CompositionReference | null; resolution: Resolution | null }> {
  const discovered = await discover(ctx, { examples: true });
  const pick = discovered.eligible.find((d) => !want?.composition || d.reference.composition === want.composition) ?? null;
  if (!pick || !pick.examples?.length) return { discovered, chosen: pick?.reference ?? null, resolution: null };
  const ex = pick.examples[0]!;
  return { discovered, chosen: pick.reference, resolution: await resolve(ctx, pick.reference, { data: ex.data, ...(ex.state ? { state: ex.state } : {}) }) };
}
