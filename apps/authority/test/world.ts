/**
 * A synthetic world for the tests: tenants, projects and people, all made through the authority's own routes
 * except the documented bootstrap of each tenant's first admin. Every person signs in with a token the test signs.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-expect-error: a plain ES module shared with the scripts
import { bundle } from "../scripts/bundle.mjs";
import { bootstrapToolchain } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { bootstrap, boundsOf, buildOf, makeKeys, migrateDirectory, startAuthority, token, type Authority, type Keys } from "./harness";

export interface Person {
  name: string;
  sub: string;
  email: string;
  personId: string;
  token(): Promise<string>;
}

export interface Tenant {
  tenantId: string;
  admin: Person;
  project(slug: string): Promise<string>;
  person(name: string): Promise<Person>;
  grant(projectId: string, who: Person, role: string): Promise<void>;
  path(projectId: string, rest: string): string;
}

export class World {
  private seq = 0;
  constructor(
    public a: Authority,
    readonly keys: Keys,
    public file: string,
    readonly dir: string,
    readonly env?: Record<string, string>,
    /** The build identity of the bundle this world started with (the one its first toolchain epoch names). */
    readonly build = "",
  ) {}

  /** The same persisted state, served by a fresh runtime (and optionally another build). Tenants stay usable. */
  async restart(file = this.file, env = this.env): Promise<void> {
    await this.a.dispose().catch(() => {});
    this.a = await startAuthority({ file, dir: this.dir, keys: this.keys, env });
    this.file = file;
  }

  static async create(options: { file?: string; source?: string; dir?: string; keys?: Keys; migrate?: boolean; toolchain?: boolean; env?: Record<string, string> } = {}): Promise<World> {
    const dir = options.dir ?? mkdtempSync(join(tmpdir(), "authority-"));
    const bundled = options.file ? { outfile: options.file, sourceSha256: options.source! } : await bundle("src/index.ts", join(dir, "authority.mjs"));
    const build = await buildOf(lock, bundled.sourceSha256);
    const keys = options.keys ?? (await makeKeys());
    const a = await startAuthority({ file: bundled.outfile, dir, keys, env: options.env });
    if (options.migrate !== false) {
      await migrateDirectory(await a.d1());
      // The account owner's first toolchain epoch, naming this build, with its Workers' principal bounds (src/toolchain.ts).
      if (options.toolchain !== false) await bootstrapToolchain(await a.d1(), build, boundsOf(options.env));
    }
    return new World(a, keys, bundled.outfile, dir, options.env, build);
  }

  /** A person known only by their sign-in, not yet in any tenant. */
  stranger(name: string): Person {
    const sub = `sub-${name}-${++this.seq}`;
    const email = `${name}.${this.seq}@example.test`;
    return { name, sub, email, personId: "", token: () => token(this.keys, { sub, email }) };
  }

  async tenant(name: string): Promise<Tenant> {
    const admin = this.stranger(`${name}-admin`);
    const { tenantId, adminId } = await bootstrap(await this.a.d1(), admin.email);
    admin.personId = adminId;
    const world = this;
    const t: Tenant = {
      tenantId,
      admin,
      async project(slug) {
        const r = await world.call(admin, "POST", `/admin/v1/t/${tenantId}/projects`, { slug: `${slug}-${++world.seq}` });
        if (r.status !== 200) throw new Error(`project: ${r.text}`);
        return r.json.result.projectId;
      },
      async person(pname) {
        const p = world.stranger(pname);
        const r = await world.call(admin, "POST", `/admin/v1/t/${tenantId}/people`, { email: p.email });
        if (r.status !== 200) throw new Error(`invite: ${r.text}`);
        p.personId = r.json.result.personId;
        // First verified sign-in binds the invitation to the subject.
        await world.call(p, "GET", "/admin/v1/whoami");
        return p;
      },
      async grant(projectId, who, role) {
        const r = await world.call(admin, "PUT", `/admin/v1/t/${tenantId}/p/${projectId}/members/${who.personId}`, { role });
        if (r.status !== 200) throw new Error(`grant: ${r.text}`);
      },
      path: (projectId, rest) => `/admin/v1/t/${tenantId}/p/${projectId}/${rest}`,
    };
    return t;
  }

  async call(who: Person | null, method: string, path: string, body?: unknown, headers?: Record<string, string>) {
    return this.a.request(method, path, { token: who ? await who.token() : undefined, body, headers });
  }

  /** Stop the runtime; with `remove`, also delete everything it persisted. */
  async dispose(options: { remove?: boolean } = {}) {
    await this.a.dispose().catch(() => {});
    if (options.remove) rmSync(this.dir, { recursive: true, force: true });
  }
}

/** A packaged sample submitted, validated at a protocol, and approved; returns what each step answered. */
export async function approvePackaged(w: World, t: Tenant, projectId: string, who: Person, composition: string, version: number, protocol: string) {
  const s = await w.call(who, "POST", t.path(projectId, "candidates/packaged"), { composition, version });
  const sha = s.json.result.definitionSha256 as string;
  const v = await w.call(who, "POST", t.path(projectId, `definitions/${composition}/${version}/validations`), { definitionSha256: sha, protocolVersion: protocol });
  const st = await w.call(who, "GET", t.path(projectId, "authority"));
  const ap = await w.call(who, "POST", t.path(projectId, `definitions/${composition}/${version}/approvals`), { definitionSha256: sha, protocolVersion: protocol, validationId: v.json.result.validationId, expectedGeneration: st.json.result.generation });
  return { sha, validation: v, approval: ap };
}

export async function standing(w: World, t: Tenant, projectId: string, who: Person, composition: string, version: number) {
  const r = await w.call(who, "GET", t.path(projectId, "authority"));
  const d = (r.json.result.definitions as any[]).find((x) => x.composition === composition && x.version === version);
  return { generation: r.json.result.generation as number, protocols: d?.protocols as Record<string, { state: string; approvalId?: string }>, withdrawals: r.json.result.withdrawals as any[] };
}
