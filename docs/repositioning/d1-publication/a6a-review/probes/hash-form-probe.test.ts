/**
 * A6a independent review, section 9 (inputs to A6 only): what text a composition's content hash is taken over.
 *
 * Not part of the candidate. Copied into a scratch worktree as packages/composer-core/src/compositions/
 * zz-a6a-review-hash.test.ts and removed afterwards. It reads the packaged Astryx compositions through the real
 * parser and computes the real pins. It changes no code and decides nothing about A6's format.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { compositionPins } from "./instantiate";
import { parseCompositionsSidecar } from "./schema";

const raw = JSON.parse(readFileSync(fileURLToPath(new URL("../../../contracts/astryx.compositions.json", import.meta.url)), "utf8"));
const reverseKeys = (v: unknown, deep: boolean): unknown =>
  Array.isArray(v) ? v.map((x) => (deep ? reverseKeys(x, deep) : x)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as object).reverse().map(([k, x]) => [k, deep ? reverseKeys(x, deep) : x])) : v;
const load = (doc: unknown) => { const p = parseCompositionsSidecar(doc); if (!p.ok) throw new Error(JSON.stringify(p.issues[0])); return p.sidecar.compositions; };
const out: Record<string, unknown> = {};

it("records what the content hash follows", async () => {
  const held = load(raw);
  const first = held[0];
  const base = await compositionPins(first);
  out.composition = `${first.id}@${first.version}`;
  out.statusAsHeld = first.status;

  // 1. The same definition with its status flipped: is status inside the hashed text?
  const flipped = await compositionPins({ ...first, status: first.status === "approved" ? "draft" : "approved" });
  out.statusIsInsideCompositionSha256 = flipped.compositionSha256 !== base.compositionSha256;
  out.statusIsInsideInteractionSha256 = flipped.interactionSha256 !== base.interactionSha256;

  // 2. The file's text against the loader's value: is the hash that of the file's own text for this definition?
  const fileText = JSON.stringify(raw.compositions[0]);
  out.loaderValueEqualsFileText = JSON.stringify(first) === fileText;

  // 3. The definition's top-level keys in reverse order in the file, then through the loader.
  const top = structuredClone(raw); top.compositions[0] = reverseKeys(top.compositions[0], false);
  out.topLevelKeyOrderChangesHash = (await compositionPins(load(top)[0])).compositionSha256 !== base.compositionSha256;

  // 4. Every object's keys in reverse order, at every depth, then through the loader.
  const deep = structuredClone(raw); deep.compositions[0] = reverseKeys(deep.compositions[0], true);
  let deepHash: string | null = null, deepRefused: string | null = null;
  try { deepHash = (await compositionPins(load(deep)[0])).compositionSha256; } catch (e) { deepRefused = String(e).slice(0, 160); }
  out.nestedKeyOrderChangesHash = deepHash === null ? `refused: ${deepRefused}` : deepHash !== base.compositionSha256;

  // 5. A round trip through JSON text and the loader again (what a stored record goes through): stable?
  const again = structuredClone(raw); again.compositions = JSON.parse(JSON.stringify(held));
  out.stableThroughStoreAndReload = (await compositionPins(load(again)[0])).compositionSha256 === base.compositionSha256;

  // 6. Every packaged definition: does the loader's value differ from the file's text for any (defaults filled, keys reordered)?
  out.definitions = held.length;
  out.loaderValueDiffersFromFileTextFor = held.filter((c, n) => JSON.stringify(c) !== JSON.stringify(raw.compositions[n])).length;

  console.log("A6A-REVIEW-HASH " + JSON.stringify(out, null, 1));
  expect(base.compositionSha256).toMatch(/^[0-9a-f]{64}$/);
});
