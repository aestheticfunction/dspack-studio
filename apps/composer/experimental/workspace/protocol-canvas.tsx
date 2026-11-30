"use client";

/**
 * The workspace's canvas in the selected A2UI version (P2b, experimental build only).
 *
 * At 0.9.1 it is exactly the canvas every build has always used: the same props, no outbound listener, and actions
 * as the action payload. At 1.0 it:
 *  - renders with `a2uiVersion: "1.0"`, its 1.0 catalog and that catalog's companion common types (dspack-emit's
 *    catalogCompanionSchemas), which the canvas checks against the renderer's own;
 *  - takes each action as the renderer's own renderer-to-agent message ({version: "1.0", action}, written by
 *    `@a2ui/web_core`), and hands it over with the action, so a governed host can accept the message itself
 *    (Host.actMessage) rather than a payload re-wrapped by Composer.
 */
import { useMemo, type FC } from "react";
import { catalogCompanionSchemas } from "@aestheticfunction/dspack-emit";
import { A2uiCanvas, type A2uiClientAction, type OutboundActionMessage, type Registry } from "@dspack-studio/a2ui-ingest";

type Json = Record<string, any>;

export interface ProtocolCanvasProps {
  a2uiVersion: "0.9.1" | "1.0";
  catalog: Json;
  registry: Registry;
  messages: unknown[];
  onAction?: (action: A2uiClientAction, message?: OutboundActionMessage) => void;
}

export const ProtocolCanvas: FC<ProtocolCanvasProps> = ({ a2uiVersion, catalog, registry, messages, onAction }) => {
  const companions = useMemo(() => (a2uiVersion === "1.0" ? (catalogCompanionSchemas(catalog as never) as Json[]) : undefined), [a2uiVersion, catalog]);
  if (a2uiVersion === "0.9.1") return <A2uiCanvas catalog={catalog} registry={registry} messages={messages} onAction={onAction} />;
  return (
    <A2uiCanvas
      a2uiVersion="1.0"
      catalog={catalog}
      registry={registry}
      messages={messages}
      companions={companions}
      onActionMessage={onAction ? (message) => onAction(message.action as A2uiClientAction, message) : undefined}
    />
  );
};
