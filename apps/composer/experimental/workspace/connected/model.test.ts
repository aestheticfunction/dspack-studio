/**
 * The connected model (D1.1b): place (PD14), the status sentence and its one primary action, and the five levels of
 * what agents get (PD19). Pure; the browser suite drives the same states against the runner.
 */
import { describe, expect, it } from "vitest";
import { approvalRequest, levelsOf, placeOf, statusOf, type AuthorityState, type Observation, type Place, type PrimaryKind, type Publications, type StatusInput, type StoredDefinition } from "./model";

const A = "a".repeat(64);
const B = "b".repeat(64);
const id = (n: number) => String(n).padStart(32, "0");
const stored = (version: number, sha = A): StoredDefinition => ({ composition: "hotel-results", version, definitionSha256: sha, definition: {} });
const final = (version: number) => ({ id: "hotel-results", version, status: "approved" });
const draft = (version: number) => ({ id: "hotel-results", version, status: "draft" });

const authority = (version: number, p091: string, p10 = "none", sha = A): AuthorityState => ({
  generation: 3,
  sequence: 9,
  definitions: [{ composition: "hotel-results", version, definitionSha256: sha, protocols: { "0.9.1": { state: p091 as never, approvalId: id(1), generation: 3 }, "1.0": { state: p10 as never } } }],
  withdrawals: [],
});
const pubs = (records: Array<Partial<Publications["publications"][number]>> = []): Publications => ({
  generation: 3,
  sequence: 9,
  audiences: [
    { audienceId: id(10), slug: "concierge-test" },
    { audienceId: id(11), slug: "concierge-staging" },
  ],
  publications: records.map((r, i) => ({ publicationId: id(20 + i), composition: "hotel-results", version: 4, definitionSha256: A, protocolVersion: "0.9.1", approvalId: id(1), approvalGeneration: 3, audienceId: id(10), seq: i, state: "live", revokeReason: null, ...r })),
});

const input = (o: Partial<StatusInput> & { place: Place }): StatusInput => ({
  def: final(4),
  protocol: "0.9.1",
  draftClause: null,
  draftReady: false,
  asksPrivate: false,
  roles: ["viewer", "author", "approver", "publisher"],
  authority: authority(4, "approved"),
  publications: pubs(),
  stale: null,
  sessionChanged: false,
  pending: null,
  validation: null,
  observed: null,
  newer: null,
  next: 5,
  names: (c) => ({ "hotel-results": "Hotel results", "hotel-search": "Hotel search" })[c],
  ...o,
});
const storedHere: Place = { kind: "stored", sha: A, here: true };

/** An observation: discovery lists `listed`; the hotel-booking task's results step selected `selected`. */
const observation = (o: { listed?: number[]; selected?: number | null; ready?: boolean; executable?: boolean; code?: string; stepCode?: string; confirmation?: string; key?: "full" | "find-only"; taskRefused?: string; protocol?: "0.9.1" | "1.0" }): Observation => ({
  source: "local-test-authority",
  askedAt: "2026-12-05T10:15:00.000Z",
  protocolVersion: o.protocol ?? "0.9.1",
  group: "concierge-test",
  key: { kind: o.key ?? "full", label: `concierge-test-${o.key ?? "full"}`, scopes: o.key === "find-only" ? ["discover"] : ["discover", "session", "act"] },
  // The authority lists each exact version with the A2UI version it is offered in (agent/discovery.ts, `entry`).
  compositions: { status: 200, ok: true, result: { compositions: (o.listed ?? [4]).map((v) => ({ protocolVersion: o.protocol ?? "0.9.1", reference: { composition: "hotel-results", version: v, definitionSha256: v === 4 ? A : B } })) } },
  tasks: [
    {
      task: "hotel-booking",
      title: "Hotel booking",
      answer: o.taskRefused
        ? { status: 403, ok: false, refusal: { code: o.taskRefused } }
        : {
            status: 200,
            ok: true,
            result: {
              ready: o.ready ?? true,
              executable: o.executable ?? false,
              ...(o.code ? { code: o.code } : {}),
              steps: [
                { step: "search", title: "Search", ok: true, reference: { composition: "hotel-search", version: 2, definitionSha256: B } },
                o.stepCode
                  ? { step: "results", title: "Choose a hotel", ok: false, code: o.stepCode, select: "fixed", composition: "hotel-results", candidates: [] }
                  : { step: "results", title: "Choose a hotel", ok: true, reference: { composition: "hotel-results", version: o.selected ?? 4, definitionSha256: (o.selected ?? 4) === 4 ? A : B } },
              ],
              consequential: { confirmation: o.confirmation ?? "missing", reference: o.stepCode ? null : { composition: "hotel-results", version: o.selected ?? 4 } },
            },
          },
    },
  ],
});
const observed = (o: Observation, publications = pubs([{}])) => ({ o, levels: levelsOf(o, final(4), A, publications, (c) => (c === "hotel-results" ? "Hotel results" : undefined)), current: true });

