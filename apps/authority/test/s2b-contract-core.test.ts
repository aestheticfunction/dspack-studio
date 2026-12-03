/**
 * The reviewed confirmation contracts in the object's storage (Node's SQLite, test/core.ts): the stored confirmation
 * binds its contract by value, and acceptance finds the contract again. A surface whose contract is not in the registry
 * when its action is pressed executes nothing.
 *
 * The registry is source, so it changes only with a deployment. To reach that state without one, this file wraps
 * `contractFor` so that a test can withdraw one contract after the surface was issued (vi.mock below).
 */
import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "./core";
import { project, submit, toConfirmation } from "./s2b-core";

type Json = Record<string, any>;

const withdrawn = vi.hoisted(() => new Set<string>());
vi.mock("../src/confirmation-contracts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/confirmation-contracts")>();
  return { ...actual, contractFor: (...args: Parameters<typeof actual.contractFor>) => {
    const c = actual.contractFor(...args);
    return c && withdrawn.has(c.id) ? null : c;
  } };
});

const CONTRACT = { code: "ineligible", detail: { reason: "contract" } };

describe("Reviewed confirmation contracts in the object's storage", () => {
  let real: Engine;
  beforeAll(async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    real = await realEngine();
  });
  const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
  const surfaceRow = (s: Awaited<ReturnType<typeof project>>, id: string) => s.sqlite.prepare(`SELECT confirmation_json, confirmation_sha256, state_id FROM surfaces WHERE surface_id = ?`).get(id) as Json;

  it("the stored confirmation names its contract by value, and its digest covers it", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const stored = surfaceRow(s, j.surface.surfaceId);
    expect(stored.confirmation_sha256).toBe(sha256(stored.confirmation_json));
    const canonical = JSON.parse(stored.confirmation_json);
    expect(canonical.scheme).toBe("composer.confirmation/2");
    expect(canonical.contract).toEqual({
      id: "reserve-hotel/1:hotel-results/3",
      task: { id: "reserve-hotel", version: 1 },
      composition: "hotel-results",
      version: 3,
      definitionSha256: s.refs["hotel-results"].definitionSha256,
      state: "confirm",
      action: { consequential: true, name: "reserve", node: "reserve", payload: { hotelId: { $prop: "confirmation.hotelId" } }, states: ["confirm"] },
      context: ["destination", "nights", "hotels"],
      material: ["confirmation"],
    });
    expect(canonical.surface).toMatchObject({ composition: "hotel-results", version: 3, definitionSha256: canonical.contract.definitionSha256, state: canonical.contract.state });
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  });

  it("a contract withdrawn after the surface was issued: pressing its action is refused, and nothing is committed or executed", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    withdrawn.add("reserve-hotel/1:hotel-results/3");
    try {
      const r = await submit(s, cred.principal, j.session, j.reserve);
      expect(r.refusal).toEqual(CONTRACT);
      expect(s.commitments()).toEqual([]);
      expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM execution_outbox`).get()).toEqual({ n: 0 });
      // And no new confirmation can be issued for it.
      const again = await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-results"], data: j.data }, { params: { session: j.session } });
      expect(again.refusal).toEqual({ ...CONTRACT, fields: [{ field: "reference", code: "unknown" }] });
    } finally {
      withdrawn.clear();
    }
    // The contract back: the same surface is accepted, so the refusal was the contract's alone.
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
    expect(s.commitments()).toHaveLength(1);
  });

  it("defence in depth: a stored surface whose state was changed (its storage guard removed) finds no contract", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    for (const t of s.sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'surfaces'`).all() as Json[]) s.sqlite.exec(`DROP TRIGGER ${t.name}`);
    s.sqlite.prepare(`UPDATE surfaces SET state_id = 'ready' WHERE surface_id = ?`).run(j.surface.surfaceId);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok).toBe(false);
    expect(s.commitments()).toEqual([]);
  });
});
