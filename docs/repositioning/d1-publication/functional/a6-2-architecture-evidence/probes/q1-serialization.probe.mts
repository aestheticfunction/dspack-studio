/**
 * Probe 1 (A6.2 checkpoint, research only). The portable hash form `sha256:json-stringify/1`: what it is sensitive
 * to, set beside the runtime composition hash of the same definition; hashing before and after the parser; the legacy
 * `status` taken out and put back; and the deterministic test vectors (written to ../vectors/).
 *
 * Run (from packages/composer-core): REPO=<repo> OUT=<dir> ./node_modules/.bin/tsx <this file>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { portableHash, serialize, itemHash, itemManifest } from "../prototype/contract.mts";
const ROOT = process.env.REPO ?? "/home/user/dspack-studio";
const OUT = process.env.OUT ?? new URL("../vectors/", import.meta.url).pathname;
const cc = await import(`${ROOT}/packages/composer-core/src/compositions/index.ts`);
const show = (label: string, v: unknown) => console.log(`  ${label}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
const parse = (c: unknown) => {
  const r = cc.parseCompositionsSidecar({ compositionsSidecar: "0.3", status: "approved", reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [c] });
  return r.ok ? r.sidecar.compositions[0] : null;
};
const runtime = async (c: unknown) => { const p = parse(c); return p ? (await cc.compositionPins(p)).compositionSha256 : "refused by the parser"; };
/** The alternative considered: a sorted-key canonical form (the keys of every object in code-unit order). */
const sorted = (v: any): any => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const canonicalHash = (v: unknown) => portableHash(sorted(v));

const sidecar = JSON.parse(readFileSync(`${ROOT}/apps/composer/experimental/compositions/astryx.compositions.json`, "utf8"));
const stored = parse(sidecar.compositions.find((c: any) => c.id === "conversion-review"))!;      // as a record holds it
const { status, ...travelling } = stored as any;

console.log("A. One real definition (the packaged conversion-review, as the record parser holds it)");
show("runtime compositionSha256 (status: draft)", await runtime(stored));
show("runtime compositionSha256 (status: approved)", await runtime({ ...stored, status: "approved" }));
show("keys of the stored definition", Object.keys(stored));
show("keys of the travelling definition", Object.keys(travelling));
show("portable contentHash of the travelling definition", portableHash(travelling));
show("is the portable hash either runtime hash", [portableHash(travelling) === (await runtime(stored)), portableHash(travelling) === (await runtime({ ...stored, status: "approved" }))]);
show("status put back LAST, then parsed: runtime hash as draft equals the original", (await runtime({ ...travelling, status: "draft" })) === (await runtime(stored)));
show("status put back LAST, then parsed: runtime hash as approved equals the original's approved", (await runtime({ ...travelling, status: "approved" })) === (await runtime({ ...stored, status: "approved" })));
show("the travelling definition alone (no status) is refused by the parser", parse(travelling) === null);

console.log("B. The saver's hash survives the file: written with an indent of 2, read again, serialized again");
const fileText = JSON.stringify({ definition: travelling, contentHash: portableHash(travelling) }, null, 2);
const reread = JSON.parse(fileText);
show("serialize(read) === serialize(written)", serialize(reread.definition) === serialize(travelling));
show("hash of what was read equals contentHash", portableHash(reread.definition) === reread.contentHash);
let fixed = 0, total = 0;
for (const c of sidecar.compositions) { const p = parse(c)!; const { status: _s, ...t } = p as any; total++; if (serialize(JSON.parse(JSON.stringify(t, null, 2))) === serialize(t) && serialize(JSON.parse(JSON.stringify(t))) === serialize(t)) fixed++; }
show("every packaged composition: the same fixed point", `${fixed} of ${total}`);

