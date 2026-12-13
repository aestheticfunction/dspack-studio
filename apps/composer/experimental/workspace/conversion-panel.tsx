"use client";

/**
 * A3: a composition made from a screen, in its Inspector (docs/repositioning/d1-publication/v5/CONVERSION.md, sections
 * 3 to 5). It says where the composition came from and when, whether that screen has changed or gone since, and, for a
 * draft, what the conversion left to its designer, read from the draft as it stands now.
 *
 * It is a note. Nothing that checks, approves or authorizes a composition reads the record this shows, and nothing here
 * changes the screen: there is no sync in either direction, and the panel says so.
 */
import { useEffect, useMemo, useState } from "react";
import type { CompositionDefinition, Governor } from "@dspack-studio/composer-core/compositions";
import { conversionDay, conversionNeeds, sourceStanding, type SourceStanding } from "./conversion";
import { wireframedNames } from "./registries";
import type { Conversion } from "./storage";

export function ConversionDetails({
  record,
  definition,
  governor,
  reference,
  examples,
}: {
  record: Conversion;
  definition: CompositionDefinition;
  governor: Governor;
  /** The project's design system, as the canvas's registry knows it. */
  reference: string;
  /** The project's own examples as they are now; absent where Build's records were not handed in. */
  examples: ReadonlyArray<{ id?: unknown; surface?: unknown }> | undefined;
}) {
  const [standing, setStanding] = useState<SourceStanding | null>(null);
  useEffect(() => {
    if (!examples) return;
    let live = true;
    void sourceStanding(record, examples).then((s) => live && setStanding(s));
    return () => {
      live = false;
    };
  }, [record, examples]);
  const needs = useMemo(() => conversionNeeds(governor, definition, new Set(wireframedNames(reference, governor.catalog(governor.messageVersion)))), [governor, definition, reference]);
  const groups: Array<[string, string, string[]]> = needs
    ? [
        ["not-sent", "Drawn, but not sent", needs.notSent],
        ["authoring", "Left for you to author", needs.authoring],
        ["wireframe", "Drawn as a wireframe", needs.wireframe],
        ["approval", "Checks and approval", needs.approval],
        ["agents", "When agents use it", needs.agents],
      ]
    : [];
  return (
    <div className="cl-conv" data-testid="conversion-details">
      <p className="cl-text" data-testid="conversion-made-from">
        Made from the screen <em>{record.screen.name}</em> on {conversionDay(record)}, on this device.
      </p>
      {standing && standing.state !== "unchanged" && (
        <p className="cl-text cl-conv__changed" data-testid="conversion-standing" data-state={standing.state}>
          {standing.state === "changed" ? "The screen it was made from has changed since." : "The screen it was made from has been removed."}
        </p>
      )}
      <p className="cl-dim">The two are separate. Changing this composition never changes the screen, and nothing that happens to the screen comes here. This is a note of where it came from, not part of its approval.</p>
      {groups
        .filter(([, , lines]) => lines.length > 0)
        .map(([id, title, lines]) => (
          <div key={id} className="cl-conv__group" data-testid={`conversion-${id}`}>
            <h4 className="cl-conv__h">{title}</h4>
            <ul className="cl-plain">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      {(needs?.coverage ?? []).map((line) => (
        <p key={line} className="cl-dim" data-testid="conversion-coverage">
          {line}
        </p>
      ))}
    </div>
  );
}

export const CONVERSION_PANEL_CSS = `
.cl-conv { display: grid; gap: 8px; }
.cl-conv .cl-text, .cl-conv .cl-dim { margin: 0; }
.cl-conv__changed { color: var(--warn, #c9a35a); }
.cl-conv__group { display: grid; gap: 4px; }
.cl-conv__h { margin: 4px 0 0; font-size: 13px; font-weight: 600; color: var(--fg); }
.cl-conv .cl-plain { overflow-wrap: anywhere; }
`;
