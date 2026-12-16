/**
 * A6.2 corrections review, probe q1: the owner's fixed-point requirement (SF-1).
 *
 * The same file runs against the previously reviewed candidate (REVIEW_CANDIDATE=old, 22996f4) and the revised one
 * (REVIEW_CANDIDATE=new). Every altered file has VALID integrity hashes, recomputed by the reviewer's own hashing
 * (review-world.ts: node:crypto over JSON.stringify, not hash.ts).
 *
 *   A  differential: each alteration, on a finalized version and on a draft, in both design systems
 *   B  order: a stale hash, a broken rule or a duplicate still gets its own refusal, not the fixed-point one
 *   C  positive controls on hand-altered files that ARE fixed points (nested members, respelled text)
 *   D  positive controls on saver-written files: the reviewer's worlds, the committed fixtures, the empty section
 *   E  the saver's own boundary: stored text the record parser normalizes
 *
 * It imports review-world.ts of the original review unchanged.
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../lib/toolchain.mjs";
import { readRecord } from "../experimental/workspace/storage";
import { packagedReferences, receivingEnv } from "../experimental/portability/env";
import { planRestore } from "../experimental/portability/plan";
import { buildCompositionsSection } from "../experimental/portability/save";
import { astryxWorld, binding, clone, dangerZone, fourReader, H, manifestOf, mem, preF2, projectFile, put, putRaw, rehash, scoped, sha256, shadcnWorld, Table, text, type Json, type Ref } from "./review-world";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const WHICH = (process.env.REVIEW_CANDIDATE ?? "new") as "old" | "new";
const NEW = WHICH === "new";
const withoutStatus = (d: Json): Json => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status"));
const ownProto = (o: Json, value: unknown) => Object.defineProperty(o, "__proto__", { value, enumerable: true, configurable: true, writable: true });
const reversed = (o: Json): Json => Object.fromEntries(Object.entries(o).reverse());

async function savedSection(ref: Ref, world: (store: never, project: string) => Promise<void> | void, store = scoped(mem(), `src-${ref}`, ref)): Promise<Json> {
  await world(store as never, `src-${ref}`);
  const pk = packagedReferences();
  const r = await buildCompositionsSection({ reference: ref, baseSha256: pk[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged: pk, vocabulary: binding(ref).contract as never });
  if (!r.ok) throw new Error(`save stopped: ${JSON.stringify(r.stops)}`);
  return clone(r.section) as unknown as Json;
}
const plan = async (body: string) => {
  const p = await planRestore(body, receivingEnv());
  if (!p.ok) throw new Error(p.error);
  return p;
};
const keyOf = (d: { id: string; version: number }) => `${d.id}@${d.version}`;

/** Each alteration returns false when it cannot apply to this definition (then another target is used). */
const ALTERATIONS: Array<{ name: string; kind: "content" | "form"; apply: (d: Json) => boolean }> = [
  { name: "an own __proto__ at the top of a scenario's data", kind: "content", apply: (d) => (d.scenarios?.[0]?.data ? (ownProto(d.scenarios[0].data, { x: 1 }), true) : false) },
  { name: "an own __proto__ at the top of a state's template", kind: "content", apply: (d) => (ownProto(d.states[0].template, { x: 1 }), true) },
  { name: "a state's title with surrounding spaces", kind: "content", apply: (d) => ((d.states[0].title = `  ${d.states[0].title ?? "Title"}  `), true) },
  { name: "a state's description with surrounding whitespace", kind: "content", apply: (d) => ((d.states[0].description = `\t${d.states[0].description ?? "Described."} \n`), true) },
  { name: "a scenario's title with surrounding spaces", kind: "content", apply: (d) => (d.scenarios?.[0] ? ((d.scenarios[0].title = ` ${d.scenarios[0].title ?? "Example"} `), true) : false) },
  { name: "a defaulted member omitted (the first of inputs, actions, parameters, data, scenarios that is empty)", kind: "form", apply: (d) => { const k = ["inputs", "actions", "parameters", "data", "scenarios"].find((x) => Array.isArray(d[x]) && d[x].length === 0); if (!k) return false; delete d[k]; return true; } },
  { name: "a strict object's members in another order (the first state)", kind: "form", apply: (d) => ((d.states[0] = reversed(d.states[0])), Object.keys(d.states[0]).length > 1) },
  { name: "the definition's own members in another order", kind: "form", apply: (d) => { const r = reversed(d); for (const k of Object.keys(d)) delete d[k]; Object.assign(d, r); return true; } },
];

