/**
 * The canvas: ingests a generated A2UI catalog + visual registry, processes a
 * message stream, and renders the resulting surface. This component exists so
 * that apps never import @a2ui/* directly — the studio's import-isolation rule
 * keeps every A2UI coupling inside this package (and the renderer registry).
 *
 * Versions (P2b): the canvas renders one A2UI version, `a2uiVersion`, selected by its caller (0.9.1 when none is
 * named, as before). Its catalog and every message must be of that version (./version.ts); otherwise nothing is
 * rendered and the refusal is shown with its reason. The renderer-generated action message (`onActionMessage`) is
 * written by `@a2ui/web_core` in the version of the surface it came from: `{version: "1.0", action}` for a 1.0
 * surface, `{version: "v0.9", action}` for a 0.9.1 one.
 */
import { useEffect, useMemo, useState, type FC } from "react";
import { MessageProcessor, type ActionPayload, type OutboundActionMessage } from "@a2ui/web_core";
import { A2uiSurface, type ReactComponentImplementation } from "@a2ui/react";
import { catalogFor, type Registry } from "./buildCatalog";
import { checkVersions, type RenderVersion } from "./version";

/** What a surface dispatches back to the host: the action, before any envelope. */
export type A2uiClientAction = ActionPayload;
export type { OutboundActionMessage, RenderVersion };

export interface A2uiCanvasProps {
  /** The generated A2UI catalog JSON (from @dspack-studio/contracts), of the selected version. */
  catalog: Record<string, any>;
  /** The visual registry (from @dspack-studio/astryx-renderers). */
  registry: Registry;
  /** The A2UI message stream to process (createSurface/updateComponents/...). */
  messages: unknown[];
  /** The A2UI version this canvas renders. Defaults to 0.9.1. */
  a2uiVersion?: RenderVersion;
  /** The catalog's companion schemas (a 1.0 catalog's common types), checked against the renderer's own. */
  companions?: ReadonlyArray<Record<string, unknown>>;
  /** Called for every action the surface dispatches back to the host. */
  onAction?: (action: A2uiClientAction) => void;
  /** Called with each action's renderer-to-agent message, in the version of the surface that sent it. */
  onActionMessage?: (message: OutboundActionMessage) => void;
  /** Called when the catalog or the messages are refused (unsupported, missing or mixed versions). */
  onRefused?: (reason: string) => void;
}

export const A2uiCanvas: FC<A2uiCanvasProps> = ({ catalog, registry, messages, a2uiVersion = "0.9.1", companions, onAction, onActionMessage, onRefused }) => {
  const check = useMemo(() => checkVersions(a2uiVersion, catalog, messages), [a2uiVersion, catalog, messages]);
  const refusal = check && !check.ok ? check : null;
  // Companions are compared by content, so a caller that passes an equal new array does not rebuild anything.
  const companionsKey = companions ? JSON.stringify(companions) : "";
  // One build per catalog and registry for the page (see catalogFor): the canvas remounts on every replacement.
  // catalogFor returns the same BuiltCatalog for equal content, so the processor below is rebuilt exactly as before.
  const ingested = useMemo((): { built: ReturnType<typeof catalogFor> } | { error: string } | null => {
    if (refusal && refusal.about !== "messages") return null;
    try {
      return { built: catalogFor(catalog, registry, a2uiVersion, companions) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, registry, a2uiVersion, companionsKey, refusal?.about]);
  const built = ingested && "built" in ingested ? ingested.built : null;
  const reason = refusal?.reason ?? (ingested && "error" in ingested ? ingested.error : null);
  const [surfaces, setSurfaces] = useState<Array<{ id: string; surface: any }>>([]);

  useEffect(() => {
    if (reason !== null) onRefused?.(reason);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reason]);

  useEffect(() => {
    if (reason !== null || !built) {
      setSurfaces([]);
      return;
    }
    // Debug telemetry for the remount benchmark: every processor rebuild
    // (canvas remount / message-prefix change) increments a window counter.
    if (typeof window !== "undefined") {
      (window as any).__a2uiCanvasMounts = ((window as any).__a2uiCanvasMounts ?? 0) + 1;
    }
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    // The outbound listener is attached only when the caller wants the messages, so a canvas that does not ask for
    // them builds exactly the processor it always did.
    const outbound = onActionMessage
      ? {
          outboundListener: (message: unknown) => {
            if (message && typeof message === "object" && "action" in message) onActionMessage(message as OutboundActionMessage);
          },
          unifiedOutbound: true,
        }
      : undefined;
    const processor = new MessageProcessor<ReactComponentImplementation>(
      [built.catalog],
      async (action: A2uiClientAction) => onAction?.(action),
      outbound,
    );
    processor.processMessages(structuredClone(messages) as any);
    // Every live surface renders in creation order: an agent may put a
    // second surface beside the first (FM-7: the HITL question) and remove
    // it later (deleteSurface) — the stream, not this canvas, decides.
    setSurfaces(
      Array.from(processor.model.surfacesMap.values())
        .map((model: any) => ({ id: String(model.id), surface: processor.model.getSurface(model.id) }))
        .filter((s) => Boolean(s.surface)),
    );
    if (typeof window !== "undefined" && typeof performance !== "undefined") {
      const w = window as any;
      w.__a2uiProcessMs = (w.__a2uiProcessMs ?? 0) + (performance.now() - t0);
    }
    return () => processor.model.dispose();
    // onAction and onActionMessage are intentionally not dependencies (stable
    // for the surface's lifetime). messages is keyed by LENGTH: a2uiMessagesAt
    // is a prefix accumulator, so equal length implies identical content for
    // one source — this skips rebuilds on playhead-only re-renders (measured
    // 32 -> 8 rebuilds per 8 deliveries). Source switches remount via the key prop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [built, messages.length, reason]);

  if (reason !== null) {
    return (
      <p role="status" data-a2ui-refused={a2uiVersion} style={{ margin: 0, fontSize: 13 }}>
        Not rendered: {reason}.
      </p>
    );
  }
  if (surfaces.length === 0) return null;
  // One shared grid spaces the surfaces; the per-surface wrapper exists only
  // to carry the data-a2ui-surface attribute (a gap on a single-child
  // wrapper would space nothing).
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {surfaces.map(({ id, surface }) => (
        <div key={id} data-a2ui-surface={id} {...(a2uiVersion !== "0.9.1" ? { "data-a2ui-version": a2uiVersion } : {})}>
          <A2uiSurface surface={surface} />
        </div>
      ))}
    </div>
  );
};
