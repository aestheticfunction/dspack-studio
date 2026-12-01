/**
 * N4: the directory's indexes (the role index, and the credential locators) are sequence-aware. A write applies only
 * if it is newer than what the index holds; a revocation is a tombstone. So delayed, duplicated and out-of-order
 * delivery never leaves the index newer-looking than the object, and never lets an older write overwrite a newer
 * one. Retries are bounded (s1c-transactions.test.ts). An index can delay access, never grant it (credentials.test.ts).
 * Run against the directory in the local Worker runtime.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { indexCredential, indexRole } from "../src/directory";
import { hex } from "./harness";
import { agent, audience, credential, publisherProject } from "./s1c";
import { World } from "./world";

let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

const role = async (db: D1Database, projectId: string, personId: string) =>
  (await db.prepare(`SELECT authz_seq, live FROM membership_index WHERE project_id = ?1 AND person_id = ?2 AND role = 'viewer'`).bind(projectId, personId).first<{ authz_seq: number; live: number }>()) ?? null;
const locator = async (db: D1Database, credentialId: string) =>
  (await db.prepare(`SELECT authz_seq, live, project_id FROM credential_locators WHERE credential_id = ?1`).bind(credentialId).first<{ authz_seq: number; live: number; project_id: string }>()) ?? null;

describe("the role index", () => {
  it("a late grant older than a revocation changes nothing; duplicates change nothing; the newest write wins in any order", async () => {
    const db = await w.a.d1();
    const project = hex();
    const person = hex();
    await indexRole(db, project, person, "viewer", 7, false); // the revocation arrives first
    await indexRole(db, project, person, "viewer", 5, true); // then the older grant
    expect(await role(db, project, person)).toEqual({ authz_seq: 7, live: 0 });
    await indexRole(db, project, person, "viewer", 7, false); // a duplicate
    expect(await role(db, project, person)).toEqual({ authz_seq: 7, live: 0 });
    await indexRole(db, project, person, "viewer", 9, true); // a newer grant
    expect(await role(db, project, person)).toEqual({ authz_seq: 9, live: 1 });
    // Every order of the same three writes ends in the same state.
    const writes: Array<[number, boolean]> = [[11, false], [12, true], [14, false]];
    const orders = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]];
    for (const order of orders) {
      const p2 = hex();
      for (const i of order) await indexRole(db, p2, person, "viewer", writes[i]![0], writes[i]![1]);
      expect(await role(db, p2, person)).toEqual({ authz_seq: 14, live: 0 });
    }
    // The schema refuses anything that does not move forward.
    await expect(db.prepare(`UPDATE membership_index SET authz_seq = 1 WHERE project_id = ?1`).bind(project).run()).rejects.toThrow(/only moves forward/);
  });

  it("through the authority: grant, revoke, grant again, with the directory failing in between, ends as the object has it", async () => {
    const { t, p, owner } = await publisherProject(w, "idx");
    const db = await w.a.d1();
    const z = await t.person("z");
    await t.grant(p, z, "viewer");
    await db.prepare(`ALTER TABLE membership_index RENAME TO membership_index_away`).run();
    try {
      expect((await w.call(t.admin, "DELETE", t.path(p, `members/${z.personId}/viewer`))).status).toBe(200);
    } finally {
      await db.prepare(`ALTER TABLE membership_index_away RENAME TO membership_index`).run();
    }
    // The index still says viewer (the revocation is undelivered); the object refuses z already.
    expect((await w.call(z, "GET", "/admin/v1/whoami")).json.result.people[0].projects).toEqual([{ projectId: p, roles: ["viewer"] }]);
    expect((await w.call(z, "GET", t.path(p, "definitions"))).json.refusal).toEqual({ code: "forbidden" });
    await t.grant(p, z, "viewer"); // a newer grant, delivered at once
    await new Promise((r) => setTimeout(r, 1_200));
    await w.call(owner, "GET", t.path(p, "definitions")); // the older revocation is delivered late, and changes nothing
    expect(await role(db, p, z.personId)).toMatchObject({ live: 1 });
    expect((await w.call(z, "GET", "/admin/v1/whoami")).json.result.people[0].projects).toEqual([{ projectId: p, roles: ["viewer"] }]);
    // Revoked again: a tombstone, not a deletion; whoami lists only live roles.
    await w.call(t.admin, "DELETE", t.path(p, `members/${z.personId}/viewer`));
    expect(await role(db, p, z.personId)).toMatchObject({ live: 0 });
    expect((await w.call(z, "GET", "/admin/v1/whoami")).json.result.people[0].projects).toEqual([]);
  });
});

describe("the credential locators", () => {
  it("are sequence-aware, keep their project, and are never deleted", async () => {
    const db = await w.a.d1();
    const id = hex();
    const tenant = hex();
    const project = hex();
    await indexCredential(db, tenant, project, id, 4, false); // a revocation delivered before its issuance
    await indexCredential(db, tenant, project, id, 2, true);
    expect(await locator(db, id)).toEqual({ authz_seq: 4, live: 0, project_id: project });
    // A write naming another project for the same credential is ignored.
    await indexCredential(db, tenant, hex(), id, 9, true);
    expect(await locator(db, id)).toEqual({ authz_seq: 4, live: 0, project_id: project });
  });

  it("through the authority: a revocation delivered late never lets the credential back in, and an issuance delivered after its revocation never routes it", async () => {
    const { t, p, owner } = await publisherProject(w, "loc");
    const aud = await audience(w, t, p, owner, "agents");
    const c = await credential(w, t, p, owner, aud);
    expect((await agent(w, c.text)).status).toBe(200);
    const db = await w.a.d1();
    await w.call(owner, "DELETE", t.path(p, `credentials/${c.credentialId}`));
    const revoked = await locator(db, c.credentialId);
    expect(revoked?.live).toBe(0);
    // Replaying the issuance's write (an older sequence) does not bring it back.
    await indexCredential(db, t.tenantId, p, c.credentialId, 1, true);
    expect(await locator(db, c.credentialId)).toEqual(revoked);
    expect((await agent(w, c.text)).status).toBe(401);
  });
});
