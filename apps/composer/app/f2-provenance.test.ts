import { describe, expect, it } from "vitest";
import { EXAMPLE_SOURCE, exampleCopyEntry, examplesForModel, scriptedReplaySource, sourceSystemOf } from "@dspack-studio/composer-core";
import shadcnContract from "../shadcn-v3-project/shadcn-ui.dspack.json";

/**
 * F2 AND A1 (F2-IMPLEMENTATION.md, tests 13 and 14). F2 edits two shipped examples: both delete confirmations now
 * state `actionVariant: "destructive"` on their alert dialog. A screen kept from one of them BEFORE F2 holds the
 * example as it was. After F2 it is no longer the same surface as its source, so A1's rules must treat it as what it
 * is: the designer's kept screen, played under its own name and sent to a model as new material. Its source record is
 * a claim about where it came from, and is not rewritten.
 *
 * The "before" surfaces are the shipped examples with the one property F2 adds removed, which is exactly what they
 * were on main at 07b6cdf.
 */
type Example = Record<string, any>;
const contract = shadcnContract as unknown as { name: string; version?: string; examples: Example[] };
const system = sourceSystemOf(contract)!;
const byId = (id: string) => contract.examples.find((e) => e.id === id)!;
const dialogOf = (surface: any): any => {
  const find = (n: any): any => (n.component === "alert-dialog" ? n : (n.children ?? []).map(find).find(Boolean));
  return find(surface.root);
};

/** The example's surface as it was before F2: no declared emphasis on its alert dialog. */
function beforeF2(id: string): any {
  const surface = structuredClone(byId(id).surface);
  const dialog = dialogOf(surface);
  if (dialog.props) {
    delete dialog.props.actionVariant;
    if (Object.keys(dialog.props).length === 0) delete dialog.props;
  }
  return surface;
}
const record = (id: string, kind: "example-replay" | "example-copy") => ({ kind, example: { id, name: byId(id).name }, system });
const keptReplay = (id: string, surface: unknown): Example => ({
  id: "ex.chat-1",
  intent: byId(id).intent,
  name: `${byId(id).name} (demo replay)`,
  prompt: byId(id).prompt,
  surface,
  [EXAMPLE_SOURCE]: record(id, "example-replay"),
});
const copy = (id: string, surface: unknown): Example =>
  exampleCopyEntry({ id: "ex.chat-1", intent: byId(id).intent, name: `${byId(id).name} 2`, surface, example: byId(id) as never, system }) as Example;
const named = (examples: Example[], intent: string) => {
  const source = scriptedReplaySource(examples as never, intent);
  return source && { played: String(source.example.id), after: source.id };
};

describe("F2 changed the two delete confirmations", () => {
  it("each shipped example now differs from what it was before F2 by its alert dialog's declared emphasis alone", () => {
    for (const id of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
      expect(dialogOf(byId(id).surface).props?.actionVariant, id).toBe("destructive");
      expect(dialogOf(beforeF2(id)).props?.actionVariant, id).toBeUndefined();
    }
  });
});

describe("test 13: a replay kept before F2 is played under its own name", () => {
  for (const id of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
    it(`${id}: named as itself, and its source record is unchanged`, () => {
      const kept = keptReplay(id, beforeF2(id));
      const was = structuredClone(kept);
      // Its source example comes later in the list here, so the kept screen is the last of its purpose and is played.
      const examples = [...contract.examples.filter((e) => e.intent !== kept.intent), ...contract.examples.filter((e) => e.intent === kept.intent), kept];
      expect(named(examples, kept.intent)).toEqual({ played: "ex.chat-1", after: "ex.chat-1" });
      // Reading and comparing rewrote nothing: the record still says where the screen came from.
      expect(kept).toEqual(was);
      expect(kept[EXAMPLE_SOURCE]).toEqual(record(id, "example-replay"));
    });
  }

  it("a replay kept AFTER F2, unchanged, is still named after its sample (A1's rule holds)", () => {
    const id = "ex.delete-account-confirmation";
    const kept = keptReplay(id, structuredClone(byId(id).surface));
    expect(named([...contract.examples, kept], kept.intent)).toEqual({ played: "ex.chat-1", after: id });
  });
});

describe("test 14: model context", () => {
  it("a copy made before F2 of an example F2 changed is sent as new material", () => {
    for (const id of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
      const old = copy(id, beforeF2(id));
      expect(examplesForModel([...contract.examples, old] as never).map((e: Example) => e.id), id).toContain("ex.chat-1");
    }
  });

  it("an unchanged copy made after F2 is left out, as before", () => {
    const id = "ex.delete-account-confirmation";
    const fresh = copy(id, structuredClone(byId(id).surface));
    expect(examplesForModel([...contract.examples, fresh] as never).map((e: Example) => e.id)).not.toContain("ex.chat-1");
  });

  it("a copy of an example F2 does not touch is still left out", () => {
    for (const id of ["ex.expense-report-form", "ex.order-detail-summary", "ex.invite-teammates-dialog"]) {
      const untouched = copy(id, structuredClone(byId(id).surface));
      expect(examplesForModel([...contract.examples, untouched] as never).map((e: Example) => e.id), id).not.toContain("ex.chat-1");
    }
  });
});
