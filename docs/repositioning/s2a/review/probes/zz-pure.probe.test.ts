/**
 * S2a independent review probe (untracked): purity, N8, what a judgment returns, and what a server could keep of it.
 * The state is built here as plain data, the way a server would supply its own records, not taken from a host object.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { idempotencyKey, inputIssue, judgeAction, judgeSettle, type ActionState, type IssuedSurface } from "./acceptance";
import type { Governor } from "./governance";
import { createHost, recheck, type ActionEvent, type Approval } from "./host";
import { pinsFor } from "./instantiate";
import type { CompositionDefinition } from "./schema";
import { compositions, datasets, governorFor } from "./spike/fixtures";

type Json = Record<string, any>;
let g: Governor;
let cs: Record<string, CompositionDefinition>;
let ds: Json;
let approvals: Record<string, Approval>;
beforeAll(async () => {
  g = await governorFor();
  cs = await compositions();
  ds = datasets();
  approvals = {};
  for (const c of Object.values(cs)) approvals[c.id] = (await recheck(g, c)).approval!;
});
afterEach(() => vi.restoreAllMocks());

const freeze = <T,>(v: T): T => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v as object)) freeze(x);
  }
  return v;
};

/** A surface and its state as JSON a server could have stored and read back: no object of the host's survives. */
async function records(id: string, data: Json, session: string) {
  const host = await createHost({ session, governor: g, compositions: Object.values(cs) });
  for (const [k, a] of Object.entries(approvals)) host.approve(k, a);
  const shown = await host.show(id, { data });
  if (!shown.ok) throw new Error(shown.refusal.reason);
  const i = shown.instance;
  const c = cs[id]!;
  const pins = JSON.parse(JSON.stringify(await pinsFor(g, c)));
  const surface: IssuedSurface = JSON.parse(JSON.stringify({ surfaceId: i.surfaceId, composition: i.composition, pins: i.pins, actions: i.actions }));
  const state: ActionState = JSON.parse(JSON.stringify({ definition: { id: c.id, version: c.version, actions: c.actions, inputs: c.inputs }, open: null, withdrawn: false, shownBeforeWithdrawal: false, approval: pins, governed: pins, commitments: [] }));
  return { surface, state, host, instance: i };
}
const press = (s: IssuedSurface, name: string, values: Json = {}, k = 0): ActionEvent => {
  const a = s.actions.filter((x) => x.name === name)[k]!;
  return { name, surfaceId: s.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, values[c] ?? ""])) } };
};
const VALID = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" };
const CANARY = "qzcanaryvalue";
const codeOf = (j: ReturnType<typeof judgeAction>) => (j.accepted ? "accepted" : `${j.refusal.code}${"reason" in j.refusal ? `:${j.refusal.reason}` : ""}`);

