/**
 * Thin client for the local agent's /project routes. Degradation is honest:
 * every helper resolves to a typed error the UI states plainly ("requires the
 * local agent") instead of simulating results.
 */
import { HttpAgent, type BaseEvent } from "@dspack-studio/agui-bridge";
import type { ComposerFinding, Flow, LedgerStatus, ProjectManifest } from "@dspack-studio/composer-core";
import { noteHostedAccess } from "./hosted-access";
import type { ProviderConfig } from "./providers";

export interface EmitPayload {
  ok: boolean;
  catalog?: Record<string, any>;
  report?: unknown;
  surfaces?: Array<{ name: string; messages?: unknown[]; warnings: Array<{ code: string; message: string }>; error?: string }>;
  findings: ComposerFinding[];
}

export interface ValidatePayload {
  ok: boolean;
  findings: ComposerFinding[];
}

export interface ConnectPayload {
  manifest: ProjectManifest;
  contract: Record<string, unknown> | null;
  ledger: LedgerStatus | null;
  profile: Record<string, unknown> | null;
  profileIssue: string | null;
  extraSurfaces: Array<{ name: string; surface: unknown }>;
}

/**
 * A refusal keeps its STRUCTURED evidence: routes that answer 4xx with a
 * findings array (the fail-closed accept gate) must not be flattened to
 * "agent replied 422" — the gate reasons are the whole point (#41).
 */
export type AgentResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; findings?: ComposerFinding[]; status?: number };

const DEFAULT_AGENT = process.env.NEXT_PUBLIC_AGENT_URL ?? "http://localhost:8787";

export function agentUrl(): string {
  return DEFAULT_AGENT;
}

