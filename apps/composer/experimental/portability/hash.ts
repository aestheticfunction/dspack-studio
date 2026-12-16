/**
 * A6.2-D1 and A6.2-D2: the portable hash form `sha256:json-stringify/1`, and the item manifest.
 * FAILING-FIRST STUB: the signatures are final; the bodies are not written yet.
 */
export class NotRepresentable extends Error {}
const notYet = (): never => {
  throw new Error("A6.2 failing-first stub: not implemented");
};
export function representable(_value: unknown): boolean {
  return notYet();
}
export function serialize(_value: unknown): string {
  return notYet();
}
export async function portableHash(_value: unknown): Promise<string> {
  return notYet();
}
export function itemManifest(_item: Record<string, unknown>): string {
  return notYet();
}
export async function itemHash(_item: Record<string, unknown>): Promise<string> {
  return notYet();
}