describe("purity", () => {
  it("judges from records read back as plain JSON, with every input frozen, the clock, randomness and network removed, and the same answer every time", async () => {
    const confirm = await records("hotel-results", ds.confirm, "s2aprobepure0001");
    const search = await records("hotel-search", {}, "s2aprobepure0002");
    const boom = (what: string) => () => {
      throw new Error(`the judgment read ${what}`);
    };
    vi.spyOn(Date, "now").mockImplementation(boom("the clock"));
    vi.spyOn(Math, "random").mockImplementation(boom("randomness"));
    vi.spyOn(performance, "now").mockImplementation(boom("the clock"));
    vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation(boom("randomness") as never);
    vi.spyOn(globalThis.crypto, "randomUUID").mockImplementation(boom("randomness") as never);
    vi.stubGlobal("fetch", boom("the network"));
    const open = { key: idempotencyKey(confirm.surface.surfaceId, "reserve", "reserve"), composition: "hotel-results", action: "reserve", componentId: "reserve", status: "pending" as const };
    const elsewhere = { ...open, key: "another-surface/reserve/reserve", status: "unknown" as const };
    const otherPins = { ...confirm.state.governed, toolchainSha256: "0".repeat(64) };
    const reserve = press(confirm.surface, "reserve");
    const cases: Array<[string, IssuedSurface | null, ActionState | null, ActionEvent, string]> = [
      ["accepted, consequential", confirm.surface, confirm.state, reserve, "accepted"],
      ["accepted, with inputs", search.surface, search.state, press(search.surface, "search", VALID), "accepted"],
      ["nothing issued", null, null, reserve, "stale"],
      ["another surface", confirm.surface, confirm.state, { ...reserve, surfaceId: "x" }, "stale"],
      ["accepted here", confirm.surface, { ...confirm.state, open }, reserve, "duplicate:accepted-here"],
      ["locked", confirm.surface, { ...confirm.state, open }, press(confirm.surface, "back"), "locked"],
      ["withdrawn", confirm.surface, { ...confirm.state, withdrawn: true }, reserve, "withdrawn:withdrawn"],
      ["shown before", confirm.surface, { ...confirm.state, shownBeforeWithdrawal: true }, reserve, "withdrawn:shown-before-withdrawal"],
      ["no approval", confirm.surface, { ...confirm.state, approval: null }, reserve, "needs-recheck:approval"],
      ["approval under other pins", confirm.surface, { ...confirm.state, approval: otherPins }, reserve, "needs-recheck:approval"],
      ["surface under other pins", { ...confirm.surface, pins: otherPins }, confirm.state, reserve, "needs-recheck:surface-pins"],
      ["consequential, unbound", search.surface, { ...search.state, definition: { ...search.state.definition, actions: confirm.state.definition.actions } }, { ...press(search.surface, "search", VALID), name: "reserve" }, "needs-confirmation"],
      ["undeclared", confirm.surface, confirm.state, { ...reserve, name: "nope" }, "unauthorized"],
      ["extra key", confirm.surface, confirm.state, { ...reserve, context: { ...reserve.context, extra: 1 } }, "payload-mismatch:unexpected-keys"],
      ["payload value", confirm.surface, confirm.state, { ...reserve, context: { ...reserve.context, hotelId: "other" } }, "payload-mismatch:payload-value"],
      ["invalid input", search.surface, search.state, press(search.surface, "search", { ...VALID, guests: "99" }), "invalid-input"],
      ["earlier open", confirm.surface, { ...confirm.state, commitments: [elsewhere] }, reserve, "duplicate:earlier-open"],
    ];
    for (const [name, surface, state, event, want] of cases) {
      const before = JSON.stringify([surface, state, event]);
      freeze(surface);
      freeze(state);
      freeze(event);
      const first = judgeAction(surface, state, event);
      expect([name, codeOf(first)]).toEqual([name, want]);
      expect(JSON.stringify(judgeAction(surface, state, event))).toBe(JSON.stringify(first));
      expect(JSON.stringify([surface, state, event])).toBe(before);
    }
    for (const status of ["pending", "unknown", "succeeded", "failed"] as const) for (const outcome of ["succeeded", "failed", "unknown", "pending", 7, null]) judgeSettle(freeze({ status }), outcome);
    expect(inputIssue(freeze({ ...search.state.definition.inputs.find((i) => i.kind === "date")! }), "2026-02-30")).toMatchObject({ code: "not-a-real-date" });
    expect(cases.length).toBe(17);
  });

  it("what an accepted judgment shares with the caller's records, and what a refusal shares", async () => {
    const confirm = await records("hotel-results", ds.confirm, "s2aprobepure0003");
    const search = await records("hotel-search", {}, "s2aprobepure0004");
    const ok = judgeAction(confirm.surface, confirm.state, press(confirm.surface, "reserve"));
    const typed = judgeAction(search.surface, search.state, press(search.surface, "search", VALID));
    const keys = judgeAction(confirm.surface, confirm.state, { ...press(confirm.surface, "reserve"), context: { extra: 1 } });
    const shares = {
      // The bound action returned is the caller's own object, not a copy.
      acceptedActionIsTheCallersObject: ok.accepted && ok.action === confirm.surface.actions.find((a) => a.name === "reserve"),
      valuesAreNew: typed.accepted && Object.keys(typed.values).length === 5 && (typed.values as unknown) !== press(search.surface, "search", VALID).context && !Object.isFrozen(typed.values),
      inputsReadIsACopy: typed.accepted && (typed.inputsRead as string[]) !== (search.surface.actions.find((a) => a.name === "search")!.carries as unknown as string[]),
      allowedIsNew: !keys.accepted && keys.refusal.code === "payload-mismatch" && keys.refusal.reason === "unexpected-keys" && keys.refusal.allowed !== (confirm.surface.actions as any),
    };
    console.info("shared references:", JSON.stringify(shares), "| host instances are frozen:", Object.isFrozen(confirm.instance.actions[0]));
    expect(shares).toEqual({ acceptedActionIsTheCallersObject: true, valuesAreNew: true, inputsReadIsACopy: true, allowedIsNew: true });
    expect(Object.isFrozen(confirm.instance.actions[0])).toBe(true);
  });
});

