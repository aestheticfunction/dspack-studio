/**
 * S2a independent review probe (untracked): a differential run. The same seeded random sequences of host operations
 * are run in the pre-extraction tree (b547831) and in the S2a tree, each writing every answer to a file. The two files
 * must be byte-identical. Uses only what both trees export.
 */
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createHost, recheck, type ActionEvent, type Approval, type Host } from "./host";
import { compositions, contract, datasets, governorFor } from "./spike/fixtures";

const OUT = process.env.PROBE_OUT!;
const SEQUENCES = Number(process.env.PROBE_SEQUENCES ?? 250);
const STEPS = 28;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VALUES: unknown[] = ["Lisbon", "  Porto ", "", " ", "x", "L".repeat(81), "2026-03-10", "2026-03-13", "2026-02-30", "2026-13-01", "10/03/2026", "2", "0", "9", "08", "2.5", "-1", " 3 ", "SYNTHETIC-0001", 42, null, true, ["a"], { a: 1 }];

describe("differential: the host before and after the extraction", () => {
  it("answers every step of every seeded sequence", async () => {
    const g1 = await governorFor();
    const edited = contract();
    edited.rules.find((x: any) => x.id === "rule.review-offers-alternatives").rationale += " (edited)";
    const g2 = await governorFor(edited);
    const cs = await compositions();
    const ds = datasets();
    const ids = Object.keys(cs);
    const out: unknown[] = [];
    const codes: Record<string, number> = {};
    for (let s = 0; s < SEQUENCES; s++) {
      const r = rng(1000 + s);
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
      let governor = g1;
      const approvals: Record<string, Approval> = {};
      for (const c of Object.values(cs)) approvals[c.id] = (await recheck(g1, c)).approval!;
      const host: Host = await createHost({ session: `s2adiff${String(s).padStart(9, "0")}`, governor: g1, compositions: Object.values(cs) });
      for (const [id, a] of Object.entries(approvals)) host.approve(id, a);
      const steps: unknown[] = [];
      const note = (op: string, answer: any) => {
        const a = answer && typeof answer === "object" ? { ...answer } : answer;
        if (a && a.instance) a.instance = a.instance.surfaceId;
        const code = a?.code ?? (a?.accepted === true || a?.ok === true ? "ok" : a?.refusal?.stage ?? "other");
        codes[`${op.split(":")[0]}:${code}`] = (codes[`${op.split(":")[0]}:${code}`] ?? 0) + 1;
        steps.push([op, JSON.parse(JSON.stringify(a ?? null))]);
      };
      const event = (): ActionEvent => {
        const cur = host.current();
        const actions = cur ? cur.actions : [];
        const bound = actions.length > 0 && r() < 0.85 ? pick(actions) : null;
        const e: any = bound
          ? { name: bound.name, surfaceId: cur!.surfaceId, sourceComponentId: bound.componentId, context: { ...bound.payload, ...Object.fromEntries(bound.carries.map((c) => [c, r() < 0.6 ? pick(["Lisbon", "2026-03-10", "2026-03-13", "2", "SYNTHETIC-0001"]) : pick(VALUES)])) } }
          : { name: pick(["reserve", "choose", "search", "nope", ""]), surfaceId: cur ? cur.surfaceId : "nothing-1", sourceComponentId: pick(["reserve", "x", ""]), context: {} };
        // Sensible defaults for the search form so that some searches are accepted.
        if (bound && bound.carries.length > 0 && r() < 0.5) Object.assign(e.context, { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" });
        const p = r();
        if (p < 0.08) e.surfaceId = `${e.surfaceId}x`;
        else if (p < 0.14) e.sourceComponentId = `${e.sourceComponentId}x`;
        else if (p < 0.22) e.context[pick(["extra", "approved", "hotelId2"])] = pick(VALUES);
        else if (p < 0.3 && bound && Object.keys(bound.payload).length > 0) e.context[pick(Object.keys(bound.payload))] = pick(VALUES);
        else if (p < 0.36 && bound && Object.keys(bound.payload).length > 0) delete e.context[pick(Object.keys(bound.payload))];
        else if (p < 0.4) e.name = pick(["reserve", "choose", "search", "back"]);
        else if (p < 0.43) e.context = pick([null, undefined]);
        return e;
      };
      for (let k = 0; k < STEPS; k++) {
        const op = Math.floor(r() * 16);
        if (op === 0) note("show:search", await host.show("hotel-search", { data: r() < 0.3 ? { errors: ["Check the fields."] } : {} }).then((x: any) => (x.ok ? { ok: true, surfaceId: x.instance.surfaceId, carried: x.carried, dropped: x.dropped } : x)));
        else if (op === 1) note("show:results", await host.show("hotel-results", { data: ds.three }).then((x: any) => (x.ok ? { ok: true, surfaceId: x.instance.surfaceId, carried: x.carried, dropped: x.dropped } : x)));
        else if (op === 2 || op === 3) note("show:confirm", await host.show("hotel-results", { data: ds.confirm }).then((x: any) => (x.ok ? { ok: true, surfaceId: x.instance.surfaceId, carried: x.carried, dropped: x.dropped } : x)));
        else if (op <= 9) note("act", host.act(event()));
        else if (op === 10) {
          const e = event();
          const m = r();
          note("message", host.actMessage(m < 0.7 ? { version: "v0.9", action: { ...e, timestamp: "2026-12-01T00:00:00Z" } } : m < 0.85 ? { version: "1.0", action: { ...e, timestamp: "2026-12-01T00:00:00Z" } } : { version: "v0.9", action: { ...e, timestamp: "2026-12-01T00:00:00Z", userMessage: "x" } }));
        } else if (op === 11) note("withdraw", host.withdraw(pick(["hotel-results", "hotel-search"])));
        else if (op === 12) {
          const id = pick(["hotel-results", "hotel-search"]);
          const fresh = (await recheck(governor, cs[id]!)).approval!;
          note("restore", r() < 0.8 ? host.restore(id, fresh) : host.approve(id, fresh));
        } else if (op === 13) {
          governor = governor === g1 ? g2 : g1;
          host.setGovernor(governor);
          note("governor", { ok: true });
          if (r() < 0.5) {
            const id = pick(["hotel-results", "hotel-search"]);
            note("approve", host.approve(id, (await recheck(governor, cs[id]!)).approval!));
          }
        } else {
          const keys = host.commitments().map((c) => c.key);
          const key = keys.length > 0 && r() < 0.85 ? pick(keys) : "no/such/key";
          note("settle", host.settle(key as never, pick(["succeeded", "failed", "unknown", "unknown", "pending", "cancelled", null, 42]) as never));
        }
      }
      out.push({ s, steps, log: JSON.parse(JSON.stringify(host.log())), commitments: JSON.parse(JSON.stringify(host.commitments())), current: host.current()?.surfaceId ?? null, ids: ids.length });
    }
    writeFileSync(OUT, JSON.stringify(out));
    writeFileSync(`${OUT}.codes.json`, JSON.stringify(Object.fromEntries(Object.entries(codes).sort()), null, 1));
    expect(out.length).toBe(SEQUENCES);
  }, 600_000);
});
