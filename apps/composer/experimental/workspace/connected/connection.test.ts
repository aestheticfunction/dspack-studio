/**
 * The connection's reconciliation of a write whose answer was lost (D1.1b remediation, B1 and B2), against a small
 * in-memory authority that answers the runner's routes the way the runner relays them. The browser suite drives the
 * same cases against the real runner and authority (e2e/composer-local.spec.ts).
 *
 * B1: a lost Publish is settled by the intended group's records, a lost Stop publishing by the targeted publication;
 *     one unresolved write per version, and nothing else is sent for that version until it is settled.
 * B2: every settlement says what is true now, never which request caused it or that a retry is safe; nothing is
 *     settled against another demonstration or another person; the marker survives an A2UI switch and a reload.
 */
import { describe, expect, it } from "vitest";
import type { Answer, RunnerClient, SessionKey } from "./client";
import { Connection, type Target } from "./connection";
import type { Protocol, PublicationRecord } from "./model";

type Json = Record<string, any>;
const A = "a".repeat(64);
const id = (n: number) => String(n).padStart(32, "0");
const TEST = id(10);
const STAGING = id(11);
const T: Target = { id: "hotel-results", version: 4, name: "Hotel results", sha: A };
const KEY = `${T.id}@${T.version}`;
type WriteName = Parameters<RunnerClient["write"]>[0];

/** The authority, as the runner relays it: one composition version, two agent groups, the four reads and the writes. */
class World {
  instance = "demo-1";
  personGeneration = 1;
  approvals: Record<Protocol, string> = { "0.9.1": "approved", "1.0": "none" };
  withdrawn = false;
  stored = true;
  pubs: PublicationRecord[] = [this.record(20, TEST)];
  next = 30;
  /** The next write of this kind loses its answer: before it reaches the authority, or after it is applied. */
  lose: { name: WriteName; when: "before" | "after" } | null = null;
  /** Every write the authority received (lost-before writes never arrive). */
  received: Array<{ name: WriteName; params: Json; body?: Json }> = [];
  /** The runner refuses the next write of this kind with this code (D1.2). */
  refuse: { name: WriteName; code: string } | null = null;
  /** The next write of this kind waits for this before it is answered: an ask in flight (D1.2). */
  hold: { name: WriteName; until: Promise<void> } | null = null;

