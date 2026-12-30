/**
 * A synthetic Worker in this process: the whole plan runs against it at no cost and with no network. It reads a request
 * and makes its reply with the Worker's own code (propose.mjs readProposal, callModel, written, failed), as the pilot
 * Worker does, around a model that answers from the contract's worked examples.
 *
 * NOTHING IT RETURNS IS A RESULT. Its answers are scripted to walk the paths a run has to record: a first attempt that
 * breaks a governance rule and is repaired, an answer that is not JSON and the Worker's own retry, a plan that names a
 * missing capability, a build that never passes, and a journey. Its token counts are the text's length over four, and
 * twice as much again as thinking on every model but the baseline; its times are nothing.
 */
import { flowPlanDeterministic, markScriptedRefinement, planDeterministic } from "@dspack-studio/composer-core";
import { BASELINE } from "../../../../apps/composer/worker/pilot/config.mjs";
import { callModel, failed, readProposal, written } from "../../../../apps/composer/worker/propose.mjs";
import { exampleFor } from "../arms";
import type { LoadedReference } from "../references";

type Json = Record<string, any>;
interface ModelInput {
  system: string;
  messages: Array<{ role: string; content: string }>;
}

const DESTRUCTIVE = "destructive-action";
const REPAIR = /^Your surface (violates|uses)/;

/** The scripted model, as the AI binding returns an answer. */
export function stubModel({ reference, model }: { reference: LoadedReference; model: string }): { run(model: string, input: ModelInput): Promise<Json> } {
  /** How often each opening of a goal has been asked for, so that one repetition can differ from the next. */
  const asked = new Map<string, number>();
  const nth = (key: string) => asked.set(key, (asked.get(key) ?? 0) + 1).get(key)!;

  function answer({ system, messages }: ModelInput): string {
    const schema = JSON.parse(system.slice(system.lastIndexOf("JSON Schema:\n") + "JSON Schema:\n".length)) as Json;
    const last = messages.at(-1)!.content;
    if (schema.properties?.steps) {
      const { name, steps } = flowPlanDeterministic(last, reference.contract);
      return JSON.stringify({ name, steps: steps.map(({ title, goal, intent }) => ({ title, goal, intent })) });
    }
    if (!schema.$defs) {
      const gap = last.includes("operation progress interface");
      // A confirmation is planned as one, so that the destructive-action rule is met on both design systems.
      const intent = last.includes("reusable confirmation interface") ? DESTRUCTIVE : planDeterministic(last, reference.contract).intent;
      return JSON.stringify({ intent, restated: "synthetic", feasible: !gap, ...(gap ? { missingCapability: "an indeterminate progress indicator" } : {}), reason: "synthetic" });
    }
    const intent = String(schema.properties?.intent?.const);
    const good = exampleFor(reference, intent) as Json;
    const broken = { ...good, root: { component: "nothing-in-the-contract" } };
    const repair = REPAIR.test(last);
    const goal = [...messages].reverse().find((m) => m.role === "user" && !REPAIR.test(m.content))!.content;
    // The second time the estimate is asked for, no attempt passes.
    if (goal.startsWith("An estimate detail workspace")) return JSON.stringify((repair ? asked.get("estimate")! : nth("estimate")) === 2 ? broken : good);
    // The first answer to the project workspace is not JSON.
    if (goal.startsWith("A project detail workspace") && nth("project") === 1) return "Here is the screen you asked for.";
    const prior = messages.at(-2);
    if (!repair && prior?.role === "assistant" && /^(Make|Add|Remove) /.test(goal)) {
      const changed = JSON.parse(prior.content) as Json;
      markScriptedRefinement(changed);
      return JSON.stringify(changed);
    }
    return JSON.stringify(intent === DESTRUCTIVE && !repair ? { ...good, root: { component: (good.root as Json).component } } : good);
  }

  return {
    async run(_model: string, input: ModelInput) {
      const text = answer(input);
      const tokens = (s: string) => Math.ceil(s.length / 4);
      const written = tokens(text) * (model === BASELINE ? 1 : 3);
      return {
        model: model.replace(/^anthropic\//, "").replace(/\./g, "-"),
        content: [{ type: "text", text }],
        usage: { input_tokens: tokens(input.system) + input.messages.reduce((a, m) => a + tokens(m.content), 0), output_tokens: written },
      };
    },
  };
}

export function stubWorker(options: { reference: LoadedReference; model: string }): typeof fetch {
  const { model } = options;
  const ai = stubModel(options);
  return (async (url: string, init: RequestInit) => {
    const read = (await readProposal(new Request(url, init))) as Json;
    if (read.refused) return read.refused;
    try {
      return written(await callModel({ AI: ai } as never, model, read.request, read.maxCalls));
    } catch (error) {
      return failed(error);
    }
  }) as typeof fetch;
}
