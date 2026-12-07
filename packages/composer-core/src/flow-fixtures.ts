/**
 * The flow shape's cases, shared by its two gates (V5.0, D4): composer-core's `flowSchema` (the strict manifest and
 * the agent's save-flow route) and the browser's hand-rolled `parseFlow` (apps/composer/app/flows.ts, which the
 * default build ships). Both suites read this one list, so the two rules cannot drift apart unnoticed.
 *
 * Test data only: exported through the package's `./flow-fixtures` path, never from its index.
 */

export interface FlowShapeCase {
  name: string;
  value: unknown;
}

/** Accepted cases, with what each parses to (unknown keys are dropped, never refused). */
export const FLOW_SHAPE_ACCEPTED: Array<FlowShapeCase & { parsed: unknown }> = [
  {
    name: "a step with its sentence",
    value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: "Invite a teammate by email." }] },
    parsed: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: "Invite a teammate by email." }] },
  },
  {
    name: "a waiting step with its sentence (the outline's goal, before its screen is built)",
    value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "", description: "Choose how they hear about changes." }] },
    parsed: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "", description: "Choose how they hear about changes." }] },
  },
  {
    name: "an empty sentence is kept as it is",
    value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: "" }] },
    parsed: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: "" }] },
  },
  {
    name: "every optional step field together, and an unknown key dropped",
    value: {
      id: "flow.a",
      name: "A",
      description: "The journey's own sentence.",
      steps: [
        { id: "step.a", title: "A", surfaceId: "ex.a", description: "First.", advanceOn: ["confirm"], on: [{ event: "confirm", to: "step.b" }], terminal: false, colour: "red" },
        { id: "step.b", title: "B", surfaceId: "ex.b", terminal: true },
      ],
    },
    parsed: {
      id: "flow.a",
      name: "A",
      description: "The journey's own sentence.",
      steps: [
        { id: "step.a", title: "A", surfaceId: "ex.a", description: "First.", advanceOn: ["confirm"], on: [{ event: "confirm", to: "step.b" }], terminal: false },
        { id: "step.b", title: "B", surfaceId: "ex.b", terminal: true },
      ],
    },
  },
  {
    name: "a step without a sentence stays without one",
    value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a" }] },
    parsed: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a" }] },
  },
];

/** Refused cases: a wrong type anywhere refuses the whole flow. */
export const FLOW_SHAPE_REFUSED: FlowShapeCase[] = [
  { name: "a sentence that is a number", value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: 42 }] } },
  { name: "a sentence that is a list", value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: ["First."] }] } },
  { name: "a sentence that is null", value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", surfaceId: "ex.a", description: null }] } },
  { name: "a step without a surfaceId", value: { id: "flow.a", name: "A", steps: [{ id: "step.a", title: "A", description: "First." }] } },
  { name: "a flow description that is a number", value: { id: "flow.a", name: "A", steps: [], description: 42 } },
];
