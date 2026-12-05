/**
 * D1.2: the Agents view against the local test authority, as a pure model (docs/repositioning/d1-publication/d12/).
 * One answer is identified by its agent group, its A2UI version and its test key; it is drawn only for that identity.
 * The five levels stay apart: publication records, exact versions offered, versions selected per step, screens in
 * place, and eligibility for the key that asked. The browser suite drives the same states against the real runner
 * (e2e/composer-local-agents.spec.ts).
 */
import { describe, expect, it } from "vitest";
import { freshnessOf, groupViewOf, holdingOf, identityOf, observedElsewhere, type Ask, type Observation, type Publications } from "./model";

const A = "a".repeat(64);
const B = "b".repeat(64);
const C = "c".repeat(64);
const id = (n: number) => String(n).padStart(32, "0");
const TEST = id(10);
const STAGING = id(11);
const NAMES: Record<string, string> = { "hotel-search": "Hotel search", "hotel-results": "Hotel results", "estimate-review": "Estimate review", "project-setup": "Project setup", "conversion-review": "Conversion review" };
const names = (c: string) => NAMES[c];

type Json = Record<string, any>;
const ref = (composition: string, version: number, definitionSha256 = A) => ({ composition, version, definitionSha256 });
const ok = (result: Json) => ({ status: 200, ok: true, result });

/** The reserve-hotel task's answer as the authority's readiness gives it (apps/authority/src/agent/discovery.ts). */
function hotel(o: { search?: number | "none"; results?: number | "none"; confirmation?: "reviewed" | "missing" | "unresolved"; executable?: boolean; code?: string; resultsSha?: string } = {}): Json {
  const search = o.search ?? 2;
  const results = o.results ?? 4;
  const steps = [
    search === "none" ? { step: "search", title: "Hotel search", select: "fixed", composition: "hotel-search", ok: false, code: "none", candidates: [] } : { step: "search", title: "Hotel search", select: "fixed", composition: "hotel-search", ok: true, reference: ref("hotel-search", search, B), candidates: [{ reference: ref("hotel-search", search, B), meets: true, unmet: [] }] },
    results === "none"
      ? { step: "results", title: "Hotel results", select: "fixed", composition: "hotel-results", ok: false, code: "none", candidates: [] }
      : {
          step: "results",
          title: "Hotel results",
          select: "fixed",
          composition: "hotel-results",
          ok: true,
          reference: ref("hotel-results", results, o.resultsSha ?? A),
          candidates: [{ reference: ref("hotel-results", results, o.resultsSha ?? A), meets: true, unmet: [] }],
        },
  ];
  const failed = steps.find((s) => !s.ok) as Json | undefined;
  const ready = !failed;
  const executable = ready && (o.executable ?? true);
  return {
    task: { id: "reserve-hotel", version: 1 },
    protocolVersion: "0.9.1",
    ready,
    executable,
    ...(failed ? { code: failed.code } : o.code ? { code: o.code } : {}),
    steps,
    consequential: { action: "reserve", tool: "reserve_hotel", step: "results", reference: results === "none" ? null : ref("hotel-results", results, o.resultsSha ?? A), confirmation: o.confirmation ?? (results === "none" ? "unresolved" : "reviewed"), runBy: "authority" },
    session: executable ? {} : null,
  };
}

/** Convert an estimate: nothing for it is stored, so every one of its three steps has no usable screen. */
const estimate: Json = {
  task: { id: "convert-estimate", version: 1 },
  protocolVersion: "0.9.1",
  ready: false,
  executable: false,
  code: "none",
  steps: [
    { step: "estimate", title: "Estimate review", select: "fixed", composition: "estimate-review", ok: false, code: "none", candidates: [] },
    { step: "configure", title: "Project setup", select: "capability", ok: false, code: "none", candidates: [] },
    { step: "confirm", title: "Conversion review", select: "fixed", composition: "conversion-review", ok: false, code: "none", candidates: [] },
  ],
  consequential: { action: "convert", tool: "convert_estimate", step: "confirm", reference: null, confirmation: "unresolved", runBy: "authority" },
  session: null,
};

