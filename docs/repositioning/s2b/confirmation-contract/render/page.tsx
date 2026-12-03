/**
 * One emitted confirmation, rendered by Composer's own canvas: the experimental workspace's ProtocolCanvas
 * (apps/composer/experimental/workspace/protocol-canvas.tsx), which is A2uiCanvas from @dspack-studio/a2ui-ingest on
 * @a2ui/react, with the Astryx registry, the packaged catalog of the surface's A2UI version and, for 1.0, that
 * catalog's companion types. The page carries the authority's messages unchanged in <script id="case">.
 */
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { astryxRegistry } from "@dspack-studio/astryx-renderers";
import { ProtocolCanvas } from "../../../../../apps/composer/experimental/workspace/protocol-canvas";
import catalog091 from "../../../../../packages/contracts/out/catalog.v0_9_1.json";
import catalog10 from "../../../../../packages/contracts/out/catalog.v1_0.json";

const record = JSON.parse(document.getElementById("case")!.textContent!);
const version = record.protocol as "0.9.1" | "1.0";
const actions: unknown[] = [];
(window as any).__actions = actions;
createRoot(document.getElementById("root")!).render(
  createElement(
    "div",
    { "data-astryx-canvas": "", style: { padding: 20, background: "var(--astryx-bg, #ffffff)" } },
    createElement(ProtocolCanvas, {
      a2uiVersion: version,
      catalog: version === "1.0" ? catalog10 : catalog091,
      registry: astryxRegistry,
      messages: record.messages,
      onAction: (action: unknown, message?: unknown) => actions.push({ action, message }),
    }),
  ),
);