describe("N8: a judgment is over the state supplied, never over a registry or a claim", () => {
  it("pins never issued by recheck are judged like any others; the caller's truth is the only authority", async () => {
    const { surface, state, host, instance } = await records("hotel-results", ds.three, "s2aproben80000001");
    const e = press(surface, "choose");
    // The pins here were parsed from JSON: no approval object exists for them anywhere.
    expect(codeOf(judgeAction(surface, state, e))).toBe("accepted");
    // The host withdraws; the same records, now untrue, still judge favourably. Nothing in the function knows.
    host.withdraw("hotel-results");
    expect(host.act({ ...e, surfaceId: instance.surfaceId })).toMatchObject({ accepted: false, code: "withdrawn" });
    expect(codeOf(judgeAction(surface, state, e))).toBe("accepted");
    // Claims on the event change nothing; in the context they are refused as unexpected keys.
    const claims = { approved: true, approval: state.governed, pins: state.governed, withdrawn: false, generation: 9, epoch: 9, credential: "afc_x", publication: "p" };
    const stale = { ...state, approval: null };
    expect(codeOf(judgeAction(surface, stale, { ...e, ...claims } as ActionEvent))).toBe("needs-recheck:approval");
    expect(codeOf(judgeAction(surface, { ...state, withdrawn: true }, { ...e, ...claims } as ActionEvent))).toBe("withdrawn:withdrawn");
    expect(codeOf(judgeAction(surface, state, { ...e, context: { ...e.context, ...claims } }))).toBe("payload-mismatch:unexpected-keys");
  });

  it("recorded for S2b: the rules do not validate the shape of what they are given", async () => {
    const { surface, state } = await records("hotel-results", ds.three, "s2aproben80000002");
    const e = press(surface, "choose");
    const got = {
      // Three empty pin records compare equal field by field (undefined === undefined).
      emptyPinsEverywhere: codeOf(judgeAction({ ...surface, pins: {} as never }, { ...state, approval: {} as never, governed: {} as never }, e)),
      // A missing flag is falsy.
      withdrawnMissing: codeOf(judgeAction(surface, { ...state, withdrawn: undefined as never, shownBeforeWithdrawal: undefined as never }, e)),
      // Pins that differ only by an absent field on both sides.
      onePinAbsentEverywhere: (() => {
        const drop = ({ toolchainSha256: _t, ...rest }: Json) => rest;
        return codeOf(judgeAction({ ...surface, pins: drop(surface.pins) as never }, { ...state, approval: drop(state.approval!) as never, governed: drop(state.governed) as never }, e));
      })(),
      contextNotAnObject: [null, undefined, [], "abc", 5].map((context) => codeOf(judgeAction(surface, state, { ...e, context: context as never }))),
    };
    console.info("shape of supplied state:", JSON.stringify(got));
    expect(got.emptyPinsEverywhere).toBe("accepted");
    expect(got.withdrawnMissing).toBe("accepted");
    expect(got.onePinAbsentEverywhere).toBe("accepted");
    expect(got.contextNotAnObject.includes("accepted")).toBe(false);
  });
});

