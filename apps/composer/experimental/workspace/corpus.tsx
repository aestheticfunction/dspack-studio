"use client";

/**
 * The reference corpus at the workspace's A2UI version (P2b, experimental build only).
 *
 * Every surface of Composer's two packaged references (shadcn/ui v3 and Astryx), emitted at build time by the same
 * dspack-emit in 0.9.1 (app/demo/generated/emit.<id>.json, what Preview renders) and in 1.0
 * (emit.<id>.v1_0.json, only ever imported here), drawn on each design system's own canvas in the version the
 * workspace renders. Same fixture, same canvas, same viewport in both versions: the comparison the browser suite
 * screenshots. A surface the emitter refused (a declared casualty) is listed with its reason and not drawn. After
 * the shadcn/ui corpus come its synthetic accessibility probes (probe.*: one Spinner or Skeleton each).
 *
 * Nothing runs here: an action is shown as the renderer-to-agent message the renderer wrote, never sent anywhere.
 */
import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import type { A2uiClientAction, OutboundActionMessage } from "@dspack-studio/a2ui-ingest";
import { canvasScopeFor, registryFor } from "./registries";
import { contextKeys } from "./action-diagnostic";
import { ProtocolCanvas } from "./protocol-canvas";
import { ShownNoteText, shownSentence, useShownPress } from "./shown-note";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";

type Json = Record<string, any>;
type Reference = "shadcn" | "astryx";
type Emitted = { catalog: Json; surfaces: Array<{ name: string; messages?: unknown[]; error?: string }> };

const REFERENCES: Array<{ id: Reference; label: string }> = [
  { id: "shadcn", label: "shadcn/ui v3" },
  { id: "astryx", label: "Astryx" },
];

async function emittedFor(id: Reference, version: "0.9.1" | "1.0"): Promise<Emitted> {
  const emitted = (
    version === "1.0"
      ? id === "shadcn"
        ? await import("../../app/demo/generated/emit.shadcn.v1_0.json")
        : await import("../../app/demo/generated/emit.astryx.v1_0.json")
      : id === "shadcn"
        ? await import("../../app/demo/generated/emit.shadcn.json")
        : await import("../../app/demo/generated/emit.astryx.json")
  ).default as unknown as Emitted;
  if (id !== "shadcn") return emitted;
  // The synthetic accessibility probes (scripts/demo-assets.mjs): after the corpus, named "probe.*".
  const probes = (await import("../../app/demo/generated/emit.shadcn.probes.json")).default as unknown as Record<string, Emitted["surfaces"]>;
  return { ...emitted, surfaces: [...emitted.surfaces, ...(probes[version] ?? [])] };
}