  record(n: number, audienceId: string, protocolVersion: Protocol = "0.9.1"): PublicationRecord {
    return { publicationId: id(n), composition: T.id, version: T.version, definitionSha256: A, protocolVersion, approvalId: id(1), approvalGeneration: 3, audienceId, seq: n, state: "live", revokeReason: null };
  }
  /** A fresh seed: a new demonstration, its own records. */
  reseed() {
    this.instance = `demo-${Number(this.instance.split("-")[1]) + 1}`;
    this.personGeneration += 1;
    this.approvals = { "0.9.1": "approved", "1.0": "none" };
    this.withdrawn = false;
    this.pubs = [this.record(20, TEST)];
  }
  reads: Record<string, () => Json> = {
    session: () => ({ instance: this.instance, personGeneration: this.personGeneration, person: { id: "ana", name: "Ana" }, roles: ["viewer", "author", "approver", "publisher"], seededAt: "2026-12-05T10:00:00.000Z", groups: [{ slug: "concierge-test", keys: [] }, { slug: "concierge-staging", keys: [] }] }),
    definitions: () => ({ definitions: this.stored ? [{ composition: T.id, version: T.version, definitionSha256: A, definition: {} }] : [] }),
    authority: () => ({
      generation: 3,
      sequence: 9,
      definitions: this.stored
        ? [{ composition: T.id, version: T.version, definitionSha256: A, protocols: { "0.9.1": { state: this.withdrawn ? "withdrawn" : this.approvals["0.9.1"], approvalId: id(1), generation: 3 }, "1.0": { state: this.withdrawn ? "withdrawn" : this.approvals["1.0"], approvalId: id(2), generation: 3 } } }]
        : [],
      withdrawals: this.withdrawn ? [{ withdrawalId: id(5), composition: T.id, version: T.version, definitionSha256: A, generation: 3, reasonCode: "incorrect", restoredGeneration: null }] : [],
    }),
    publications: () => ({ generation: 3, sequence: 9, audiences: [{ audienceId: TEST, slug: "concierge-test" }, { audienceId: STAGING, slug: "concierge-staging" }], publications: this.pubs.map((r) => ({ ...r })) }),
  };
  apply(name: WriteName, params: Json, body: Json = {}): Json {
    switch (name) {
      case "send":
        this.stored = true;
        return { definitionSha256: A, changed: true };
      case "validate":
        return { validationId: id(7), ok: true, scenarios: [] };
      case "approve":
        this.approvals[body.protocolVersion as Protocol] = "approved";
        return { changed: true };
      case "withdraw": {
        this.withdrawn = true;
        const live = this.pubs.filter((r) => r.state === "live");
        for (const r of live) Object.assign(r, { state: "revoked", revokeReason: "withdrawn" });
        return { changed: true, publicationsEnded: live.length };
      }
      case "restore":
        this.withdrawn = false;
        this.approvals = { "0.9.1": "none", "1.0": "none" };
        this.approvals[body.protocolVersion as Protocol] = "approved";
        return { changed: true };
      case "publish": {
        const r = this.record(this.next++, body.audienceId, body.protocolVersion);
        this.pubs.push(r);
        return { publicationId: r.publicationId, changed: true };
      }
      case "stop-publishing": {
        const r = this.pubs.find((x) => x.publicationId === params.publication)!;
        Object.assign(r, { state: "revoked", revokeReason: "revoked" });
        return { changed: true };
      }
      case "observe":
        return { source: "local-test-authority", askedAt: new Date().toISOString(), protocolVersion: body.protocolVersion, group: body.group, key: { kind: body.key, label: `${body.group}-${body.key}`, scopes: [] }, compositions: { status: 200, ok: true, result: { compositions: [] } }, tasks: [] };
    }
  }
  client(): RunnerClient {
    return {
      read: async (name): Promise<Answer> => ({ kind: "ok", status: 200, result: this.reads[name]!() }),
      write: async (name, key: SessionKey, params, body): Promise<Answer> => {
        if (key.instance !== this.instance || key.personGeneration !== this.personGeneration) return { kind: "refused", status: 409, code: "runner-session-changed" };
        if (this.refuse?.name === name) {
          const code = this.refuse.code;
          this.refuse = null;
          return { kind: "refused", status: 400, code };
        }
        if (this.hold?.name === name) {
          const until = this.hold.until;
          this.hold = null;
          await until;
        }
        const lose = this.lose?.name === name ? this.lose.when : null;
        if (lose) this.lose = null;
        if (lose === "before") return { kind: "lost" };
        this.received.push({ name, params, body });
        const result = this.apply(name, params, body);
        return lose === "after" ? { kind: "lost" } : { kind: "ok", status: 200, result };
      },
    };
  }
}

/** A tab's session storage, as the page has it. */
const tabStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

async function connected(w = new World(), storage = tabStorage()) {
  const c = new Connection(w.client(), storage as never);
  await c.refresh();
  return { w, c, storage };
}
const staging = (w: World) => w.pubs.find((r) => r.audienceId === STAGING && r.state === "live")!;
const pending = (c: Connection) => c.snapshot().pending[KEY];
/** Words that name a cause or promise a retry: a settlement can know neither. */
const CAUSAL = /happen|safe|did not|didn’t (go|take)|was not (sent|applied)/i;

describe("B1: a lost Publish is settled by the intended group's records only", () => {
  it("lost before forwarding while concierge-test is live: no live publication to concierge-staging is recorded", async () => {
    const { w, c } = await connected();
    w.lose = { name: "publish", when: "before" };
    const sent = await c.publish(T, "0.9.1", "concierge-staging");
    expect(sent.text).toContain("concierge-staging");
    expect(pending(c)).toMatchObject({ kind: "uncertain", action: "publish", protocol: "0.9.1" });
    const o = await c.checkNow(T);
    expect(o.text).toBe("No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.");
    expect(w.pubs.filter((r) => r.audienceId === STAGING)).toEqual([]);
    expect(pending(c)).toBeUndefined();
  });

  it("lost after forwarding: the records now show v4 published to concierge-staging", async () => {
    const { w, c } = await connected();
    w.lose = { name: "publish", when: "after" };
    await c.publish(T, "0.9.1", "concierge-staging");
    const o = await c.checkNow(T);
    expect(o.text).toBe("The records now show v4 published to concierge-staging for A2UI 0.9.1.");
    expect(o.text).not.toMatch(CAUSAL);
    expect(staging(w)).toBeDefined();
  });
});

