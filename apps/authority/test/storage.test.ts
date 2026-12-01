/**
 * Storage: what the object's own schema refuses (AUTH-2, AUTH-5), a stored definition altered underneath the
 * authority (AUTH-3), an unknown schema version (ID-6), and a directory that fails after the object's change.
 * The persisted databases are opened directly between runs, as someone with access to the storage could.
 */
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvePackaged, standing, World, type Person, type Tenant } from "./world";
import { persistedBytes } from "./harness";

type Json = Record<string, any>;
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

let w: World;
let t: Tenant;
let p: string;
let broken: string;
let owner: Person;
let leaver: Person;
let approved: Awaited<ReturnType<typeof approvePackaged>>;

beforeAll(async () => {
  w = await World.create();
  t = await w.tenant("storage");
  p = await t.project("main");
  broken = await t.project("broken");
  owner = await t.person("owner");
  for (const proj of [p, broken]) for (const role of ["viewer", "author", "approver"]) await t.grant(proj, owner, role);
  approved = await approvePackaged(w, t, p, owner, "hotel-results", 1, "0.9.1");
  // A withdrawal and its restoration, a revoked role, and a fence, so every table has rows.
  const wd = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/withdrawals"), { definitionSha256: approved.sha, reasonCode: "safety" });
  const v = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/validations"), { definitionSha256: approved.sha, protocolVersion: "1.0" });
  await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/restorations"), { definitionSha256: approved.sha, protocolVersion: "1.0", validationId: v.json.result.validationId, withdrawalIds: [wd.json.result.withdrawalId] });
  leaver = await t.person("leaver");
  await t.grant(p, leaver, "viewer");
  await w.call(t.admin, "DELETE", t.path(p, `members/${leaver.personId}/viewer`));
  await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${leaver.personId}/disable`);
});
afterAll(() => w.dispose({ remove: true }));

/** The persisted database of a project's object, found by the project it is bound to. */
function projectDb(projectId: string) {
  for (const f of persistedBytes(`${w.dir}/state/do`)) {
    if (!f.file.endsWith(".sqlite")) continue;
    const db = new DatabaseSync(f.file);
    const bound = db.prepare(`SELECT value FROM meta WHERE key = 'project_id'`).get() as { value: string } | undefined;
    if (bound?.value === projectId) return db;
    db.close();
  }
  throw new Error("no database for that project");
}

async function restart() {
  await w.restart();
}

describe("the directory follows the object", () => {
  it("a directory write that fails after the object's change delays only the index; the object still decides", async () => {
    const db = await w.a.d1();
    await db.prepare(`DROP TABLE membership_index`).run();
    const late = await t.person("late");
    await t.grant(p, late, "viewer");
    // The role is the object's: it works at once.
    expect((await w.call(late, "GET", t.path(p, "definitions"))).status).toBe(200);
    // The directory's index does not have it yet (the table is gone, so whoami fails closed for listing).
    await db.prepare(`CREATE TABLE membership_index (project_id TEXT NOT NULL, person_id TEXT NOT NULL, role TEXT NOT NULL, authz_seq INTEGER NOT NULL, live INTEGER NOT NULL DEFAULT 1 CHECK (live IN (0, 1)), PRIMARY KEY (project_id, person_id, role))`).run();
    expect((await w.call(late, "GET", "/admin/v1/whoami")).json.result.people[0].projects).toEqual([]);
    expect(w.a.logs.some((l) => l.includes('"event":"directory.index"') && l.includes('"status":503'))).toBe(true);
    // The next request to the project once the retry is due (N4: the first retry waits a second) drains the outbox.
    await new Promise((r) => setTimeout(r, 1_200));
    await w.call(owner, "GET", t.path(p, "definitions"));
    const listed = (await w.call(late, "GET", "/admin/v1/whoami")).json.result.people[0].projects;
    expect(listed).toEqual([{ projectId: p, roles: ["viewer"] }]);
  });
});

describe("AUTH-2 and AUTH-5: the object's own schema", () => {
  beforeAll(async () => {
    await w.dispose();
  });

  it("refuses any update or delete of definitions, validations, approvals and audit", () => {
    const db = projectDb(p);
    try {
      for (const table of ["definitions", "validations", "approvals", "audit"]) {
        const col = table === "audit" ? "outcome_code" : "definition_sha256";
        expect(() => db.prepare(`UPDATE ${table} SET ${col} = 'x'`).run(), table).toThrow(/insert-only/);
        expect(() => db.prepare(`DELETE FROM ${table}`).run(), table).toThrow(/insert-only/);
      }
    } finally {
      db.close();
    }
  });

  it("lets a withdrawal be restored once and nothing else change; a role revoked once; a fence only rise", () => {
    const db = projectDb(p);
    try {
      expect(() => db.prepare(`UPDATE withdrawals SET reason_code = 'other'`).run()).toThrow(/restored once/);
      expect(() => db.prepare(`UPDATE withdrawals SET restored_generation = 99, restored_by = 'x'`).run()).toThrow(/restored once/);
      expect(() => db.prepare(`DELETE FROM withdrawals`).run()).toThrow(/never deleted/);
      expect(() => db.prepare(`UPDATE members SET revoked_seq = 99, revoked_by = 'x' WHERE revoked_seq IS NOT NULL`).run()).toThrow(/revoked once/);
      expect(() => db.prepare(`UPDATE members SET role = 'publisher'`).run()).toThrow(/revoked once/);
      expect(() => db.prepare(`DELETE FROM members`).run()).toThrow(/never deleted/);
      expect(() => db.prepare(`UPDATE principal_fences SET epoch = 0`).run()).toThrow(/only rises/);
      expect(() => db.prepare(`DELETE FROM principal_fences`).run()).toThrow(/never deleted/);
    } finally {
      db.close();
    }
  });

  it("an approval binds the exact definition, one A2UI version, all eight pins, its validation, its approver, an id and a generation", () => {
    const db = projectDb(p);
    try {
      const a = db.prepare(`SELECT * FROM approvals WHERE approval_id = ?`).get(approved.approval.json.result.approvalId) as Json;
      expect(a).toMatchObject({ composition: "hotel-results", version: 1, definition_sha256: approved.sha, message_version: "0.9.1", validation_id: approved.validation.json.result.validationId, kind: "approval", approved_by: owner.personId, generation: 0 });
      expect(Object.keys(JSON.parse(a.pins_json))).toEqual(["contractSha256", "profileSha256", "toolchainSha256", "interactionSha256", "compositionSha256", "composition", "version", "messageVersion"]);
      expect(JSON.parse(a.pins_json)).toMatchObject({ compositionSha256: approved.sha, messageVersion: "0.9.1" });
      const restoration = db.prepare(`SELECT kind, message_version, generation FROM approvals WHERE kind = 'restoration'`).get() as Json;
      expect(restoration).toEqual({ kind: "restoration", message_version: "1.0", generation: 2 });
    } finally {
      db.close();
    }
  });
});

describe("AUTH-3 and ID-6: what was stored is re-checked, and an unknown schema refuses everything", () => {
  beforeAll(() => {
    // Someone with storage access alters a stored definition (removing the guard first) and the broken project's
    // schema version.
    const db = projectDb(p);
    db.exec(`DROP TRIGGER definitions_no_update`);
    const row = db.prepare(`SELECT definition_json FROM definitions WHERE composition = 'hotel-results' AND version = 1`).get() as { definition_json: string };
    const altered = JSON.stringify({ ...JSON.parse(row.definition_json), summary: "Altered in storage." });
    db.prepare(`UPDATE definitions SET definition_json = ? WHERE composition = 'hotel-results' AND version = 1`).run(altered);
    db.close();
    const b = projectDb(broken);
    b.prepare(`UPDATE meta SET value = '99' WHERE key = 'schema_version'`).run();
    b.close();
  });

  it("a definition whose stored text no longer has its hash is neither validated nor approved", async () => {
    await restart();
    const v = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/validations"), { definitionSha256: approved.sha, protocolVersion: "0.9.1" });
    expect(v.status).toBe(503);
    expect(v.json.refusal).toEqual({ code: "authority-unavailable" });
    const g = (await standing(w, t, p, owner, "hotel-results", 1)).generation;
    const ap = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/1/approvals"), { definitionSha256: approved.sha, protocolVersion: "1.0", validationId: approved.validation.json.result.validationId, expectedGeneration: g });
    expect(ap.json.refusal).toEqual({ code: "authority-unavailable" });
    expect(w.a.logs.some((l) => l.includes("StoredHashMismatch"))).toBe(true);
  });

  it("an object with an unknown schema version refuses everything; other projects are unaffected", async () => {
    for (const rest of ["definitions", "authority", "audit"]) {
      const r = await w.call(owner, "GET", t.path(broken, rest));
      expect(r.status).toBe(503);
      expect(r.json.refusal).toEqual({ code: "authority-unavailable" });
    }
    expect((await w.call(owner, "GET", t.path(p, "definitions"))).status).toBe(200);
  });

  it("a reduction whose fence cannot reach an object says so, and keeps that fence for the next request there", async () => {
    const someone = await t.person("someone");
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${someone.personId}/disable`);
    expect(off.json.result).toMatchObject({ changed: true, complete: false, fenced: 1, of: 2 });
    const db = await w.a.d1();
    const kept = await db.prepare(`SELECT project_id FROM fence_outbox WHERE person_id = ?1`).bind(someone.personId).all<{ project_id: string }>();
    expect(kept.results.map((r) => r.project_id)).toEqual([broken]);
  });
});
