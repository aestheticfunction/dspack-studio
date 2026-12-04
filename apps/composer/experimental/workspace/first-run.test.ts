/**
 * The first success (D1.1a, AC17; PLAN.md §3.1 item 10): on a fresh device, in the sample world, "Reserve a hotel" runs
 * to its simulated end with no editing and no approval. Discovery chooses Hotel search v2 (no private value) and the
 * reviewed Hotel results v4; the confirmation shows the reservation's material details, derived on this device as the
 * authority derives them on its side; Hotel search v1 stays visibly unusable by agents, for its private value.
 * "Convert an estimate" still needs a person's approval on this device.
 */
import type { Host, Instance } from "@dspack-studio/composer-core/compositions";
import { describe, expect, it } from "vitest";
import { memoryAuthority, sharedMemory } from "./authority";
import type { ListableStore } from "./commitments";
import { hotelConfirmation } from "./device-data";
import { checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { PlaygroundSession, preflight, type PlaygroundContext } from "./session";
import { ESTIMATE_TASK, HOTEL_TASK, matchGoal, type Conditions } from "./simulator";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;

function memory(): ListableStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), get length() { return data.size; }, key: (i) => [...data.keys()][i] ?? null };
}

async function fresh(): Promise<PlaygroundContext & { shared: ReturnType<typeof sharedMemory> }> {
  const store = memory();
  const shared = sharedMemory();
  const loaded: LoadedLibrary = await loadLibrary(store, { world: "sample" });
  const governor = await governorFor();
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])), store, shared };
}

function press(instance: Instance, name: string, k = 0, typed: Record<string, string> = {}) {
  const a = instance.actions.filter((x) => x.name === name)[k];
  if (!a) throw new Error(`no ${name} #${k} on ${instance.composition} (${instance.state})`);
  return { name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context: { ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, typed[c] ?? instance.inputValues[c] ?? ""])) } };
}
const shown = (s: PlaygroundSession) => s.snapshot().display!.instance;
const TRIP = { destination: "Lisbon", checkIn: "2027-06-01", checkOut: "2027-06-04", guests: "2" };

async function run(outcome: Conditions["outcome"] = "normal") {
  const ctx = await fresh();
  const s = await PlaygroundSession.create(() => ctx, { conditions: () => ({ answers: "normal", outcome }) });
  const goal = matchGoal("Reserve a hotel");
  if (!goal.ok) throw new Error(goal.reason);
  await s.start(goal.task, "Reserve a hotel");
  return { ctx, s };
}

describe("the first run in the sample world", () => {
  it("before anything is done: Reserve a hotel can start; Hotel search v1 is set aside for its private value", async () => {
    const ctx = await fresh();
    const before = JSON.stringify(ctx.shared.record);
    const p = await preflight(ctx, HOTEL_TASK);
    expect(p.canStart).toBe(true);
    expect(p.steps.map((x) => [x.step, x.ok, x.chosen?.composition, x.chosen?.version])).toEqual([
      ["search", true, "hotel-search", 2],
      ["results", true, "hotel-results", 4],
    ]);
    expect(JSON.stringify(p.steps[0]!.excluded)).toContain("private");
    // The estimate task is still the designer's own approval exercise.
    expect((await preflight(ctx, ESTIMATE_TASK)).canStart).toBe(false);
    // Nothing was approved or written to get here.
    expect(JSON.stringify(ctx.shared.record)).toBe(before);
  });

  it("runs to its simulated end with no editing and no approval: search v2, results v4, the reviewed confirmation, reserved", async () => {
    const { ctx, s } = await run();
    expect(shown(s)).toMatchObject({ composition: "hotel-search", version: 2, state: "ready" });
    expect(shown(s).inputValues.memberNumber).toBeUndefined();
    await s.act(press(shown(s), "search", 0, TRIP), "Search hotels");
    expect(shown(s)).toMatchObject({ composition: "hotel-results", version: 4, state: "ready" });
    await s.act(press(shown(s), "choose", 1), "Choose Hotel Miradouro");
    const confirm = shown(s);
    expect(confirm).toMatchObject({ composition: "hotel-results", version: 4, state: "confirm" });
    // Every material detail, as the authority would derive it for this search and choice.
    expect(s.snapshot().display!.data.confirmation).toEqual({ hotelId: "h-102", name: "Hotel Miradouro", area: "Graça", destination: "Lisbon", checkIn: "2027-06-01", checkOut: "2027-06-04", nights: 3, guests: 2, perNight: 188, total: 564, currency: "USD", ordinal: 1 });
    const text = JSON.stringify(confirm.messages);
    for (const s of ["Review your reservation", "Hotel Miradouro", "Graça", "2027-06-01", "2027-06-04", "USD"]) expect(text).toContain(s);
    // The consequential action sends the confirmation's hotel.
    expect(press(confirm, "reserve").context).toEqual({ hotelId: "h-102" });
    const r = await s.act(press(confirm, "reserve"), "Reserve Hotel Miradouro");
    expect(r).toMatchObject({ accepted: true });
    expect(s.snapshot().display).toMatchObject({ kind: "completed", outcome: { title: "Reserved (simulated)", lines: ["Hotel Miradouro · 2027-06-01 to 2027-06-04 · $564", "Nothing was booked or paid."] } });
    expect(s.completeness()).toMatchObject({ status: "completed" });
    // No approval was recorded on the device by running the sample.
    expect(ctx.shared.record.approvals ?? []).toEqual([]);
  });

  it("a failed reservation is tried again on a new confirmation, for the same reservation: its ordinal stays 1", async () => {
    const { s } = await run("reservation-fails");
    await s.act(press(shown(s), "search", 0, TRIP), "Search hotels");
    await s.act(press(shown(s), "choose", 0), "Choose Casa do Rio");
    expect(s.snapshot().display!.data.confirmation).toMatchObject({ hotelId: "h-101", total: 426, ordinal: 1 });
    const first = shown(s);
    await s.act(press(first, "reserve"), "Reserve");
    expect(shown(s).surfaceId).not.toBe(first.surfaceId);
    expect(s.snapshot().display!.data.confirmation).toMatchObject({ hotelId: "h-101", ordinal: 1 });
  });

  it("derives the confirmation as the authority does, and nothing without a choice", () => {
    const results: Json = { destination: "Lisbon", nights: 3, hotels: [{ id: "h-103", name: "Lumen Chiado", area: "Chiado", price: 231, rating: "9.0 / 10" }] };
    const q = { destination: "lisbon", checkIn: "2027-06-01", checkOut: "2027-06-04", guests: 3 };
    expect(hotelConfirmation(results, q, 0)).toBeNull();
    expect(hotelConfirmation({ ...results, selection: { id: "h-103", name: "Lumen Chiado", total: 693 } }, q, 1)).toEqual({ hotelId: "h-103", name: "Lumen Chiado", area: "Chiado", destination: "Lisbon", checkIn: "2027-06-01", checkOut: "2027-06-04", nights: 3, guests: 3, perNight: 231, total: 693, currency: "USD", ordinal: 2 });
    expect(hotelConfirmation({ ...results, selection: { id: "h-999" } }, q, 0)).toBeNull();
  });
});
