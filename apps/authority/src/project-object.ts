/**
 * The project's Durable Object: the runtime wrapper around the object's core (project.ts). Everything the object
 * decides is in the core; this only hands it the runtime's own context and bindings.
 */
import { DurableObject } from "cloudflare:workers";
import type { Engine } from "./engine";
import type { ProjectEnv } from "./internal";
import { projectCore } from "./project";

export function projectAuthority(engine: () => Engine) {
  const Core = projectCore(engine);
  return class ProjectAuthority extends DurableObject<ProjectEnv> {
    private readonly core: InstanceType<typeof Core>;

    constructor(ctx: DurableObjectState, env: ProjectEnv) {
      super(ctx, env);
      this.core = new Core(ctx, env);
    }

    fetch(request: Request): Promise<Response> {
      return this.core.fetch(request);
    }

    alarm(): Promise<void> {
      return this.core.alarm();
    }
  };
}
