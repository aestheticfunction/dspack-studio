/**
 * The control for the whole suite: the public Worker, as `main` has it, answering on the pilot's hostname with hosted AI
 * on. It has none of the pilot's controls, so the tests must fail against it (controls.mjs, "unguarded").
 */
import { DurableObject } from "cloudflare:workers";
import worker from "../../index.mjs";

export class PilotLedger extends DurableObject {}
export default {
  async fetch(request, env) {
    if (request.headers.get("x-test-clock")) return new Response("moved");
    const run = async (model, input, options) => {
      const res = await fetch("https://provider.test/run", { method: "POST", body: JSON.stringify({ model, input, options }) });
      const { result, reject } = await res.json();
      if (reject) throw new Error(reject.message);
      return result;
    };
    return worker.fetch(new Request(request.url, request), { ...env, AI: { run }, ASSETS: { fetch: async () => new Response("asset") } });
  },
};
