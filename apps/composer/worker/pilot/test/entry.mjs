/**
 * The pilot Worker as the tests run it: the shipped entry, with a synthetic AI binding (its calls go to the test
 * process, never to a model) and a clock the test can move. Neither exists outside this file.
 */
import worker from "../index.mjs";

export { PilotLedger } from "../index.mjs";

const real = Date.now.bind(Date);
let offset = 0;
Date.now = () => real() + offset;

/** Rejects as workerd's binding does: the reply's status beside the error, and only words in it. */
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
    const move = request.headers.get("x-test-clock");
    if (move) {
      offset = Number(move);
      return new Response("moved");
    }
    const linger = Number(request.headers.get("x-test-linger") ?? 0);
    if (linger) ctx.waitUntil(new Promise((r) => setTimeout(r, linger)));
    const url = new URL(request.url);
    return worker.fetch(new Request(url, request), { ...env, AI: ai(), ASSETS: { fetch: async () => new Response("asset") } }, ctx);
  },
};