describe("place (PD14): a version is its id, its number and its final content", () => {
  it("a draft is a draft wherever it came from, and its hash is never compared", () => {
    expect(placeOf(draft(5), undefined, "device", [stored(4)])).toEqual({ kind: "draft", stored: false, from: "device" });
    expect(placeOf(draft(2), undefined, "packaged", null)).toEqual({ kind: "draft", stored: false, from: "sample" });
    expect(placeOf(draft(4), "c".repeat(64), "device", [stored(4)])).toEqual({ kind: "draft", stored: true, from: "device" });
  });

  it("a final version is not sent, stored with exactly this content, or in conflict; unknown before the first answer", () => {
    expect(placeOf(final(5), B, "device", [stored(4)])).toEqual({ kind: "not-sent", from: "device" });
    expect(placeOf(final(1), B, "packaged", [stored(4)])).toEqual({ kind: "not-sent", from: "sample" });
    expect(placeOf(final(4), A, "device", [stored(4)])).toEqual({ kind: "stored", sha: A, here: true });
    expect(placeOf(final(4), B, "device", [stored(4)])).toEqual({ kind: "conflict", theirs: A, mine: B });
    expect(placeOf(final(4), A, "device", null)).toEqual({ kind: "unknown" });
  });
});

describe("the status sentence and its one primary action", () => {
  it("AC10: a version final on this device reads not sent, with Send for approval", () => {
    const s = statusOf(input({ def: final(5), place: { kind: "not-sent", from: "device" } }));
    expect(s).toEqual({ kind: "not-sent", sentence: "Final on this device · not sent", primary: { kind: "send", label: "Send for approval…" } });
  });

  it("a version that asks for a private value is never offered Send", () => {
    expect(statusOf(input({ def: final(5), place: { kind: "not-sent", from: "device" }, asksPrivate: true })).primary).toBe(null);
    expect(statusOf(input({ def: draft(5), place: { kind: "draft", stored: false, from: "device" }, asksPrivate: true, draftReady: true })).primary?.kind).toBe("device");
  });

  it("AC4 and AC26: approved for 0.9.1 and viewed in 1.0 reads approved for 0.9.1, not for 1.0, and Approve names 1.0", () => {
    const s = statusOf(input({ place: storedHere, protocol: "1.0" }));
    expect(s.sentence).toBe("Approved for A2UI 0.9.1 · not for A2UI 1.0");
    expect(s.primary).toEqual({ kind: "approve", label: "Approve for A2UI 1.0…" });
    expect(statusOf(input({ place: storedHere, protocol: "0.9.1" })).sentence).toBe("Approved for A2UI 0.9.1 · not published");
  });

  it("AC5: a person who may not approve is offered Copy approval request, never Approve", () => {
    const s = statusOf(input({ place: storedHere, protocol: "1.0", roles: ["viewer", "author"] }));
    expect(s.primary).toEqual({ kind: "copy-approval-request", label: "Copy approval request" });
    expect(statusOf(input({ place: storedHere, roles: ["viewer", "author"] })).primary).toBe(null);
  });

  it("AC19 and AC20: a different version under the same number is a conflict, offered the next number", () => {
    const s = statusOf(input({ place: { kind: "conflict", theirs: A, mine: B }, next: 6, def: final(5) }));
    expect(s).toEqual({ kind: "conflict", sentence: "Final on this device · a different v5 is on the authority", primary: { kind: "send-next", label: "Send as v6…" } });
    const d = statusOf(input({ def: draft(5), place: { kind: "draft", stored: true, from: "device" }, draftReady: true, next: 6 }));
    expect(d.primary).toEqual({ kind: "send-next", label: "Send as v6…" });
  });

  it("AC21: a write whose answer was lost reads outcome not known, with Check now, whatever else is held", () => {
    for (const action of ["send", "validate", "approve", "publish", "stop-publishing", "withdraw", "restore"] as const) {
      const s = statusOf(input({ place: storedHere, pending: { kind: "uncertain", action, at: "2026-12-05T10:00:00Z", target: { id: "hotel-results", version: 4, sha: A }, protocol: "0.9.1", ...(action === "publish" || action === "stop-publishing" ? { audience: { id: "aud", slug: "concierge-test" } } : {}), session: { instance: "i", personGeneration: 0 } } }));
      expect(s.sentence).toMatch(/ · outcome not known$/);
      expect(s.sentence).not.toMatch(/sent sent|Sending sent|happen|safe/i);
      expect(s.primary).toEqual({ kind: "check-now", label: "Check now" });
    }
  });

  it("a send whose second call did not run reads that the authority's checks did not run", () => {
    expect(statusOf(input({ place: storedHere, authority: authority(4, "none"), pending: { kind: "partial", protocol: "0.9.1", at: "x" } }))).toMatchObject({ kind: "partial", primary: { kind: "run-authority-checks" } });
  });

  it("AC11: unreachable, it keeps the last answer, dated and marked old", () => {
    const at = new Date(2026, 11, 5, 9, 41).toISOString();
    const s = statusOf(input({ place: storedHere, stale: { since: at } }));
    expect(s).toEqual({ kind: "stale", sentence: "Can’t reach the authority · showing what it said at 09:41", primary: { kind: "try-again", label: "Try again" } });
    expect(statusOf(input({ place: storedHere, stale: { since: null } })).sentence).toBe("Can’t reach the authority · nothing to show yet");
  });

  it("a page left open across a reset or person switch is told to reload, and nothing else", () => {
    expect(statusOf(input({ place: storedHere, sessionChanged: true }))).toEqual({ kind: "session-changed", sentence: "The demonstration changed · reload to continue", primary: { kind: "reload", label: "Reload" } });
  });

  it("AC7: withdrawn reads no agent gets it, with Restore", () => {
    expect(statusOf(input({ place: storedHere, authority: authority(4, "withdrawn", "withdrawn") }))).toEqual({ kind: "withdrawn", sentence: "Approval withdrawn · no agent gets it", primary: { kind: "restore", label: "Restore approval…" } });
  });

  it("published, before anyone asks: says so, and offers to ask (never 'agents get it')", () => {
    const s = statusOf(input({ place: storedHere, publications: pubs([{}]) }));
    expect(s).toEqual({ kind: "published", sentence: "Published to concierge-test", primary: { kind: "ask", label: "See what agents get" } });
  });

  it("AC8: published and selected, but stopped by the confirmation step: not eligible, with Stop publishing", () => {
    const s = statusOf(input({ place: storedHere, publications: pubs([{}]), observed: observed(observation({ code: "no-confirmation-contract" })) }));
    expect(s).toMatchObject({ kind: "not-eligible", sentence: "Published to concierge-test · agents there are told they can’t run Hotel booking", primary: { kind: "stop-publishing", label: "Stop publishing v4 to concierge-test…" } });
    expect(s.primary?.record?.audienceId).toBe(pubs([{}]).publications[0]!.audienceId);
  });

  it("superseded: agents get a newer version instead; Open it when the Library has it", () => {
    const o = observed(observation({ listed: [4, 5], selected: 5 }));
    expect(statusOf(input({ place: storedHere, publications: pubs([{}]), observed: o, newer: 5 }))).toEqual({ kind: "superseded", sentence: "Published · agents get v5 instead", primary: { kind: "open-newer", label: "Open v5" } });
    expect(statusOf(input({ place: storedHere, publications: pubs([{}]), observed: o, newer: null })).primary).toBe(null);
  });

  it("an observation from before a publication change is not used for the sentence", () => {
    const o = { ...observed(observation({ executable: true, confirmation: "reviewed" })), current: false };
    expect(statusOf(input({ place: storedHere, publications: pubs([{}]), observed: o })).kind).toBe("published");
  });

  it("AC26: a live publication in the other A2UI version does not make this one published", () => {
    const s = statusOf(input({ place: storedHere, authority: authority(4, "approved", "approved"), publications: pubs([{ protocolVersion: "1.0" }]) }));
    expect(s).toEqual({ kind: "approved", sentence: "Approved for A2UI 0.9.1 · not published", primary: { kind: "publish", label: "Publish…" } });
    expect(statusOf(input({ place: storedHere, protocol: "1.0", authority: authority(4, "approved", "approved"), publications: pubs([{ protocolVersion: "1.0" }]) })).kind).toBe("published");
  });

  it("live only when agents are offered it and the task can run", () => {
    const s = statusOf(input({ place: storedHere, publications: pubs([{}]), observed: observed(observation({ executable: true, confirmation: "reviewed" })) }));
    expect(s).toEqual({ kind: "live", sentence: "Published to concierge-test · agents get this version", primary: null });
  });

  it("AC9 and AC25: no primary action reviews or certifies anything", () => {
    const kinds: PrimaryKind[] = [];
    const cases: StatusInput[] = [
      input({ def: final(5), place: { kind: "not-sent", from: "device" } }),
      input({ place: storedHere, protocol: "1.0" }),
      input({ place: storedHere, protocol: "1.0", roles: ["author"] }),
      input({ place: storedHere }),
      input({ place: storedHere, publications: pubs([{}]) }),
      input({ place: storedHere, publications: pubs([{}]), observed: observed(observation({ code: "no-confirmation-contract" })) }),
      input({ place: storedHere, authority: authority(4, "withdrawn") }),
      input({ place: storedHere, authority: authority(4, "needs-recheck") }),
      input({ place: { kind: "conflict", theirs: A, mine: B } }),
    ];
    for (const c of cases) {
      const s = statusOf(c);
      if (s.primary) kinds.push(s.primary.kind);
      expect(`${s.sentence} ${s.primary?.label ?? ""}`).not.toMatch(/review|certif|safe to/i);
    }
    expect(kinds.length).toBeGreaterThan(6);
  });
});

