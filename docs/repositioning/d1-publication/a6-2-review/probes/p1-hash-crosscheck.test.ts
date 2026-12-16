/**
 * A6.2 independent review, probe 1 (D1, D2): the candidate's hash.ts against the reviewer's independent Python
 * serializer (integrity/independent_serializer.py) over the reviewer's adversarial JSON texts
 * (integrity/hash-cases.json), and against direct specification probes.
 *
 * The comparison is production output against an implementation that shares no code and no engine with it.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { itemHash, itemManifest, NotRepresentable, portableHash, representable, serialize } from "../experimental/portability/hash";
import { H, manifestOf, sha256, Table } from "./review-world";

const DIR = process.env.REVIEW_INTEGRITY!;
const cases: Array<{ id: string; json: string }> = JSON.parse(readFileSync(`${DIR}/hash-cases.json`, "utf8"));
const python: Array<{ id: string; s?: string; sha256?: string; refused?: string }> = JSON.parse(readFileSync(`${DIR}/hash-cases.python.json`, "utf8"));

describe("probe 1: hash.ts against the independent serializer", () => {
  it("every adversarial case: the same string and hash, or refused by both", async () => {
    const t = new Table("probe 1a: hash.ts (Node, WebCrypto) against independent_serializer.py, per case");
    expect(python.map((p) => p.id)).toEqual(cases.map((c) => c.id));
    for (const [i, c] of cases.entries()) {
      const value: unknown = JSON.parse(c.json);
      const p = python[i]!;
      let got: { s?: string; sha256?: string; refused?: true };
      try {
        got = { s: serialize(value), sha256: await portableHash(value) };
      } catch (e) {
        if (!(e instanceof NotRepresentable)) throw e;
        got = { refused: true };
        // portableHash must reject too, never hash a null in its place.
        await expect(portableHash(value)).rejects.toBeInstanceOf(NotRepresentable);
      }
      if (p.refused) t.row(`${c.id}: refused by both`, { refused: true }, got);
      else t.row(`${c.id}`, { s: p.s, sha256: p.sha256 }, got);
    }
    t.write("p1a-hash-crosscheck.txt");
    expect(t.failed).toBe(0);
  });

  it("specification probes: what S does with each stated case", async () => {
    const t = new Table("probe 1b: direct specification probes of hash.ts");
    const S = (jsonText: string) => serialize(JSON.parse(jsonText));
    t.row("whitespace and CRLF do not change S", S('{"a":[1,2]}'), S('{\r\n\t"a" : [ 1 ,\n2 ]\r\n}'));
    t.row("number respelling does not change S", "[20,0.5,1000000]", S("[2.0e1,5E-1,1e6]"));
    t.row("escape respelling does not change S", S('"Review"'), S('"\\u0052eview"'));
    t.row("top-level key order changes S", true, S('{"a":1,"b":2}') !== S('{"b":2,"a":1}'));
    t.row("nested key order changes S", true, S('{"o":{"a":1,"b":2}}') !== S('{"o":{"b":2,"a":1}}'));
    t.row("array order changes S", true, S("[1,2]") !== S("[2,1]"));
    t.row("integer-like keys: ascending first, then first appearance", '{"1":"a","2":"b","10":"c","b":0,"01":1}', S('{"b":0,"10":"c","2":"b","01":1,"1":"a"}'));
    t.row("duplicate member: last value at first position", '{"a":3,"b":2}', S('{"a":1,"b":2,"a":3}'));
    t.row("lone surrogate: escaped in lowercase hex", '"\\ud83d"', S('"\\uD83D"'));
    t.row("NFC and NFD differ", true, S('"\\u00e9"') !== S('"e\\u0301"'));
    t.row("negative zero is 0", "[0,0]", S("[-0,0]"));
    t.row("1e400 parses to Infinity", Infinity, JSON.parse("1e400"));
    t.row("JSON.stringify alone would write null for it", "[null]", JSON.stringify(JSON.parse("[1e400]")));
    for (const bad of ["1e400", "-1e400", "[1e400]", '{"a":{"b":[-1e400]}}', "[2e308]", "[1.7976931348623159e308]"]) {
      t.row(`representable(${bad}) is false`, false, representable(JSON.parse(bad)));
      let threw = "no";
      try {
        serialize(JSON.parse(bad));
      } catch (e) {
        threw = e instanceof NotRepresentable ? "NotRepresentable" : "other";
      }
      t.row(`serialize(${bad}) throws NotRepresentable`, "NotRepresentable", threw);
      let rejected = "no";
      await portableHash(JSON.parse(bad)).catch((e) => (rejected = e instanceof NotRepresentable ? "NotRepresentable" : "other"));
      t.row(`portableHash(${bad}) rejects NotRepresentable`, "NotRepresentable", rejected);
    }
    t.row("the hash of [1e400] is never the hash of [null]", true, await portableHash([null]).then((h) => h === sha256("[null]")));
    // In-memory values JSON.parse cannot produce, which JSON.stringify would drop or rewrite.
    const cyc: Record<string, unknown> = {};
    cyc.self = cyc;
    const sparse: unknown[] = [];
    sparse[2] = 1;
    for (const [label, v] of [["NaN", NaN], ["undefined member", { a: undefined }], ["function", { f() {} }], ["symbol", Symbol("x")], ["bigint", 1n], ["Date", new Date(0)], ["Map", new Map()], ["sparse array", sparse], ["cycle", cyc], ["class instance", new (class A { x = 1 })()], ["toJSON object", { toJSON: () => 1 }]] as const) {
      t.row(`representable(${label})`, label === "toJSON object" ? "see-below" : false, label === "toJSON object" ? "see-below" : representable(v));
    }
    // A toJSON member is a function value: refused as not a JSON value.
    t.row("an object with a toJSON function is not representable", false, representable({ toJSON: () => 1 }));
    // Own __proto__ members (JSON.parse makes them own data properties) are covered by the hash.
    const withProto = JSON.parse('{"data":{"a":1,"__proto__":{"k":true}}}');
    const without = JSON.parse('{"data":{"a":1}}');
    t.row("an own __proto__ member is serialized", '{"data":{"a":1,"__proto__":{"k":true}}}', serialize(withProto));
    t.row("and changes the hash", true, (await portableHash(withProto)) !== (await portableHash(without)));
    t.row("portableHash is H by the specification (node:crypto over JSON.stringify)", H({ z: [1, "é", { "2": 1, a: null }] }), await portableHash({ z: [1, "é", { "2": 1, a: null }] }));
    t.write("p1b-specification-probes.txt");
    expect(t.failed).toBe(0);
  });

  it("the item manifest: exactly five keys in order, values as held, absent provenance as null", async () => {
    const t = new Table("probe 1c: the item manifest (A6.2-D1)");
    const definition = { id: "c", version: 2, name: "n" };
    const base = { composition: "c", versions: [{ definition: { id: "c", version: 1 }, contentHash: "a".repeat(64) }, { definition, contentHash: "b".repeat(64) }], finalized: [1], itemHash: "0".repeat(64) };
    const expected = `{"composition":"c","versions":[{"version":1,"contentHash":"${"a".repeat(64)}"},{"version":2,"contentHash":"${"b".repeat(64)}"}],"finalized":[1],"promotedFrom":null,"convertedFrom":null}`;
    t.row("manifest text, no provenance", expected, itemManifest(base));
    t.row("the reviewer's manifest builder agrees", expected, manifestOf(base));
    t.row("itemHash is the SHA-256 of that text", sha256(expected), await itemHash(base));
    const promoted = { ...base, promotedFrom: { block: "b", version: 3, reference: "Astryx" } };
    t.row("promotion entry is in the manifest as held", true, itemManifest(promoted).includes('"promotedFrom":{"block":"b","version":3,"reference":"Astryx"}'));
    t.row("itemHash does not cover the item's own itemHash", await itemHash(base), await itemHash({ ...base, itemHash: "f".repeat(64) }));
    t.row("itemHash does not cover definitions directly (only their contentHash)", await itemHash(base), await itemHash({ ...base, versions: [base.versions[0]!, { definition: { ...definition, name: "changed" }, contentHash: "b".repeat(64) }] }));
    const changes: Array<[string, unknown]> = [
      ["composition", { ...base, composition: "d" }],
      ["a version number", { ...base, versions: [base.versions[0]!, { definition: { ...definition, version: 3 }, contentHash: "b".repeat(64) }] }],
      ["a contentHash", { ...base, versions: [base.versions[0]!, { definition, contentHash: "c".repeat(64) }] }],
      ["version order", { ...base, versions: [...base.versions].reverse() }],
      ["a version removed", { ...base, versions: [base.versions[0]!] }],
      ["finalized", { ...base, finalized: [1, 2] }],
      ["finalized emptied", { ...base, finalized: [] }],
      ["promotion added", promoted],
      ["conversion added", { ...base, convertedFrom: { screen: { id: "s", name: "S" }, at: "2026-01-01T00:00:00Z", surface: { form: "sha256:loader-json/1", sha256: "1".repeat(64) } } }],
    ];
    for (const [label, changed] of changes) t.row(`itemHash changes with ${label}`, true, (await itemHash(changed as Record<string, unknown>)) !== (await itemHash(base)));
    t.write("p1c-item-manifest.txt");
    expect(t.failed).toBe(0);
  });
});