describe("what a judgment returns, and what of it a server could keep", () => {
  it("refusal detail never carries what the event sent; but it does carry issued literals, and an acceptance carries the typed values", async () => {
    // The data a surface is issued from: here a hotel id chosen by whoever supplied the data.
    const data = structuredClone(ds.three);
    const marker = "H-DATA-MARKER";
    data.hotels[0].id = marker;
    const results = await records("hotel-results", data, "s2aprobepriv0001");
    const search = await records("hotel-search", {}, "s2aprobepriv0002");
    const choose = press(results.surface, "choose", {}, 0);
    expect(choose.context!.hotelId).toBe(marker);
    const c = (v: unknown) => v as never;
    const refusals: Array<[string, ReturnType<typeof judgeAction>]> = [
      ["stale", judgeAction(results.surface, results.state, { ...choose, surfaceId: CANARY })],
      ["unauthorized name", judgeAction(results.surface, results.state, { ...choose, name: CANARY })],
      ["unauthorized component", judgeAction(results.surface, results.state, { ...choose, sourceComponentId: CANARY })],
      ["unexpected keys", judgeAction(results.surface, results.state, { ...choose, context: { ...choose.context, [CANARY]: CANARY, [`${CANARY}2`]: { [CANARY]: [CANARY] } } })],
      ["payload value", judgeAction(results.surface, results.state, { ...choose, context: { hotelId: CANARY } })],
      ["payload value, nested", judgeAction(results.surface, results.state, { ...choose, context: { hotelId: c({ [CANARY]: CANARY }) } })],
      ["invalid input", judgeAction(search.surface, search.state, press(search.surface, "search", { destination: CANARY.repeat(9), checkIn: CANARY, checkOut: CANARY, guests: CANARY, memberNumber: CANARY.repeat(9) }))],
      ["invalid input, not text", judgeAction(search.surface, search.state, press(search.surface, "search", { destination: c({ [CANARY]: 1 }), checkIn: c([CANARY]), checkOut: "2026-03-13", guests: "2" }))],
    ];
    for (const [name, j] of refusals) {
      expect([name, j.accepted]).toEqual([name, false]);
      expect([name, JSON.stringify(j).includes(CANARY)]).toEqual([name, false]);
    }
    // The payload-value refusal names the declared key and the issued literal: data the surface was issued from.
    const pv = refusals[4]![1];
    expect(!pv.accepted && pv.refusal).toEqual({ code: "payload-mismatch", reason: "payload-value", key: "hotelId", expected: marker });
    // An acceptance returns the typed values, a private one included, in the clear and unmarked.
    const privateName = search.state.definition.inputs.find((i) => i.sensitive)!.name;
    const accepted = judgeAction(search.surface, search.state, press(search.surface, "search", { ...VALID, [privateName]: "SECRET-0001" }));
    expect(accepted.accepted && accepted.values[privateName]).toBe("SECRET-0001");
    expect(accepted.accepted && accepted.action.payload).toEqual({});
    const chosen = judgeAction(results.surface, results.state, choose);
    expect(chosen.accepted && chosen.action.payload).toEqual({ hotelId: marker });
    // Every other field of every refusal is a code, a declared name or limit, an issued id, a key or a status.
    const vocabulary = new Set<string>();
    for (const [, j] of refusals) if (!j.accepted) for (const k of Object.keys(j.refusal)) vocabulary.add(k);
    console.info("refusal fields seen:", [...vocabulary].sort().join(", "), "| private input:", privateName);
  });
});
