/** A4 INDEPENDENT REVIEW PROBE 5: corrects probe 1's bool-string case (probe 1 used the reserved name "b"). */
import { afterAll, it } from "vitest";
import { writeFileSync } from "node:fs";
import { declareDataField, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
const OUT: string[] = [];
afterAll(() => writeFileSync("/tmp/claude-0/s/411229861748/scratchpad/probe-5.txt", OUT.join("\n") + "\n"));
const base = (): CompositionDefinition => ({ id: "probe", version: 1, status: "draft", name: "Probe", summary: "Probe.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "s", purpose: "scheduling", guard: { always: true }, template: { component: "card", children: [] } }], scenarios: [{ id: "a", data: {} }, { id: "b2", data: {}, expect: "refused", refusedBy: "data" }] } as never);
it("a true-or-false field given text, a number, or nothing", () => {
  for (const [label, value] of [["string", "yes"], ["number", 1], ["null", null], ["true", true], ["false", false]] as const) {
    const d = base();
    const before = JSON.stringify(d);
    const r = declareDataField(d, { name: "flagB", kind: "boolean", required: true }, value as never);
    const ok = label === "true" || label === "false" ? r.ok && d.scenarios.every((s) => (s.data as Record<string, unknown>).flagB === value) : !r.ok && JSON.stringify(d) === before;
    OUT.push(`${ok ? "PASS" : "FAIL"} A.bool.${label}: ${JSON.stringify(r)}`);
  }
});