function observation(o: { group?: string; key?: "full" | "find-only"; protocol?: "0.9.1" | "1.0"; listed?: Array<[string, number, string?, string?]>; hotel?: Json; estimate?: Json | null; discovery?: Observation["compositions"] } = {}): Observation & { liveKey: string } {
  const protocol = o.protocol ?? "0.9.1";
  const group = o.group ?? "concierge-test";
  const key = o.key ?? "full";
  return {
    source: "local-test-authority",
    askedAt: "2026-12-05T10:15:00.000Z",
    protocolVersion: protocol,
    group,
    key: { kind: key, label: `${group}-${key}`, scopes: key === "full" ? ["discover", "session", "act"] : ["discover"] },
    compositions: o.discovery ?? ok({ compositions: (o.listed ?? [["hotel-search", 2, B], ["hotel-results", 4, A]]).map(([c, v, sha, p]) => ({ protocolVersion: p ?? protocol, reference: ref(c, v, sha ?? A) })) }),
    tasks: [
      { task: "reserve-hotel", title: "Reserve a hotel", answer: ok(o.hotel ?? hotel()) },
      ...(o.estimate === null ? [] : [{ task: "convert-estimate", title: "Convert an estimate to a project", answer: ok(o.estimate ?? estimate) }]),
    ],
    liveKey: "live-1",
  };
}

const pubs = (records: Array<Partial<Publications["publications"][number]>>): Publications => ({
  generation: 3,
  sequence: 9,
  audiences: [
    { audienceId: TEST, slug: "concierge-test" },
    { audienceId: STAGING, slug: "concierge-staging" },
  ],
  publications: records.map((r, i) => ({ publicationId: id(20 + i), composition: "hotel-results", version: 4, definitionSha256: A, protocolVersion: "0.9.1", approvalId: id(1), approvalGeneration: 3, audienceId: TEST, seq: i, state: "live", revokeReason: null, ...r })),
});
const SEEDED = pubs([{ composition: "hotel-search", version: 2, definitionSha256: B }, {}]);

describe("identity: an answer is for one agent group, one A2UI version and one test key", () => {
  const held = [observation(), observation({ key: "find-only" }), observation({ group: "concierge-staging" }), observation({ protocol: "1.0" })];

  it("the answer drawn is exactly the one asked for that group, key and A2UI version", () => {
    expect(identityOf(held, { group: "concierge-test", key: "full", protocol: "0.9.1" })).toBe(held[0]);
    expect(identityOf(held, { group: "concierge-test", key: "find-only", protocol: "0.9.1" })).toBe(held[1]);
    expect(identityOf(held, { group: "concierge-staging", key: "full", protocol: "0.9.1" })).toBe(held[2]);
    expect(identityOf(held, { group: "concierge-test", key: "full", protocol: "1.0" })).toBe(held[3]);
  });

  it("no other group's, key's or A2UI version's answer stands in for one not asked", () => {
    expect(identityOf(held, { group: "concierge-staging", key: "find-only", protocol: "0.9.1" })).toBe(null);
    expect(identityOf(held, { group: "concierge-staging", key: "full", protocol: "1.0" })).toBe(null);
  });
});

describe("freshness: current, old, loading, refused, unavailable, disconnected", () => {
  const i = { group: "concierge-test", key: "full" as const, protocol: "0.9.1" as const };
  const ask = (result: Ask["result"], code?: string, over: Partial<Ask> = {}): Ask => ({ ...i, at: "2026-12-05T10:16:00.000Z", result, ...(code ? { code } : {}), ...over });
  const base = { identity: i, observation: observation(), ask: ask("answered"), liveKey: "live-1", stale: false, sessionChanged: false };

  it("an answer asked under the publications that stand now is current", () => {
    expect(freshnessOf(base).kind).toBe("current");
  });
  it("asked before the latest change to the publications: old", () => {
    expect(freshnessOf({ ...base, liveKey: "live-2" }).kind).toBe("old");
  });
  it("being asked now, for this identity: loading", () => {
    expect(freshnessOf({ ...base, ask: ask("asking") }).kind).toBe("loading");
  });
  it("asking for another identity does not make this one loading", () => {
    expect(freshnessOf({ ...base, ask: null }).kind).toBe("current");
  });
  it("no answer arrived to the latest ask: disconnected, and the earlier answer is not current", () => {
    expect(freshnessOf({ ...base, ask: ask("lost") })).toMatchObject({ kind: "disconnected" });
  });
  it("the runner stopped answering its reads: disconnected", () => {
    expect(freshnessOf({ ...base, stale: true }).kind).toBe("disconnected");
  });
  it("the latest ask was refused: refused, with its code", () => {
    expect(freshnessOf({ ...base, ask: ask("refused", "runner-invalid") })).toEqual({ kind: "refused", code: "runner-invalid" });
  });
  it("the authority or the runner could not answer now: unavailable, not refused", () => {
    expect(freshnessOf({ ...base, ask: ask("refused", "runner-unavailable") })).toEqual({ kind: "unavailable", code: "runner-unavailable" });
    const o = observation({ discovery: { status: 503, ok: false, refusal: { code: "authority-unavailable" } } });
    expect(freshnessOf({ ...base, observation: o })).toEqual({ kind: "unavailable", code: "authority-unavailable" });
  });
  it("the authority refused this key's discovery: refused, as this key's answer", () => {
    const o = observation({ discovery: { status: 401, ok: false, refusal: { code: "unauthenticated" } } });
    expect(freshnessOf({ ...base, observation: o })).toEqual({ kind: "refused", code: "unauthenticated" });
  });
  it("another demonstration or person: nothing held is drawn as this session's", () => {
    expect(freshnessOf({ ...base, sessionChanged: true }).kind).toBe("session-changed");
  });
  it("never asked in this session", () => {
    expect(freshnessOf({ ...base, observation: null, ask: null }).kind).toBe("not-asked");
  });
});