describe("what agents get: the five levels (PD19)", () => {
  it("published, offered, selected, ready, and not executable for want of a reviewed confirmation step", () => {
    const l = levelsOf(observation({ code: "no-confirmation-contract" }), final(4), A, pubs([{}]), (c) => (c === "hotel-results" ? "Hotel results" : undefined));
    expect(l.published).toHaveLength(1);
    expect(l.offered).toBe(true);
    expect(l.tasks).toHaveLength(1);
    expect(l.tasks[0]).toMatchObject({ selectedThis: true, ready: true, executable: false, code: "no-confirmation-contract" });
    expect(l.tasks[0]!.why).toBe("The confirmation step of Hotel results v4 is not on engineering’s reviewed list.");
    expect(l.tasks[0]!.confirmation).toEqual({ state: "missing", text: "Confirmation step not reviewed for v4" });
  });

  it("AC23: a missing screen is never ready, and says it is missing", () => {
    const l = levelsOf(observation({ stepCode: "none", ready: false, protocol: "1.0", confirmation: "unresolved" }), final(4), A, pubs([{}]), (c) => (c === "hotel-results" ? "Hotel results" : undefined));
    expect(l.published).toHaveLength(0);
    expect(l.tasks[0]).toMatchObject({ ready: false, executable: false, selectedThis: false });
    expect(l.tasks[0]!.why).toBe("Missing a screen: no version of Hotel results is offered to this group in A2UI 1.0.");
    expect(l.tasks[0]!.confirmation?.text).toBe("Missing a screen: no version is selected for the step that commits.");
  });

  it("AC22: a find-only key's refusal is held as that key's answer, never as a task of this version (D1.2)", () => {
    // A refused check carries no steps, so whether the task involves this composition is not known: it is counted for
    // the key, and not listed among this version's tasks, where an unrelated task must not appear.
    const l = levelsOf(observation({ key: "find-only", taskRefused: "forbidden" }), final(4), A, pubs([{}]), () => undefined);
    expect(l.offered).toBe(true);
    expect(l.tasks).toEqual([]);
    expect(l.unanswered).toEqual([{ task: "hotel-booking", title: "Hotel booking", code: "forbidden" }]);
  });

  it("offered means this exact content: the same number with other content is not this version", () => {
    const o = observation({});
    o.compositions = { status: 200, ok: true, result: { compositions: [{ protocolVersion: "0.9.1", reference: { composition: "hotel-results", version: 4, definitionSha256: B } }] } };
    expect(levelsOf(o, final(4), A, pubs([{}]), () => undefined).offered).toBe(false);
    expect(levelsOf(observation({}), final(4), A, pubs([{}]), () => undefined).offered).toBe(true);
  });

  it("a confirmation state the page does not know is not drawn as any status (R29)", () => {
    const l = levelsOf(observation({ confirmation: "approved-by-designer" }), final(4), A, pubs([{}]), () => undefined);
    expect(l.tasks[0]!.confirmation).toBe(null);
  });

  it("discovery refused for the key: offered is unknown, not false", () => {
    const o = observation({});
    o.compositions = { status: 403, ok: false, refusal: { code: "forbidden" } };
    const l = levelsOf(o, final(4), A, pubs([{}]), () => undefined);
    expect(l.offered).toBe(null);
    expect(l.discoveryRefused).toBe("forbidden");
  });

  it("a version not offered, or offered only as an older exact version, reads so", () => {
    const l = levelsOf(observation({ listed: [4, 5], selected: 5 }), final(4), A, pubs([{}]), () => undefined);
    expect(l.offeredVersions).toEqual([4, 5]);
    expect(l.tasks[0]).toMatchObject({ selectedThis: false, selected: { version: 5 } });
  });
});

