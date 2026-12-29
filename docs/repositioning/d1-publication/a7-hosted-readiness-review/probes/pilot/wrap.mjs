/**
 * Review probe (independent acceptance review of PR #207). The SHIPPED pilot entry, unmodified, behind a thin wrapper that
 * supplies what only Cloudflare supplies in production: an AI binding (here: a call to the review's synthetic provider in
 * the Node process, never a model) and the asset binding. Review controls arrive only on the host "review-control.test",
 * which the shipped Worker itself would answer 404:
 *   x-clock:  milliseconds added to Date.now() for the Worker and the ledger
 *   x-worker: JSON merged over the WORKER's env only (the ledger keeps the runtime's bindings), to stand for the
 *             Worker and the Durable Object running different versions during a deployment
 */
import worker from "../worker/pilot/index.mjs";
export { PilotLedger } from "../worker/pilot/index.mjs";

const real = Date.now.bind(Date);
let offset = 0;
Date.now = () => real() + offset;
let over = {};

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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "review-control.test") {
      if (request.headers.has("x-clock")) offset = Number(request.headers.get("x-clock"));
      if (request.headers.has("x-worker")) over = JSON.parse(request.headers.get("x-worker"));
      return new Response(JSON.stringify({ offset, over }));
    }
    const merged = { ...env, ...over };
    for (const k of Object.keys(merged)) if (merged[k] === null) delete merged[k];
    const noAi = merged.__NO_AI === true;
    delete merged.__NO_AI;
    return worker.fetch(request, { ...merged, ...(noAi ? {} : { AI: ai() }), ASSETS: { fetch: async () => new Response("ASSET-BYTES") } }, ctx);
  },
};