describe("B1: a lost Stop publishing is settled by the targeted publication only", () => {
  for (const [when, expected] of [
    ["before", "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is still live."],
    ["after", "The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is now ended (ended by a person)."],
  ] as const) {
    it(`lost ${when} forwarding, with concierge-test still live: ${expected}`, async () => {
      const w = new World();
      w.pubs.push(w.record(21, STAGING));
      const { c } = await connected(w);
      const target = staging(w);
      w.lose = { name: "stop-publishing", when };
      const sent = await c.stopPublishing(T, target);
      expect(sent.text).toContain("concierge-staging");
      expect(pending(c)).toMatchObject({ kind: "uncertain", action: "stop-publishing", protocol: "0.9.1" });
      const o = await c.checkNow(T);
      expect(o.text).toBe(expected);
      expect(o.text).not.toMatch(CAUSAL);
      // The authority, read independently: only the targeted record changed, and only after forwarding.
      expect(w.pubs.find((r) => r.publicationId === target.publicationId)!.state).toBe(when === "after" ? "revoked" : "live");
      expect(w.pubs.find((r) => r.audienceId === TEST)!.state).toBe("live");
    });
  }

  it("the targeted publication ended, and another publication to the same group was made since: both are said, apart", async () => {
    const w = new World();
    w.pubs.push(w.record(21, STAGING));
    const { c } = await connected(w);
    const target = staging(w);
    w.lose = { name: "stop-publishing", when: "after" };
    await c.stopPublishing(T, target);
    // Another tab publishes v4 to concierge-staging again: a new record, with its own id.
    w.apply("publish", {}, { audienceId: STAGING, protocolVersion: "0.9.1" });
    const o = await c.checkNow(T);
    expect(o.text).toBe("The targeted publication of v4 to concierge-staging for A2UI 0.9.1 is now ended (ended by a person). A different publication of v4 to concierge-staging for A2UI 0.9.1 is live now.");
  });
});

describe("B1: one unresolved write per version; nothing else is sent for it until it is settled", () => {
  it("every other write for the version is refused before it is sent, and the first marker stays as it was", async () => {
    const w = new World();
    w.pubs.push(w.record(21, STAGING));
    const { c } = await connected(w);
    w.lose = { name: "approve", when: "before" };
    await c.approve(T, "1.0");
    const first = pending(c);
    expect(first).toMatchObject({ kind: "uncertain", action: "approve", protocol: "1.0" });
    const before = w.received.length;
    const attempts = [
      await c.publish(T, "0.9.1", "concierge-staging"),
      await c.stopPublishing(T, staging(w)),
      await c.withdraw(T, "incorrect"),
      await c.restore(T, "0.9.1"),
      await c.approve(T, "1.0"),
      await c.send(T, {}, "0.9.1", 5),
      await c.runChecks(T, "1.0"),
    ];
    expect(w.received.length).toBe(before);
    for (const a of attempts) expect(a.text).toMatch(/^Not sent: approving v4 for A2UI 1\.0 was sent at \d\d:\d\d and no answer came\. Check now reads the authority first\.$/);
    expect(pending(c)).toEqual(first);
    // Reading is still allowed: an observation is not a write.
    expect((await c.observe("concierge-test", "full", "0.9.1")).tone).toBe("ok");
  });
});

describe("B2: a settlement says what is true now", () => {
  it("an approval lost before forwarding, then made from another tab: v4 is now approved; nothing says which request did it", async () => {
    const { w, c } = await connected();
    w.lose = { name: "approve", when: "before" };
    await c.approve(T, "1.0");
    w.approvals["1.0"] = "approved"; // another tab
    const o = await c.checkNow(T);
    expect(o.text).toBe("v4 is now approved for A2UI 1.0 on the authority.");
  });

  for (const [name, when, run, expected] of [
    ["send", "before", (c: Connection) => c.send(T, {}, "0.9.1", 5), "The authority doesn’t store a v4 now."],
    ["send", "after", (c: Connection) => c.send(T, {}, "0.9.1", 5), "The authority now stores v4 with exactly this content. Its checks for A2UI 0.9.1 haven’t run in this session."],
    ["approve", "before", (c: Connection) => c.approve(T, "1.0"), "v4 isn’t approved for A2UI 1.0 on the authority now."],
    ["approve", "after", (c: Connection) => c.approve(T, "1.0"), "v4 is now approved for A2UI 1.0 on the authority."],
    ["withdraw", "before", (c: Connection) => c.withdraw(T, "incorrect"), "v4’s approval isn’t withdrawn on the authority now."],
    ["withdraw", "after", (c: Connection) => c.withdraw(T, "incorrect"), "v4’s approval is now withdrawn on the authority. No live publication of v4 is recorded now."],
  ] as const) {
    it(`${name} lost ${when} forwarding: ${expected}`, async () => {
      const w = new World();
      if (name === "send") w.stored = false;
      const { c } = await connected(w);
      w.lose = { name, when };
      await run(c);
      const writes = w.received.filter((r) => r.name === name).length;
      const o = await c.checkNow(T);
      expect(o.text).toBe(expected);
      expect(o.text).not.toMatch(CAUSAL);
      // Never retried: Check now reads, and sends nothing.
      expect(w.received.filter((r) => r.name === name).length).toBe(writes);
    });
  }

  it("restore lost before and after forwarding: the approval as it stands now", async () => {
    for (const [when, expected] of [
      ["before", "v4’s approval is still withdrawn on the authority."],
      ["after", "v4 is now approved for A2UI 0.9.1 on the authority."],
    ] as const) {
      const w = new World();
      w.withdrawn = true;
      const { c } = await connected(w);
      w.lose = { name: "restore", when };
      await c.restore(T, "0.9.1");
      expect((await c.checkNow(T)).text).toBe(expected);
    }
  });

  it("a validation can't be read back: a lost one is said so, leaves no marker, and a new check can be asked for", async () => {
    const { w, c } = await connected();
    w.lose = { name: "validate", when: "after" };
    const o = await c.runChecks(T, "1.0");
    expect(o.text).toBe("The authority’s checks for A2UI 1.0 were asked for, and no answer came. Their result can’t be read back: run them again.");
    expect(pending(c)).toBeUndefined();
    expect((await c.runChecks(T, "1.0")).text).toBe("The authority’s checks for A2UI 1.0 pass for v4.");
  });
});

