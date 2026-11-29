import { describe, expect, it } from "vitest";
import { instancesFor, messageProtocol } from "./protocol";

const batch = (version: unknown, n = 2) => Array.from({ length: n }, (_, i) => ({ version, updateComponents: { surfaceId: "s", components: [{ id: `c${i}` }] } }));

describe("messageProtocol: the catalog version a batch of messages is in", () => {
  it("reads the version every message declares", () => {
    expect(messageProtocol(batch("v0.9"))).toEqual({ version: "0.9.1" });
    expect(messageProtocol(batch("1.0"))).toEqual({ version: "1.0" });
  });
  it("refuses a missing, unknown or mixed version, and an empty batch", () => {
    expect(messageProtocol(batch(undefined))).toEqual({ refused: "unsupported message protocol version null" });
    expect(messageProtocol(batch("v0.8"))).toEqual({ refused: 'unsupported message protocol version "v0.8"' });
    expect(messageProtocol(batch("0.9.1"))).toEqual({ refused: 'unsupported message protocol version "0.9.1"' });
    expect(messageProtocol([...batch("v0.9", 1), ...batch("1.0", 1)])).toEqual({ refused: 'the messages mix protocol versions ("v0.9", "1.0")' });
    expect(messageProtocol([])).toEqual({ refused: "no messages to gate" });
  });
});

describe("instancesFor: what each catalog version's instance gate receives", () => {
  it("the messages for their own version, nothing for the other", () => {
    const v09 = batch("v0.9");
    expect(instancesFor("0.9.1", v09)).toEqual({ messages: v09 });
    expect(instancesFor("1.0", v09)).toBeUndefined();
    const v10 = batch("1.0");
    expect(instancesFor("1.0", v10)).toEqual({ messages: v10 });
    expect(instancesFor("0.9.1", v10)).toBeUndefined();
  });
  it("the empty batch, as before, when nothing was emitted; nothing for a refused protocol", () => {
    expect(instancesFor("0.9.1", [])).toEqual({ messages: [] });
    expect(instancesFor("1.0", [])).toEqual({ messages: [] });
    expect(instancesFor("0.9.1", batch("v0.8"))).toBeUndefined();
    expect(instancesFor("1.0", batch("v0.8"))).toBeUndefined();
  });
});
