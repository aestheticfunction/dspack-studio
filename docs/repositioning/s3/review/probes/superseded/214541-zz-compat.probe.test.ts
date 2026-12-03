/** Independent S3 review (untracked): the shared description and the step check against the code they replaced (copied from the base). */
import { expect, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { describeGuard } from "../compositions/expand";
import { requiredSidecarVersion, type CompositionDefinition } from "../compositions/schema";
import { ESTIMATE_TASK, HOTEL_TASK, unmet, selectFor, type DiscoveredComposition, type StepRequirement } from "../tasks";
import { declarationsOf, describeComposition, stepReadiness } from "./index";

type Json = Record<string, any>;
const PINS = { contractSha256: "a".repeat(64), profileSha256: "b".repeat(64), toolchainSha256: "c".repeat(64), interactionSha256: "d".repeat(64), compositionSha256: "e".repeat(64) };
/** The browser's description as it was at the base (apps/composer/experimental/workspace/discovery.ts, f3c1f2a). */
function oldDescribe(c: CompositionDefinition, pins: typeof PINS, examples: boolean): DiscoveredComposition {
  return {
    reference: { composition: c.id, version: c.version, definitionSha256: pins.compositionSha256 },
    title: c.name,
    purpose: c.summary,
    compatibility: { compositionsSidecar: requiredSidecarVersion(c), contractSha256: pins.contractSha256, profileSha256: pins.profileSha256, toolchainSha256: pins.toolchainSha256, interactionSha256: pins.interactionSha256 },
    data: [...c.parameters, ...c.data].map((p) => { const spec = p as Json; return { name: String(spec.name), type: String(spec.type), required: !!spec.required, ...(typeof spec.description === "string" ? { description: spec.description } : {}) }; }),
    inputs: c.inputs.map((i) => ({ name: i.name, kind: i.kind, required: !!i.required, private: !!i.sensitive })),
    actions: c.actions.map((a) => ({ name: a.name, sentFrom: [...a.states], sends: Object.keys(a.payload ?? {}), carriesInputs: [...(a.carries ?? [])], consequential: !!a.consequential, intendedNext: [...(a.leadsTo ?? [])] })),
    states: c.states.map((s) => ({ id: s.id, ...(s.title ? { title: s.title } : {}), ...(s.description ? { description: s.description } : {}), purpose: s.purpose, shownWhen: describeGuard(s.guard) })),
    ...(examples ? { examples: c.scenarios.filter((s) => s.expect === "ok").map((s) => ({ id: s.id, ...(s.title ? { title: s.title } : {}), data: structuredClone(s.data) as Json, ...(s.state ? { state: s.state } : {}) })) } : {}),
  } as DiscoveredComposition;
}
/** The step check in words, as it was at the base (tasks/contract.ts, f3c1f2a). */
function oldUnmet(d: DiscoveredComposition, req: StepRequirement): string[] {
  const out: string[] = [];
  const data = new Set(d.data.map((x) => x.name));
  for (const n of req.data) if (!data.has(n)) out.push(`it declares no “${n}” data`);
  for (const i of req.inputs ?? []) { const found = d.inputs.find((x) => x.name === i.name); if (!found) out.push(`it declares no “${i.name}” input`); else if (i.private && !found.private) out.push(`its “${i.name}” input is not private`); }
  for (const a of req.actions) {
    const found = d.actions.find((x) => x.name === a.name);
    if (!found) { out.push(`it declares no “${a.name}” action`); continue; }
    for (const c of a.carries ?? []) if (!found.carriesInputs.includes(c)) out.push(`“${a.name}” does not carry “${c}”`);
    for (const k of a.sends ?? []) if (!found.sends.includes(k)) out.push(`“${a.name}” does not send “${k}”`);
    if (a.consequential && !found.consequential) out.push(`“${a.name}” is not declared consequential, so it would not be confirmed before it runs`);
  }
  return out;
}
it("compat", () => {
  const defs = (sidecar as Json).compositions as CompositionDefinition[];
  let same = 0, pairs = 0, pairsSame = 0;
  for (const c of defs) for (const ex of [false, true]) { expect(JSON.stringify(describeComposition(c, PINS.compositionSha256, PINS, { examples: ex }))).toBe(JSON.stringify(oldDescribe(c, PINS, ex))); same++; }
  const described = defs.map((c) => describeComposition(c, PINS.compositionSha256, PINS));
  const steps = [...Object.values(HOTEL_TASK.contract.steps), ...Object.values(ESTIMATE_TASK.contract.steps)] as StepRequirement[];
  const outcomes: string[] = [];
  for (const req of steps) {
    for (const d of described) { pairs++; if (JSON.stringify(unmet(d, req)) === JSON.stringify(oldUnmet(d, req))) pairsSame++; }
    const s = selectFor({ compositions: described }, req, req.title);
    const r = stepReadiness({ compositions: described }, req, req.title);
    outcomes.push(`${req.title}: selectFor ${s.ok ? `${s.chosen.reference.composition}@${s.chosen.reference.version}` : "none"} / stepReadiness ${r.ok ? `${r.chosen.composition}@${r.chosen.version}` : r.code}`);
    expect(r.ok).toBe(s.ok);
  }
  console.info(`COMPAT descriptions identical to the base's: ${same} of ${defs.length * 2} | unmet() identical to the base's: ${pairsSame} of ${pairs} | declarationsOf keys: ${Object.keys(declarationsOf(defs[0]!)).join(",")}`);
  for (const o of outcomes) console.info("COMPAT", o);
  expect(pairsSame).toBe(pairs);
});
