/**
 * The synthetic adapters' Durable Object: the runtime wrapper around their core (adapter.ts). Only the project
 * objects of this Worker hold its binding; no route reaches it.
 */
import { DurableObject } from "cloudflare:workers";
import { AdapterCore, type AdapterEnv } from "./adapter";

export class SyntheticAdapter extends DurableObject<AdapterEnv> {
  private readonly core: AdapterCore;

  constructor(ctx: DurableObjectState, env: AdapterEnv) {
    super(ctx, env);
    this.core = new AdapterCore(ctx, env);
  }

  fetch(request: Request): Promise<Response> {
    return this.core.fetch(request);
  }
}
