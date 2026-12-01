/**
 * Tenant and project isolation (ID-2, ID-5, acceptance criterion 3): every route, sent with another tenant's or
 * another project's ids, is refused, and the refusal is the same whether or not the target exists.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callProject, principalLimits, type InternalRequest } from "../src/internal";
import { PRINCIPAL_ENV } from "./harness";

const LIMITS_OF_TEST = principalLimits(PRINCIPAL_ENV)!;
import { projectPrincipal } from "../src/directory";
import { hex } from "./harness";
import { World, type Person, type Tenant } from "./world";

let w: World;
let A: Tenant;
let B: Tenant;
let p1: string;
let p2: string;
let q: string;
let a1: Person;
let sha: string;

beforeAll(async () => {
  w = await World.create();
  A = await w.tenant("alpha");
  B = await w.tenant("beta");
  p1 = await A.project("one");
  p2 = await A.project("two");
  q = await B.project("bq");
  a1 = await A.person("a1");
  for (const role of ["viewer", "author", "approver", "publisher"]) await A.grant(p1, a1, role);
  for (const role of ["viewer", "author", "approver", "publisher"]) await B.grant(q, B.admin, role);
  sha = (await w.call(a1, "POST", A.path(p1, "candidates/packaged"), { composition: "hotel-results", version: 1 })).json.result.definitionSha256;
  await w.call(B.admin, "POST", B.path(q, "candidates/packaged"), { composition: "hotel-results", version: 1 });
});
afterAll(() => w.dispose({ remove: true }));

/** Every project route, with a body each would accept from someone entitled to it. */
const projectRoutes = (person: string): Array<[string, string, unknown]> => [
  ["GET", "definitions", undefined],
  ["GET", "authority", undefined],
  ["GET", "audit", undefined],
  ["PUT", `members/${person}`, { role: "viewer" }],
  ["DELETE", `members/${person}/viewer`, undefined],
  ["POST", "candidates/packaged", { composition: "hotel-results", version: 2 }],
  ["POST", "definitions/hotel-results/1/validations", { definitionSha256: sha, protocolVersion: "0.9.1" }],
  ["POST", "definitions/hotel-results/1/approvals", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: hex(), expectedGeneration: 0 }],
  ["POST", "definitions/hotel-results/1/withdrawals", { definitionSha256: sha, reasonCode: "other" }],
  ["POST", "definitions/hotel-results/1/restorations", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: hex(), withdrawalIds: [hex()] }],
];

describe("criterion 3: another tenant's or project's ids reveal nothing and change nothing", () => {
  it("B's admin, with A's tenant and project ids, is refused on every route, exactly as for ids that do not exist", async () => {
    for (const [method, rest, body] of projectRoutes(a1.personId)) {
      const real = await w.call(B.admin, method, `/admin/v1/t/${A.tenantId}/p/${p1}/${rest}`, body);
      const fake = await w.call(B.admin, method, `/admin/v1/t/${hex()}/p/${hex()}/${rest}`, body);
      expect([method, rest, real.status, real.json]).toEqual([method, rest, 403, { schema: "composer.authority/1", ok: false, refusal: { code: "forbidden" } }]);
      expect(real.text).toBe(fake.text);
    }
  });

  it("a person of A, naming A's tenant with B's project, or B's tenant with B's project, is refused", async () => {
    for (const [method, rest, body] of projectRoutes(B.admin.personId)) {
      for (const path of [`/admin/v1/t/${A.tenantId}/p/${q}/${rest}`, `/admin/v1/t/${B.tenantId}/p/${q}/${rest}`]) {
        const r = await w.call(a1, method, path, body);
        expect([method, path, r.status]).toEqual([method, path, 403]);
      }
    }
  });

  it("a person with every role in one project has none in another project of the same tenant", async () => {
    for (const [method, rest, body] of projectRoutes(a1.personId)) {
      if (method === "PUT" || method === "DELETE") continue; // tenant-admin routes: a1 is not one anywhere
      const r = await w.call(a1, method, A.path(p2, rest), body);
      expect([method, rest, r.status, r.json.refusal?.code]).toEqual([method, rest, 403, "forbidden"]);
    }
  });

  it("tenant routes refuse another tenant's admin", async () => {
    const routes: Array<[string, string, unknown]> = [
      ["POST", `/admin/v1/t/${A.tenantId}/projects`, { slug: "intruder" }],
      ["POST", `/admin/v1/t/${A.tenantId}/people`, { email: "intruder@example.test" }],
      ["POST", `/admin/v1/t/${A.tenantId}/people/${a1.personId}/disable`, undefined],
      ["POST", `/admin/v1/t/${A.tenantId}/people/${a1.personId}/enable`, undefined],
      ["DELETE", `/admin/v1/t/${A.tenantId}/admins/${A.admin.personId}`, undefined],
    ];
    for (const [method, path, body] of routes) expect([path, (await w.call(B.admin, method, path, body)).status]).toEqual([path, 403]);
    // Nothing changed in A.
    expect((await w.call(a1, "GET", A.path(p1, "definitions"))).status).toBe(200);
  });

  it("ids select only: malformed ids in the path are refused before anything is looked up", async () => {
    for (const path of [`/admin/v1/t/${A.tenantId.toUpperCase()}/p/${p1}/definitions`, `/admin/v1/t/${A.tenantId}/p/${p1}x/definitions`, `/admin/v1/t/../p/${p1}/definitions`]) {
      const r = await w.call(a1, "GET", path);
      expect([path, r.status]).toEqual([path, path.includes("..") ? 400 : 403]);
    }
  });
});

describe("ID-5: an object answers only for its own project", () => {
  it("a principal for another project, sent to this project's object, is refused", async () => {
    const db = await w.a.d1();
    const identity = { issuer: "https://synthetic-team.cloudflareaccess.com", subject: a1.sub, email: a1.email };
    const forP2 = await projectPrincipal(db, A.tenantId, p2, identity, LIMITS_OF_TEST);
    const forP1 = await projectPrincipal(db, A.tenantId, p1, identity, LIMITS_OF_TEST);
    const stub = await w.a.stub(A.tenantId, p1);
    const asked = (principal: InternalRequest["principal"]) => callProject(stub as never, { principal, op: "definitions", params: {}, body: undefined });
    expect((await asked(forP1)).ok).toBe(true);
    const r = await asked(forP2);
    expect(r).toMatchObject({ ok: false, status: 403, refusal: { code: "forbidden" } });
    const otherTenant = await asked({ ...forP1, tenantId: B.tenantId });
    expect(otherTenant.refusal).toEqual({ code: "forbidden" });
  });

  it("anything but the exact internal request is refused", async () => {
    const stub = (await w.a.stub(A.tenantId, p1)) as unknown as { fetch(u: string, i?: RequestInit): Promise<Response> };
    for (const body of ["{}", "[]", JSON.stringify({ principal: { kind: "person" }, op: "definitions", params: {} }), JSON.stringify({ op: "approve" })]) {
      const r = await stub.fetch("https://project.internal/", { method: "POST", body });
      expect(r.status).toBe(403);
    }
  });
});
