/** Review follow-up: render the surfaces the authority emitted through the composer's own Astryx registry. */
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { astryxRegistry } from "@dspack-studio/astryx-renderers";

const DIR = process.env.OUT!;
it("render", () => {
  for (const f of readdirSync(DIR).filter((x) => x.endsWith(".json"))) {
    const messages = (JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as any).messages as Array<Record<string, any>>;
    const byId = new Map<string, any>();
    for (const m of messages) for (const c of m.updateComponents?.components ?? []) byId.set(c.id, c);
    const build = (id: string): ReactNode => {
      const c = byId.get(id);
      if (!c) return null;
      const Visual = (astryxRegistry.custom as Record<string, any>)[c.component];
      if (!Visual) return createElement("div", { key: id }, `[unimplemented:${c.component}]`);
      const props: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(c)) if (k !== "id" && k !== "component") props[k] = k === "action" ? () => {} : v;
      return createElement(Visual, { key: id, props, buildChild: build, context: { componentModel: { id }, dataContext: { path: "/" } } });
    };
    const html = renderToStaticMarkup(createElement("div", null, build("root")));
    writeFileSync(`${DIR}/${f.replace(/\.json$/, ".html")}`, `<!doctype html><meta charset="utf-8"><body>${html}</body>`);
  }
});
