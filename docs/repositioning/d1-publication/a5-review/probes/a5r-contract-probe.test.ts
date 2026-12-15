/**
 * A5 INDEPENDENT REVIEW PROBE (reviewer's; not part of the candidate). R9: what an agent is told about a composition,
 * against what the designer declared, what the simulation says in words, what its form draws, and what the governed
 * host accepts. Real loader, approval, discovery, describeComposition and resolve(); a project context, as the
 * candidate's own tests build it. Prints a comparison; asserts only what is observed, so it documents rather than
 * judges. Also: parameters, and a pressed action explained against a different composition's definition.
 */
import { validateInstanceInput, type CompositionDefinition, type Host } from "@dspack-studio/composer-core/compositions";
import { describeComposition } from "@dspack-studio/composer-core/discovery";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { discover, resolve, type DiscoveryContext } from "./discovery";
import { describedInWords, fillIssues, wouldSend } from "./project-agents";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";

type Json = Record<string, any>;
beforeAll(() => void vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));

function memory(): KeyValueStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, String(v)), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null } as KeyValueStore;
}
const P: WorkspaceContext = { kind: "project", id: "a5r00000-0000-4000-8000-000000000001", name: "Review", referenceId: "astryx" };

/** The richest shape A4 authors: text, number, true-or-false and a list of items with a text and a number; one optional text. */
const RICH = (): CompositionDefinition =>
  ({
    id: "rich-slots",
    version: 1,
    status: "draft",
    name: "Consultation slots",
    summary: "Open consultation slots, each with its time and seats.",
    parameters: [],
    data: [
      { name: "heading", type: "string", required: true, minLength: 1, maxLength: 80, description: "Shown at the top" },
      { name: "seatsLeft", type: "integer", required: true, minimum: 0, maximum: 99 },
      { name: "remote", type: "boolean" },
      { name: "slots", type: "array", required: true, maxItems: 3, items: { type: "object", props: [{ name: "time", type: "string", required: true, minLength: 1, maxLength: 20 }, { name: "seats", type: "integer", minimum: 1, maximum: 9 }] } },
      { name: "venue", type: "string", maxLength: 40 },
    ],
    inputs: [],
    actions: [],
    states: [
      {
        id: "start",
        purpose: "scheduling",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", id: "title", props: { type: "display-3" }, text: { $prop: "heading" } },
            { component: "text", text: { $concat: [{ $prop: "seatsLeft" }, " seats left"] } },
            { $each: "slots", as: "slot", children: [{ component: "card", children: [{ component: "text", text: { $prop: "slot.time" } }] }] },
          ],
        },
      },
    ],
    scenarios: [{ id: "two", title: "Two slots", data: { heading: "Open slots", seatsLeft: 4, slots: [{ time: "Tue 10:00", seats: 2 }, { time: "Fri 09:30" }] }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/** A declared parameter (as a promoted block may carry): what an agent is told, and what resolve() lets it pass. */
const PARAM = (required: boolean): CompositionDefinition =>
  ({
    id: required ? "param-required" : "param-optional",
    version: 1,
    status: "draft",
    name: required ? "Titled notice (required title)" : "Titled notice",
    summary: "A notice with a title parameter and a body.",
    parameters: [{ name: "title", type: "string", maxLength: 60, ...(required ? { required: true } : {}) }],
    data: [{ name: "body", type: "string", required: true, minLength: 1, maxLength: 80 }],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: "scheduling", guard: { always: true }, template: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: { $prop: "title", default: "Notice" } }, { component: "text", text: { $prop: "body" } }] } }],
    scenarios: [{ id: "one", title: "One", data: { body: "Hello" }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

async function project(drafts: CompositionDefinition[]): Promise<{ loaded: LoadedLibrary; ctx: DiscoveryContext; approveIssues: string[] }> {
  const store = scopedStore(memory(), P) as KeyValueStore;
  const shared = sharedMemory();
  expect(writeRecord("drafts", { drafts: drafts as never }, store).ok).toBe(true);
  let loaded = await loadLibrary(store, { binding: bindingFor(P) });
  const approveIssues: string[] = [...loaded.issues.map((i) => JSON.stringify(i))];
  const governor = await governorFor("none", undefined, "0.9.1", bindingFor(P));
  for (const d of drafts) {
    const v = loaded.library.get(d.id, 1);
    if (!v) continue;
    const r = await approveVersion(loaded, governor, d.id, 1, await checkVersion(governor, v, null), store, memoryAuthority(shared));
    if (!r.ok) approveIssues.push(`${d.id}: ${r.reason}`);
    else loaded = r.loaded;
  }
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, approveIssues, ctx: { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])) } };
}

const out = (label: string, v: unknown) => console.log(`\n### ${label}\n${typeof v === "string" ? v : JSON.stringify(v, null, 2)}`);

