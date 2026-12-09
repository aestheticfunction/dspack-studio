import { readFileSync } from "node:fs";
import { projectEmit } from "/home/user/d11a/packages/composer-core/src/index.ts";
const c = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/shadcn-v3.dspack.json`, "utf8"));
const p = JSON.parse(readFileSync(`/home/user/d11a/packages/contracts/shadcn-v3.profile.json`, "utf8"));
const r: any = projectEmit(c, p, (c.examples ?? []).filter((e: any) => e.id === "ex.delete-project-confirmation").map((e: any) => ({ name: e.id, surface: e.surface })));
for (const m of r.surfaces[0].messages) for (const k of (m.updateComponents ?? m.surfaceUpdate)?.components ?? []) if (k.component === "AlertDialog" || k.component === "Button") console.log(JSON.stringify(k));