async function post<T>(route: string, body: unknown): Promise<AgentResult<T>> {
  try {
    const res = await fetch(`${agentUrl()}${route}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });
    const payload = await res.json();
    if (!res.ok) {
      const findings = Array.isArray(payload?.findings) ? (payload.findings as ComposerFinding[]) : undefined;
      return {
        ok: false,
        status: res.status,
        ...(findings ? { findings } : {}),
        error: String(payload?.error ?? (findings?.length ? findings.map((f) => f.message).join("; ") : `agent replied ${res.status}`)),
      };
    }
    return { ok: true, value: payload as T };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function probeAgent(): Promise<boolean> {
  try {
    const res = await fetch(agentUrl(), { signal: AbortSignal.timeout(1500) });
    const body = (await res.json()) as { ok?: boolean };
    return body.ok === true;
  } catch {
    return false;
  }
}

/**
 * dspack-export 0.5.0's RegenerateReport (shape owned there). The entry-
 * level classes are the ratified regeneration-state table; every one is
 * rendered, none is acted on without an explicit human decision.
 */
export interface RediscoverReport {
  refreshed: string[];
  preservedHumanOwned: string[];
  keptMissingInFresh: string[];
  migration?: "tool-owned" | "human-owned";
  components: {
    added: string[];
    refreshed: string[];
    unchanged: string[];
    readopted: string[];
    preservedEnriched: Array<{ id: string; freshDelta: Array<{ path: string; fresh: unknown }> }>;
    removedWithSource: string[];
    keptMissingInFresh: string[];
    deletedAwaitingDecision: string[];
    suppressed: string[];
    suppressedButPresent: string[];
    restoredConflict: Array<{ id: string; parent: string }>;
    restoredTopLevel: Array<{ id: string; parent?: string }>;
  };
}

export const agentConnect = (path: string) => post<ConnectPayload>("/project/connect", { path });
export const agentDiscover = (path: string) => post<{ ok: boolean; log: string; contract: Record<string, unknown>; ledger: LedgerStatus }>("/project/discover", { path });
export const agentRediscover = (path: string, restoreTopLevel?: string[], opId?: string) =>
  post<{ ok: boolean; contract: Record<string, unknown>; ledger: LedgerStatus; report: RediscoverReport }>(
    "/project/rediscover",
    { path, ...(restoreTopLevel ? { restoreTopLevel } : {}), ...(opId ? { opId } : {}) },
  );
export const agentEmit = (path: string) => post<EmitPayload>("/project/emit", { path });
export const agentValidate = (path: string) => post<ValidatePayload>("/project/validate", { path });
export const agentSave = (path: string, kind: "contract" | "profile", document: unknown, opId?: string) =>
  post<{ ok: boolean; findings: Array<{ path?: string; target?: string; message: string }>; ledger?: LedgerStatus }>("/project/save", { path, kind, document, ...(opId ? { opId } : {}) });
/** Write the project's flows into project.json (P4; schema-gated, every other
 *  manifest field preserved verbatim by the agent). */
export const agentSaveFlows = (path: string, flows: Flow[], opId?: string) =>
  post<{ ok: boolean; manifest?: ProjectManifest }>("/project/save-flow", { path, flows, ...(opId ? { opId } : {}) });
/**
 * Settle a write whose answer was lost: whether the operation was applied, and if it was not, a guarantee that it
 * never will be (the agent fences it). Reading the project back afterwards is then conclusive.
 */
export const agentSettle = (path: string, opId: string) => post<{ applied: boolean }>("/project/settle", { path, opId });

/** Model refs the local agent can run right now ("scripted" + local Ollama tags). */
export async function agentModels(): Promise<string[]> {
  try {
    const res = await fetch(`${agentUrl()}/models`, { signal: AbortSignal.timeout(3000) });
    const body = (await res.json()) as { models?: string[] };
    return Array.isArray(body.models) && body.models.length ? body.models : ["scripted"];
  } catch {
    return ["scripted"];
  }
}

/**
 * Ask the local agent to open the OS's native folder picker and return the
 * chosen absolute path. The agent runs on the user's machine, so this is the
 * only legitimate "browse for a repository" affordance — a browser cannot
 * enumerate local folders. Returns null on cancel or where no native picker is
 * available (the path field remains the fallback). The dialog can sit open a
 * while, hence the generous timeout.
 */
export async function agentPickFolder(): Promise<string | null> {
  try {
    const res = await fetch(`${agentUrl()}/pick-folder`, { method: "POST", signal: AbortSignal.timeout(180_000) });
    const body = (await res.json()) as { ok?: boolean; path?: string };
    return body.ok && typeof body.path === "string" ? body.path : null;
  } catch {
    return null;
  }
}

/**
 * Hosted (agent-free) models, probed from the composer's own origin. The
 * deployed Worker answers GET /api/models with what's actually available
 * (["scripted"] plus "hosted-ai" when the AI Gateway binding is live and the
 * kill switch is on); a static-only deploy or local `next dev` has no such
 * route, so this falls back to scripted alone — "hosted-ai" is never offered
 * where it cannot work.
 */
export async function hostedModels(): Promise<string[]> {
  try {
    const res = await fetch("/api/models", { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return ["scripted"];
    const body = (await res.json()) as { models?: string[]; hosted?: unknown };
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") noteHostedAccess(body.hosted);
    return Array.isArray(body.models) && body.models.length ? body.models : ["scripted"];
  } catch {
    return ["scripted"];
  }
}

export interface BuildRunInput {
  path: string;
  prompt: string;
  intent: string;
  modelRef: string;
  /** A configured LOCAL provider (Ollama/OpenAI-compatible): endpoint + model,
   *  and a session-only credential. The agent owns the actual communication. */
  provider?: ProviderConfig;
  /** Refinement seed: the prior turn's ask + generated surface, verbatim. */
  conversation?: Array<{ role: "user" | "assistant"; content: string }>;
}

type StreamHandlers = { onEvent(event: Record<string, unknown>): void; onError(message: string): void; onComplete(): void };

/** Subscribe to an AG-UI SSE run and adapt events for composer-core's fold. */
function streamAgUi(url: string, threadId: string, forwardedProps: Record<string, unknown>, handlers: StreamHandlers): { cancel(): void } {
  const agent = new HttpAgent({ url });
  const observable = agent.run({
    threadId,
    runId: `build-${Date.now()}`,
    messages: [],
    tools: [],
    context: [],
    state: {},
    forwardedProps,
  } as never);
  const subscription = (observable as { subscribe(o: object): { unsubscribe(): void } }).subscribe({
    next: (event: BaseEvent) => handlers.onEvent(event as unknown as Record<string, unknown>),
    error: (err: unknown) => handlers.onError(err instanceof Error ? err.message : String(err)),
    complete: () => handlers.onComplete(),
  });
  return { cancel: () => subscription.unsubscribe() };
}

/**
 * Stream a project-scoped generation run (AG-UI SSE over /project/run) — the
 * agent runs over the connected project's own files. A provider config rides
 * along so a local model can drive the run.
 */
export function streamProjectRun(input: BuildRunInput, handlers: StreamHandlers): { cancel(): void } {
  return streamAgUi(`${agentUrl()}/project/run`, `build-${input.path}`, input as unknown as Record<string, unknown>, handlers);
}

/**
 * Stream an INLINE governed run (AG-UI SSE over /generate): a hosted/reference
 * project running a LOCAL model through the agent. The vocabulary travels in
 * the request; the pipeline and gates are identical to /project/run.
 */
export function streamAgentInline(
  input: BuildRunInput,
  handlers: StreamHandlers,
  vocab: { contract: Record<string, unknown>; profile: Record<string, unknown> },
): { cancel(): void } {
  return streamAgUi(
    `${agentUrl()}/generate`,
    `inline-${input.modelRef}`,
    { ...(input as unknown as Record<string, unknown>), contract: vocab.contract, profile: vocab.profile },
    handlers,
  );
}

/** Connection test + model discovery for a configured local provider. */
export async function agentTestProvider(
  kind: "ollama" | "openai",
  baseUrl: string,
  apiKey?: string,
): Promise<{ ok: boolean; models: string[]; error?: string }> {
  try {
    const res = await fetch(`${agentUrl()}/provider/test`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, baseUrl, ...(apiKey ? { apiKey } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    const body = (await res.json()) as { ok?: boolean; models?: string[]; error?: string };
    return { ok: !!body.ok, models: Array.isArray(body.models) ? body.models : [], error: body.error };
  } catch (e) {
    return { ok: false, models: [], error: e instanceof Error ? e.message : String(e) };
  }
}

export interface AcceptedExample {
  /** Omit to let the agent mint a collision-free id from the contract (#42). */
  id?: string;
  intent: string;
  name?: string;
  prompt: string;
  description?: string;
  surface: Record<string, unknown>;
}

/** Server-side fail-closed acceptance of a build result as a worked example. */
export const agentSaveExample = (path: string, example: AcceptedExample, opId?: string) =>
  post<{ ok: boolean; findings: ComposerFinding[]; example?: AcceptedExample; ledger?: LedgerStatus }>("/project/save-example", { path, example, ...(opId ? { opId } : {}) });