describe("B4: offered is per A2UI version, and needs the exact stored content", () => {
  const names = (c: string) => (c === "hotel-results" ? "Hotel results" : undefined);
  /** Discovery as the authority answers it for v4 approved and published for 0.9.1 only, asked in `asked`. */
  const asked = (asked: "0.9.1" | "1.0", group = "concierge-test") => {
    const o = observation({ protocol: asked });
    o.group = group;
    o.compositions = { status: 200, ok: true, result: { compositions: [{ protocolVersion: "0.9.1", reference: { composition: "hotel-results", version: 4, definitionSha256: A } }] } };
    return o;
  };

  it("asked in 0.9.1: v4 is offered, exactly this version", () => {
    const l = levelsOf(asked("0.9.1"), final(4), A, pubs([{}]), names);
    expect(l.offered).toBe(true);
    expect(l.offeredVersions).toEqual([4]);
  });

  it("asked in 1.0: v4 is not offered, and an entry for 0.9.1 is not listed as one for 1.0", () => {
    const l = levelsOf(asked("1.0"), final(4), A, pubs([{}]), names);
    expect(l.offered).toBe(false);
    expect(l.offeredVersions).toEqual([]);
  });

  it("the same holds for concierge-staging: its own answer, in its own A2UI version", () => {
    const staging = pubs([{ audienceId: id(11) }]);
    expect(levelsOf(asked("0.9.1", "concierge-staging"), final(4), A, staging, names)).toMatchObject({ offered: true, offeredVersions: [4] });
    expect(levelsOf(asked("1.0", "concierge-staging"), final(4), A, staging, names)).toMatchObject({ offered: false, offeredVersions: [] });
  });

  it("without the stored content hash, nothing is called this exact version", () => {
    const l = levelsOf(observation({}), final(4), null, pubs([{}]), names);
    expect(l.offered).toBe(false);
    expect(l.tasks[0]!.selectedThis).toBe(false);
  });
});