export const CorpusView: FC<{ a2uiVersion: "0.9.1" | "1.0"; announce: (text: string) => void }> = ({ a2uiVersion, announce }) => {
  const [reference, setReference] = useState<Reference>("shadcn");
  const [loaded, setLoaded] = useState<{ key: string; emitted: Emitted } | null>(null);
  const key = `${reference}:${a2uiVersion}`;
  // What is shown is always what was loaded for the current reference and version, never the previous one's.
  const emitted = loaded?.key === key ? loaded.emitted : null;
  const [surfaceName, setSurfaceName] = useState<string | null>(null);
  // Only what is shown is kept: the version, the action's name and its context's keys, never a value (P2b review N6).
  const [sent, setSent] = useState<{ label: string; version: string; name: string; keys: string[] } | null>(null);
  // C5b: a shown control's press, said where an action's message is (and replacing it).
  const [shownPress, setShownPress] = useState<ShownPress | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    void emittedFor(reference, a2uiVersion).then((e) => {
      if (cancelled) return;
      setLoaded({ key: `${reference}:${a2uiVersion}`, emitted: e });
      setSurfaceName((s) => (s && e.surfaces.some((x) => x.name === s) ? s : e.surfaces[0]?.name ?? null));
    });
    return () => {
      cancelled = true;
    };
  }, [reference, a2uiVersion]);

  const surface = emitted?.surfaces.find((s) => s.name === surfaceName) ?? null;
  const registry = useMemo(() => (emitted ? registryFor(reference, emitted.catalog) : null), [reference, emitted]);
  const scope = canvasScopeFor(reference);
  const onShownPress = useCallback(
    (press: ShownPress) => {
      setSent(null);
      setShownPress(press);
      announce(shownSentence(press));
    },
    [announce],
  );
  useShownPress(frame, onShownPress);
  // The note names a control of the surface shown: another surface, design system or version clears it.
  useEffect(() => setShownPress(null), [reference, surfaceName, a2uiVersion]);
  const onAction = (action: A2uiClientAction, message?: OutboundActionMessage) => {
    const label = String((action as { name?: unknown }).name ?? "action");
    setShownPress(null);
    if (message) {
      setSent({ label, version: String(message.version), name: String(message.action.name), keys: contextKeys(message.action.context) });
      announce(`${label}: shown as an A2UI ${message.version} action message, not sent.`);
    } else announce(`${label}: not sent.`);
  };

  return (
    <section className="cl-canvas cl-corpus" aria-labelledby="cl-corpus-title" data-testid="corpus" data-version={a2uiVersion} data-loaded={emitted ? reference : ""}>
      <div className="cl-corpus__bar">
        <h2 id="cl-corpus-title" className="cl-corpus__title">
          Reference corpus at A2UI {a2uiVersion}
        </h2>
        <label>
          Design system{" "}
          <select className="st-input" value={reference} onChange={(e) => setReference(e.target.value as Reference)} data-testid="corpus-reference">
            {REFERENCES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Surface{" "}
          <select className="st-input" value={surfaceName ?? ""} onChange={(e) => setSurfaceName(e.target.value)} data-testid="corpus-surface" disabled={!emitted}>
            {(emitted?.surfaces ?? []).map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
                {s.error ? " (not emitted)" : s.name.startsWith("probe.") ? " (accessibility probe)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="cl-note">The same surfaces Preview draws, emitted by the same dspack-emit in A2UI {a2uiVersion}. Nothing here is sent anywhere.</p>
      {!emitted || !registry ? (
        <p className="cl-loading" role="status">
          Loading the corpus…
        </p>
      ) : !surface ? null : surface.error ? (
        <p className="cl-note" role="status" data-testid="corpus-refused">
          Not emitted: {surface.error}
        </p>
      ) : (
        <div className="cl-stage">
          <div ref={setFrame} {...scope.attrs} className="cl-frame" style={{ background: scope.background }} data-project-canvas="corpus" data-testid="corpus-canvas">
            <ProtocolCanvas key={`${reference}:${surface.name}:${a2uiVersion}`} a2uiVersion={a2uiVersion} catalog={emitted.catalog} registry={registry} messages={surface.messages ?? []} onAction={onAction} />
          </div>
        </div>
      )}
      {shownPress && (
        <div className="cl-action" role="status" data-testid="corpus-shown">
          <p>
            <ShownNoteText press={shownPress} />
          </p>
          <button className="cl-tool" onClick={() => setShownPress(null)} aria-label="Dismiss the note">
            Dismiss
          </button>
        </div>
      )}
      {sent && (
        <div className="cl-action" role="status" data-testid="corpus-action">
          <p>
            <strong>Not sent.</strong> {sent.label}, as an A2UI {sent.version} action message the renderer wrote, its context's fields named and no value shown: <code>{JSON.stringify({ version: sent.version, action: { name: sent.name, context: sent.keys } })}</code>
          </p>
          <button className="cl-tool" onClick={() => setSent(null)} aria-label="Dismiss the action message">
            Dismiss
          </button>
        </div>
      )}
    </section>
  );
};
