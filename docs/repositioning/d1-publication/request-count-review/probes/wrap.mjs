/**
 * Review probe (independent acceptance review of H4, PR #209). The SHIPPED pilot entry, unmodified, behind a thin wrapper
 * that supplies what only Cloudflare supplies in production: an AI binding (here a call to the review's synthetic provider
 * in the Node process, never a model) and the asset binding. Two services are built from it, "a" and "b": two instances of
 * the Worker, each with its own module state, in front of ONE ledger (the Durable Object lives in "a").
 *
 * Review controls arrive only on the host "review-control.test", which the shipped Worker itself would answer 404:
 *   x-clock:  milliseconds added to Date.now() in this instance (and, in "a", in the ledger)
 *   x-faults: JSON { method: { mode, times } } for THIS instance's calls to the ledger, from outside the shipped code:
 *             "unreached"  the call never reaches the ledger and rejects
 *             "reply-lost" the ledger does it, and the instance never hears so
 *             "slow"       the call waits `ms` first, and is then made
 *             times: how many calls it applies to; -1 for all
 * The answer lists every ledger method this instance called, in order (`seen`).
 */
import worker from "../worker/pilot/index.mjs";
export { PilotLedger } from "../worker/pilot/index.mjs";

const real = Date.now.bind(Date);
let offset = 0;
Date.now = () => real() + offset;
let faults = {};
let seen = [];

const ai = () => ({
  lastRequestHttpStatusCode: null,
  async run(model, input, options) {
    const res = await fetch("https://provider.test/run", { method: "POST", body: JSON.stringify({ model, input, options }) });
    const { result, reject } = await res.json();
    if (reject) {
      this.lastRequestHttpStatusCode = reject.status ?? null;
      throw new Error(reject.message);
    }
    return result;
  },
});

/** The ledger's namespace as the shipped Worker uses it (idFromName, get, and RPC methods on the stub), with the faults above. */
const faulty = (ns) => ({
  idFromName: (name) => ns.idFromName(name),
  get: (id) => {
    const stub = ns.get(id);
    return new Proxy({}, {
      get: (_t, method) => {
        if (typeof method !== "string" || method === "then") return undefined;
        return async (...args) => {
          seen.push(method);
          const f = faults[method];
          if (f && f.times !== 0) {
            if (f.times > 0) f.times -= 1;
            if (f.mode === "slow") await new Promise((r) => setTimeout(r, f.ms));
            if (f.mode === "unreached") throw new Error("probe: the ledger was not reached");
            if (f.mode === "reply-lost") {
              await stub[method](...args);
              throw new Error("probe: the ledger's reply was lost");
            }
          }
          return stub[method](...args);
        };
      },
    });
  },
});

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "review-control.test") {
      if (request.headers.has("x-clock")) offset = Number(request.headers.get("x-clock"));
      if (request.headers.has("x-faults")) faults = JSON.parse(request.headers.get("x-faults"));
      const answer = JSON.stringify({ offset, faults, seen });
      if (request.headers.has("x-forget")) seen = [];
      return new Response(answer);
    }
    return worker.fetch(request, { ...env, LEDGER: faulty(env.LEDGER), AI: ai(), ASSETS: { fetch: async () => new Response("ASSET-BYTES") } }, ctx);
  },
};
