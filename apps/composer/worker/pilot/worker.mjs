/**
 * The Pilot A Worker: the Composer page and one inference endpoint, for people Access has admitted, while the operator
 * has a session open for them.
 *
 *   everything            only on the pilot's hostname, and only for a verified person (H-1); assets included
 *   GET  /api/models      what this person can use now, and if not hosted AI, why (H-5)
 *   POST /api/propose     one proposal: the public Worker's own request reading, model call and reply (propose.mjs),
 *                         with every provider call reserved in the ledger first (H-4), and the request counted (the stop rule)
 *   POST /api/pilot/...   the operator's acts (operator.mjs); nobody else learns that they exist
 *
 * It writes no log line. The browser still runs the whole deterministic pipeline: nothing here judges a proposal.
 */
import { blocksBetaFor } from "../blocks-beta.mjs";
import { callModel, failed, json, readProposal, refuse, written } from "../propose.mjs";
import { accessConfigured, isOperator, personOf } from "./access.mjs";
import { PILOT_HOST, hostedTarget, hostedWindow, modelFor, uploadedAt } from "./config.mjs";
import { inputBound } from "./cost.mjs";
import { operatorAct } from "./operator.mjs";
import { REFUSALS, refusal } from "./refusals.mjs";

const refused = (code) => refuse(REFUSALS[code].status, refusal(code));
/** One ledger for the pilot: every request meets the same one, so every limit is one count. */
export const ledgerOf = (env) => env.LEDGER.get(env.LEDGER.idFromName("pilot-a"));

/** What this Worker's own version says: whether its switch is on, and when it was uploaded. The ledger judges both. */
function versionOf(env) {
  const now = Date.now();
  return { on: hostedWindow(env, now).open, uploaded: uploadedAt(env, now) };
}

/** A provider call this Worker did not make: the ledger refused it, or the model had already declined the request. */
class NotSent extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/**
 * Whether a conversation has the form every listed model accepts; Composer sends no other. A provider's refusal of one
 * proves no cost, so sending it would pause the pilot for everyone.
 */
const wellFormed = (messages) => messages.length > 0 && messages[0].role === "user" && messages.at(-1).role === "user" && messages.every((m) => m.content.trim() !== "");

/**
 * The AI binding as callModel uses it, with each call reserved before it is sent and settled before its answer is
 * used. callModel's one retry on unusable output is a second call, so a second reservation. `finish` holds whatever
 * was never answered, a call that ran out of time included.
 */
function meteredAi(env, { who, model, gateway }) {
  const ledger = ledgerOf(env);
  const spec = modelFor(model);
  const open = new Set();
  let declined = false;
  // Why the request ended, once it has: the ledger may answer after its time is up, and then nothing may be sent.
  let ended;
  return {
    get lastRequestHttpStatusCode() {
      return env.AI.lastRequestHttpStatusCode;
    },
    set lastRequestHttpStatusCode(status) {
      env.AI.lastRequestHttpStatusCode = status;
    },
    async run(_model, input) {
      if (declined) throw new NotSent("declined");
      const bound = inputBound(model, input);
      if (bound === undefined || !wellFormed(input.messages)) throw new NotSent("invalid-request");
      const { id, refused: code } = await ledger.reserve({ who, version: versionOf(env), model, bound });
      if (!id) throw new NotSent(code ?? "unavailable");
      if (ended) {
        await ledger.hold({ id, why: ended });
        throw new NotSent("unavailable");
      }
      open.add(id);
      const raw = await env.AI.run(
        model,
        { ...input, max_tokens: spec.maxOutputTokens },
        // One reservation is one provider call: no cached answer, no gateway retry. The id joins the gateway's log to the ledger.
        { gateway: { id: gateway, collectLog: false, skipCache: true, retries: { maxAttempts: 1 }, metadata: { call: id } } },
      );
      await ledger.settle({ id, report: reportOf(raw) });
      open.delete(id);
      declined = raw?.stop_reason === "refusal";
      return raw;
    },
    async finish(why) {
      ended = why;
      for (const id of open) await ledger.hold({ id, why });
    },
  };
}

