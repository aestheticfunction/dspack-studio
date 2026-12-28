/**
 * What the harness holds the pilot Worker's replies to. Every price and bound is the pilot Worker's own
 * (apps/composer/worker/pilot: config.mjs, cost.mjs), for the model chosen; there is no second table to keep in step.
 *
 * The enforced limit is the Worker's ledger, which reserves each provider call before it is made. This side reserves the
 * same calls at the same bounds against its own ceiling, as an independent second stop: a request is sent only while its
 * two calls' bounds still fit, a proven reply is settled at what it reported, and anything else is charged its bound,
 * or what it shows if that is more, and stops the run.
 */
import type { ModelCallRecord } from "@dspack-studio/composer-core";
import { modelFor } from "../../../../apps/composer/worker/pilot/config.mjs";
import { boundNanos, inputBound, priceNanos } from "../../../../apps/composer/worker/pilot/cost.mjs";
import { guidedSystem } from "../../../../apps/composer/worker/propose.mjs";
import type { Priced, Pricing } from "../cost";
import { RunStop, UnboundedReply } from "../pacing";
import { createHostedProvider, type HostedOptions } from "../providers/hosted";
import type { Provider } from "../providers/types";

/** The pilot Worker's own refusals (refusals.mjs), each with its status: made before the provider call it refuses. */
export const PILOT_REFUSALS: Readonly<Record<string, number>> = Object.freeze({
  "sign-in-required": 401,
  unavailable: 503,
  "no-session": 403,
  "session-closed": 403,
  "session-expired": 403,
  revoked: 403,
  "session-budget": 403,
  "participant-budget": 403,
  "day-budget": 403,
  "pilot-budget": 403,
  "pilot-ended": 403,
  paused: 503,
  "rate-limited": 429,
  "invalid-request": 400,
});

/** The pilot Worker will not go on: the session, a budget, the switch, or a call waiting to be reconciled. */
export class SessionRefused extends RunStop {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(`the pilot Worker refused (${code}), so nothing more is sent: ${message}`);
    this.name = "SessionRefused";
  }
}

const whole = (n: unknown, least: number): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= least;
const shown = (n: unknown): number => (typeof n === "number" && n > 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(n)) : 0);
const reached = (calls: readonly ModelCallRecord[]) => calls.filter((c) => c.source !== "none");

export function pilotPricing(model: string): Pricing {
  const spec = modelFor(model);
  if (!spec) throw new Error(`${model} is not on the pilot Worker's list (worker/pilot/config.mjs), so nothing prices it`);
  const bound = (request: Priced): number => {
    const input = inputBound(model, { system: guidedSystem(request.system, request.jsonSchema), messages: request.messages });
    if (input === undefined) throw new UnboundedReply("nothing: a request that is not text alone has no bound, and was not sent");
    return input;
  };
  /** A call that proves its cost: this model, both figures stated, inside what was reserved for it. Thinking is inside the output. */
  const within = (request: Priced, c: ModelCallRecord) =>
    c.model !== undefined && spec.family.test(c.model) && whole(c.inputTokens, 1) && whole(c.outputTokens, c.outcome === "provider-error" ? 0 : 1) && c.inputTokens <= bound(request) && c.outputTokens <= spec.maxOutputTokens;
  const past = (input: unknown, output: unknown, calls: number) => shown(input) > calls * spec.contextTokens || shown(output) > calls * spec.maxOutputTokens;
  return Object.freeze({
    model,
    family: spec.family,
    label: spec.label,
    worstCaseUsd: (request: Priced, maxCalls: 1 | 2) => (maxCalls * boundNanos(model, bound(request))) / 1e9,
    headroomUsd: (priced: number) => priced,
    unverifiedUsd: (priced: number) => priced,
    // The benchmark admits request by request: a cell's absolute worst case on the dearest model is past a stage's ceiling.
    cellUsd: 0,
    reportedUsd: (calls: readonly ModelCallRecord[]) => reached(calls).reduce((sum, c) => sum + priceNanos(model, c.inputTokens ?? 0, c.outputTokens ?? 0), 0) / 1e9,
    boundedUsd(calls: ReadonlyArray<ModelCallRecord & { stated?: boolean }>, total: { inputTokens?: number; outputTokens?: number } | undefined, floor: number, request: Priced) {
      const most = bound(request);
      const made = reached(calls) as ReadonlyArray<ModelCallRecord & { stated?: boolean }>;
      let nanos = Math.max(0, floor - made.length) * boundNanos(model, most);
      for (const c of made) {
        nanos += c.stated !== false && within(request, c) ? priceNanos(model, c.inputTokens!, c.outputTokens!) : priceNanos(model, Math.max(most, shown(c.inputTokens)), Math.max(spec.maxOutputTokens, shown(c.outputTokens)));
      }
      // A total that shows more than its calls do counts instead.
      return Math.max(nanos, priceNanos(model, shown(total?.inputTokens), shown(total?.outputTokens))) / 1e9;
    },
    totalPastModelLimits: (total: { inputTokens?: number; outputTokens?: number } | undefined, calls: number) => total !== undefined && past(total.inputTokens, total.outputTokens, Math.max(1, calls)),
    pastModelLimits: (c: ModelCallRecord) => c.source !== "none" && past(c.inputTokens, c.outputTokens, 1),
    withinReservation: (request: Priced, c: ModelCallRecord) => c.source === "none" || within(request, c),
  });
}

/** The hosted provider (providers/hosted.ts), for one model on the pilot Worker. */
export function pilotProvider({ model, ...options }: Omit<HostedOptions, "pricing" | "pilot" | "id"> & { model: string }): Provider {
  return createHostedProvider({
    ...options,
    pricing: pilotPricing(model),
    id: `pilot:${model}`,
    pilot: { refusals: PILOT_REFUSALS, stop: (code, message) => new SessionRefused(code, message) },
  });
}