console.log("C. What each change to the FILE does: the portable hash, a sorted-key canonical hash, and the runtime hash after parsing");
const base = { portable: portableHash(travelling), canonical: canonicalHash(travelling), runtime: await runtime({ ...travelling, status: "draft" }) };
const text = JSON.stringify(travelling);
const reorder = (o: any) => Object.fromEntries(Object.keys(o).reverse().map((k) => [k, o[k]]));
const clone = () => JSON.parse(text);
const cases: Array<[string, () => unknown]> = [
  ["whitespace: indent 4 and CRLF", () => JSON.parse(JSON.stringify(travelling, null, 4).replace(/\n/g, "\r\n"))],
  ["top-level keys reversed", () => reorder(clone())],
  ["keys reversed inside a strict object (a state)", () => { const d = clone(); d.states[0] = reorder(d.states[0]); return d; }],
  ["keys reversed inside a strict object (an action)", () => { const d = clone(); d.actions[0] = reorder(d.actions[0]); return d; }],
  ["keys reversed inside a free-form record (a scenario's data)", () => { const d = clone(); d.scenarios[0].data = reorder(d.scenarios[0].data); return d; }],
  ["keys reversed inside a free-form record (a template's props: one metadata item)", () => { const d = clone(); d.states[0].template.children[1].props.items[0] = reorder(d.states[0].template.children[1].props.items[0]); return d; }],
  ["keys reversed inside a data spec", () => { const d = clone(); d.data[0] = reorder(d.data[0]); return d; }],
  ["an array reordered (actions)", () => { const d = clone(); d.actions.reverse(); return d; }],
  ["a defaulted field removed (inputs: [])", () => { const d = clone(); delete d.inputs; return d; }],
  ["a defaulted field removed (parameters: [])", () => { const d = clone(); delete d.parameters; return d; }],
  ["one character of a label changed", () => { const d = clone(); d.name = "Conversion Review"; return d; }],
  ["the version number changed", () => { const d = clone(); d.version = 2; return d; }],
  ["a number respelled in the file (maxLength 20 written 2.0e1)", () => JSON.parse(text.replace('"maxLength":20', '"maxLength":2.0e1'))],
  ["a string respelled in the file (\\u0052eview for Review)", () => JSON.parse(text.replace('"Review the conversion"', '"\\u0052eview the conversion"'))],
  ["an unknown key added at the top level", () => ({ ...clone(), approvedBy: "someone" })],
  ["`status` present in the travelling definition", () => ({ ...clone(), status: "approved" })],
];
console.log("  | change | portable hash | sorted-key canonical | runtime hash after parsing |");
for (const [label, make] of cases) {
  const v = make() as any;
  const withStatus = "status" in v ? v : { ...v, status: "draft" };
  const r = await runtime(withStatus);
  console.log(`  | ${label} | ${portableHash(v) === base.portable ? "same" : "CHANGES"} | ${canonicalHash(v) === base.canonical ? "same" : "CHANGES"} | ${r === base.runtime ? "same" : r === "refused by the parser" ? r : "CHANGES"} |`);
}

console.log("D. Hashing before or after the parser");
const edited = clone(); delete edited.inputs;
const afterParse = (() => { const { status: _s, ...t } = parse({ ...edited, status: "draft" }) as any; return t; })();
show("a file definition with `inputs` removed: hash of the file's value equals contentHash", portableHash(edited) === base.portable);
show("the same after the parser filled the default: hash equals contentHash", portableHash(afterParse) === base.portable);
show("so a hash taken AFTER parsing would not see that edit; a hash taken BEFORE parsing does", true);