describe(`probe q1: the fixed-point requirement, against the ${WHICH} candidate`, () => {
  it("A: every alteration, finalized and draft, both design systems, valid hashes", async () => {
    const t = new Table(`probe q1a (${WHICH} candidate): hand-altered definitions with recomputed, valid hashes`);
    t.note(NEW ? "Expected of the revised candidate: the composition refused by name, definition-unrepresentable, naming the version; nothing of it planned; the rest planned." : "Expected of the previously reviewed candidate (22996f4): accepted, and what is planned differs from what the file holds.");
    for (const [ref, world] of [["astryx", astryxWorld], ["shadcn", shadcnWorld]] as const) {
      const base = await savedSection(ref, world as never);
      const baseText = text(projectFile(ref, base));
      const p0 = await plan(baseText);
      t.row(`${ref}: control: the unaltered saved file: nothing refused`, [], p0.report.refused);
      const all = base.items.flatMap((i: Json) => i.versions.map((v: Json) => ({ item: i.composition as string, version: v.definition.version as number, finalized: (i.finalized as number[]).includes(v.definition.version) })));
      t.seen(`${ref}: the saved file`, `${base.items.length} compositions, ${all.length} versions (${all.filter((x: Json) => x.finalized).length} finalized, ${all.filter((x: Json) => !x.finalized).length} drafts); promoted: ${base.items.filter((i: Json) => i.promotedFrom).map((i: Json) => i.composition)}; converted: ${base.items.filter((i: Json) => i.convertedFrom).map((i: Json) => i.composition)}`);
      for (const alt of ALTERATIONS) {
        for (const wantFinal of [true, false]) {
          // The first target of that finality to which the alteration applies; provenance-bearing items preferred.
          const targets = all.filter((x: Json) => x.finalized === wantFinal).sort((a: Json, b: Json) => Number(!!base.items.find((i: Json) => i.composition === b.item).convertedFrom || !!base.items.find((i: Json) => i.composition === b.item).promotedFrom) - Number(!!base.items.find((i: Json) => i.composition === a.item).convertedFrom || !!base.items.find((i: Json) => i.composition === a.item).promotedFrom));
          let done = false;
          for (const target of targets) {
            const section = clone(base);
            const item = section.items.find((i: Json) => i.composition === target.item);
            const v = item.versions.find((x: Json) => x.definition.version === target.version);
            if (!alt.apply(v.definition)) continue;
            rehash(item);
            const fileDefinition = JSON.stringify(v.definition);
            const body = text(projectFile(ref, section));
            const copy = `${body}`;
            const label = `${ref} ${target.item}@${target.version} (${wantFinal ? "finalized" : "draft"}${item.promotedFrom ? ", promoted" : ""}${item.convertedFrom ? ", converted" : ""}): ${alt.name}`;
            // The file's own hashes are valid: recomputed here, and independently re-derived from the text.
            const inText = JSON.parse(body).compositions.items.find((i: Json) => i.composition === target.item);
            t.row(`${label}: the altered file's hashes are valid (content and item, re-derived from its text)`, [true, true], [inText.versions.every((x: Json) => x.contentHash === H(x.definition)), inText.itemHash === sha256(manifestOf(inText))]);
            const p = await plan(body);
            const plannedOfItem = [...p.records.versions, ...p.records.drafts].filter((d) => d.id === target.item);
            const provenanceOfItem = [...p.records.promotions, ...p.records.conversions].filter((e: Json) => e.composition === target.item).length;
            const others = base.items.filter((i: Json) => i.composition !== target.item);
            const othersPlanned = others.every((i: Json) => i.versions.every((x: Json) => [...p.records.versions, ...p.records.drafts].some((d) => d.id === i.composition && d.version === x.definition.version)));
            const othersProvenance = others.filter((i: Json) => i.promotedFrom).every((i: Json) => p.records.promotions.some((e: Json) => e.composition === i.composition)) && others.filter((i: Json) => i.convertedFrom).every((i: Json) => p.records.conversions.some((e: Json) => e.composition === i.composition));
            if (NEW) {
              t.row(`${label}: refused by name, with the existing code, naming the version`, [{ scope: "composition", code: "definition-unrepresentable", composition: target.item, version: target.version }], p.report.refused.map((r: Json) => ({ scope: r.scope, code: r.code, composition: r.composition, version: r.version })));
              t.row(`${label}: none of its definitions, none of its provenance, and no report entry is planned`, [0, 0, false], [plannedOfItem.length, provenanceOfItem, p.report.compositions.some((c: Json) => c.composition === target.item)]);
            } else {
              const planned = plannedOfItem.find((d) => d.version === target.version);
              t.row(`${label}: accepted, nothing refused`, [], p.report.refused);
              t.row(`${label}: what is planned (without status) differs from the file's definition; the reported hash is the file's`, [true, true], [planned ? JSON.stringify(withoutStatus(planned as never)) !== fileDefinition : null, p.report.compositions.find((c: Json) => c.composition === target.item)?.versions.find((x: Json) => x.version === target.version)?.contentHash === H(JSON.parse(fileDefinition))]);
            }
            t.row(`${label}: every other composition is planned whole, with its provenance`, [true, true], [othersPlanned, othersProvenance]);
            t.row(`${label}: the file's text is unchanged by planning, and planning it again gives the same answer`, [true, true], [body === copy, JSON.stringify(await plan(body)) === JSON.stringify(p)]);
            done = true;
            break;
          }
          if (!done) t.seen(`${ref}: ${alt.name} (${wantFinal ? "finalized" : "draft"})`, "no version of that finality to which it applies in this world");
        }
      }
      // Several compositions altered in one file.
      if (base.items.length >= 3) {
        const section = clone(base);
        const [a, b] = section.items;
        a.versions[0].definition.states[0].title = ` ${a.versions[0].definition.states[0].title ?? "T"} `;
        ownProto(b.versions[b.versions.length - 1].definition.states[0].template, null);
        rehash(a);
        rehash(b);
        const p = await plan(text(projectFile(ref, section)));
        const want = NEW ? [a.composition, b.composition].sort() : [];
        t.row(`${ref}: two compositions altered in one file: ${NEW ? "each refused, the rest planned" : "both accepted"}`, [want, NEW ? base.items.length - 2 : base.items.length], [p.report.refused.map((r: Json) => r.composition).sort(), p.report.compositions.length]);
      }
    }
    t.write(`q1a-differential.${WHICH}.txt`);
    expect(t.failed).toBe(0);
  });

  it("B: the fixed-point check comes after shape, hashes and rules", async () => {
    const t = new Table(`probe q1b (${WHICH} candidate): which refusal a file with two faults gets`);
    const base = await savedSection("shadcn", shadcnWorld as never);
    const item0 = () => { const s = clone(base); const i = s.items.find((x: Json) => x.composition === "close-workspace"); return { s, i }; };
    const pad = (i: Json, n = 0) => (i.versions[n].definition.states[0].title = `  ${i.versions[n].definition.states[0].title}  `);
    const codes = async (s: Json) => (await plan(text(projectFile("shadcn", s)))).report.refused.map((r: Json) => `${r.code}${r.version === undefined ? "" : `@${r.version}`}`);
    const fp = NEW ? ["definition-unrepresentable@1"] : [];
    { const { s, i } = item0(); pad(i); rehash(i); t.row("control: padded title, valid hashes", fp, await codes(s)); }
    { const { s, i } = item0(); pad(i); t.row("padded title, the content hash left stale: the integrity refusal", ["content-hash-mismatch@1"], await codes(s)); }
    { const { s, i } = item0(); pad(i); i.versions[0].contentHash = H(i.versions[0].definition); t.row("padded title, content hash recomputed, the item hash left stale: the item's integrity refusal", ["item-hash-mismatch"], await codes(s)); }
    { const { s, i } = item0(); pad(i); pad(i, 1); pad(i, 2); rehash(i); i.versions[1].contentHash = "0".repeat(64); t.row("three padded versions, one stale content hash: only the integrity refusal, naming that version", ["content-hash-mismatch@2"], await codes(s)); }
    { const { s, i } = item0(); pad(i); i.versions[0].definition.status = "approved"; rehash(i); const c = await codes(s); t.row("padded title and a legacy status present (valid hashes): the rule's refusal, not the fixed-point one", false, c.some((x) => x.startsWith("definition-unrepresentable"))); t.seen("…its code", c); }
    { const { s, i } = item0(); pad(i); i.finalized = [1, 2, 3]; rehash(i); const c = await codes(s); t.row("padded title and every version finalized… (valid hashes): accepted as finalized or refused by a rule, never silently", true, c.length >= (NEW ? 1 : 0)); t.seen("…its code", c); }
    { const { s, i } = item0(); pad(i); i.finalized = [2, 1]; rehash(i); const c = await codes(s); t.row("padded title and `finalized` out of order (valid hashes): the rule's refusal", false, c.some((x) => x.startsWith("definition-unrepresentable"))); t.seen("…its code", c); }
    { const { s, i } = item0(); pad(i); i.versions[0].definition.unknownKey = 1; rehash(i); t.row("padded title and an unknown key (the parser refuses): the same existing code", ["definition-unrepresentable@1"], await codes(s)); }
    { const { s, i } = item0(); pad(i); rehash(i); s.items.push(clone(i)); const p = await plan(text(projectFile("shadcn", s))); t.row("a padded item and its duplicate: both refused as duplicates, before anything else", true, p.report.refused.length === 2 && p.report.refused.every((r: Json) => /duplicate/.test(r.code))); t.seen("…their codes", p.report.refused.map((r: Json) => r.code)); }
    { const s = clone(base); const i = s.items.find((x: Json) => x.promotedFrom); pad(i); i.promotedFrom.version = 1.5; rehash(i); const c = await codes(s); t.row("a promoted draft padded AND its promotion entry malformed: the composition is refused either way", 1, c.length); t.seen("…its code (the definition is read before the promotion entry)", c); }
    { const { s, i } = item0(); pad(i, 2); rehash(i); const c = await codes(s); t.row("only the draft (version 3) padded: the refusal names version 3 and takes the finalized versions with it", NEW ? ["definition-unrepresentable@3"] : [], c); }
    { const { s, i } = item0(); pad(i, 0); pad(i, 2); rehash(i); const c = await codes(s); t.seen("versions 1 and 3 both padded: refusals", c); t.row("…the composition is refused once it has any", NEW, c.length >= 1); }
    t.write(`q1b-order.${WHICH}.txt`);
    expect(t.failed).toBe(0);
  });

  it("C: hand-altered files that are fixed points stay accepted", async () => {
    const t = new Table(`probe q1c (${WHICH} candidate): alterations the parser genuinely preserves, and respellings of the text`);
    for (const [ref, world] of [["astryx", astryxWorld], ["shadcn", shadcnWorld]] as const) {
      const base = await savedSection(ref, world as never);
      const withData = base.items.flatMap((i: Json) => i.versions.map((v: Json) => [i.composition, v.definition] as const)).find(([, d]: readonly [string, Json]) => d.scenarios?.[0]?.data && Object.keys(d.scenarios[0].data).length > 0)!;
      const preserved: Array<[string, (d: Json) => void]> = [
        ["an own __proto__ nested one level inside a scenario's data", (d) => { const data = d.scenarios[0].data; const k = Object.keys(data).find((x) => data[x] && typeof data[x] === "object" && !Array.isArray(data[x])); if (k) ownProto(data[k], { nested: true }); else data.holder = JSON.parse('{"__proto__":{"nested":true},"kept":1}'); }],
        ["an own __proto__ inside a template node's props", (d) => { const node = d.states[0].template; node.props = node.props ?? {}; ownProto(node.props, "a string value"); }],
        ["an own __proto__ in a template child", (d) => { const node = d.states[0].template; if (Array.isArray(node.children) && node.children[0] && typeof node.children[0] === "object") ownProto(node.children[0], [1, 2]); else { node.extra = JSON.parse('{"__proto__":[1,2]}'); } }],
        ["a scenario's data members in another order, and integer-like keys", (d) => { d.scenarios[0].data = { ...reversed(d.scenarios[0].data), "10": "ten", "2": "two", "b": -0 }; }],
        ["a lone surrogate, an NFD string and inner whitespace in scenario data", (d) => { d.scenarios[0].data.note = "a\ud83d b  é  \t c"; }],
        ["inner whitespace kept in a string (a state's title where one has it, else the name)", (d) => { const st = (d.states as Json[]).find((x) => typeof x.title === "string"); if (st) st.title = "Two  spaces\tinside"; else d.name = "Two  spaces\tinside"; }],
      ];
      for (const [name, alter] of preserved) {
        const section = clone(base);
        const item = section.items.find((i: Json) => i.composition === withData[0]);
        const v = item.versions.find((x: Json) => x.definition.version === withData[1].version);
        alter(v.definition);
        rehash(item);
        const body = text(projectFile(ref, section));
        const p = await plan(body);
        const planned = [...p.records.versions, ...p.records.drafts].find((d) => d.id === item.composition && d.version === v.definition.version);
        t.row(`${ref} ${item.composition}@${v.definition.version}: ${name}: accepted, and planned exactly as the file holds it`, [[], true, true], [p.report.refused, !!planned && JSON.stringify(withoutStatus(planned as never)) === JSON.stringify(v.definition), body.includes('"__proto__"') === name.includes("__proto__")]);
      }
      // Respellings of the TEXT that leave every parsed value as it was: the hashes in the file are untouched.
      const canonical = text(projectFile(ref, base));
      const parsed = JSON.stringify(JSON.parse(canonical));
      const respelled: Array<[string, string]> = [
        ["compact, no whitespace", JSON.stringify(JSON.parse(canonical))],
        ["four-space indentation and CRLF line endings", JSON.stringify(JSON.parse(canonical), null, 4).replace(/\n/g, "\r\n")],
        ["tabs between tokens", JSON.stringify(JSON.parse(canonical), null, "\t")],
        ["every 'e' in a string written as \\u0065, every '/' as \\/", canonical.replace(/"((?:[^"\\]|\\.)*)"/g, (m, body: string) => `"${body.replace(/e/g, "\\u0065").replace(/\//g, "\\/")}"`)],
        ["integers respelled: 1 as 1.0, 2 as 2e0, 3 as 30E-1 (as values of version members)", canonical.replace(/"version": 1(?=[,\n\r])/g, '"version": 1.0').replace(/"version": 2(?=[,\n\r])/g, '"version": 2e0').replace(/"version": 3(?=[,\n\r])/g, '"version": 30E-1')],
      ];
      const p0 = JSON.stringify(await plan(canonical));
      for (const [name, body] of respelled) {
        const same = JSON.stringify(JSON.parse(body)) === parsed;
        const p = await plan(body);
        t.row(`${ref}: the file respelled (${name}): the text differs, the parsed value does not, nothing is refused and the plan is the same`, [true, true, [], true], [body !== canonical, same, p.report.refused, JSON.stringify(p) === p0]);
      }
    }
    t.write(`q1c-preserved.${WHICH}.txt`);
    expect(t.failed).toBe(0);
  });

  it("D: saver-written files are never refused, and every accepted definition is what the file holds", async () => {
    const t = new Table(`probe q1d (${WHICH} candidate): saver-written files`);
    const fixtures = (name: string): Json => JSON.parse(readFileSync(new URL(`../experimental/portability/fixtures/${name}.compositions-section.json`, import.meta.url), "utf8"));
    const unopenable = async (store: never, project: string) => {
      await (shadcnWorld as never as (s: never, p: string) => Promise<void>)(store, project);
      const v = readRecord("versions", store).value;
      const d = readRecord("drafts", store).value;
      const closedFinal = dangerZone("closed-final", 1, "approved", true, "Closed (finalized)") as Json;
      closedFinal.states[0].purpose = "an-intent-this-build-does-not-have";
      const closedDraft = dangerZone("closed-draft", 1, "draft", true, "Closed (draft)") as Json;
      closedDraft.states[0].purpose = "another-intent-this-build-does-not-have";
      put("versions", { approved: [...v.approved, closedFinal], retired: [] }, store);
      put("drafts", { drafts: [...d.drafts, closedDraft] }, store);
    };
    const cases: Array<[string, Ref, () => Promise<Json>, { contract: Json; profile: Json } | undefined]> = [
      ["the reviewer's Astryx world (three finalized and a draft; A3 conversions; A4-authored data; a promoted draft)", "astryx", () => savedSection("astryx", astryxWorld as never), undefined],
      ["the reviewer's shadcn/ui world (two finalized and a draft; a conversion; a promoted draft)", "shadcn", () => savedSection("shadcn", shadcnWorld as never), undefined],
      ["the shadcn/ui world with a finalized version and a draft this build cannot open", "shadcn", () => savedSection("shadcn", unopenable as never), undefined],
      ["the committed Astryx fixture", "astryx", async () => fixtures("astryx"), undefined],
      ["the committed shadcn/ui fixture (post-F2)", "shadcn", async () => fixtures("shadcn"), undefined],
      ["the committed pre-F2 shadcn/ui fixture, with the genuine pre-F2 vocabulary", "shadcn", async () => fixtures("shadcn-pre-f2"), preF2()],
      ["the committed empty bound section", "astryx", async () => fixtures("empty-bound"), undefined],
    ];
    for (const [name, ref0, make, vocab] of cases) {
      const section = await make();
      const ref = (section.reference ?? ref0) as Ref;
      const body = text(projectFile(ref, section, vocab));
      const p = await plan(body);
      const inFile = new Map<string, { definition: Json; contentHash: string; finalized: boolean }>(section.items.flatMap((i: Json) => i.versions.map((v: Json) => [keyOf(v.definition), { definition: v.definition, contentHash: v.contentHash, finalized: i.finalized.includes(v.definition.version) }] as const)));
      const planned = [...p.records.versions.map((d) => ["versions", d] as const), ...p.records.drafts.map((d) => ["drafts", d] as const)];
      t.row(`${name}: nothing refused; every version planned; bound`, [[], inFile.size, ref], [p.report.refused, planned.length, p.binding?.reference ?? null]);
      t.row(`${name}: each planned definition without status serializes exactly as the file's definition`, true, planned.every(([, d]) => JSON.stringify(withoutStatus(d as never)) === JSON.stringify(inFile.get(keyOf(d))!.definition)));
      t.row(`${name}: each reported content hash is the file's, and is the reviewer's hash of what is planned`, true, p.report.compositions.every((c: Json) => c.versions.every((v: Json) => { const f = inFile.get(`${c.composition}@${v.version}`)!; const d = planned.find(([, x]) => x.id === c.composition && x.version === v.version)![1]; return v.contentHash === f.contentHash && v.contentHash === H(withoutStatus(d as never)); })));
      t.row(`${name}: status follows the explicit finalized list (finalized: "approved" in versions; otherwise "draft" in drafts)`, true, planned.every(([where, d]) => { const f = inFile.get(keyOf(d))!.finalized; return f ? where === "versions" && d.status === "approved" : where === "drafts" && d.status === "draft"; }));
      const opens = p.report.compositions.flatMap((c: Json) => c.versions).filter((v: Json) => v.opens).length;
      t.seen(`${name}: versions that open here`, `${opens} of ${planned.length}`);
      // Through the real record validators into a receiving store, read back, and saved again.
      const dst = scoped(mem(), `dst-${ref}`, ref);
      put("promotions", { promoted: p.records.promotions }, dst);
      put("versions", { approved: p.records.versions, retired: [] }, dst);
      put("drafts", { drafts: p.records.drafts }, dst);
      put("conversions", { converted: p.records.conversions.map((c) => ({ ...c, project: `dst-${ref}` })) }, dst);
      const back = [...readRecord("versions", dst).value.approved, ...readRecord("drafts", dst).value.drafts];
      t.row(`${name}: stored through the real writers and read back: every definition identical to the planned one`, true, back.length === planned.length && back.every((d) => JSON.stringify(d) === JSON.stringify(planned.find(([, x]) => keyOf(x) === keyOf(d))![1])));
      const pk = packagedReferences();
      const again = await buildCompositionsSection({ reference: ref, baseSha256: pk[ref].baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(dst), packaged: pk, vocabulary: binding(ref).contract as never });
      t.row(`${name}: saved again from the receiving store: the same items, definitions, content hashes and item hashes`, true, again.ok && JSON.stringify(again.section.items) === JSON.stringify([...section.items].sort((a: Json, b: Json) => (a.composition < b.composition ? -1 : 1))));
    }
    t.write(`q1d-saver-written.${WHICH}.txt`);
    expect(t.failed).toBe(0);
  });

  it("E: the saver's own boundary: stored text the record parser normalizes", async () => {
    const t = new Table(`probe q1e (${WHICH} candidate): stored text in another form, read by the existing reader, saved, then planned`);
    t.note("The stored text is written past the writer (as a hand-edited browser store could hold it). That the existing reader normalizes it is inherited behavior, outside this correction; what is shown is that the saver's output is nevertheless a fixed point and is not refused.");
    const store = scoped(mem(), "odd", "shadcn");
    const v1 = dangerZone("close-workspace", 1, "approved", false) as Json;
    const odd = reversed(v1);
    const TITLE = v1.states[0].title ?? "Zone";
    odd.states = [reversed({ ...v1.states[0], title: `  ${TITLE}  `, description: ` ${v1.states[0].description ?? "Described."}\n` }), ...v1.states.slice(1)];
    odd.scenarios = (v1.scenarios as Json[]).map((s, n) => (n === 0 ? { ...s, title: `\t${s.title ?? "Example"}\t`, data: JSON.parse(`{"__proto__":{"x":1},${JSON.stringify(s.data ?? {}).slice(1)}`.replace(/,}$/, "}")) } : s));
    const emptyDefault = ["inputs", "actions", "parameters", "data"].find((k) => Array.isArray(odd[k]) && odd[k].length === 0);
    if (emptyDefault) delete odd[emptyDefault];
    putRaw(store, "versions", { approved: [odd], retired: [] });
    const read = readRecord("versions", store);
    t.row("the existing reader reads the record", "ok", read.status);
    const asRead = read.value.approved[0] as unknown as Json;
    t.row("what it returns is the parser's form: schema order, trimmed, the top-level __proto__ gone, the default present", ["id", TITLE, false, true], [Object.keys(asRead)[0], asRead.states[0].title, Object.prototype.hasOwnProperty.call(asRead.scenarios[0].data ?? {}, "__proto__"), emptyDefault ? Array.isArray(asRead[emptyDefault]) : true]);
    const pk = packagedReferences();
    const saved = await buildCompositionsSection({ reference: "shadcn", baseSha256: pk.shadcn.baseSha256, history: { previousBases: [], incomplete: false }, read: fourReader(store), packaged: pk, vocabulary: binding("shadcn").contract as never });
    t.row("the saver saves it with no stop, qualification or note", { ok: true, qualifications: [], notes: [] }, saved.ok ? { ok: true, qualifications: saved.qualifications, notes: saved.notes } : saved);
    if (saved.ok) {
      const d = saved.section.items[0]!.versions[0]!.definition as unknown as Json;
      t.row("the travelling definition is the reader's reading without status", true, JSON.stringify(d) === JSON.stringify(withoutStatus(asRead)));
      const p = await plan(text(projectFile("shadcn", saved.section)));
      t.row("planned: nothing refused; the planned definition is the file's", [[], true], [p.report.refused, JSON.stringify(withoutStatus(p.records.versions[0] as never)) === JSON.stringify(d)]);
    }
    t.write(`q1e-saver-boundary.${WHICH}.txt`);
    expect(t.failed).toBe(0);
  });
});
