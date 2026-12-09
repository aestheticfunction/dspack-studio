import { readFileSync } from "node:fs";
import { projectEmit } from "/home/user/d11a/packages/composer-core/src/index.ts";
for (const sys of ["shadcn-v3", "astryx"]) {
  const c = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/${sys}.dspack.json`, "utf8"));
  const p = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/${sys}.profile.json`, "utf8"));
  const r: any = projectEmit(c, p, (c.examples ?? []).map((e: any) => ({ name: e.id, surface: e.surface })));
  let noAction = 0, total = 0, shared = 0, ex = 0;
  for (const s of r.surfaces) {
    if (!s.messages) { console.log(sys, s.name, "REFUSED", s.error?.slice(0, 80)); continue; }
    ex++;
    const comps: any[] = [];
    for (const m of s.messages) { const u = m.updateComponents ?? m.surfaceUpdate; for (const k of u?.components ?? []) comps.push(k); }
    const byId = new Map(comps.map((k) => [k.id, k]));
    const text = (id: string): string => { const k: any = byId.get(id); if (!k) return ""; if (typeof k.text === "string") return k.text; if (k.text?.literalString) return k.text.literalString; const kids = k.child ? [k.child] : (k.children?.explicitList ?? k.children ?? []); return (Array.isArray(kids) ? kids : []).map(text).join(" ").trim(); };
    const names = new Map<string, string[]>();
    for (const k of comps) if (k.component === "Button" || k.component?.Button) {
      total++;
      const name = k.action?.event?.name ?? k.action?.name ?? k.component?.Button?.action?.name;
      const words = text(k.child ?? k.component?.Button?.child ?? "");
      if (!name) { noAction++; console.log(sys, s.name, "button without action:", JSON.stringify(words)); continue; }
      names.set(name, [...(names.get(name) ?? []), words]);
    }
    for (const [n, w] of names) if (w.length > 1) { shared++; console.log(sys, s.name, "action", n, "sent by", JSON.stringify(w)); }
  }
  console.log(sys, "surfaces emitted", ex, "buttons", total, "without action", noAction, "actions sent by >1 button", shared);
}
