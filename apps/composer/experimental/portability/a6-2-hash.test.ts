/**
 * A6.2, step 1 (F30; A6.2-D1, A6.2-D2): the hash form `sha256:json-stringify/1`, the item manifest, the committed
 * vectors and every hash in the fixtures. Written to fail first, against declared stubs.
 *
 * The vectors are the architecture checkpoint's (a6-2-architecture-evidence/vectors), read where they are. A second
 * serializer, written below from the record's section 5.3.2 with its own JSON reader (member order and duplicate
 * members decided by the rule as written, not by an engine's objects), must agree on every vector and fixture.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { compositionPins, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { HASH_FORM } from "./contract";
import { itemHash, itemManifest, NotRepresentable, portableHash, representable, serialize } from "./hash";
import { ARCHITECTURE_EVIDENCE, readJson, readText, type Json } from "./test-world";

const vectors = readJson(`${ARCHITECTURE_EVIDENCE}vectors/portable-hash-vectors.json`);
const HEX64 = /^[0-9a-f]{64}$/;

/* ------------------------------------------------------------------ a second implementation, from 5.3.2 alone */

type Node = null | boolean | { n: string } | { s: string } | Node[] | { pairs: Array<[string, Node]> };
function readJsonText(text: string): Node {
  let i = 0;
  const ws = () => {
    while (i < text.length && " \t\r\n".includes(text[i]!)) i++;
  };
  const str = (): string => {
    let out = "";
    i++;
    for (;;) {
      const c = text[i++]!;
      if (c === '"') return out;
      if (c !== "\\") {
        out += c;
        continue;
      }
      const e = text[i++]!;
      if (e === "u") {
        out += String.fromCharCode(parseInt(text.slice(i, i + 4), 16));
        i += 4;
      } else out += ({ '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" } as Record<string, string>)[e]!;
    }
  };
  const value = (): Node => {
    ws();
    const c = text[i]!;
    if (c === "{") {
      i++;
      const pairs: Array<[string, Node]> = [];
      ws();
      if (text[i] === "}") return i++, { pairs };
      for (;;) {
        ws();
        const k = str();
        ws();
        i++; // :
        pairs.push([k, value()]);
        ws();
        if (text[i++] === "}") return { pairs };
      }
    }
    if (c === "[") {
      i++;
      const items: Node[] = [];
      ws();
      if (text[i] === "]") return i++, items;
      for (;;) {
        items.push(value());
        ws();
        if (text[i++] === "]") return items;
      }
    }
    if (c === '"') return { s: str() };
    for (const [lit, v] of [["true", true], ["false", false], ["null", null]] as const) if (text.startsWith(lit, i)) return (i += lit.length), v;
    const m = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i))!;
    i += m[0].length;
    return { n: m[0] };
  };
  return value();
}
const isIndex = (k: string) => /^(?:0|[1-9]\d*)$/.test(k) && Number(k) <= 4294967294;
function specS(v: Node): string {
  if (v === null || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `[${v.map(specS).join(",")}]`;
  if ("n" in v) {
    const n = Number(v.n);
    if (!Number.isFinite(n)) throw new Error("not representable");
    return Object.is(n, -0) ? "0" : String(n);
  }
  if ("s" in v) return specString(v.s);
  // Member order: array-index keys ascending; then the others by first appearance. A repeated key: last value, first place.
  const first = new Map<string, Node>();
  for (const [k, val] of v.pairs) first.set(k, val);
  const keys = [...new Set(v.pairs.map(([k]) => k))];
  const ordered = [...keys.filter(isIndex).sort((a, b) => Number(a) - Number(b)), ...keys.filter((k) => !isIndex(k))];
  return `{${ordered.map((k) => `${specString(k)}:${specS(first.get(k)!)}`).join(",")}}`;
}
function specString(s: string): string {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const hi = c >= 0xd800 && c <= 0xdbff, lo = c >= 0xdc00 && c <= 0xdfff;
    const next = s.charCodeAt(i + 1), prev = s.charCodeAt(i - 1);
    if (c === 0x22) out += '\\"';
    else if (c === 0x5c) out += "\\\\";
    else if (c === 0x08) out += "\\b";
    else if (c === 0x0c) out += "\\f";
    else if (c === 0x0a) out += "\\n";
    else if (c === 0x0d) out += "\\r";
    else if (c === 0x09) out += "\\t";
    else if (c < 0x20 || (hi && !(next >= 0xdc00 && next <= 0xdfff)) || (lo && !(prev >= 0xd800 && prev <= 0xdbff))) out += `\\u${c.toString(16).padStart(4, "0")}`;
    else out += s[i];
  }
  return out + '"';
}
const specHash = (text: string) => createHash("sha256").update(Buffer.from(specS(readJsonText(text)), "utf8")).digest("hex");

/* ------------------------------------------------------------------ the committed vectors */

