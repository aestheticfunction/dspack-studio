/** Diff-only review (untracked), Node core: the registry as data, and what acceptance does when the contract it finds differs. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import type { Engine } from "../src/engine";
import { CONFIRMATION_CONTRACTS, contractFor as realContractFor } from "../src/confirmation-contracts";
import { conversionReviewV2, hotelResultsV3 } from "../test/candidates";
import { realEngine } from "../test/core";
import { project, submit, toConfirmation } from "../test/s2b-core";

type Json = Record<string, any>;
const mode = vi.hoisted(() => ({ at: "" as "" | "withdrawn" | "changed-context" | "changed-id" | "other-entry" }));
vi.mock("../src/confirmation-contracts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/confirmation-contracts")>();
  return { ...actual, contractFor: (...args: Parameters<typeof actual.contractFor>) => {
    const c = actual.contractFor(...args);
    if (!c || !mode.at) return c;
    if (mode.at === "withdrawn") return null;
    if (mode.at === "changed-context") return { ...c, context: [...c.context, "selection"] };
    if (mode.at === "changed-id") return { ...c, id: `${c.id}-b` };
    return actual.CONFIRMATION_CONTRACTS.find((x) => x.composition === c.composition && x.version !== c.version)!;
  } };
});
let real: Engine;
beforeAll(async () => { vi.spyOn(console, "log").mockImplementation(() => {}); real = await realEngine(); });
const props = (v: unknown, out = new Set<string>(), forms = new Set<string>()): { out: Set<string>; forms: Set<string> } => {
  if (Array.isArray(v)) v.forEach((x) => props(x, out, forms));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k.startsWith("$")) forms.add(k); if (k === "$prop" && typeof x === "string") out.add(x.split(".")[0]!); else props(x, out, forms); }
  return { out, forms };
};

describe("R2", () => {
  it("each registry hash is the server's hash of the candidate at that version; the further versions differ from the reviewed ones only in their version; what each confirmation reads", async () => {
    const s = await project(real);
    const submitDef = async (d: Json) => ((await s.call(s.owner, "submit", { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: d })).result as Json)?.definitionSha256 as string;
    const built: Array<[string, number, Json]> = [["hotel-results", 4, hotelResultsV3(4)], ["conversion-review", 2, conversionReviewV2(2)], ["conversion-review", 3, conversionReviewV2(3)]];
    const hashes: Json = { "hotel-results/3": s.refs["hotel-results"].definitionSha256 };
    for (const [c, v, d] of built) hashes[`${c}/${v}`] = await submitDef(d);
    for (const c of CONFIRMATION_CONTRACTS) console.info(`R2 registry ${c.id}: pinned ${c.definitionSha256.slice(0, 12)}… server ${String(hashes[`${c.composition}/${c.version}`]).slice(0, 12)}… equal=${hashes[`${c.composition}/${c.version}`] === c.definitionSha256}`);
    for (const c of CONFIRMATION_CONTRACTS) expect(hashes[`${c.composition}/${c.version}`]).toBe(c.definitionSha256);
    const strip = (d: Json) => JSON.stringify({ ...d, version: 0 });
    console.info(`R2 content: hotel-results v4 equals v3 but for its version: ${strip(hotelResultsV3(4)) === strip(hotelResultsV3(3))}; conversion-review v3 equals v2 but for its version: ${strip(conversionReviewV2(3)) === strip(conversionReviewV2(2))}; all four hashes distinct: ${new Set(CONFIRMATION_CONTRACTS.map((c) => c.definitionSha256)).size === 4}`);
    for (const [name, d, c] of [["hotel-results", hotelResultsV3(3), CONFIRMATION_CONTRACTS[0]!], ["conversion-review", conversionReviewV2(2), CONFIRMATION_CONTRACTS[2]!]] as Array<[string, Json, (typeof CONFIRMATION_CONTRACTS)[number]]>) {
      const st = (d.states as Json[]).find((x) => x.id === c.state)!;
      const consequential = (d.actions as Json[]).filter((a) => a.consequential);
      const t = props(st.template), g = props(st.guard), p = props(consequential.map((a) => a.payload));
      const others = (d.actions as Json[]).filter((a) => (a.states ?? []).includes(c.state) && !a.consequential);
      console.info(`R2 ${name}: confirm template reads ${JSON.stringify([...t.out])} (binding forms ${JSON.stringify([...t.forms])}); guard ${JSON.stringify(st.guard)}; consequential actions ${consequential.length}, payload reads ${JSON.stringify([...p.out])}; other actions in the state ${JSON.stringify(others.map((a) => ({ name: a.name, payload: a.payload ?? null, carries: a.carries ?? null })))}; contract material ${JSON.stringify(c.material)} context ${JSON.stringify(c.context)}; declared data ${JSON.stringify((d.data as Json[]).map((x) => x.name))}`);
      expect([...t.out, ...p.out].every((r) => c.material.includes(r))).toBe(true);
    }
    let frozen = "";
    try { (CONFIRMATION_CONTRACTS as any).push({}); } catch (e) { frozen += "push refused; "; }
    try { (CONFIRMATION_CONTRACTS[0] as any).definitionSha256 = "0".repeat(64); } catch (e) { frozen += "entry assignment refused; "; }
    try { (CONFIRMATION_CONTRACTS[0] as any).context.push("selection"); } catch (e) { frozen += "nested push refused"; }
    console.info(`R2 frozen: ${frozen} | length ${CONFIRMATION_CONTRACTS.length}`);
    // Near misses against the real function.
    const q = { task: { id: "reserve-hotel", version: 1, action: "reserve" }, composition: "hotel-results", version: 3, definitionSha256: CONFIRMATION_CONTRACTS[0]!.definitionSha256, actions: hotelResultsV3(3).actions as any, state: "confirm" };
    const miss: Json = {
      exact: !!realContractFor(q), otherTask: !!realContractFor({ ...q, task: { id: "convert-estimate", version: 1, action: "convert" } }), taskVersion2: !!realContractFor({ ...q, task: { ...q.task, version: 2 } }), noTask: !!realContractFor({ ...q, task: null }),
      v4HashUnderV3: !!realContractFor({ ...q, definitionSha256: CONFIRMATION_CONTRACTS[1]!.definitionSha256 }), v3HashUnderV4: !!realContractFor({ ...q, version: 4 }), upperCaseHash: !!realContractFor({ ...q, definitionSha256: q.definitionSha256.toUpperCase() }),
      stateReady: !!realContractFor({ ...q, state: "ready" }), twoConsequential: !!realContractFor({ ...q, actions: [...q.actions, { name: "back2", consequential: true }] }), payloadChanged: !!realContractFor({ ...q, actions: q.actions.map((a: Json) => (a.name === "reserve" ? { ...a, payload: { hotelId: { $prop: "selection.id" } } } : a)) }),
      extraActionField: !!realContractFor({ ...q, actions: q.actions.map((a: Json) => (a.name === "reserve" ? { ...a, carries: ["destination"] } : a)) }), otherCompositionName: !!realContractFor({ ...q, composition: "conversion-review" }),
    };
    console.info("R2 contractFor near misses:", JSON.stringify(miss));
    expect(Object.entries(miss).filter(([, v]) => v).map(([k]) => k)).toEqual(["exact"]);
  });

  it("acceptance resolves the contract again: withdrawn, changed, or another entry; and a stored copy that names another contract", async () => {
    const out: Json = {};
    for (const at of ["withdrawn", "changed-context", "changed-id", "other-entry"] as const) {
      const s = await project(real);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      mode.at = at;
      const r = await submit(s, cred.principal, j.session, j.reserve);
      mode.at = "";
      const n = s.commitments().length, outbox = (s.sqlite.prepare(`SELECT COUNT(*) AS n FROM execution_outbox`).get() as Json).n;
      const after = await submit(s, cred.principal, j.session, j.reserve);
      out[at] = `${JSON.stringify(r.refusal ?? "ACCEPTED")} commitments=${n} outbox=${outbox} | registry as issued again: ${after.ok ? "accepted" : JSON.stringify(after.refusal)}`;
      expect(r.ok).toBe(false); expect(n).toBe(0);
    }
    // The copy on the surface is rewritten (storage guards removed) to name the v4 contract, digest recomputed.
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const { createHash } = await import("node:crypto");
    for (const t of s.sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'surfaces'`).all() as Json[]) s.sqlite.exec(`DROP TRIGGER ${t.name}`);
    const row = s.sqlite.prepare(`SELECT confirmation_json FROM surfaces WHERE surface_id = ?`).get(j.surface.surfaceId) as Json;
    const doctored = row.confirmation_json.replace('"id":"reserve-hotel/1:hotel-results/3"', '"id":"reserve-hotel/1:hotel-results/4"');
    s.sqlite.prepare(`UPDATE surfaces SET confirmation_json = ?, confirmation_sha256 = ? WHERE surface_id = ?`).run(doctored, createHash("sha256").update(doctored).digest("hex"), j.surface.surfaceId);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    out["stored copy doctored (consistent digest)"] = `${JSON.stringify(r.refusal ?? "ACCEPTED")} commitments=${s.commitments().length}`;
    for (const [k, v] of Object.entries(out)) console.info(`R2 acceptance, ${k}: ${v}`);
    expect(r.ok).toBe(false);
  });
});
