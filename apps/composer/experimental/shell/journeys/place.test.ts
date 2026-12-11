import { describe, expect, it } from "vitest";
import type { Flow } from "@dspack-studio/composer-core";
import { removeProjectRecords } from "../../workspace/project-records";
import { NAMESPACE } from "../../workspace/storage";
import { forgetPlace, keepPlace, keptPlace } from "./place";

/**
 * V6e (owner decision O5): a journey's selected step is remembered on this device, per project, by the step's id, so
 * a reload reopens the journey on the step the designer was working on, wherever reordering has put it.
 */

/** A localStorage stand-in that lists its keys, as the project's scoped store needs. */
function memoryStore(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
}

const steps = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, title: `Step ${i + 1}`, surfaceId: "" }));
const flows: Flow[] = [
  { id: "flow.long", name: "Long", steps: steps(20) },
  { id: "flow.short", name: "Short", steps: steps(3) },
];
const P = "p_project-1";

describe("a journey's place on this device", () => {
  it("is kept by step id and found again wherever the step has moved", () => {
    const store = memoryStore();
    keepPlace(P, { journey: "flow.long", step: "s18", at: 17 }, store);
    expect(keptPlace(P, flows, store)).toEqual({ id: "flow.long", at: 17 });
    // Step 18 moved to step 2 since: the place follows the step, not the number.
    const moved: Flow[] = [{ ...flows[0]!, steps: [flows[0]!.steps[0]!, flows[0]!.steps[17]!, ...flows[0]!.steps.slice(1, 17), ...flows[0]!.steps.slice(18)] }, flows[1]!];
    expect(moved[0]!.steps[1]!.id).toBe("s18");
    expect(keptPlace(P, moved, store)).toEqual({ id: "flow.long", at: 1 });
  });

  it("goes to the step that took a removed step's place, or the new last one", () => {
    const store = memoryStore();
    keepPlace(P, { journey: "flow.long", step: "s18", at: 17 }, store);
    const without = (n: number[]) => [{ ...flows[0]!, steps: flows[0]!.steps.filter((_, i) => !n.includes(i)) }];
    expect(keptPlace(P, without([17]), store)).toEqual({ id: "flow.long", at: 17 });
    expect(keptPlace(P, [{ ...flows[0]!, steps: flows[0]!.steps.slice(0, 5) }], store)).toEqual({ id: "flow.long", at: 4 });
    expect(keptPlace(P, [{ ...flows[0]!, steps: [] }], store)).toEqual({ id: "flow.long", at: 0 });
  });

  it("is nothing for a removed journey, a malformed record, another project or an unsafe project id", () => {
    const store = memoryStore();
    keepPlace(P, { journey: "flow.gone", step: "s1", at: 0 }, store);
    expect(keptPlace(P, flows, store)).toBeNull();
    keepPlace(P, { journey: "flow.short", step: "s2", at: 1 }, store);
    expect(keptPlace("p_other", flows, store)).toBeNull();
    expect(keptPlace("../x", flows, store)).toBeNull();
    keepPlace("../x", { journey: "flow.short", step: "s2", at: 1 }, store);
    expect([...store.data.keys()].every((k) => k.startsWith(`${NAMESPACE}project.${P}.`))).toBe(true);
    const key = [...store.data.keys()][0]!;
    store.data.set(key, "{broken");
    expect(keptPlace(P, flows, store)).toBeNull();
    store.data.set(key, JSON.stringify({ schema: "composer.experimental.workspace/journeyPlace", version: 1, data: { place: { journey: "flow.short", step: "s2", at: 1, title: "x" } } }));
    expect(keptPlace(P, flows, store)).toBeNull();
  });

  it("is forgotten when Build leaves the journey, and goes with the project when it is deleted", async () => {
    const store = memoryStore();
    keepPlace(P, { journey: "flow.short", step: "s2", at: 1 }, store);
    forgetPlace(P, store);
    expect(keptPlace(P, flows, store)).toBeNull();
    keepPlace(P, { journey: "flow.short", step: "s2", at: 1 }, store);
    expect(store.data.size).toBe(1);
    expect(await removeProjectRecords(store, P, async () => {})).toBe(1);
    expect(store.data.size).toBe(0);
  });

  it("never throws when the device refuses storage", () => {
    const refusing = { ...memoryStore(), getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("QuotaExceededError"); } };
    expect(() => keepPlace(P, { journey: "flow.short", step: "s2", at: 1 }, refusing)).not.toThrow();
    expect(keptPlace(P, flows, refusing)).toBeNull();
    expect(keptPlace(P, flows, null)).toBeNull();
  });
});