describe("the group's tasks: screens in place and eligible to run stay apart, for the key that asked", () => {
  it("Reserve a hotel with reviewed versions and the full key: screens in place, eligible to run, each step's exact version", () => {
    const v = groupViewOf(observation(), SEEDED, names);
    const t = v.tasks.find((x) => x.task === "reserve-hotel")!;
    expect(t).toMatchObject({ ready: true, executable: true, blocking: [], eligibility: null });
    expect(t.steps.map((s) => [s.title, s.selected?.composition, s.selected?.version, s.selected?.definitionSha256])).toEqual([
      ["Hotel search", "hotel-search", 2, B],
      ["Hotel results", "hotel-results", 4, A],
    ]);
    expect(t.confirmation).toMatchObject({ state: "reviewed", text: "Confirmation step reviewed by engineering for v4", reference: { composition: "hotel-results", version: 4 } });
  });

  it("the same task with the find-only key: screens in place, not eligible, and the reason is this key's", () => {
    const v = groupViewOf(observation({ key: "find-only", hotel: hotel({ executable: false, code: "forbidden" }) }), SEEDED, names);
    const t = v.tasks.find((x) => x.task === "reserve-hotel")!;
    expect(t).toMatchObject({ ready: true, executable: false, code: "forbidden" });
    expect(t.eligibility).toBe("This key may not start or act on this task.");
    expect(v.credential).toEqual({ kind: "find-only", label: "concierge-test-find-only", scopes: ["discover"] });
  });

  it("v5 selected without a reviewed confirmation contract: not eligible, the confirmation named for v5, and nothing more invented", () => {
    const v = groupViewOf(observation({ hotel: hotel({ results: 5, resultsSha: C, confirmation: "missing", executable: false, code: "no-confirmation-contract" }), key: "find-only" }), SEEDED, names);
    const t = v.tasks.find((x) => x.task === "reserve-hotel")!;
    expect(t.eligibility).toBe("The confirmation step of Hotel results v5 is not on engineering’s reviewed list.");
    // The authority names the first thing that stops a task; the key's scopes are not added as a second reason.
    expect(t.eligibility).not.toMatch(/key may not/);
    expect(t.confirmation).toMatchObject({ state: "missing", text: "Confirmation step not reviewed for v5" });
  });

  it("multiple blocked steps: every step the authority says has no usable screen is listed, each with its own sentence", () => {
    const v = groupViewOf(observation(), SEEDED, names);
    const t = v.tasks.find((x) => x.task === "convert-estimate")!;
    expect(t).toMatchObject({ ready: false, executable: false });
    expect(t.blocking.map((s) => s.sentence)).toEqual([
      "Missing a screen: no version of Estimate review is offered to this group in A2UI 0.9.1.",
      "Missing a screen: nothing offered to this group in A2UI 0.9.1 can fill “Project setup”.",
      "Missing a screen: no version of Conversion review is offered to this group in A2UI 0.9.1.",
    ]);
    expect(t.eligibility).toBe(null);
  });

  it("a required composition missing in one group: that step is blocked, the other keeps its exact version", () => {
    const v = groupViewOf(observation({ group: "concierge-staging", listed: [["hotel-results", 4, A]], hotel: hotel({ search: "none" }) }), pubs([{ audienceId: STAGING }]), names);
    const t = v.tasks.find((x) => x.task === "reserve-hotel")!;
    expect(t.blocking.map((s) => s.title)).toEqual(["Hotel search"]);
    expect(t.steps.find((s) => s.step === "results")!.selected?.version).toBe(4);
  });

  it("an unknown step code is never given a reason Composer made up", () => {
    const h = hotel();
    h.ready = false;
    h.executable = false;
    h.code = "something-new";
    h.steps[0] = { step: "search", title: "Hotel search", select: "fixed", composition: "hotel-search", ok: false, code: "something-new", candidates: [] };
    const t = groupViewOf(observation({ hotel: h }), SEEDED, names).tasks[0]!;
    expect(t.blocking[0]!.sentence).toBe("The authority refused, with a reason Composer doesn’t recognize.");
  });

  it("a task the authority would not answer for this key is listed as this key's refusal, with no levels", () => {
    const o = observation();
    o.tasks[1] = { task: "convert-estimate", title: "Convert an estimate to a project", answer: { status: 403, ok: false, refusal: { code: "forbidden" } } };
    const t = groupViewOf(o, SEEDED, names).tasks[1]!;
    expect(t).toMatchObject({ refused: "forbidden", ready: false, executable: false, steps: [] });
  });
});