/* ---------------------------------------------------------------- test vectors */
console.log("E. Deterministic test vectors (written to vectors/portable-hash-vectors.json)");
const V: Array<{ name: string; json: string; note?: string }> = [
  { name: "baseline", json: '{"a":1,"b":[true,false,null]}' },
  { name: "whitespace", json: '{\r\n\t"a" : 1,\n  "b" : [ true , false , null ]\n}\n', note: "same value as baseline: the same hash" },
  { name: "keys-reordered", json: '{"b":[true,false,null],"a":1}', note: "a different hash from baseline" },
  { name: "nested-keys-reordered-1", json: '{"o":{"x":1,"y":2}}' },
  { name: "nested-keys-reordered-2", json: '{"o":{"y":2,"x":1}}', note: "a different hash from nested-keys-reordered-1" },
  { name: "array-reordered", json: '{"a":1,"b":[null,false,true]}', note: "a different hash from baseline" },
  { name: "integer-like-keys", json: '{"b":1,"10":2,"2":3,"a":4,"01":5,"-1":6,"1.5":7,"4294967294":8,"4294967295":9,"0":10}', note: "array-index keys (0 to 4294967294, canonical decimal) come first in ascending numeric order; every other key keeps its file order" },
  { name: "duplicate-keys", json: '{"a":1,"b":2,"a":3}', note: "the last value, at the first occurrence's position" },
  { name: "string-escapes", json: '{"s":"\\u00e9 é \\/ / \\u2028 \\u007f \\" \\\\ \\b\\f\\n\\r\\t \\u0001 \\u001f \\u0020"}', note: "only the quote, the backslash and U+0000 to U+001F are escaped; \\u00XX in lowercase hex" },
  { name: "surrogates", json: '{"s":"\\ud83d \\ude00 \\ud83d\\ude00 \\uD83D"}', note: "a lone surrogate is written \\udXXX in lowercase; a pair is written as its character in UTF-8" },
  { name: "numbers", json: "[1.0,1e3,1E21,1e-7,0.1,-0,0.0000001,123456789012345680000,9007199254740993,1.5e300,5e-324,100,1e21,0.000001,1.7976931348623157e308,-1.50,2.5E-5,0.30000000000000004]", note: "each number as ECMAScript writes the nearest IEEE 754 double" },
  { name: "proto-key", json: '{"__proto__":{"x":1},"y":2}', note: "an own key like any other" },
  { name: "empty", json: '{"o":{},"a":[],"s":"","n":null}' },
  { name: "unicode-nfc", json: '{"s":"é"}' },
  { name: "unicode-nfd", json: '{"s":"é"}', note: "a different hash from unicode-nfc: no Unicode normalization" },
];
const vectors = V.map((v) => { const value = JSON.parse(v.json); return { name: v.name, json: v.json, serialized: serialize(value), utf8Bytes: Buffer.byteLength(serialize(value), "utf8"), sha256: portableHash(value), ...(v.note ? { note: v.note } : {}) }; });
for (const v of vectors) show(v.name, `${v.sha256}  ${v.serialized.length > 110 ? v.serialized.slice(0, 110) + "…" : v.serialized}`);
show("whitespace equals baseline", vectors[1]!.sha256 === vectors[0]!.sha256);
show("keys-reordered differs from baseline", vectors[2]!.sha256 !== vectors[0]!.sha256);
show("nfc differs from nfd", vectors[13]!.sha256 !== vectors[14]!.sha256);

// A definition vector and an item vector: small, complete, synthetic.
const definition = { id: "delete-account", version: 1, name: "Delete account", summary: "Confirm deleting the account.", parameters: [], data: [], inputs: [], actions: [{ name: "confirm_delete", node: "confirm-delete", states: ["start"], consequential: true }], states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Danger zone" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
const item: any = { composition: "delete-account", versions: [{ definition, contentHash: portableHash(definition) }], finalized: [1], promotedFrom: undefined, convertedFrom: { screen: { id: "danger-zone", name: "Danger zone" }, at: "2026-12-14T10:02:11.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } } };
delete item.promotedFrom;
const itemVector = { definition: { serialized: serialize(definition), contentHash: portableHash(definition) }, manifest: { serialized: serialize(itemManifest(item)), itemHash: itemHash(item) } };
show("definition vector contentHash", itemVector.definition.contentHash);
show("item manifest", itemVector.manifest.serialized);
show("item vector itemHash", itemVector.manifest.itemHash);
writeFileSync(`${OUT}/portable-hash-vectors.json`, JSON.stringify({ form: "sha256:json-stringify/1", vectors, definitionVector: itemVector.definition, itemVector: itemVector.manifest }, null, 2) + "\n");
