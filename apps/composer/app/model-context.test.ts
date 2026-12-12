import { describe, expect, it } from "vitest";
import { compileContext } from "@aestheticfunction/dspack-gen/core";
import { acceptedExampleEntry, exampleCopyEntry, examplesForModel, sourceSystemOf } from "@dspack-studio/composer-core";
import shadcnContract from "../shadcn-v3-project/shadcn-ui.dspack.json";

/**
 * A1, test 10: what a model is sent when a project holds copies of an example. The fixture is the V6b review's
 * (`v6b-review/evidence/out/p22-model-context.txt`): shadcn/ui's expense report form, made the designer's screen zero,
 * one and two times, then a request of the same purpose. dspack-gen's own context compiler builds the few-shot pairs,
 * as it does inside `runPipeline`; the final user turn is the one the review recorded. Every caller that reaches a model
 * passes the contract's examples through `examplesForModel` first, so these numbers are what the model receives.
 */
type Example = Record<string, any>;
const contract = shadcnContract as unknown as { name: string; version?: string; examples: Example[] };
const expense = contract.examples.find((e) => e.id === "ex.expense-report-form")!;
const system = sourceSystemOf(contract)!;
const FINAL = { role: "user", content: "A structured-input surface." };

const copy = (n: number, surface: unknown = expense.surface): Example =>
  exampleCopyEntry({ id: `ex.chat-${n}`, intent: expense.intent, name: `${expense.name} ${n + 1}`, surface, example: expense as never, system }) as Example;
const sent = (examples: Example[], filter: boolean) => {
  const context = compileContext({ ...contract, examples: filter ? examplesForModel(examples as never) : examples } as never, expense.intent);
  const messages = [...context.fewshot, FINAL];
  return { messages: messages.length, chars: JSON.stringify(messages).length, system: context.system, fewshot: context.fewshot };
};

describe("A1, test 10: unchanged copies are not sent to a model again", () => {
  it("reproduces the review's fixture without the rule: 3,405, 6,753 and 10,101 characters", () => {
    expect(sent(contract.examples, false)).toMatchObject({ messages: 3, chars: 3405 });
    expect(sent([...contract.examples, copy(1)], false)).toMatchObject({ messages: 5, chars: 6753 });
    expect(sent([...contract.examples, copy(1), copy(2)], false)).toMatchObject({ messages: 7, chars: 10101 });
  });

  it("with the rule, zero, one and two unchanged copies all send what no copy sends", () => {
    const none = sent(contract.examples, true);
    expect(none).toMatchObject({ messages: 3, chars: 3405 });
    for (const examples of [[...contract.examples, copy(1)], [...contract.examples, copy(1), copy(2)]]) {
      const withCopies = sent(examples, true);
      expect(withCopies).toMatchObject({ messages: 3, chars: 3405 });
      expect(withCopies.fewshot).toEqual(none.fewshot);
      expect(withCopies.system).toBe(none.system);
    }
  });

  it("a copy the designer changed is new material, and is sent", () => {
    const changed = structuredClone(expense.surface);
    changed.root.children = [...changed.root.children].reverse();
    const result = sent([...contract.examples, copy(1, changed)], true);
    expect(result.messages).toBe(5);
    expect(result.chars).toBeGreaterThan(3405);
    expect(result.fewshot.at(-1)?.content).toBe(JSON.stringify(changed));
  });

  it("an unchanged copy kept before A1, recorded only in its description, is left out too", () => {
    const legacy = { ...acceptedExampleEntry({ id: "ex.chat-1", intent: expense.intent, thread: [{ prompt: expense.prompt, applied: false }], surface: expense.surface, root: expense as never }), name: `${expense.name} 2` };
    expect(legacy.description).toMatch(/^Saved from a demo replay of ex\.expense-report-form\./);
    expect(sent([...contract.examples, legacy as Example], true)).toMatchObject({ messages: 3, chars: 3405 });
  });

  it("an unchanged kept replay is left out, and so is a second generation of it", () => {
    const kept = acceptedExampleEntry({ id: "ex.chat-1", intent: expense.intent, thread: [{ prompt: expense.prompt, applied: false }], surface: expense.surface, root: expense as never, system });
    const again = acceptedExampleEntry({ id: "ex.chat-2", intent: expense.intent, thread: [{ prompt: expense.prompt, applied: false }], surface: expense.surface, root: kept as never, system });
    expect(kept["x-source"]).toMatchObject({ kind: "example-replay" });
    expect(sent([...contract.examples, kept as Example, again as Example], true)).toMatchObject({ messages: 3, chars: 3405 });
  });
});
