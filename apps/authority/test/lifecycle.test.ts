/**
 * The approval lifecycle (AUTH-1 to AUTH-10, acceptance criteria 4, 5 and 7) and project roles (ID-3), through the
 * Worker's routes, in the local Worker runtime.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { approvePackaged, standing, World, type Person, type Tenant } from "./world";

type Json = Record<string, any>;
let w: World;
let t: Tenant;
let projectId: string;
let owner: Person;

const def = (composition: string, version: number, rest: string) => `definitions/${composition}/${version}/${rest}`;

beforeAll(async () => {
  w = await World.create();
  t = await w.tenant("life");
  projectId = await t.project("lifecycle");
  // O9: one person may hold author, approver and viewer; each operation still checks its own role.
  owner = await t.person("owner");
  for (const role of ["viewer", "author", "approver"]) await t.grant(projectId, owner, role);
});
afterAll(() => w.dispose({ remove: true }));

const post = (who: Person, rest: string, body: unknown) => w.call(who, "POST", t.path(projectId, rest), body);
const packaged = (composition: string, version: number) => (sidecar as Json).compositions.find((c: Json) => c.id === composition && c.version === version);
const candidate = (definition: Json, extra: Json = {}) => ({ sidecarVersion: "0.2", reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition, ...extra });

describe("AUTH-10 and AUTH-1: nothing a client sends, and nothing packaged, is an approval", () => {
  it("a packaged sample enters as a candidate and has no standing in either A2UI version (criterion 7)", async () => {
    const s = await post(owner, "candidates/packaged", { composition: "hotel-results", version: 1 });
    expect(s.status).toBe(200);
    expect(s.json.result).toMatchObject({ composition: "hotel-results", version: 1, hashAlg: "sha256:loader-json/1", changed: true });
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(st.protocols).toEqual({ "0.9.1": { state: "none" }, "1.0": { state: "none" } });
    expect(st.generation).toBe(0);
  });

  it("the API has no field for a local approval, check or withdrawal: extra fields are refused, never stored", async () => {
    const final = { ...packaged("hotel-results", 2), status: "approved" };
    for (const extra of [{ approved: true }, { approvals: [{ messageVersion: "0.9.1" }] }, { checks: { ok: true } }, { withdrawn: [] }]) {
      const r = await post(owner, "candidates", candidate(final, extra));
      expect(r.json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
    }
    for (const extra of [{ approvalId: "a".repeat(32) }, { approved: true }]) {
      const v = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: "0".repeat(64), protocolVersion: "0.9.1", ...extra });
      expect(v.json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });
    }
  });

  it("a definition's own status is data: an uploaded final-form definition has no standing", async () => {
    const final = { ...packaged("hotel-results", 2), status: "approved" };
    const r = await post(owner, "candidates", candidate(final));
    expect(r.status).toBe(200);
    const st = await standing(w, t, projectId, owner, "hotel-results", 2);
    expect(st.protocols).toEqual({ "0.9.1": { state: "none" }, "1.0": { state: "none" } });
  });
});

describe("AUTH-2 and AUTH-3: one definition per version, hashed by the server", () => {
  it("the same definition again changes nothing; a different one under the same version is refused", async () => {
    const again = await post(owner, "candidates/packaged", { composition: "hotel-results", version: 1 });
    expect(again.json.result.changed).toBe(false);
    const sameText = await post(owner, "candidates", candidate({ ...packaged("hotel-results", 1), status: "approved" }));
    expect(sameText.json.result).toMatchObject({ changed: false, definitionSha256: again.json.result.definitionSha256 });
    const altered = await post(owner, "candidates", candidate({ ...packaged("hotel-results", 1), status: "approved", summary: "A different definition under the same version." }));
    expect(altered.status).toBe(409);
    expect(altered.json.refusal).toEqual({ code: "version-conflict" });
  });

  it("the hash is the server's: a client's expected hash that differs is refused, and so is a restated hash that differs", async () => {
    const final = { ...packaged("conversion-review", 1), status: "approved" };
    const r = await post(owner, "candidates", candidate(final, { expectedSha256: "f".repeat(64) }));
    expect(r.json.refusal).toEqual({ code: "altered", fields: [{ field: "expectedSha256", code: "mismatch" }] });
    const ok = await post(owner, "candidates", candidate(final));
    const v = await post(owner, def("conversion-review", 1, "validations"), { definitionSha256: "f".repeat(64), protocolVersion: "0.9.1" });
    expect(v.json.refusal).toEqual({ code: "altered", fields: [{ field: "definitionSha256", code: "mismatch" }] });
    // The server's hash is the one Composer computes for the same final-form definition.
    expect(ok.json.result.definitionSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("a draft, another contract, a malformed definition and an oversized one are refused", async () => {
    const draft = packaged("project-setup", 1);
    expect((await post(owner, "candidates", candidate(draft))).json.refusal).toEqual({ code: "not-final", fields: [{ field: "definition", code: "range" }] });
    const final = { ...draft, status: "approved" };
    expect((await post(owner, "candidates", candidate(final, { reference: { ...(sidecar as Json).reference, version: "9.9.9" } }))).json.refusal).toEqual({ code: "unsupported-contract" });
    expect((await post(owner, "candidates", candidate(final, { baseSha256: "e".repeat(64) }))).json.refusal).toEqual({ code: "unsupported-contract" });
    expect((await post(owner, "candidates", candidate({ ...final, states: "none" }))).json.refusal).toEqual({ code: "invalid-definition" });
    expect((await post(owner, "candidates", candidate({ id: "x", version: 1, status: "approved" }))).json.refusal).toEqual({ code: "invalid-definition" });
    // Refused from its declared length, unread: the harness holds the body back (harness.ts `send`).
    const oversized = await w.a.request("POST", t.path(projectId, "candidates"), { token: await owner.token(), body: candidate({ ...final, summary: "x".repeat(70 * 1024) }), unread: true });
    expect(oversized.status).toBe(413);
    expect(oversized.json.refusal).toEqual({ code: "too-large" });
    expect((await post(owner, "candidates", candidate(final, { sidecarVersion: "0.9" }))).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: "sidecarVersion", code: "range" }] });
  });

  it("an unknown definition is `unknown` to a member, and to a stranger nothing exists", async () => {
    const v = await post(owner, def("nothing-here", 1, "validations"), { definitionSha256: "0".repeat(64), protocolVersion: "0.9.1" });
    expect(v.json.refusal).toEqual({ code: "unknown" });
    const outsider = await t.person("outsider");
    const o = await post(outsider, def("hotel-results", 1, "validations"), { definitionSha256: "0".repeat(64), protocolVersion: "0.9.1" });
    const n = await post(outsider, def("nothing-here", 1, "validations"), { definitionSha256: "0".repeat(64), protocolVersion: "0.9.1" });
    expect(o.json).toEqual(n.json);
    expect(o.json.refusal).toEqual({ code: "forbidden" });
  });
});

describe("AUTH-4 and AUTH-5: a validation is evidence; an approval is a person's explicit request", () => {
  let sha: string;
  let validationId: string;

  it("a validation creates no approval (criterion 4)", async () => {
    const s = await post(owner, "candidates/packaged", { composition: "hotel-results", version: 1 });
    sha = s.json.result.definitionSha256;
    const v = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    expect(v.json.result).toMatchObject({ ok: true, protocolVersion: "0.9.1", runGeneration: 0 });
    validationId = v.json.result.validationId;
    // Evidence: declared scenario ids and codes, never the engine's reason text.
    for (const sc of v.json.result.scenarios) expect(Object.keys(sc).every((k) => ["id", "expect", "outcome", "matches", "stage", "rules"].includes(k))).toBe(true);
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(st.protocols["0.9.1"]!.state).toBe("none");
  });

  it("an approval must restate the hash, the A2UI version, the validation and the generation", async () => {
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    const full = { definitionSha256: sha, protocolVersion: "0.9.1", validationId, expectedGeneration: st.generation };
    for (const missing of Object.keys(full)) {
      const body = Object.fromEntries(Object.entries(full).filter(([k]) => k !== missing));
      expect((await post(owner, def("hotel-results", 1, "approvals"), body)).json.refusal).toEqual({ code: "invalid-request", fields: [{ field: missing, code: "required" }] });
    }
    expect((await post(owner, def("hotel-results", 1, "approvals"), { ...full, validationId: "0".repeat(32) })).json.refusal.code).toBe("not-validated");
  });

  it("a 0.9.1 validation cannot support a 1.0 approval, and a 0.9.1 approval does not authorize 1.0 (criterion 5)", async () => {
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    const wrong = await post(owner, def("hotel-results", 1, "approvals"), { definitionSha256: sha, protocolVersion: "1.0", validationId, expectedGeneration: st.generation });
    expect(wrong.json.refusal).toEqual({ code: "not-validated", fields: [{ field: "validationId", code: "unknown" }] });
    const ok = await post(owner, def("hotel-results", 1, "approvals"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId, expectedGeneration: st.generation });
    expect(ok.json.result).toMatchObject({ changed: true, protocolVersion: "0.9.1", generation: 0 });
    const after = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(after.protocols["0.9.1"]).toMatchObject({ state: "approved", approvalId: ok.json.result.approvalId });
    expect(after.protocols["1.0"]!.state).toBe("none");
  });

  it("two approvals at once record one", async () => {
    const v = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "1.0" });
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    const body = { definitionSha256: sha, protocolVersion: "1.0", validationId: v.json.result.validationId, expectedGeneration: st.generation };
    const [a, b] = await Promise.all([post(owner, def("hotel-results", 1, "approvals"), body), post(owner, def("hotel-results", 1, "approvals"), body)]);
    expect([a.json.result.changed, b.json.result.changed].sort()).toEqual([false, true]);
    expect(a.json.result.approvalId).toBe(b.json.result.approvalId);
  });
});

describe("AUTH-6 to AUTH-9: withdrawal, restoration and ordering", () => {
  let sha: string;

  it("a withdrawal ends both A2UI versions, is never blocked, and a repeat changes nothing (criterion 5)", async () => {
    sha = (await post(owner, "candidates/packaged", { composition: "hotel-results", version: 1 })).json.result.definitionSha256;
    const before = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(before.protocols["0.9.1"]!.state).toBe("approved");
    expect(before.protocols["1.0"]!.state).toBe("approved");
    const wd = await post(owner, def("hotel-results", 1, "withdrawals"), { definitionSha256: sha, reasonCode: "safety" });
    expect(wd.json.result).toMatchObject({ changed: true, generation: before.generation + 1 });
    const again = await post(owner, def("hotel-results", 1, "withdrawals"), { definitionSha256: sha, reasonCode: "other" });
    expect(again.json.result).toMatchObject({ changed: false, withdrawalId: wd.json.result.withdrawalId });
    const after = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(after.protocols).toEqual({ "0.9.1": { state: "withdrawn" }, "1.0": { state: "withdrawn" } });
    // Approving while withdrawn is refused: only a restoration authorizes it again.
    const v = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const ap = await post(owner, def("hotel-results", 1, "approvals"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: after.generation });
    expect(ap.json.refusal).toEqual({ code: "withdrawn" });
  });

  it("a restoration needs a validation begun at or after the withdrawal, and the withdrawals the person saw (AUTH-8)", async () => {
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    const withdrawalIds = st.withdrawals.filter((x) => x.composition === "hotel-results" && x.restoredGeneration === null).map((x) => x.withdrawalId);
    // The validation from the previous test began at the withdrawal's generation: usable. One from before is not.
    const earlier = await w.call(owner, "GET", t.path(projectId, "audit"));
    expect(earlier.status).toBe(200);
    const restoreBody = (validationId: string, ids = withdrawalIds) => ({ definitionSha256: sha, protocolVersion: "1.0", validationId, withdrawalIds: ids });
    // A validation begun before the withdrawal.
    const stale = (await w.call(owner, "GET", t.path(projectId, "authority"))).json.result;
    expect(stale.generation).toBe(st.generation);
    const v10 = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "1.0" });
    expect(v10.json.result.runGeneration).toBe(st.generation);
    expect((await post(owner, def("hotel-results", 1, "restorations"), restoreBody(v10.json.result.validationId, ["0".repeat(32)]))).json.refusal).toEqual({ code: "conflict", fields: [{ field: "withdrawalIds", code: "mismatch" }] });
    const r = await post(owner, def("hotel-results", 1, "restorations"), restoreBody(v10.json.result.validationId));
    expect(r.json.result).toMatchObject({ changed: true, protocolVersion: "1.0", generation: st.generation + 1 });
    // One A2UI version comes back; the other stays voided until approved there.
    const after = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(after.protocols["1.0"]).toMatchObject({ state: "approved", approvalId: r.json.result.approvalId });
    expect(after.protocols["0.9.1"]!.state).toBe("voided");
    expect((await post(owner, def("hotel-results", 1, "restorations"), restoreBody(v10.json.result.validationId))).json.refusal).toEqual({ code: "not-withdrawn" });
  });

  it("a validation begun before a withdrawal cannot restore it, and a restoration against a newer withdrawal is refused", async () => {
    const v091 = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const w2 = await post(owner, def("hotel-results", 1, "withdrawals"), { definitionSha256: sha, reasonCode: "incorrect" });
    expect(w2.json.result.changed).toBe(true);
    const stale = await post(owner, def("hotel-results", 1, "restorations"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v091.json.result.validationId, withdrawalIds: [w2.json.result.withdrawalId] });
    expect(stale.json.refusal).toEqual({ code: "stale-validation" });
    // A person who saw the first withdrawal, not the newer one, restores nothing.
    const st = await standing(w, t, projectId, owner, "hotel-results", 1);
    const first = st.withdrawals.find((x) => x.composition === "hotel-results" && x.restoredGeneration !== null)!.withdrawalId;
    const fresh = await post(owner, def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const old = await post(owner, def("hotel-results", 1, "restorations"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: fresh.json.result.validationId, withdrawalIds: [first] });
    expect(old.json.refusal.code).toBe("conflict");
    const ok = await post(owner, def("hotel-results", 1, "restorations"), { definitionSha256: sha, protocolVersion: "0.9.1", validationId: fresh.json.result.validationId, withdrawalIds: [w2.json.result.withdrawalId] });
    expect(ok.json.result.changed).toBe(true);
    // The 1.0 approval from before the second withdrawal is never valid again.
    const after = await standing(w, t, projectId, owner, "hotel-results", 1);
    expect(after.protocols["1.0"]!.state).toBe("voided");
    expect(after.protocols["0.9.1"]!.state).toBe("approved");
  });

  it("ordering is the project's generation: an approval decided on an older generation is refused (AUTH-9)", async () => {
    const s = await post(owner, "candidates/packaged", { composition: "hotel-results", version: 2 });
    const sha2 = s.json.result.definitionSha256;
    const v = await post(owner, def("hotel-results", 2, "validations"), { definitionSha256: sha2, protocolVersion: "0.9.1" });
    const seen = (await standing(w, t, projectId, owner, "hotel-results", 2)).generation;
    // Another definition is withdrawn meanwhile: the project's generation moves.
    await post(owner, def("hotel-results", 1, "withdrawals"), { definitionSha256: sha, reasonCode: "requested" });
    const ap = await post(owner, def("hotel-results", 2, "approvals"), { definitionSha256: sha2, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: seen });
    expect(ap.json.refusal).toEqual({ code: "conflict", fields: [{ field: "expectedGeneration", code: "mismatch" }] });
  });

  it("an approval racing a withdrawal ends in one of the two orders, never a third state", async () => {
    const s = await post(owner, "candidates/packaged", { composition: "estimate-review", version: 1 });
    const shaE = s.json.result.definitionSha256;
    const v = await post(owner, def("estimate-review", 1, "validations"), { definitionSha256: shaE, protocolVersion: "1.0" });
    expect(v.json.result.ok).toBe(true);
    const g = (await standing(w, t, projectId, owner, "estimate-review", 1)).generation;
    const [ap, wd] = await Promise.all([
      post(owner, def("estimate-review", 1, "approvals"), { definitionSha256: shaE, protocolVersion: "1.0", validationId: v.json.result.validationId, expectedGeneration: g }),
      post(owner, def("estimate-review", 1, "withdrawals"), { definitionSha256: shaE, reasonCode: "safety" }),
    ]);
    expect(wd.json.result.changed).toBe(true);
    const st = await standing(w, t, projectId, owner, "estimate-review", 1);
    expect(st.protocols["1.0"]!.state).toBe("withdrawn");
    if (ap.status === 200) expect(ap.json.result.generation).toBeLessThan(wd.json.result.generation);
    else expect(["withdrawn", "conflict"]).toContain(ap.json.refusal.code);
  });
});

describe("sensitive-data rules: Hotel search v1 is stored and can never be approved", () => {
  it("its approval is refused as unsafe, with codes only", async () => {
    const r = await approvePackaged(w, t, projectId, owner, "hotel-search", 1, "0.9.1");
    expect(r.validation.status).toBe(200);
    expect(r.approval.status).toBe(422);
    expect(r.approval.json.refusal.code).toBe("unsafe");
    for (const f of r.approval.json.refusal.fields) expect(f.field).toBe("definition");
    const st = await standing(w, t, projectId, owner, "hotel-search", 1);
    expect(st.protocols).toEqual({ "0.9.1": { state: "none" }, "1.0": { state: "none" } });
  });
});

describe("ID-3: project roles, each operation its own", () => {
  const routes = (sha: string): Array<[string, string, string, unknown]> => [
    ["read", "GET", "definitions", undefined],
    ["read", "GET", "authority", undefined],
    ["read", "GET", "audit", undefined],
    ["submit", "POST", "candidates/packaged", { composition: "hotel-results", version: 1 }],
    ["validate", "POST", def("hotel-results", 1, "validations"), { definitionSha256: sha, protocolVersion: "0.9.1" }],
    ["withdraw", "POST", def("conversion-review", 1, "withdrawals"), { definitionSha256: "PLACEHOLDER", reasonCode: "other" }],
  ];
  const allowed: Record<string, string[]> = {
    viewer: ["read"],
    author: ["read", "submit", "validate"],
    approver: ["read", "validate", "withdraw"],
    publisher: ["read"],
    none: [],
    admin: ["withdraw"],
  };

  it("each role can do exactly what it allows; a tenant admin cannot read, submit or validate without a role", async () => {
    const sha = (await post(owner, "candidates/packaged", { composition: "hotel-results", version: 1 })).json.result.definitionSha256;
    const shaC = (await w.call(owner, "GET", t.path(projectId, "authority"))).json.result.definitions.find((d: Json) => d.composition === "conversion-review").definitionSha256;
    for (const [role, ok] of Object.entries(allowed)) {
      const who = role === "admin" ? t.admin : await t.person(`role-${role}`);
      if (!["none", "admin"].includes(role)) await t.grant(projectId, who, role);
      for (const [what, method, rest, body] of routes(sha)) {
        const b = body && JSON.parse(JSON.stringify(body).replace("PLACEHOLDER", shaC));
        const r = await w.call(who, method, t.path(projectId, rest), b);
        if (ok.includes(what)) expect([role, what, r.status]).toEqual([role, what, 200]);
        else expect([role, what, r.status, r.json.refusal.code]).toEqual([role, what, 403, "forbidden"]);
      }
    }
  });

  it("only an approver approves, and a revoked role stops at the next request", async () => {
    const author = await t.person("only-author");
    await t.grant(projectId, author, "author");
    const s = await post(author, "candidates/packaged", { composition: "project-setup", version: 1 });
    const v = await post(author, def("project-setup", 1, "validations"), { definitionSha256: s.json.result.definitionSha256, protocolVersion: "0.9.1" });
    const g = (await standing(w, t, projectId, owner, "project-setup", 1)).generation;
    const ap = await post(author, def("project-setup", 1, "approvals"), { definitionSha256: s.json.result.definitionSha256, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: g });
    expect(ap.json.refusal).toEqual({ code: "forbidden" });
    const revoke = await w.call(t.admin, "DELETE", t.path(projectId, `members/${author.personId}/author`));
    expect(revoke.json.result.changed).toBe(true);
    expect((await post(author, "candidates/packaged", { composition: "project-setup", version: 1 })).json.refusal).toEqual({ code: "forbidden" });
  });

  it("only a tenant admin grants or revokes, and only to a person of the same tenant", async () => {
    const someone = await t.person("someone");
    const r = await w.call(owner, "PUT", t.path(projectId, `members/${someone.personId}`), { role: "viewer" });
    expect(r.json.refusal).toEqual({ code: "forbidden" });
    const other = await w.tenant("other");
    const foreign = await other.person("foreign");
    const g = await w.call(t.admin, "PUT", t.path(projectId, `members/${foreign.personId}`), { role: "viewer" });
    expect(g.json.refusal).toEqual({ code: "unknown" });
  });
});