/** The model and usage the provider named, as plain data; nothing of the answer. */
function reportOf(raw) {
  try {
    return JSON.parse(JSON.stringify({ model: raw?.model, usage: raw?.usage }));
  } catch {
    return {};
  }
}

/** Answers this instance of the Worker could not tell the ledger of. While there is one, it lets nothing more through. */
const untold = new Set();
/** Tells the ledger what a request was answered. The person has that answer whether or not this succeeds. */
async function tell(env, counted) {
  try {
    await ledgerOf(env).answered(counted);
    untold.delete(counted);
  } catch {
    untold.add(counted);
  }
}

async function propose(request, env, who) {
  if (request.method !== "POST") return refuse(405, { error: "method-not-allowed", message: "This endpoint accepts POST only." });
  const target = hostedTarget(env);
  for (const counted of untold) await tell(env, counted);
  if (untold.size > 0) return refused("paused");
  // Asked even when this version is off, so that a session seen with the switch off ends there and then.
  const { refused: code, session } = await ledgerOf(env).may({ who, version: versionOf(env), asking: true });
  if (code || !target || !env.AI) return refused(code ?? "unavailable");
  const read = await readProposal(request);
  if (read.refused) return read.refused;
  const { id } = await ledgerOf(env).asked({ session });
  if (!id) return refused("paused");

  const ai = meteredAi(env, { who, ...target });
  let why = "provider-error";
  // The answer, as the count hears of it.
  let answer = "made";
  try {
    return written(await callModel({ AI: ai }, target.model, read.request, read.maxCalls, modelFor(target.model).timeoutMs));
  } catch (error) {
    const cause = error?.rejection?.error;
    if (cause?.message === "provider timeout") why = "timeout";
    if (!(cause instanceof NotSent)) {
      const reply = failed(error);
      answer = reply.status === 503 ? "busy" : "failed";
      return reply;
    }
    answer = cause.code;
    // callModel recorded a call for the one that was never sent: what was really called is what came before it.
    const calls = error.calls.slice(0, -1);
    if (cause.code === "declined") {
      return json(502, { error: "declined", cause: "unusable-output", message: "The model declined this request. Ask for the screen in other words.", usage: usageOf(calls), calls });
    }
    return calls.length === 0 ? refused(cause.code) : json(REFUSALS[cause.code].status, { ...refusal(cause.code), usage: usageOf(calls), calls });
  } finally {
    try {
      await ai.finish(why);
    } finally {
      await tell(env, { id, answer });
    }
  }
}

/** The one earlier call's usage; callModel makes at most two. */
const usageOf = ([call]) => (call ? { inputTokens: call.inputTokens, outputTokens: call.outputTokens } : null);

async function models(env, who) {
  const blocks = blocksBetaFor(env);
  const { refused: code, model, until } = await ledgerOf(env).may({ who, version: versionOf(env) });
  const hosted = code || !env.AI ? { available: false, ...refusal(code ?? "unavailable") } : { available: true, model, label: modelFor(model).label, until };
  return json(200, { models: hosted.available ? ["scripted", "hosted-ai"] : ["scripted"], ...(blocks === undefined ? {} : { blocks }), hosted });
}

export async function pilotFetch(request, env, ctx) {
  const url = new URL(request.url);
  const api = url.pathname === "/api" || url.pathname.startsWith("/api/");
  const notFound = () => json(404, { error: "not-found", message: "No such endpoint." });
  if (url.hostname !== PILOT_HOST || url.protocol !== "https:") return notFound();

  if (!accessConfigured(env)) return refused("unavailable");
  const who = await personOf(request, env, Date.now());
  if (who === undefined) return refused("sign-in-required");

  if (!api) return env.ASSETS.fetch(request);
  if (url.pathname === "/api/propose") {
    // Kept alive for a while if the browser leaves, so that a call already paid for is still settled. One that is cut
    // off all the same stays reserved, and pauses the pilot when its time has passed.
    const work = propose(request, env, who);
    ctx.waitUntil(work.catch(() => {}));
    return work;
  }
  if (url.pathname === "/api/models") return models(env, who);
  if (url.pathname.startsWith("/api/pilot/") && isOperator(who, env)) return operatorAct(request, env, url.pathname.slice("/api/pilot/".length), ledgerOf(env), versionOf(env));
  return notFound();
}
