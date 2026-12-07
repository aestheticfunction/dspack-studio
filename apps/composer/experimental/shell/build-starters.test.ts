import { describe, expect, it } from "vitest";
import { flowPlanSourceNote, planDeterministic, scriptedReplaySource } from "@dspack-studio/composer-core";
import { REFERENCES } from "../../app/demo-data";
import { browserEmit } from "../../app/validation";
import { JOURNEYS, journeyPlan, journeyStarters, screenStarters } from "./build-starters";

const shadcn = REFERENCES.shadcn!.contract;
const astryx = REFERENCES.astryx!.contract;

/** Whether a replay for this purpose can be drawn: emitted as a build's result is. */
const drawable = (reference: "shadcn" | "astryx", intent: string) => {
  const { contract, profile } = REFERENCES[reference]!;
  const surface = (scriptedReplaySource(contract.examples as never[], intent)!.example as { surface: unknown }).surface;
  return (browserEmit(contract, profile as Record<string, unknown>, [{ name: intent, surface }]).surfaces[0]?.messages?.length ?? 0) > 0;
};

describe("Build's screen starters (V4)", () => {
  it("offer one worked example per purpose, in the contract's order, for both packaged design systems", () => {
    for (const contract of [shadcn, astryx]) {
      const starters = screenStarters(contract);
      const intents = (contract.intents as Array<{ id: string }>).map((i) => i.id);
      expect(starters.map((s) => s.intent)).toEqual(intents);
      for (const s of starters) {
        expect(s.surface).toBeTruthy();
        expect(s.prompt.trim().length).toBeGreaterThan(0);
        expect(s.intentName).not.toBe(s.intent);
      }
    }
  });

  it("picture exactly the surface a replay for that purpose plays, and name the sample the replay names", () => {
    for (const contract of [shadcn, astryx]) {
      for (const s of screenStarters(contract)) {
        const replay = scriptedReplaySource(contract.examples as never[], s.intent)!;
        expect((replay.example as { surface: unknown }).surface).toBe(s.surface);
        expect(replay.id).toBe(s.exampleId);
        expect(replay.name ?? replay.id).toBe(s.name);
      }
    }
    const invite = screenStarters(shadcn).find((s) => s.exampleId === "ex.invite-teammates-dialog")!;
    expect(invite).toMatchObject({ intent: "overlay-task", name: "Invite teammates dialog", prompt: "a dialog for inviting teammates to the workspace" });
  });

  it("are drawable except where a component cannot be drawn yet: shadcn/ui's members directory and article trail", () => {
    const undrawable = (reference: "shadcn" | "astryx") =>
      screenStarters(REFERENCES[reference]!.contract).filter((s) => !drawable(reference, s.intent)).map((s) => s.exampleId);
    expect(undrawable("shadcn")).toEqual(["ex.workspace-members-directory", "ex.docs-article-trail"]);
    expect(undrawable("astryx")).toEqual([]);
  });

  it("offer nothing for a contract without purposes or examples", () => {
    expect(screenStarters(null)).toEqual([]);
    expect(screenStarters({ intents: [{ id: "a" }], examples: [] })).toEqual([]);
  });

  it("include, for each packaged system, at least one whose brief routes to its own purpose (the walkthrough's prompt)", () => {
    for (const contract of [shadcn, astryx]) {
      const routed = screenStarters(contract).filter((s) => planDeterministic(s.prompt, contract).intent === s.intent);
      expect(routed.length).toBeGreaterThan(0);
    }
  });
});

describe("Build's journey starters (V4)", () => {
  it("name only purposes the design system they were written for has, and are offered only there", () => {
    for (const j of JOURNEYS) {
      const contract = REFERENCES[j.reference]!.contract;
      const have = new Set((contract.intents as Array<{ id: string }>).map((i) => i.id));
      expect(j.steps.length).toBeGreaterThanOrEqual(2);
      for (const s of j.steps) expect(have.has(s.intent)).toBe(true);
    }
    expect(journeyStarters("shadcn", shadcn).map((j) => j.id)).toEqual(["teammate-onboarding", "close-project", "order-follow-up"]);
    // A journey built without a model replays each step's purpose: every one of them can be drawn, so it runs to its end.
    for (const j of JOURNEYS) for (const s of j.steps) expect(drawable(j.reference, s.intent), `${j.id}: ${s.title}`).toBe(true);
    expect(journeyStarters("astryx", astryx).map((j) => j.id)).toEqual(["plan-and-call", "wind-down"]);
    expect(journeyStarters("shadcn", astryx)).toEqual([]);
    expect(journeyStarters(null, shadcn)).toEqual([]);
    expect(journeyStarters("astryx", { intents: [{ id: "scheduling" }] })).toEqual([]);
  });

  it("fill the flow composer with an outline marked as written in advance, never as a model's", () => {
    const plan = journeyPlan(JOURNEYS[0]!);
    expect(plan.source).toBe("scripted");
    expect(flowPlanSourceNote(plan, [])).toContain("no model call");
    plan.steps[0]!.title = "changed";
    expect(JOURNEYS[0]!.steps[0]!.title).toBe("Invite a teammate");
  });
});