describe("A5 review R9: the agent-facing contract against the declarations", () => {
  it("a list's item fields, constraints and limits: declared, described, said, drawn and accepted", async () => {
    const { ctx, approveIssues, loaded } = await project([RICH()]);
    out("approval issues (expect none)", approveIssues);
    const found = await discover(ctx);
    out("eligible", found.eligible.map((d) => `${d.reference.composition}@${d.reference.version}`));
    const d = found.eligible.find((x) => x.reference.composition === "rich-slots")!;
    expect(d).toBeTruthy();
    const def = loaded.library.get("rich-slots", 1)!;
    out("1. designer-authored definition: data", def.data);
    out("2. discovery's machine-readable description (what an agent receives): data", d.data);
    out("3. the simulation's words (describedInWords): data", describedInWords(d).data);
    const machine = JSON.stringify(d);
    const presence = {
      "scalar type (string/integer/boolean/array)": d.data.map((f) => `${f.name}:${f.type}`).join(", "),
      "required / optional": d.data.map((f) => `${f.name}:${f.required}`).join(", "),
      "minLength/maxLength (heading 1..80)": /maxLength|minLength/.test(machine),
      "minimum/maximum (seatsLeft 0..99)": /minimum|maximum/.test(machine),
      "list limit maxItems (slots 3)": /maxItems/.test(machine),
      "list item field names (time, seats)": /"time"|"seats"/.test(machine),
      "list item types / requiredness": /props|items/.test(machine),
      "description text (heading)": machine.includes("Shown at the top"),
      "examples (not asked)": "examples" in d,
    };
    out("presence in what an agent receives", presence);
    const withExamples = (await discover(ctx, { examples: true })).eligible.find((x) => x.reference.composition === "rich-slots")!;
    out("with examples asked for (local evaluation only): examples", withExamples.examples);

    // 5. What the governed host accepts, case by case; and whether an agent could have known beforehand.
    const ref = d.reference;
    const cases: Array<[string, Json]> = [
      ["valid, two items", { heading: "Open", seatsLeft: 4, slots: [{ time: "Tue", seats: 2 }, { time: "Fri" }] }],
      ["item without its required time", { heading: "Open", seatsLeft: 4, slots: [{ seats: 2 }] }],
      ["item seats 0 (below its minimum 1)", { heading: "Open", seatsLeft: 4, slots: [{ time: "Tue", seats: 0 }] }],
      ["item with an undeclared field", { heading: "Open", seatsLeft: 4, slots: [{ time: "Tue", room: "2" }] }],
      ["four items (above maxItems 3)", { heading: "Open", seatsLeft: 4, slots: [{ time: "a" }, { time: "b" }, { time: "c" }, { time: "d" }] }],
      ["item as a plain string", { heading: "Open", seatsLeft: 4, slots: ["Tue 10:00"] }],
      ["seatsLeft 100 (above maximum 99)", { heading: "Open", seatsLeft: 100, slots: [] }],
      ["heading of 81 characters", { heading: "x".repeat(81), seatsLeft: 1, slots: [] }],
    ];
    const accepted: Json[] = [];
    for (const [label, data] of cases) {
      const r = await resolve(ctx, ref, { data });
      accepted.push({ case: label, host: r.ok ? "drawn" : `refused (${(r as Json).stage ?? r.code}): ${r.reason}`, dataChecks: fillIssues(def, data) });
    }
    out("5. governed host acceptance (resolve) and the data checks' words", accepted);
    expect(accepted[0]!.host).toBe("drawn");
  });

  it("parameters: what an agent is told, what the simulation says, and what resolve() lets an agent pass", async () => {
    const { ctx, approveIssues, loaded } = await project([PARAM(false), PARAM(true)]);
    out("approval issues", approveIssues);
    const found = await discover(ctx);
    out("eligible", found.eligible.map((d) => `${d.reference.composition}@${d.reference.version}`));
    out("excluded", found.excluded.map((x) => ({ ref: `${x.reference.composition}@${x.reference.version}`, reasons: x.reasons })));
    for (const id of ["param-optional", "param-required"]) {
      const d = found.eligible.find((x) => x.reference.composition === id);
      if (!d) {
        out(`${id}: not eligible`, "");
        continue;
      }
      const def = loaded.library.get(id, 1)!;
      out(`${id}: definition parameters / data`, { parameters: def.parameters, data: def.data });
      out(`${id}: agent-facing data (parameters merged in)`, d.data);
      out(`${id}: the simulation's words, under "Data an agent supplies"`, describedInWords(d).data);
      out(`${id}: the simulation's form draws (definition.data only)`, def.data.map((f) => f.name));
      const asData = await resolve(ctx, d.reference, { data: { body: "Hello", title: "From the agent" } });
      const without = await resolve(ctx, d.reference, { data: { body: "Hello" } });
      out(`${id}: resolve with the parameter supplied as data`, asData.ok ? "drawn" : { code: asData.code, stage: (asData as Json).stage, reason: asData.reason });
      out(`${id}: resolve without it`, without.ok ? `drawn: ${JSON.stringify(without.messages).includes("Notice") ? "with its default title" : "(no default title)"}` : { code: without.code, stage: (without as Json).stage, reason: without.reason });
      out(`${id}: validateInstanceInput(c, {}, {body, title})`, validateInstanceInput(def, {}, { body: "Hello", title: "x" }));
    }
  });

  it("an action explained against another composition's definition (what the simulation would say if the two were mismatched)", () => {
    const A = { ...RICH(), id: "a", actions: [{ name: "book", node: "book", states: ["start"], consequential: true }] } as unknown as CompositionDefinition;
    const B = { ...PARAM(false), id: "b", actions: [] } as unknown as CompositionDefinition;
    const event = { name: "book", surfaceId: "s", sourceComponentId: "book", context: {} };
    out("against its own definition (A)", wouldSend(A, event, "Book a slot"));
    out("against the other composition's definition (B)", wouldSend(B, event, "Book a slot"));
    expect(wouldSend(A, event, null).consequential).toBe(true);
    expect(wouldSend(B, event, null).consequential).toBe(false);
  });

  it("describeComposition is a pure function of the definition: the same answer as discovery's", async () => {
    const { ctx, loaded } = await project([RICH()]);
    const d = (await discover(ctx)).eligible[0]!;
    const direct = describeComposition(loaded.library.get("rich-slots", 1)!, d.reference.definitionSha256, d.compatibility as never);
    expect(direct.data).toEqual(d.data);
  });
});