describe("B1: the status sentence and its Stop publishing action name the same group", () => {
  const two = pubs([{}, { audienceId: id(11) }]);
  const notEligible = (group: string) => {
    const o = observation({ code: "no-confirmation-contract" });
    o.group = group;
    return { o, levels: levelsOf(o, final(4), A, two, (c) => (c === "hotel-results" ? "Hotel results" : undefined)), current: true };
  };

  it("one group: the sentence and the action name it", () => {
    const s = statusOf(input({ place: storedHere, publications: pubs([{}]), observed: observed(observation({ code: "no-confirmation-contract" })) }));
    expect(s.sentence).toBe("Published to concierge-test · agents there are told they can’t run Hotel booking");
    expect(s.primary).toMatchObject({ kind: "stop-publishing", label: "Stop publishing v4 to concierge-test…", record: { publicationId: id(20) } });
  });

  it("two groups, concierge-staging asked: the sentence and the action are about concierge-staging, never the first record", () => {
    const s = statusOf(input({ place: storedHere, publications: two, observed: notEligible("concierge-staging") }));
    expect(s.sentence).toBe("Published to concierge-test and concierge-staging · in concierge-staging, agents are told they can’t run Hotel booking");
    expect(s.primary).toMatchObject({ kind: "stop-publishing", label: "Stop publishing v4 to concierge-staging…", record: { publicationId: id(21), audienceId: id(11) } });
  });

  it("two groups, nobody asked: See what agents get names the group it asks", () => {
    expect(statusOf(input({ place: storedHere, publications: two })).primary).toEqual({ kind: "ask", label: "See what agents get in concierge-test" });
  });

  it("two groups: what agents get is said for the group that was asked", () => {
    const o = observation({ executable: true, confirmation: "reviewed" });
    o.group = "concierge-staging";
    const s = statusOf(input({ place: storedHere, publications: two, observed: { o, levels: levelsOf(o, final(4), A, two, () => undefined), current: true } }));
    expect(s.sentence).toBe("Published to concierge-test and concierge-staging · in concierge-staging, agents get this version");
  });

  it("an unresolved write names what it was, with its own A2UI version and group", () => {
    const at = "2026-12-05T10:00:00Z";
    const target = { id: "hotel-results", version: 4, sha: A };
    const session = { instance: "demo-1", personGeneration: 1 };
    const cases: Array<[Parameters<typeof statusOf>[0]["pending"], string]> = [
      [{ kind: "uncertain", action: "send", at, target, session, protocol: "0.9.1" }, "Sent for approval · outcome not known"],
      [{ kind: "uncertain", action: "approve", at, target, session, protocol: "1.0" }, "Approval for A2UI 1.0 sent · outcome not known"],
      [{ kind: "uncertain", action: "withdraw", at, target, session }, "Withdrawal sent · outcome not known"],
      [{ kind: "uncertain", action: "restore", at, target, session, protocol: "0.9.1" }, "Restoration for A2UI 0.9.1 sent · outcome not known"],
      [{ kind: "uncertain", action: "publish", at, target, session, protocol: "0.9.1", audience: { id: id(11), slug: "concierge-staging" } }, "Publication to concierge-staging for A2UI 0.9.1 sent · outcome not known"],
      [{ kind: "uncertain", action: "stop-publishing", at, target, session, protocol: "0.9.1", audience: { id: id(11), slug: "concierge-staging" }, publicationId: id(21) }, "Stop publishing to concierge-staging for A2UI 0.9.1 sent · outcome not known"],
    ];
    for (const [pending, sentence] of cases) expect(statusOf(input({ place: storedHere, protocol: "1.0", pending })).sentence).toBe(sentence);
  });
});

