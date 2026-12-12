/**
 * A1: the Inspector's line about where a kept screen came from (STRUCTURED-PROVENANCE.md, section 3.2; tests 2 and 11).
 *
 * It is read from the screen's stored `x-source` record, so it survives a reload, and it still names a source that has
 * been renamed or removed since. It never says the screen is the same as its source: when the two surfaces differ now,
 * it says so, without saying which of them changed. A screen kept before A1 has only the description's sentence, which
 * names the source by id and does not say whether it was a copy or a replay; it reads exactly as it did in V6.
 *
 * The record is provenance only. Nothing here reads approval, eligibility or publication, and nothing there reads this.
 */
import { sameSurface, type ExampleSourceRead } from "@dspack-studio/composer-core";

/** A screen of the project, found by id: the source as it is now, if it is still there. */
export type SourceLookup = (id: string) => { name: string; surface: unknown; reference: boolean } | undefined;

export function sourceLine(screen: { reference: boolean; surface: unknown; source?: ExampleSourceRead | null }, lookup: SourceLookup, system: string): string | null {
  const { source } = screen;
  if (screen.reference || !source) return null;
  const found = lookup(source.example.id);

  if (!source.structured) {
    // Before A1: the id only, and no kind. Said as V6 said it.
    return found ? `From the ${system} example “${found.name}”` : `From one of ${system}’s examples`;
  }

  const recorded = source.example.name;
  const atTheTime = source.system.version ? `${source.system.name} ${source.system.version}` : source.system.name;
  if (!found) {
    return source.kind === "example-copy"
      ? `Made from the ${atTheTime} example “${recorded}”, which is no longer in this project.`
      : `Kept from a demo replay of “${recorded}” (${atTheTime}), which is no longer in this project.`;
  }

  const what = found.reference ? `the ${system} example` : "your screen";
  const renamed = found.name !== recorded ? ` (now “${found.name}”)` : "";
  const differs = sameSurface(screen.surface, found.surface) ? "" : ` It differs from that ${found.reference ? "example" : "screen"} now.`;
  const lead = source.kind === "example-copy" ? "Made from" : "Kept from a demo replay of";
  return `${lead} ${what} “${recorded}”${renamed}.${differs}`;
}