describe("records and offers: a live record is not an offer, and an offer is per A2UI version", () => {
  it("published for 0.9.1, asked in 1.0: the record stands and nothing is offered", () => {
    const v = groupViewOf(observation({ protocol: "1.0", listed: [["hotel-search", 2, B, "0.9.1"], ["hotel-results", 4, A, "0.9.1"]], hotel: hotel({ search: "none", results: "none" }) }), SEEDED, names);
    expect(v.offered).toEqual([]);
    expect(v.records.filter((r) => r.state === "live").map((r) => [r.composition, r.version, r.protocol])).toEqual([
      ["hotel-results", 4, "0.9.1"],
      ["hotel-search", 2, "0.9.1"],
    ]);
  });

  it("offered versions are listed per composition, exactly, for the A2UI version asked; v4 stays listed beside v5", () => {
    const v = groupViewOf(observation({ listed: [["hotel-search", 2, B], ["hotel-results", 4, A], ["hotel-results", 5, C]] }), SEEDED, names);
    expect(v.offered).toEqual([
      { composition: "hotel-results", name: "Hotel results", versions: [ref("hotel-results", 4, A), ref("hotel-results", 5, C)] },
      { composition: "hotel-search", name: "Hotel search", versions: [ref("hotel-search", 2, B)] },
    ]);
  });

  it("only this group's records; ended ones say why, never who or when", () => {
    const v = groupViewOf(observation(), pubs([{}, { audienceId: STAGING }, { version: 5, definitionSha256: C, state: "revoked", revokeReason: "revoked" }]), names);
    expect(v.records.map((r) => [r.version, r.state, r.text])).toEqual([
      [4, "live", "live"],
      [5, "ended", "ended by a person"],
    ]);
  });

  it("discovery refused for the key: offers are unknown, not empty", () => {
    const v = groupViewOf(observation({ discovery: { status: 403, ok: false, refusal: { code: "forbidden" } } }), SEEDED, names);
    expect(v.offered).toBe(null);
    expect(v.offeredRefused).toBe("forbidden");
  });
});

describe("navigation: only to the exact immutable version, never another", () => {
  it("the device holds exactly that content: open it", () => {
    expect(holdingOf(ref("hotel-results", 4, A), { status: "approved", sha: A })).toBe("exact");
  });
  it("the device's version of that number has other content: say so, open nothing", () => {
    expect(holdingOf(ref("hotel-results", 5, C), { status: "approved", sha: B })).toBe("other-content");
    expect(holdingOf(ref("hotel-results", 5, C), { status: "draft" })).toBe("other-content");
  });
  it("the device does not hold that number: say so, never the latest instead", () => {
    expect(holdingOf(ref("hotel-results", 6, C), null)).toBe("absent");
  });
});

describe("publish what you tested: what another group's agents were told about exactly this version, and nothing more", () => {
  const v4 = { id: "hotel-results", version: 4, sha: A };
  const staging = { ...observation({ group: "concierge-staging" }), liveKey: "live-1" };

  it("observed in staging: the group, the key, the time and each task that selected exactly this version", () => {
    expect(observedElsewhere([staging], v4, "concierge-test", "0.9.1", "live-1")).toEqual([
      { group: "concierge-staging", label: "concierge-staging-full", askedAt: "2026-12-05T10:15:00.000Z", current: true, tasks: [{ title: "Reserve a hotel", ready: true, executable: true }] },
    ]);
  });
  it("asked before the latest change to the publications: said as not current", () => {
    expect(observedElsewhere([staging], v4, "concierge-test", "0.9.1", "live-2")[0]!.current).toBe(false);
  });
  it("the intended group's own answer, another A2UI version, or another version selected: not said here", () => {
    const own = observation();
    const other = observation({ group: "concierge-staging", protocol: "1.0" });
    const v5 = observation({ group: "concierge-staging", hotel: hotel({ results: 5, resultsSha: C }) });
    expect(observedElsewhere([own, other, v5], v4, "concierge-test", "0.9.1", "live-1")).toEqual([]);
  });
  it("the same number with other content is not this version", () => {
    expect(observedElsewhere([staging], { ...v4, sha: B }, "concierge-test", "0.9.1", "live-1")).toEqual([]);
  });
});
