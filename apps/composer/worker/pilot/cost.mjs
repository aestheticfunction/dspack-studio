/**
 * What one provider call can cost, before it is made, and what it did cost, after (nanodollars; prices in config.mjs).
 *
 * Before: at most one token for each UTF-8 byte the model reads, plus framing, and never more than the context window,
 * past which the provider refuses the prompt; and the max_tokens sent, which bounds thinking and answer together. The
 * price tier is the one the input bound falls in, so a prompt that might cross a price step is reserved past it.
 *
 * After: only a complete report from the model that was asked for, inside those bounds and with nothing billed that they
 * do not cover, is a cost. Everything else is a reason to hold the reservation, never a zero.
 */
import { modelFor } from "./config.mjs";

/** Framing allowed on top of the text: roles, turn boundaries, the provider's own preamble. */
const CALL_FRAMING = 1000;
const MESSAGE_FRAMING = 16;

const encoder = new TextEncoder();
const bytes = (text) => encoder.encode(text).length;
/** A tokenizer may normalize before it reads, and a few characters grow when normalized: count whichever is longer. */
const readable = (text) => Math.max(bytes(text), bytes(text.normalize("NFKC")));

/** Whether a message is text alone. An image or a document costs tokens its bytes do not bound. */
const textMessage = (m) =>
  typeof m === "object" && m !== null && Object.keys(m).length === 2 && (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
export const textOnly = (messages) => Array.isArray(messages) && messages.every(textMessage);

/** The most input tokens a call with this system text and these messages can be billed for; undefined when nothing bounds it. */
export function inputBound(model, { system, messages }) {
  const spec = modelFor(model);
  if (!spec || typeof system !== "string" || !textOnly(messages)) return undefined;
  const text = messages.reduce((sum, m) => sum + readable(m.content) + MESSAGE_FRAMING, readable(system));
  return Math.min(text + CALL_FRAMING, spec.contextTokens);
}

/** What a call of these tokens costs. The whole call is priced in the tier its input falls in. */
export function priceNanos(model, inputTokens, outputTokens) {
  const tier = modelFor(model).tiers.find((t) => inputTokens <= t.upTo);
  return inputTokens * tier.input + outputTokens * tier.output;
}

/** The most a call can cost: its input bound, and every output token it is allowed. */
export const boundNanos = (model, input) => priceNanos(model, input, modelFor(model).maxOutputTokens);

/** A gateway log's cost, which is the provider's list price in dollars, as what the credits are charged. */
export const loggedNanos = (usd) => Math.ceil(usd * 1.05 * 1e9 - 1e-3);

const count = (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
/** Whether anything in a value is a number above zero. */
const positive = (value) => (typeof value === "number" ? value > 0 : typeof value === "object" && value !== null && Object.values(value).some(positive));

/**
 * What the provider's answer proves about its cost: `{ inputTokens, outputTokens, served }`, or `{ hold }` with why it
 * proves nothing. `bound` is what was reserved for.
 */
export function billed(model, bound, raw) {
  const spec = modelFor(model);
  let served;
  let usage;
  try {
    served = raw?.model;
    usage = raw?.usage;
  } catch {
    return { hold: "usage-missing" };
  }
  if (typeof served !== "string" || served === "") return { hold: "model-not-named" };
  if (!spec.family.test(served)) return { hold: "other-model", served };
  const inputTokens = usage?.input_tokens;
  const outputTokens = usage?.output_tokens;
  // An answer read at least one token and wrote at least one: a zero is a figure nobody counted.
  if (!count(inputTokens) || !count(outputTokens) || inputTokens === 0 || outputTokens === 0) return { hold: "usage-missing", served };
  if (inputTokens > bound || outputTokens > spec.maxOutputTokens) return { hold: "over-bound", served, inputTokens, outputTokens };
  // Billed at other rates, or on top, and never asked for by this Worker: cache reads and writes, server tools, a
  // priority tier, fast mode, a regional surcharge.
  const extra =
    positive(usage.cache_creation_input_tokens) ||
    positive(usage.cache_read_input_tokens) ||
    positive(usage.cache_creation) ||
    positive(usage.server_tool_use) ||
    (usage.service_tier != null && usage.service_tier !== "standard") ||
    (usage.speed != null && usage.speed !== "standard") ||
    (usage.inference_geo != null && !["global", "not_available"].includes(usage.inference_geo));
  if (extra) return { hold: "other-billing", served };
  return { inputTokens, outputTokens, served };
}
