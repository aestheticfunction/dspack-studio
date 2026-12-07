/** Join class names. The renders here never pass conflicting utilities, so no merging is needed. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