describe("A6.2 F30: the committed vectors", () => {
  it("the form's identifier is the record's", () => {
    expect(HASH_FORM).toBe("sha256:json-stringify/1");
    expect(vectors.form).toBe(HASH_FORM);
    expect(vectors.vectors).toHaveLength(15);
  });

  for (const v of vectors.vectors as Json[]) {
    it(`vector ${v.name}: the serialized string, its UTF-8 length and its hash`, async () => {
      const value = JSON.parse(v.json);
      expect(serialize(value)).toBe(v.serialized);
      expect(new TextEncoder().encode(serialize(value)).length).toBe(v.utf8Bytes);
      expect(await portableHash(value)).toBe(v.sha256);
      // The second implementation, from the specification's words.
      expect(specS(readJsonText(v.json))).toBe(v.serialized);
      expect(specHash(v.json)).toBe(v.sha256);
    });
  }

  it("the definition vector: a complete travelling definition's contentHash", async () => {
    const definition = JSON.parse(vectors.definitionVector.serialized);
    expect(serialize(definition)).toBe(vectors.definitionVector.serialized);
    expect(await portableHash(definition)).toBe(vectors.definitionVector.contentHash);
    expect(await portableHash(definition)).toBe("04dbf1be5f4867b85ff52d067fb0249596c0bb65c1612ef41c9d6f698e9c67cd");
  });

  it("the item vector: the manifest, exactly, and its itemHash", async () => {
    const definition = JSON.parse(vectors.definitionVector.serialized);
    const manifest = JSON.parse(vectors.itemVector.serialized);
    const item = { composition: manifest.composition, versions: [{ definition, contentHash: vectors.definitionVector.contentHash }], finalized: manifest.finalized, convertedFrom: manifest.convertedFrom, itemHash: "0".repeat(64) };
    expect(itemManifest(item)).toBe(vectors.itemVector.serialized);
    expect(await itemHash(item)).toBe(vectors.itemVector.itemHash);
    expect(await itemHash(item)).toBe("b65455d24990d4a8d6d88823de11b0e393a063a7b6f63f5acc49924cad47e2f1");
  });
});

/* ------------------------------------------------------------------ the manifest */

describe("A6.2-D1: the item manifest covers exactly identity, versions, finality and both provenance entries", () => {
  const def = (version: number) => ({ id: "a-b", version, name: "A", summary: "S" });
  const base = (): Json => ({ composition: "a-b", versions: [{ definition: def(1), contentHash: "1".repeat(64) }, { definition: def(2), contentHash: "2".repeat(64) }], finalized: [1], itemHash: "f".repeat(64) });

  it("five keys in order; absent provenance is null; a version is its number and content hash only", () => {
    expect(itemManifest(base())).toBe(`{"composition":"a-b","versions":[{"version":1,"contentHash":"${"1".repeat(64)}"},{"version":2,"contentHash":"${"2".repeat(64)}"}],"finalized":[1],"promotedFrom":null,"convertedFrom":null}`);
  });

  it("not covered: the definition's own content (that is contentHash's) and the item's own itemHash", async () => {
    const a = base(), b = base();
    b.versions[0].definition.name = "Changed";
    b.itemHash = "e".repeat(64);
    expect(await itemHash(a)).toBe(await itemHash(b));
  });

  it("covered: identity, each version number and content hash, finalized, promotedFrom, convertedFrom", async () => {
    const h = await itemHash(base());
    const changes: Array<(i: Json) => void> = [
      (i) => (i.composition = "a-c"),
      (i) => (i.versions[1].definition.version = 3),
      (i) => (i.versions[1].contentHash = "3".repeat(64)),
      (i) => i.versions.pop(),
      (i) => i.versions.reverse(),
      (i) => (i.finalized = [1, 2]),
      (i) => (i.finalized = []),
      (i) => (i.promotedFrom = { block: "b", version: 1, reference: "Astryx" }),
      (i) => (i.convertedFrom = { screen: { id: "s", name: "S" }, at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }),
    ];
    for (const change of changes) {
      const i = base();
      change(i);
      expect(await itemHash(i)).not.toBe(h);
    }
  });

  it("an entry present as null hashes as an absent one (the validator refuses a present null promotion entry)", async () => {
    expect(await itemHash({ ...base(), promotedFrom: null })).toBe(await itemHash(base()));
  });
});

/* ------------------------------------------------------------------ every hash in the fixtures */

