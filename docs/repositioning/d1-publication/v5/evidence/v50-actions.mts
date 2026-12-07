import { readFileSync } from "node:fs";
import { projectEmit } from "/home/user/d11a/packages/composer-core/src/index.ts";
for (const sys of ["shadcn-v3", "astryx"]) {
  const c = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/${sys}.dspack.json`, "utf8"));
  const p = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/${sys}.profile.json`, "utf8"));
  const r: any = projectEmit(c, p, (c.examples ?? []).map((e: any) => ({ name: e.id, surface: e.surface })));
  for (const s of r.surfaces) {
    if (!s.messages) continue;
    const comps: any[] = [];
    for (const m of s.messages) for (const k of (m.updateComponents ?? m.surfaceUpdate)?.components ?? []) comps.push(k);
    const byId = new Map(comps.map((k) => [k.id, k]));
    const words = (id: any): string => { const k: any = byId.get(id); if (!k) return ""; const t = k.text ?? k.label; if (typeof t === "string") return t; if (t?.literalString) return t.literalString; const kids = k.child ? [k.child] : Array.isArray(k.children) ? k.children : k.children?.explicitList ?? []; return kids.map(words).join(" ").trim(); };
    const withAction = comps.filter((k) => k.action);
    console.log(sys, s.name, withAction.map((k) => `${k.component}:${k.action?.event?.name ?? JSON.stringify(k.action).slice(0,40)}=“${words(k.child ?? k.id)}”`).join(" | ") || "(no actions)");
  }
}