describe("the approval request (AC5)", () => {
  it("names exactly what is asked: the composition, number, content hash and A2UI version, and that it is synthetic", () => {
    const t = approvalRequest({ name: "Hotel results", id: "hotel-results", version: 5, sha: A, protocol: "0.9.1", from: "Ben" });
    expect(t).toBe(["Please approve Hotel results v5 for A2UI 0.9.1, on the local test authority (synthetic).", "Composition: hotel-results", "Version: 5", `Exact content (SHA-256): ${A}`, "Asked by: Ben (test person)"].join("\n"));
  });
});

describe("D1.2: the version in view lists every blocking step, and only its own tasks", () => {
  const names = (c: string) => ({ "hotel-results": "Hotel results", "hotel-search": "Hotel search" })[c];

  it("every step with no usable screen is listed, each with its own sentence, not only the first", () => {
    const o = observation({ stepCode: "none", ready: false, protocol: "1.0", confirmation: "unresolved" });
    const r = o.tasks[0]!.answer.result as Record<string, any>;
    r.steps[0] = { step: "search", title: "Search", ok: false, code: "none", select: "fixed", composition: "hotel-search", candidates: [] };
    const t = levelsOf(o, final(4), A, pubs([{}]), names).tasks[0]!;
    expect(t.blocking.map((b) => b.sentence)).toEqual([
      "Missing a screen: no version of Hotel search is offered to this group in A2UI 1.0.",
      "Missing a screen: no version of Hotel results is offered to this group in A2UI 1.0.",
    ]);
    expect(t.why).toBe("Missing a screen: no version of Hotel search is offered to this group in A2UI 1.0.");
  });

  it("a ready task has no blocking step", () => {
    expect(levelsOf(observation({ executable: true, confirmation: "reviewed" }), final(4), A, pubs([{}]), names).tasks[0]!.blocking).toEqual([]);
  });

  it("a task none of whose steps involves this composition is not in this version's inspection", () => {
    const o = observation({});
    o.tasks.push({ task: "convert-estimate", title: "Convert an estimate to a project", answer: { status: 200, ok: true, result: { ready: false, executable: false, code: "none", steps: [{ step: "estimate", title: "Estimate review", ok: false, code: "none", select: "fixed", composition: "estimate-review", candidates: [] }], consequential: { confirmation: "unresolved", reference: null } } } });
    const l = levelsOf(o, final(4), A, pubs([{}]), names);
    expect(l.tasks.map((t) => t.task)).toEqual(["hotel-booking"]);
    expect(l.unanswered).toEqual([]);
  });

  it("a task check the authority refused is not listed as a task of this version", () => {
    const o = observation({});
    o.tasks.push({ task: "convert-estimate", title: "Convert an estimate to a project", answer: { status: 503, ok: false, refusal: { code: "authority-unavailable" } } });
    const l = levelsOf(o, final(4), A, pubs([{}]), names);
    expect(l.tasks.map((t) => t.task)).toEqual(["hotel-booking"]);
    expect(l.unanswered).toEqual([{ task: "convert-estimate", title: "Convert an estimate to a project", code: "authority-unavailable" }]);
  });
});
