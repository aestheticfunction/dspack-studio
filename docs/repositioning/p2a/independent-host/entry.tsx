// An independent host: upstream @a2ui/web_core + @a2ui/react (0.16.1) rendering Composer's governed P0 cases with
// Composer's Astryx adapter registry, outside Composer's application shell. Each dispatched action is recorded.
import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { MessageProcessor } from "@a2ui/web_core/v0_9";
import { A2uiSurface } from "@a2ui/react/v0_9";
import { buildCatalog } from "@dspack-studio/a2ui-ingest";
import { astryxRegistry } from "@dspack-studio/astryx-renderers";
import catalog from "./catalog.json"; // written by run.sh: the Astryx 0.9.1 catalog dspack-emit derives now
import doc from "./instances.json"; // the committed P0 cases

const built = buildCatalog(catalog as any, astryxRegistry as any);
(window as any).__actions = [];
const root = document.getElementById("root")!;
for (const c of (doc as any).cases) {
  const host = document.createElement("section");
  host.setAttribute("data-case", c.id);
  root.appendChild(host);
  const processor = new MessageProcessor([built.catalog], async (a: any) => { (window as any).__actions.push({ case: c.id, action: a }); });
  processor.processMessages(structuredClone(c.messages));
  const surface = processor.model.getSurface(c.surfaceId);
  createRoot(host).render(surface ? createElement(A2uiSurface as any, { surface }) : createElement("p", null, "no surface"));
}
(window as any).__ready = true;
