/**
 * Shared steps for the S2b tests over the object's core in Node's SQLite (test/core.ts): a project with hotel-search v2
 * and hotel-results v3 (both uploaded) approved and published at 0.9.1, agents with credentials, and the hotel journey
 * up to its confirmation screen.
 */
import { expect } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { secretDigest } from "../src/credential";
import type { Engine } from "../src/engine";
import type { InternalRequest } from "../src/internal";
import { coreProject } from "./core";
import { hex } from "./harness";
import { future, hotelResultsV3, hotelSearchV2, press } from "./s2b";

type Json = Record<string, any>;

/** A project with hotel-search v2 and hotel-results v3 (both uploaded) approved and published at 0.9.1, and agents. */
export async function project(engine: Engine, env: Parameters<typeof coreProject>[1] = {}) {
  const c = coreProject(engine, env);
  const admin = c.person(hex(), true);
  const owner = c.person(hex());
  for (const role of ["viewer", "author", "approver", "publisher"]) await c.call(admin, "grant-role", { role }, { params: { person: owner.personId }, target: { personId: owner.personId, epoch: 1, status: "active" } });
  const up = await c.call(owner, "submit", { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: hotelSearchV2() });
  expect(up.ok, JSON.stringify(up.refusal)).toBe(true);
  const results = await c.call(owner, "submit", { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: hotelResultsV3() });
  expect(results.ok, JSON.stringify(results.refusal)).toBe(true);
  const audienceId = ((await c.call(owner, "audience-create", { slug: "agents" })).result as Json).audienceId as string;
  const refs: Json = {};
  const publications: Json = {};
  for (const [composition, version, sha] of [["hotel-search", 2, (up.result as Json).definitionSha256], ["hotel-results", 3, (results.result as Json).definitionSha256]] as const) {
    const at = { params: { composition, version } };
    const v = (await c.call(owner, "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, at)).result as Json;
    const g = ((await c.call(owner, "authority", undefined)).result as Json).generation;
    const a = (await c.call(owner, "approve", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.validationId, expectedGeneration: g }, at)).result as Json;
    const p = await c.call(owner, "publish", { composition, version, definitionSha256: sha, protocolVersion: "0.9.1", approvalId: a.approvalId, approvalGeneration: a.generation, audienceId });
    expect(p.ok, JSON.stringify(p.refusal)).toBe(true);
    refs[composition] = { composition, version, definitionSha256: sha };
    publications[composition] = (p.result as Json).publicationId;
  }
  const credential = async (scopes = ["session", "act"]) => {
    const credentialId = hex();
    const secret = `s${hex(42)}`.slice(0, 43);
    const r = await c.call(owner, "credential-issue", { label: "agent", audienceId, scopes, expiresAt: Date.now() + 86_400_000 }, { issued: { credentialId, secretSha256: await secretDigest(secret) } });
    expect(r.ok).toBe(true);
    const digest = await secretDigest(secret);
    return { credentialId, principal: () => c.agent(credentialId, digest) };
  };
  const audit = () => c.sqlite.prepare(`SELECT op, outcome_code FROM agent_audit ORDER BY seq`).all() as Array<{ op: string; outcome_code: string }>;
  const commitments = () => c.sqlite.prepare(`SELECT key, status, attempt, operation_id FROM commitments ORDER BY accepted_seq`).all() as Json[];
  return { ...c, admin, owner, refs, publications, audienceId, credential, audit, commitments };
}
export type Project = Awaited<ReturnType<typeof project>>;

/** The hotel journey up to the confirmation screen; the reserve message is returned, not sent. */
export async function toConfirmation(s: Project, agent: () => InternalRequest["principal"], o: { session?: string; hotel?: number; days?: number } = {}) {
  const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });
  let session = o.session;
  if (!session) {
    const open = await s.call(agent(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    expect(open.ok, JSON.stringify(open.refusal)).toBe(true);
    session = (open.result as Json).sessionId as string;
  }
  const query = { destination: "Lisbon", checkIn: future(o.days ?? 50), checkOut: future((o.days ?? 50) + 3), guests: "2" };
  const s1 = (await s.call(agent(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session))).result as Json;
  expect((await s.call(agent(), "action-submit", press(s1, "search", query), at(session))).ok).toBe(true);
  const found = (await s.call(agent(), "tool-call", { ...query, guests: 2 }, at(session, { tool: "search_hotels" }))).result as Json;
  const s2 = (await s.call(agent(), "surface-issue", { reference: s.refs["hotel-results"], data: found.result }, at(session))).result as Json;
  expect((await s.call(agent(), "action-submit", press(s2, "choose", {}, o.hotel ?? 1), at(session))).ok).toBe(true);
  const held = (await s.call(agent(), "tool-call", { hotelId: found.result.hotels[o.hotel ?? 1].id }, at(session, { tool: "hold_choice" }))).result as Json;
  const data = { ...found.result, confirmation: held.result.confirmation };
  const s3 = await s.call(agent(), "surface-issue", { reference: s.refs["hotel-results"], data }, at(session));
  expect(s3.ok, JSON.stringify(s3.refusal)).toBe(true);
  const surface = s3.result as Json;
  return { session, surface, data, reserve: press(surface, "reserve"), back: press(surface, "back"), held: held.result };
}

export const submit = (s: Project, agent: () => InternalRequest["principal"], session: string, message: unknown) => s.call(agent(), "action-submit", message, { params: { session } });