describe("B2: nothing is settled against another demonstration or another person", () => {
  for (const change of ["reset", "person"] as const) {
    it(`after a ${change === "reset" ? "demonstration reset" : "person switch"}, Check now keeps the marker and says the outcome stays unknown`, async () => {
      const { w, c } = await connected();
      w.lose = { name: "publish", when: "after" };
      await c.publish(T, "0.9.1", "concierge-staging");
      const marker = pending(c);
      const records = c.snapshot().publications;
      if (change === "reset") w.reseed();
      else w.personGeneration += 1;
      const o = await c.checkNow(T);
      expect(o.text).toBe("The demonstration was reset, or the test person changed, after publishing v4 to concierge-staging for A2UI 0.9.1 was sent. Its outcome stays unknown: Composer doesn’t read it from another demonstration or as another person.");
      expect(pending(c)).toEqual(marker);
      expect(c.snapshot().sessionChanged).toBe(true);
      // The other demonstration's records are not applied to this page.
      expect(c.snapshot().publications).toEqual(records);
    });
  }
});

describe("B2: the marker survives an A2UI switch and a reload, in this tab only", () => {
  it("the same connection serves the page across an A2UI switch: the marker keeps its own A2UI version and target", async () => {
    const { w, c } = await connected();
    w.lose = { name: "approve", when: "before" };
    await c.approve(T, "1.0");
    // The page asks again after a switch to 0.9.1: the marker is still for 1.0.
    await c.refresh();
    expect(pending(c)).toMatchObject({ action: "approve", protocol: "1.0" });
    expect((await c.checkNow(T)).text).toBe("v4 isn’t approved for A2UI 1.0 on the authority now.");
  });

  it("a reload in the same demonstration, as the same person: the marker is back, and Check now settles it", async () => {
    const { w, c, storage } = await connected();
    w.lose = { name: "publish", when: "before" };
    await c.publish(T, "0.9.1", "concierge-staging");
    const reloaded = new Connection(w.client(), storage as never);
    await reloaded.refresh();
    expect(pending(reloaded)).toMatchObject({ kind: "uncertain", action: "publish", protocol: "0.9.1", audience: { slug: "concierge-staging" }, restored: true });
    expect((await reloaded.checkNow(T)).text).toBe("No live publication of v4 to concierge-staging for A2UI 0.9.1 is currently recorded.");
    // Settled: a further reload has nothing to disclose.
    const again = new Connection(w.client(), storage as never);
    await again.refresh();
    expect(again.snapshot().pending).toEqual({});
    expect(again.snapshot().earlier).toEqual([]);
  });

  it("a reload after a reset: the earlier write is disclosed as unknown, never settled from the new demonstration, and blocks nothing", async () => {
    const { w, c, storage } = await connected();
    w.lose = { name: "publish", when: "after" };
    await c.publish(T, "0.9.1", "concierge-staging");
    w.reseed();
    const reloaded = new Connection(w.client(), storage as never);
    await reloaded.refresh();
    expect(reloaded.snapshot().pending).toEqual({});
    expect(reloaded.snapshot().earlier).toEqual([expect.objectContaining({ action: "publish", target: expect.objectContaining({ id: T.id, version: 4 }), audience: expect.objectContaining({ slug: "concierge-staging" }) })]);
    // Writes in the new demonstration are its own.
    const before = w.received.length;
    await reloaded.publish(T, "0.9.1", "concierge-staging");
    expect(w.received.length).toBe(before + 2); // the publication, then the observation after it
  });
});

