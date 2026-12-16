/**
 * A6.2-D1 and A6.2-D2: the portable hash form `sha256:json-stringify/1`, and the item manifest.
 *
 * `H(v)` is the lowercase hexadecimal SHA-256 of the UTF-8 encoding of `S(v)`, where `v` is a JSON value as
 * ECMAScript's `JSON.parse` reads it and `S(v)` is ECMAScript's `JSON.stringify(v)` with no replacer and no indent
 * (A6.2-ARCHITECTURE.md, section 5.3, normative for format 0.1). So the form inherits ECMAScript's semantics, stated
 * there and not changed here: members in property order (array-index keys ascending, then the others as they first
 * appear), a repeated member's last value at its first place, numbers as `Number::toString` writes them (negative zero
 * as 0; an integer literal beyond 2^53 is already rounded by `JSON.parse`), lone surrogates escaped, no Unicode
 * normalization. It is a hash of a parsed value, not of the file's bytes.
 *
 * The owner's qualification (A6.2-D2): a value that `JSON.stringify` would not write back as itself is refused with
 * `NotRepresentable`, never hashed. A non-finite number (`1e400` parses to Infinity) would otherwise become `null`;
 * `undefined`, a function, a symbol, a bigint, a sparse array, a cycle or an object that is not a plain object would
 * be dropped, thrown on or rewritten. `JSON.parse` yields none of these except the infinity, so for a file the only
 * case is a number that overflows.
 *
 * Nothing here is a runtime identity: `compositionSha256` and `interactionSha256` (composer-core instantiate.ts) are
 * other hashes, unchanged and never compared with these. Hashing is asynchronous, through WebCrypto, so the same code
 * runs in a browser and under Node.
 */
export class NotRepresentable extends Error {
  constructor() {
    super("a value the portable hash form cannot write back faithfully (a non-finite number, or not a JSON value)");
    this.name = "NotRepresentable";
  }
}

const plain = (value: object): boolean => {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

function check(value: unknown, ancestors: Set<object>): boolean {
  switch (typeof value) {
    case "string":
    case "boolean":
      return true;
    case "number":
      return Number.isFinite(value);
    case "object": {
      if (value === null) return true;
      if (ancestors.has(value)) return false;
      ancestors.add(value);
      let ok: boolean;
      if (Array.isArray(value)) {
        ok = true;
        for (let i = 0; ok && i < value.length; i++) ok = Object.prototype.hasOwnProperty.call(value, i) && check(value[i], ancestors);
      } else ok = plain(value) && Object.keys(value).every((k) => check((value as Record<string, unknown>)[k], ancestors));
      ancestors.delete(value);
      return ok;
    }
    default:
      return false;
  }
}

/** Whether `S(value)` writes the value back as itself: a JSON value with only finite numbers. */
export function representable(value: unknown): boolean {
  return check(value, new Set());
}

/** `S(value)`. Throws `NotRepresentable` for a value it cannot write back faithfully. */
export function serialize(value: unknown): string {
  if (!representable(value)) throw new NotRepresentable();
  return JSON.stringify(value);
}

async function sha256(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** `H(value)`: the portable hash. Rejects with `NotRepresentable` for a value it cannot write back faithfully. */
export async function portableHash(value: unknown): Promise<string> {
  return sha256(serialize(value));
}

/**
 * The item manifest (A6.2-D1), serialized: the five keys in this order, each value exactly as the item holds it, a
 * missing provenance entry as `null`. A version is its definition's number and its content hash, in the item's order.
 * Not covered: the definitions themselves (each `contentHash` is), the item's own `itemHash`, and nothing of the
 * section (its reference, base digest and history).
 */
export function itemManifest(item: Record<string, unknown>): string {
  const versions = (item.versions as Array<{ definition: { version: unknown }; contentHash: unknown }>).map((v) => ({ version: v.definition.version, contentHash: v.contentHash }));
  return serialize({ composition: item.composition, versions, finalized: item.finalized, promotedFrom: item.promotedFrom ?? null, convertedFrom: item.convertedFrom ?? null });
}

/** `itemHash`: H of the item manifest. The item must be shaped (the validator checks the shape first). */
export async function itemHash(item: Record<string, unknown>): Promise<string> {
  return sha256(itemManifest(item));
}
