/**
 * A3: the compositions made from a screen, for the screen's own Inspector line ("A composition was made from this
 * screen. Open it."). A plain read of the project's records, with none of the composition runtime, so Build can ask
 * without loading it. A record whose composition the project no longer has is not listed; a malformed, missing or
 * unreadable record lists nothing.
 */
import { scopedStore, type WorkspaceContext } from "./context";
import { browserStore, readRecord, type KeyValueStore } from "./storage";

export interface MadeFromScreen {
  id: string;
  /** Its latest version, the one Compositions opens. */
  version: number;
  name: string;
}

export function madeFromScreen(context: WorkspaceContext, screenId: string, store?: KeyValueStore | null): MadeFromScreen[] {
  const s = store === undefined ? (scopedStore(browserStore() as never, context) as KeyValueStore | null) : store;
  const records = readRecord("conversions", s);
  if (records.status !== "ok") return [];
  const all = [...readRecord("versions", s).value.approved, ...readRecord("drafts", s).value.drafts] as Array<{ id: string; version: number; name: string }>;
  const latest = new Map<string, { id: string; version: number; name: string }>();
  for (const c of all) if (c && typeof c.id === "string" && (!latest.has(c.id) || latest.get(c.id)!.version < c.version)) latest.set(c.id, c);
  return records.value.converted
    .filter((c) => c.screen.id === screenId && latest.has(c.composition))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((c) => {
      const l = latest.get(c.composition)!;
      return { id: l.id, version: l.version, name: String(l.name ?? l.id) };
    });
}