describe("D1.2: each ask is held for its own agent group, A2UI version and test key", () => {
  const ask = (c: Connection, group: string, key: string, p: string) => c.snapshot().asks[`${group}|${key}|${p}`];

  it("an answer is held for the identity it was asked for, and only that one", async () => {
    const { c } = await connected();
    expect((await c.ask("concierge-staging", "find-only", "1.0")).tone).toBe("ok");
    expect(ask(c, "concierge-staging", "find-only", "1.0")).toMatchObject({ result: "answered", group: "concierge-staging", key: "find-only", protocol: "1.0" });
    expect(c.snapshot().observations.map((o) => [o.group, o.key.kind, o.protocolVersion])).toEqual([["concierge-staging", "find-only", "1.0"]]);
    expect(ask(c, "concierge-test", "find-only", "1.0")).toBeUndefined();
    expect(ask(c, "concierge-staging", "full", "1.0")).toBeUndefined();
    expect(ask(c, "concierge-staging", "find-only", "0.9.1")).toBeUndefined();
  });

  it("Ask now reads the publication records just before it asks, so both are from this moment", async () => {
    const { w, c } = await connected();
    w.pubs.push(w.record(21, STAGING));
    await c.ask("concierge-staging", "full", "0.9.1");
    expect(c.snapshot().publications!.publications.map((r) => r.publicationId)).toContain(id(21));
    expect(c.snapshot().observations[0]!.liveKey).toBe([id(20), id(21)].sort().join(","));
  });

  it("while an ask is in flight, it is loading for its own identity only; switching the selection changes nothing it holds", async () => {
    const { w, c } = await connected();
    let release!: () => void;
    w.hold = { name: "observe", until: new Promise<void>((r) => (release = r)) };
    const asking = c.ask("concierge-test", "full", "0.9.1");
    await new Promise((r) => setTimeout(r, 0));
    expect(ask(c, "concierge-test", "full", "0.9.1")?.result).toBe("asking");
    // The page now shows another group, key or A2UI version: nothing is being asked for those.
    expect(ask(c, "concierge-staging", "full", "0.9.1")).toBeUndefined();
    expect(ask(c, "concierge-test", "find-only", "0.9.1")).toBeUndefined();
    expect(ask(c, "concierge-test", "full", "1.0")).toBeUndefined();
    release();
    await asking;
    expect(ask(c, "concierge-test", "full", "0.9.1")?.result).toBe("answered");
    expect(c.snapshot().observations.map((o) => [o.group, o.key.kind, o.protocolVersion])).toEqual([["concierge-test", "full", "0.9.1"]]);
  });

  it("no answer: the ask is lost, and the earlier answer for that identity is kept, dated, not replaced", async () => {
    const { w, c } = await connected();
    await c.ask("concierge-test", "full", "0.9.1");
    const earlier = c.snapshot().observations[0];
    w.lose = { name: "observe", when: "before" };
    const r = await c.ask("concierge-test", "full", "0.9.1");
    expect(r).toMatchObject({ tone: "bad", disconnected: true });
    expect(ask(c, "concierge-test", "full", "0.9.1")).toMatchObject({ result: "lost" });
    expect(c.snapshot().observations[0]).toBe(earlier);
  });

  it("a refused ask is held as refused, with its code, for that identity", async () => {
    const { w, c } = await connected();
    w.refuse = { name: "observe", code: "runner-invalid" };
    const r = await c.ask("concierge-test", "full", "0.9.1");
    expect(r.code).toBe("runner-invalid");
    expect(ask(c, "concierge-test", "full", "0.9.1")).toMatchObject({ result: "refused", code: "runner-invalid" });
    expect(c.snapshot().observations).toEqual([]);
  });

  it("one ask at a time: a second Ask now while one is in flight sends nothing", async () => {
    const { w, c } = await connected();
    let release!: () => void;
    w.hold = { name: "observe", until: new Promise<void>((r) => (release = r)) };
    const first = c.ask("concierge-test", "full", "0.9.1");
    await new Promise((r) => setTimeout(r, 0));
    const before = w.received.length;
    const second = await c.ask("concierge-staging", "full", "0.9.1");
    expect(second.tone).toBe("warn");
    expect(w.received.length).toBe(before);
    expect(ask(c, "concierge-staging", "full", "0.9.1")).toBeUndefined();
    release();
    await first;
  });
});
