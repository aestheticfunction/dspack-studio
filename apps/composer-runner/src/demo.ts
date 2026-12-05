/**
 * The demonstration: the local test authority, seeded fresh on every start and every reset (PUBLICATION.md §6,
 * boundaries 4, 5 and 9). Everything is made through the authority's own routes, with the authority's own test
 * helpers (apps/authority/test), except the documented bootstrap of the tenant's first admin. Nothing in the authority
 * changes: its source, its confirmation registry and its tests' definitions are used as they are.
 *
 * Seeded:
 *   - one tenant and one project; Ana (author, approver, publisher), the default test person; Ben (author only), for
 *     the refusal scenario; Cara (author), used only by the harness's "another person stores a different v5";
 *   - Hotel search v2 and Hotel results v4, the authority's own test candidates (Hotel results v4's confirmation step
 *     is on the reviewed list), each sent, checked and approved for A2UI 0.9.1;
 *   - two agent groups, concierge-test and concierge-staging; v2 and v4 published to concierge-test for 0.9.1;
 *   - two keys per group, one that may find, start and act and one that may only find. Their text never leaves this
 *     process: the page sees their labels, and the answers they were given.
 *
 * Every start uses a new temporary directory, removed on stop: no state outlives a run.
 */
import { KeyObject, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AUD, ISSUER, PRINCIPAL_ENV } from "../../authority/test/harness";
import { World, type Person, type Tenant } from "../../authority/test/world";
import { audience, credential, publish } from "../../authority/test/s1c";
import { approveStored, upload } from "../../authority/test/s2b";
import { hotelResultsV3, hotelSearchV2 } from "../../authority/test/candidates";

type Json = Record<string, any>;

export type PersonId = "ana" | "ben";
export const PEOPLE: Record<PersonId, { name: string; roles: string[] }> = {
  ana: { name: "Ana", roles: ["viewer", "author", "approver", "publisher"] },
  ben: { name: "Ben", roles: ["viewer", "author"] },
};
export const GROUPS = ["concierge-test", "concierge-staging"] as const;
export type KeyKind = "full" | "find-only";
const KEY_SCOPES: Record<KeyKind, string[]> = { full: ["discover", "session", "act"], "find-only": ["discover"] };

export interface Group {
  slug: string;
  audienceId: string;
  keys: Record<KeyKind, { label: string; text: string; scopes: string[] }>;
}

export interface Demo {
  /** A new id on every seed: the page's writes name it, so none lands on a different demonstration. */
  instance: string;
  world: World;
  tenant: Tenant;
  projectId: string;
  people: Record<PersonId, Person>;
  other: Person;
  groups: Group[];
  /** Every string that must never reach the page: the keys' text and the issuer's private key parameters. */
  secrets: string[];
  seededAt: string;
}

/** The authority runs with these settings; ALLOWED_ORIGINS is the product origin, so the accepted-origin path is real. */
export function authorityEnv(productOrigin: string): Record<string, string> {
  return { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, ...PRINCIPAL_ENV, ALLOWED_ORIGINS: productOrigin };
}

export async function seed(productOrigin: string): Promise<Demo> {
  const dir = mkdtempSync(join(tmpdir(), "composer-runner-"));
  const world = await World.create({ dir, env: authorityEnv(productOrigin) }).catch((error: Error) => {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  });
  try {
    // Loopback only (boundary 1): the local runtime must listen on 127.0.0.1, or the runner does not start.
    const url = await world.a.mf.ready;
    if (url.hostname !== "127.0.0.1") throw new Error(`the local authority listens on ${url.hostname}, not 127.0.0.1`);
    const tenant = await world.tenant("demo");
    const projectId = await tenant.project("concierge");
    const people = {} as Record<PersonId, Person>;
    for (const id of Object.keys(PEOPLE) as PersonId[]) {
      people[id] = await tenant.person(PEOPLE[id].name.toLowerCase());
      for (const role of PEOPLE[id].roles) await tenant.grant(projectId, people[id], role);
    }
    const other = await tenant.person("cara");
    for (const role of ["viewer", "author"]) await tenant.grant(projectId, other, role);
    const ana = people.ana;

    const searchSha = await upload(world, tenant, projectId, ana, hotelSearchV2());
    const resultsSha = await upload(world, tenant, projectId, ana, hotelResultsV3(4));
    const search = await approveStored(world, tenant, projectId, ana, "hotel-search", 2, searchSha, "0.9.1");
    const results = await approveStored(world, tenant, projectId, ana, "hotel-results", 4, resultsSha, "0.9.1");

    const groups: Group[] = [];
    for (const slug of GROUPS) {
      const audienceId = await audience(world, tenant, projectId, ana, slug);
      const keys = {} as Group["keys"];
      for (const kind of Object.keys(KEY_SCOPES) as KeyKind[]) {
        const label = `${slug}-${kind}`;
        const c = await credential(world, tenant, projectId, ana, audienceId, { scopes: KEY_SCOPES[kind], label });
        keys[kind] = { label, text: c.text, scopes: KEY_SCOPES[kind] };
      }
      groups.push({ slug, audienceId, keys });
    }
    const test = groups.find((g) => g.slug === "concierge-test")!;
    for (const what of [search, results]) {
      const r = await publish(world, tenant, projectId, ana, what, test.audienceId);
      if (r.status !== 200) throw new Error(`publish: ${r.text}`);
    }

    const jwk = KeyObject.from(world.keys.privateKey as unknown as Parameters<typeof KeyObject.from>[0]).export({ format: "jwk" });
    const secrets = [...groups.flatMap((g) => Object.values(g.keys).map((k) => k.text)), ...["d", "p", "q", "dp", "dq", "qi"].map((k) => (jwk as Json)[k] as string).filter(Boolean)];
    return { instance: randomBytes(16).toString("hex"), world, tenant, projectId, people, other, groups, secrets, seededAt: new Date().toISOString() };
  } catch (error) {
    await world.dispose({ remove: true });
    throw error;
  }
}

export async function dispose(demo: Demo | null): Promise<void> {
  if (demo) await demo.world.dispose({ remove: true });
}

/** The harness's "another person stores a different v5": Cara sends Hotel results v5 with other content. */
export async function storeOtherV5(demo: Demo): Promise<{ status: number; json: Json }> {
  const definition = hotelResultsV3(5);
  definition.summary = "Hotel results v5, as Cara sent it: different content under the same number.";
  return upload(demo.world, demo.tenant, demo.projectId, demo.other, definition)
    .then((sha) => ({ status: 200, json: { definitionSha256: sha } }))
    .catch((error: Error) => ({ status: 409, json: { message: error.message.slice(0, 200) } }));
}