describe("A6.2 F30: every hash in the committed fixtures", () => {
  const sections: Array<[string, Json]> = [
    ["astryx", readJson("./fixtures/astryx.compositions-section.json")],
    ["shadcn", readJson("./fixtures/shadcn.compositions-section.json")],
    ["shadcn pre-F2", readJson("./fixtures/shadcn-pre-f2.compositions-section.json")],
    ["empty bound", readJson("./fixtures/empty-bound.compositions-section.json")],
    ["astryx (architecture's complete file)", readJson(`${ARCHITECTURE_EVIDENCE}fixtures/astryx.composerproject.json`).compositions],
    ["shadcn (architecture's complete file)", readJson(`${ARCHITECTURE_EVIDENCE}fixtures/shadcn.composerproject.json`).compositions],
  ];
  for (const [label, section] of sections) {
    it(`${label}: each contentHash and itemHash reproduces, by both implementations`, async () => {
      for (const item of section.items as Json[]) {
        for (const v of item.versions as Json[]) {
          expect(await portableHash(v.definition)).toBe(v.contentHash);
          expect(specHash(JSON.stringify(v.definition))).toBe(v.contentHash);
        }
        expect(await itemHash(item)).toBe(item.itemHash);
        expect(specHash(itemManifest(item))).toBe(item.itemHash);
      }
    });
  }
  it("the counts the architecture states: Astryx 6 versions in 4 items, shadcn/ui 4 in 2", () => {
    const count = (s: Json) => [s.items.length, s.items.reduce((n: number, i: Json) => n + i.versions.length, 0)];
    expect(count(sections[0]![1])).toEqual([4, 6]);
    expect(count(sections[1]![1])).toEqual([2, 4]);
  });
  it("the hash survives the file: a fixture read from its indented text serializes to the same string", () => {
    for (const path of ["./fixtures/astryx.compositions-section.json", "./fixtures/shadcn.compositions-section.json"]) {
      const text = readText(path);
      for (const item of JSON.parse(text).items as Json[]) for (const v of item.versions as Json[]) expect(serialize(JSON.parse(JSON.stringify(v.definition, null, 2)))).toBe(serialize(v.definition));
    }
  });
});

/* ------------------------------------------------------------------ numbers and other values that cannot be written back */

describe("A6.2-D2 qualification: a value serialization cannot write back faithfully is refused, never written as null", () => {
  it("an overflowing number (1e400, -1e400) parses to an infinity: not representable", async () => {
    for (const text of ["[1e400]", "{\"a\":-1e400}", "{\"a\":{\"b\":[1,2,1e400]}}", "1E999"]) {
      const value = JSON.parse(text);
      expect(representable(value)).toBe(false);
      expect(() => serialize(value)).toThrow(NotRepresentable);
      await expect(portableHash(value)).rejects.toThrow(NotRepresentable);
    }
    // What JSON.stringify alone would do, and what the form refuses to do.
    expect(JSON.stringify(JSON.parse("[1e400]"))).toBe("[null]");
  });

  it("NaN, undefined, functions, symbols, bigints and objects that are not plain JSON are not representable", () => {
    for (const v of [NaN, Infinity, -Infinity, undefined, () => 1, Symbol("s"), 1n, new Date(0), new Map(), [1, undefined], { a: undefined }, { a: new Uint8Array(1) }]) {
      expect(representable(v)).toBe(false);
      expect(() => serialize(v)).toThrow(NotRepresentable);
    }
  });

  it("every finite double is representable and round-trips exactly through its serialization", () => {
    for (const n of [0, -0, 1, -1.5, 0.1, 1e21, 1e-7, 5e-324, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MAX_SAFE_INTEGER, 2 ** 53, 0.30000000000000004]) {
      expect(representable(n)).toBe(true);
      expect(Object.is(JSON.parse(serialize(n)), n) || (Object.is(n, -0) && JSON.parse(serialize(n)) === 0)).toBe(true);
    }
    expect(serialize(-0)).toBe("0");
  });

  it("an integer literal beyond 2^53 has already been rounded by JSON.parse in every reader (the numbers vector); the form writes the double it holds", () => {
    expect(JSON.parse("9007199254740993")).toBe(9007199254740992);
    expect(serialize(JSON.parse("[9007199254740993]"))).toBe("[9007199254740992]");
    expect(Number.isSafeInteger(JSON.parse("9007199254740993"))).toBe(false);
  });

  it("strings: lone surrogates are escaped, nothing is normalized, and the UTF-8 is exact", async () => {
    const lone = JSON.parse('"\\ud83d"');
    expect(serialize(lone)).toBe('"\\ud83d"');
    expect(await portableHash("é")).not.toBe(await portableHash("é"));
  });

  it("an object without a prototype is a plain object", () => {
    const bare = Object.assign(Object.create(null), { a: 1 });
    expect(representable(bare)).toBe(true);
    expect(serialize(bare)).toBe('{"a":1}');
  });

  it("an own __proto__ member, as JSON.parse makes it, is written back as a member", () => {
    const value = JSON.parse('{"__proto__":{"x":1},"y":2}');
    expect(serialize(value)).toBe('{"__proto__":{"x":1},"y":2}');
  });

  it("hashes are 64 lowercase hex and asynchronous (WebCrypto)", async () => {
    const pending = portableHash({ a: 1 });
    expect(pending).toBeInstanceOf(Promise);
    expect(await pending).toMatch(HEX64);
  });
});

/* ------------------------------------------------------------------ not a runtime identity */

describe("A6.2-D2: the portable hash is neither runtime hash, and the runtime hashes are not changed", () => {
  it("a travelling definition's contentHash differs from its compositionSha256 under either status literal", async () => {
    const definition = JSON.parse(vectors.definitionVector.serialized) as Json;
    const content = await portableHash(definition);
    for (const status of ["draft", "approved"] as const) {
      const pins = await compositionPins({ ...definition, status } as unknown as CompositionDefinition);
      expect(pins.compositionSha256).not.toBe(content);
      expect(pins.interactionSha256).not.toBe(content);
    }
  });
});
