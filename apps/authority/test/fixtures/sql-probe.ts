/**
 * Test only (N2): a Durable Object that applies the project object's own migrations (src/project-schema.ts) to its
 * SQLite storage in the Worker runtime, then runs the statements it is sent and reports each outcome. It exists so the
 * immutability guards are tested in the runtime that will enforce them, not only in Node's SQLite. Never bundled with
 * the authority.
 */
import { DurableObject } from "cloudflare:workers";
import { MIGRATIONS } from "../../src/project-schema";

export class Probe extends DurableObject {
  private migrated = false;

  async fetch(request: Request): Promise<Response> {
    const sql = this.ctx.storage.sql;
    if (!this.migrated) {
      for (const migration of MIGRATIONS) this.ctx.storage.transactionSync(() => migration.forEach((s) => sql.exec(s)));
      this.migrated = true;
    }
    const { statements } = (await request.json()) as { statements: string[] };
    const results = statements.map((statement) => {
      try {
        return { ok: true, rows: sql.exec(statement).toArray() };
      } catch (error) {
        return { ok: false, error: String((error as Error).message) };
      }
    });
    return Response.json(results);
  }
}

export default {
  fetch(request: Request, env: { PROBE: DurableObjectNamespace }) {
    return env.PROBE.get(env.PROBE.idFromName("probe")).fetch(request);
  },
};
