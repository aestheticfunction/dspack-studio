import { describe, expect, it } from "vitest";
import { exampleSourceOf } from "@dspack-studio/composer-core";
import { sourceLine, type SourceLookup } from "./provenance";

/**
 * A1, tests 2 and 11: the Inspector's line about where a kept screen came from. It is read from the stored record, so it
 * survives a reload and the source's renaming or removal; it never says the screen is the same as its source, and says
 * when they differ. A record kept before A1 (the description's sentence) reads as it always did.
 */
const surface = (text: string) => ({ dspackSurface: "0.1", system: "shadcn/ui", intent: "i", root: { component: "card", text } });
const system = { name: "shadcn/ui", version: "3.2.0" };
const example = { id: "ex.notification-preferences", name: "Notification preferences", surface: surface("Notify me"), reference: true };
const record = (kind: string, name = example.name, id = example.id) => ({ kind, example: { id, name }, system });
const screenOf = (entry: Record<string, unknown>) => ({ reference: false, surface: entry.surface, source: exampleSourceOf(entry) });
const lookupOf = (...items: Array<{ id: string; name: string; surface: unknown; reference: boolean }>): SourceLookup => (id) => items.find((s) => s.id === id);
const line = (entry: Record<string, unknown>, lookup: SourceLookup) => sourceLine(screenOf(entry), lookup, "shadcn/ui");

describe("A1: the Inspector's source line", () => {
  it("a copy names the example it was made from", () => {
    const copy = { surface: example.surface, "x-source": record("example-copy") };
    expect(line(copy, lookupOf(example))).toBe("Made from the shadcn/ui example “Notification preferences”.");
  });

  it("says when the copy and its example differ now, without saying which changed", () => {
    const copy = { surface: surface("Notify me by text"), "x-source": record("example-copy") };
    expect(line(copy, lookupOf(example))).toBe("Made from the shadcn/ui example “Notification preferences”. It differs from that example now.");
  });

  it("names a renamed example by its recorded name and its current one", () => {
    const copy = { surface: example.surface, "x-source": record("example-copy") };
    expect(line(copy, lookupOf({ ...example, name: "Alerts" }))).toBe("Made from the shadcn/ui example “Notification preferences” (now “Alerts”).");
  });

  it("still names a removed example from the record, with the design system's version, and says it is gone", () => {
    const copy = { surface: example.surface, "x-source": record("example-copy") };
    expect(line(copy, lookupOf())).toBe("Made from the shadcn/ui 3.2.0 example “Notification preferences”, which is no longer in this project.");
  });

  it("a kept demo replay says so, of an example or of one of the designer's own screens", () => {
    const kept = { surface: example.surface, "x-source": record("example-replay") };
    expect(line(kept, lookupOf(example))).toBe("Kept from a demo replay of the shadcn/ui example “Notification preferences”.");
    const own = { id: "ex.chat-1", name: "Alerts, my version", surface: surface("Alerts"), reference: false };
    const ofOwn = { surface: own.surface, "x-source": record("example-replay", own.name, own.id) };
    expect(line(ofOwn, lookupOf(own))).toBe("Kept from a demo replay of your screen “Alerts, my version”.");
    expect(line({ ...ofOwn, surface: surface("Changed") }, lookupOf(own))).toBe("Kept from a demo replay of your screen “Alerts, my version”. It differs from that screen now.");
    expect(line(kept, lookupOf())).toBe("Kept from a demo replay of “Notification preferences” (shadcn/ui 3.2.0), which is no longer in this project.");
  });

  it("a record kept before A1 reads exactly as it always did", () => {
    const legacy = { surface: example.surface, description: "Saved from a demo replay of ex.notification-preferences. It was not generated from a request." };
    expect(line(legacy, lookupOf(example))).toBe("From the shadcn/ui example “Notification preferences”");
    expect(line(legacy, lookupOf())).toBe("From one of shadcn/ui’s examples");
  });

  it("says nothing for an example, or for a screen with no source", () => {
    expect(sourceLine({ reference: true, surface: example.surface, source: null }, lookupOf(example), "shadcn/ui")).toBeNull();
    expect(line({ surface: surface("Mine") }, lookupOf(example))).toBeNull();
  });
});
