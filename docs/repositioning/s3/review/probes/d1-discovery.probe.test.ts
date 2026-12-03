/** Independent S3 review (untracked). Authenticated discovery over the real routes in the local Worker runtime. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { audience, credential, publish, publisherProject, type Publishable } from "../test/s1c";
import { Agent, approveStored, conversionReviewV2, hotelResultsV3, hotelSearchV2, execWorld, pilot, upload, HOTEL_REFS, ESTIMATE_REFS, type Pilot, type Protocol } from "../test/s2b";
import { raw } from "../test/s3";
import { approvePackaged, type Person, type Tenant, type World } from "../test/world";

type Json = Record<string, any>;
const PROTOCOLS: Protocol[] = ["0.9.1", "1.0"];
const key = (c: Json) => `${c.reference.composition}@${c.reference.version}/${c.protocolVersion}`;
const brief = (r: any) => (r.status === 200 ? "ok" : `${r.status} ${JSON.stringify(r.json?.refusal ?? {})}`);

describe("D1", () => {
  let w: World, t: Tenant, p: string, owner: Person, audA: string, audB: string, other: Pilot;
  const sha: Json = {}, pubs: Json = {}, approvals: Json = {};
  let cA: Agent, cB: Agent, cNoDiscover: Agent, cDiscoverOnly: Agent, c2: Agent;
  const agentFor = async (aud: string, scopes: string[]) => { const c = await credential(w, t, p, owner, aud, { scopes }); return new Agent(w, c.text, c.credentialId); };
  const stored = async (composition: string, version: number, definition: Json, protocols: Protocol[], audiences: string[]) => {
    sha[`${composition}@${version}`] = await upload(w, t, p, owner, definition);
    for (const protocol of protocols) {
      const a = await approveStored(w, t, p, owner, composition, version, sha[`${composition}@${version}`], protocol);
      approvals[`${composition}@${version}/${protocol}`] = a;
      for (const aud of audiences) { const r = await publish(w, t, p, owner, a, aud); if (r.status !== 200) throw new Error(r.text); pubs[`${composition}@${version}/${protocol}/${aud === audA ? "A" : "B"}`] = r.json.result.publicationId; }
    }
  };
  beforeAll(async () => {
    w = await execWorld();
    ({ t, p, owner } = await publisherProject(w, "review5"));
    audA = await audience(w, t, p, owner, "agents");
    audB = await audience(w, t, p, owner, "other");
    await stored("hotel-search", 2, hotelSearchV2(), PROTOCOLS, [audA, audB]);
    await stored("hotel-results", 3, hotelResultsV3(), PROTOCOLS, [audA]);
    await stored("hotel-results", 6, hotelResultsV3(6), PROTOCOLS, [audB]);
    sha["hotel-results@7"] = await upload(w, t, p, owner, hotelResultsV3(7));
    for (const [composition, version] of [["estimate-review", 1], ["project-setup", 1]] as Array<[string, number]>) {
      const r = await approvePackaged(w, t, p, owner, composition, version, "0.9.1");
      sha[`${composition}@${version}`] = r.sha;
      const a: Publishable = { composition, version, definitionSha256: r.sha, protocolVersion: "0.9.1", approvalId: r.approval.json.result.approvalId, approvalGeneration: r.approval.json.result.generation };
      pubs[`${composition}@${version}/0.9.1/A`] = (await publish(w, t, p, owner, a, audA)).json.result.publicationId;
    }
    await stored("conversion-review", 2, conversionReviewV2(), ["0.9.1"], [audA]);
    await stored("conversion-review", 6, conversionReviewV2(6), ["0.9.1"], []);
    cA = await agentFor(audA, ["discover", "session", "act"]);
    cB = await agentFor(audB, ["discover", "session", "act"]);
    cNoDiscover = await agentFor(audA, ["session", "act"]);
    cDiscoverOnly = await agentFor(audA, ["discover"]);
    other = await pilot(w, [...HOTEL_REFS, ...ESTIMATE_REFS]);
    c2 = await Agent.issue(other, ["discover", "session", "act"]);
  }, 300_000);
  afterAll(async () => { await w.dispose(); });
  const ref = (composition: string, version: number, hash = sha[`${composition}@${version}`]) => ({ composition, version, definitionSha256: hash });
  const check = (a: Agent, protocolVersion: string, reference: Json) => a.call("POST", "references/check", { protocolVersion, reference });
  const task = (a: Agent, id: string, protocolVersion: string) => a.call("POST", `tasks/${id}/check`, { protocolVersion, version: 1 });
  const list = async (a: Agent) => ((await a.call("GET", "compositions")).json.result?.compositions as Json[] ?? []).map(key).sort();

  it("I1 what each credential is offered; headers; one answer for everything not offered", async () => {
    console.info("I1 audience A:", JSON.stringify(await list(cA)));
    console.info("I1 audience B:", JSON.stringify(await list(cB)));
    console.info("I1 another tenant's project:", JSON.stringify(await list(c2)));
    const h = await raw(w, "GET", "/agent/v1/compositions", { headers: { Authorization: `Bearer ${cA.text}` } });
    const one = h.json.result.compositions[0];
    console.info("I1 headers:", h.headers.get("cache-control"), h.headers.get("etag"), h.headers.get("vary"), "| top-level:", JSON.stringify(Object.keys(h.json.result)), "| an entry's keys:", JSON.stringify(Object.keys(one)), "| examples anywhere:", h.text.includes('"examples"'));
    const wrong = "0".repeat(64);
    const cases: Record<string, [Agent, string, Json]> = {
      "unknown composition": [cA, "0.9.1", ref("no-such-thing", 1, wrong)],
      "unknown version of a known composition": [cA, "0.9.1", ref("hotel-results", 99, wrong)],
      "another audience's publication, its true hash": [cA, "0.9.1", ref("hotel-results", 6)],
      "another audience's publication, a wrong hash": [cA, "0.9.1", ref("hotel-results", 6, wrong)],
      "stored and approved, never published": [cA, "0.9.1", ref("conversion-review", 6)],
      "stored, never approved": [cA, "0.9.1", ref("hotel-results", 7)],
      "published in 0.9.1 only, asked in 1.0": [cA, "1.0", ref("conversion-review", 2)],
      "audience B asking for A's hotel-results v3": [cB, "0.9.1", ref("hotel-results", 3)],
      "another tenant asking for this project's v6 by its true hash": [c2, "0.9.1", ref("hotel-results", 6)],
    };
    const answers: Json = {};
    for (const [name, [a, protocol, r]] of Object.entries(cases)) { const x = await check(a, protocol, r); answers[name] = `${x.status} ${x.text}`; }
    const distinct = [...new Set(Object.values(answers))];
    console.info(`I1 not-offered cases: ${Object.keys(answers).length}, distinct answers: ${distinct.length}:`, distinct.map((d) => String(d).replace(/"authority":\{[^}]*\}/, '"authority":{…}')).join(" || "));
    for (const [n, v] of Object.entries(answers)) if (v !== distinct[0]) console.info("I1 DIFFERENT:", n, v);
    console.info("I1 own live reference:", brief(await check(cA, "0.9.1", ref("hotel-results", 3))), "| own, another hash:", brief(await check(cA, "0.9.1", ref("hotel-results", 3, wrong))), "| own, B's v6 hash under version 3:", brief(await check(cA, "0.9.1", ref("hotel-results", 3, sha["hotel-results@6"]))));
    expect(distinct).toHaveLength(1);
  }, 120_000);

  it("I2 scope, protocol versions, malformed requests", async () => {
    const out: Json = {};
    for (const [n, a] of [["no discover scope", cNoDiscover], ["discover only", cDiscoverOnly]] as Array<[string, Agent]>) {
      out[n] = { compositions: brief(await a.call("GET", "compositions")), reference: brief(await check(a, "0.9.1", ref("hotel-results", 3))), tasks: brief(await a.call("GET", "tasks")), task: brief(await task(a, "reserve-hotel", "0.9.1")) };
    }
    out.missingProtocol = brief(await cA.call("POST", "references/check", { reference: ref("hotel-results", 3) }));
    out.unsupportedProtocol = brief(await check(cA, "0.8", ref("hotel-results", 3)));
    out.taskMissingProtocol = brief(await cA.call("POST", "tasks/reserve-hotel/check", { version: 1 }));
    out.taskUnsupportedProtocol = brief(await task(cA, "reserve-hotel", "2.0"));
    out.unknownTask = brief(await task(cA, "launch-rocket", "0.9.1"));
    out.unknownTaskVersion = brief(await cA.call("POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 2 }));
    out.queryString = brief(await cA.call("GET", "compositions?protocolVersion=1.0"));
    out.extraField = brief(await cA.call("POST", "references/check", { protocolVersion: "0.9.1", reference: ref("hotel-results", 3), audienceId: audB, trace: [1] }));
    out.extraInReference = brief(await check(cA, "0.9.1", { ...ref("hotel-results", 3), audience: "other" }));
    for (const [k, v] of Object.entries(out)) console.info(`I2 ${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
  }, 120_000);

  it("I3 readiness: executable, no contract, one version only, discover-only; the session body; authority ending before the session", async () => {
    const show = (r: any) => { const x = r.json.result; return x ? JSON.stringify({ ready: x.ready, executable: x.executable, code: x.code, steps: x.steps.map((s: Json) => `${s.step}:${s.ok ? `${s.reference.composition}@${s.reference.version}` : s.code}`), confirmation: x.consequential.confirmation, contract: x.consequential.contract, session: x.session ? `${x.session.references.length} references` : null }) : brief(r); };
    for (const protocol of PROTOCOLS) {
      console.info(`I3 A reserve-hotel ${protocol}:`, show(await task(cA, "reserve-hotel", protocol)));
      console.info(`I3 B reserve-hotel ${protocol} (only the unreviewed v6 is published to B):`, show(await task(cB, "reserve-hotel", protocol)));
      console.info(`I3 A convert-estimate ${protocol}:`, show(await task(cA, "convert-estimate", protocol)));
    }
    const only = await task(cDiscoverOnly, "reserve-hotel", "0.9.1");
    console.info("I3 a credential with discover only:", show(only), "| opening the session it names:", brief(await cDiscoverOnly.call("POST", "sessions", only.json.result.session)));
    const ready = (await task(cA, "reserve-hotel", "1.0")).json.result;
    const opened = await cA.call("POST", "sessions", ready.session);
    console.info("I3 the session body as returned:", JSON.stringify(Object.keys(ready.session)), "opens:", brief(opened));
    const est = (await task(cA, "convert-estimate", "0.9.1")).json.result;
    console.info("I3 estimate session opens:", brief(await cA.call("POST", "sessions", est.session)));
    // B's task with B's own body built by hand from its steps: is the session refused, or would it open and stall?
    const b = (await task(cB, "reserve-hotel", "0.9.1")).json.result;
    const byHand = { protocolVersion: "0.9.1", task: { id: "reserve-hotel", version: 1 }, references: b.steps.map((s: Json) => s.reference) };
    console.info("I3 B opening a session by hand for the task that is not executable:", brief(await cB.call("POST", "sessions", byHand)));
    expect(ready.executable).toBe(true); expect(b.executable).toBe(false); expect(b.session).toBeNull();
  }, 120_000);

  it("I4 a newer unreviewed version published to A: highest version, no fallback; then lifecycle changes at the next request", async () => {
    const a6 = approvals["hotel-results@6/0.9.1"];
    const pub = await publish(w, t, p, owner, a6, audA);
    const r = (await task(cA, "reserve-hotel", "0.9.1")).json.result;
    console.info("I4 v3 and v6 both published to A:", JSON.stringify({ ready: r.ready, executable: r.executable, code: r.code, results: r.steps.find((s: Json) => s.step === "results")?.reference?.version, confirmation: r.consequential.confirmation, session: r.session }));
    expect(r.executable).toBe(false);
    await w.call(owner, "DELETE", t.path(p, `publications/${pub.json.result.publicationId}`));
    console.info("I4 v6's publication to A revoked:", JSON.stringify({ executable: (await task(cA, "reserve-hotel", "0.9.1")).json.result.executable }));
    // Withdrawal, then a new approval and publication of the same version.
    const before = (await task(cA, "reserve-hotel", "0.9.1")).json.result;
    const wd = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/3/withdrawals"), { definitionSha256: sha["hotel-results@3"], reasonCode: "safety" });
    const afterWithdrawal = { list: (await list(cA)).filter((k) => k.startsWith("hotel-results")), check: brief(await check(cA, "0.9.1", ref("hotel-results", 3))), task: (await task(cA, "reserve-hotel", "0.9.1")).json.result.code, sessionFromEarlierDiscovery: brief(await cA.call("POST", "sessions", before.session)) };
    console.info("I4 withdrawal:", wd.status, JSON.stringify(afterWithdrawal));
    const restore = await w.call(owner, "POST", t.path(p, "definitions/hotel-results/3/restorations"), { definitionSha256: sha["hotel-results@3"] });
    const stillGone = { afterRestoreOnly: (await list(cA)).filter((k) => k.startsWith("hotel-results")) };
    let republished = "";
    try { const a = await approveStored(w, t, p, owner, "hotel-results", 3, sha["hotel-results@3"], "0.9.1"); const pr = await publish(w, t, p, owner, a, audA); republished = `${pr.status}`; pubs["hotel-results@3/0.9.1/A2"] = pr.json.result?.publicationId; } catch (e) { republished = String((e as Error).message).slice(0, 200); }
    console.info("I4 restoration:", restore.status, JSON.stringify(stillGone), "| new approval and publication:", republished, "| offered again:", JSON.stringify((await list(cA)).filter((k) => k.startsWith("hotel-results"))), "| executable:", (await task(cA, "reserve-hotel", "0.9.1")).json.result.executable);
    // Publication revocation of hotel-search for A only: B keeps it.
    await w.call(owner, "DELETE", t.path(p, `publications/${pubs["hotel-search@2/0.9.1/A"]}`));
    console.info("I4 hotel-search's publication to A revoked: A:", JSON.stringify((await list(cA)).filter((k) => k.startsWith("hotel-search"))), "B:", JSON.stringify((await list(cB)).filter((k) => k.startsWith("hotel-search"))), "| A's check:", brief(await check(cA, "0.9.1", ref("hotel-search", 2))));
    // Credential revocation.
    await w.call(owner, "DELETE", t.path(p, `credentials/${cDiscoverOnly.credentialId}`));
    console.info("I4 revoked credential:", brief(await cDiscoverOnly.call("GET", "compositions")), brief(await cDiscoverOnly.call("GET", "tasks")));
  }, 180_000);
});
