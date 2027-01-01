/**
 * What the Pilot A Worker may do, in closed lists (docs/repositioning/d1-publication/functional/A7-HOSTED-READINESS.md, section 4).
 *
 * Deployment configuration chooses among these and cannot add to them: another model, gateway, price or budget is a
 * reviewed change here. The switch and its end time are versioned with the Worker, so a deploy or a rollback can bring
 * them back; they are necessary and never sufficient. The rest of the permission is in the ledger (ledger.mjs), which no
 * version carries: a session, and that this version was uploaded after hosted AI was last shut down.
 */

/** The one hostname this Worker answers, whatever else is routed to it. */
export const PILOT_HOST = "pilot.aesthetic-function.com";

/** The pilot's own gateway. The shared ds-ai-gateway is deliberately not here: its limit and budget are the theme generator's too. */
export const GATEWAYS = Object.freeze(["composer-pilot-a"]);

const HOUR = 60 * 60_000;
export const DAY_MS = 24 * HOUR;
/** The longest a switch, and so a session, can be on. */
export const MAX_WINDOW_MS = 3 * HOUR;

/** The present model, and until the benchmark has been judged (D-6) the only one a pilot session may use. */
export const BASELINE = "anthropic/claude-haiku-4.5";

/**
 * The models, each with what bounds and prices one call. Prices are whole nanodollars a token with Cloudflare's 5% on
 * Unified Billing credits included, so every sum is exact. A tier applies to the whole call, by its input tokens.
 * `contextTokens` is the documented window at its larger, binary reading. `maxOutputTokens` is the max_tokens this
 * Worker sends, which bounds a model's thinking and its answer together. `family` is every id the provider may name
 * for the model it served.
 */
export const MODELS = Object.freeze({
  [BASELINE]: Object.freeze({
    label: "Claude Haiku 4.5",
    family: /^(?:(?:anthropic\/)?claude-haiku-4\.5|claude-haiku-4-5(?:-\d{8})?)$/,
    contextTokens: 204_800,
    maxOutputTokens: 8192,
    timeoutMs: 45_000,
    tiers: Object.freeze([Object.freeze({ upTo: Infinity, input: 1050, output: 5250 })]),
  }),
  "anthropic/claude-haiku-5.5": Object.freeze({
    label: "Claude Haiku 5.5",
    family: /^(?:(?:anthropic\/)?claude-haiku-5\.5|claude-haiku-5-5(?:-\d{8})?)$/,
    contextTokens: 1_048_576,
    maxOutputTokens: 16_384,
    timeoutMs: 90_000,
    tiers: Object.freeze([Object.freeze({ upTo: 100_000, input: 105, output: 525 }), Object.freeze({ upTo: Infinity, input: 525, output: 2625 })]),
  }),
  "anthropic/claude-sonnet-5.6": Object.freeze({
    label: "Claude Sonnet 5.6",
    family: /^(?:(?:anthropic\/)?claude-sonnet-5\.6|claude-sonnet-5-6(?:-\d{8})?)$/,
    contextTokens: 1_048_576,
    maxOutputTokens: 16_384,
    timeoutMs: 120_000,
    tiers: Object.freeze([Object.freeze({ upTo: Infinity, input: 2100, output: 10_500 })]),
  }),
});

const usd = (n) => n * 1e9;

/**
 * What a session can be for, with its limits in nanodollars. `session` also bounds one person's UTC day. The benchmark
 * purposes are for the operator alone; their totals are the stages' ceilings (D-5) and add up to 19 USD. Listing them
 * here authorizes no run.
 */
export const PURPOSES = Object.freeze({
  pilot: Object.freeze({ session: usd(4), participant: usd(8), day: usd(8), total: usd(30), models: Object.freeze([BASELINE]), operatorOnly: false, people: 5, days: 21 }),
  "benchmark-a": Object.freeze({ session: usd(10), participant: usd(10), day: usd(10), total: usd(10), models: Object.freeze(Object.keys(MODELS)), operatorOnly: true }),
  "benchmark-b": Object.freeze({ session: usd(9), participant: usd(9), day: usd(9), total: usd(9), models: Object.freeze([BASELINE, "anthropic/claude-haiku-5.5"]), operatorOnly: true }),
});

/** Provider calls the pilot starts in any minute: under the gateway's own 20, so that a 429 from it is not routine. */
export const CALLS_PER_MINUTE = 18;

/** The stop rule (A6-DECISIONS.md, P-7): over at least so many requests in a session, one busy or refused in so many pauses the pilot. */
export const STOP_RULE = Object.freeze({ requests: 20, oneIn: 10 });

const own = (object, key) => typeof key === "string" && Object.hasOwn(object, key);
export const modelFor = (id) => (own(MODELS, id) ? MODELS[id] : undefined);
export const purposeFor = (id) => (own(PURPOSES, id) ? PURPOSES[id] : undefined);

const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/**
 * Whether this version allows hosted generation now, and until when. Only the exact "on" together with an exact UTC
 * end time that is ahead, by at most MAX_WINDOW_MS, is on. Anything else is off, so an "on" that outlives its purpose,
 * forgotten or rolled back to, turns itself off (docs/incidents/2026-11-26-hosted-ai-inherited.md).
 */
export function hostedWindow(env, now) {
  if (env?.HOSTED_AI !== "on") return { open: false, reason: "switch-off" };
  const text = env.HOSTED_AI_UNTIL;
  const until = typeof text === "string" && UTC.test(text) ? Date.parse(text) : NaN;
  // Date.parse accepts 31 February by rolling it over; a time that does not read back is malformed.
  if (!Number.isFinite(until) || new Date(until).toISOString() !== text.replace("Z", ".000Z")) return { open: false, reason: "no-end-time" };
  if (until <= now) return { open: false, reason: "ended" };
  if (until - now > MAX_WINDOW_MS) return { open: false, reason: "too-long" };
  return { open: true, until };
}

/** Cloudflare's version-metadata binding (wrangler.composer-pilot.jsonc). Its `timestamp` is when the version was uploaded, which a rollback does not change. */
export const VERSION_BINDING = "CF_VERSION_METADATA";

const UPLOADED = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d{1,9})?Z$/;
/** How far Cloudflare's clock for uploads may be ahead of the one here. A time further ahead was not read right. */
const CLOCKS_DIFFER_MS = 60_000;

/** When this version was uploaded, in whole milliseconds, or undefined when it cannot be read; such a version is off. */
export function uploadedAt(env, now) {
  const text = env?.[VERSION_BINDING]?.timestamp;
  const seconds = typeof text === "string" ? UPLOADED.exec(text)?.[1] : undefined;
  const at = seconds ? Date.parse(text) : NaN;
  if (!Number.isFinite(at) || !new Date(at).toISOString().startsWith(seconds)) return undefined;
  return at <= now + CLOCKS_DIFFER_MS ? at : undefined;
}

/** The model and gateway this version is set to, or undefined when either is not listed. */
export function hostedTarget(env) {
  const model = env?.HOSTED_MODEL;
  const gateway = env?.HOSTED_GATEWAY;
  return modelFor(model) && GATEWAYS.includes(gateway) ? { model, gateway } : undefined;
}
