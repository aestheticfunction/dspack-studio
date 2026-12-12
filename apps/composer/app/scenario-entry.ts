/**
 * The entry the older Surfaces editor writes when it saves (`views/scenario-view.tsx`).
 *
 * It rebuilds the entry from its form's fields and the drawn surface, as it always has. A1 (SP-6): when the form edits
 * an entry that already exists, that entry's `x-source` record is kept exactly as it was, so renaming or describing a
 * copy does not lose where it came from. The record is carried verbatim, even one this version cannot read: the editor
 * neither repairs nor drops what it does not understand. A new surface, including one the editor's "copy to project"
 * starts from a reference row, is the designer's own and gets no record.
 */
export interface ScenarioMeta {
  intent: string;
  name: string;
  prompt: string;
  description: string;
}

export function savedScenarioEntry(input: {
  id: string;
  meta: ScenarioMeta;
  surface: Record<string, unknown>;
  original: Record<string, unknown> | null | undefined;
}): Record<string, unknown> {
  const { id, meta, surface, original } = input;
  const kept = original && original["x-source"] !== undefined ? { "x-source": structuredClone(original["x-source"]) } : {};
  return {
    id,
    intent: meta.intent,
    ...(meta.name ? { name: meta.name } : {}),
    ...(meta.prompt ? { prompt: meta.prompt } : {}),
    ...(meta.description ? { description: meta.description } : {}),
    surface: { ...surface },
    ...kept,
  };
}
