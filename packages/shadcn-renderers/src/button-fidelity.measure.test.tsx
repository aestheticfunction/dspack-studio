/**
 * F2's button table: every button on the shadcn/ui reference surfaces, at both A2UI versions: what the source says,
 * what shadcn/ui draws for that, what the emitter sends and what the registry draws. Before F2 it was a measurement
 * (ten rows unfaithful in F2's scope on main at 07b6cdf: five buttons, at each version); now it is an assertion: none.
 * The rows outside F2 are named, not hidden: a Sheet is not drawn natively, and an Alert's action is a declared
 * casualty of the profile. Set F2_MEASURE_OUT to a path to keep the table.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { emitSurface, loadProfile, EmitSurfaceError } from "@aestheticfunction/dspack-emit";
import { shadcnRegistry } from "./registry";

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
const contract = read("../../contracts/shadcn-v3.dspack.json");
const profile = loadProfile(read("../../contracts/shadcn-v3.profile.json"));

type Node = { component: string; props?: Record<string, unknown>; text?: string; children?: Node[]; parent?: string; actionVariant?: unknown };
const textOf = (n: Node): string => (n.text ?? "") + (n.children ?? []).map(textOf).join("");

function render(byId: Map<string, any>, rootId: string): string {
  const build = (id: string): ReactNode => {
    const c = byId.get(id);
    if (!c) return null;
    const Visual = (shadcnRegistry.custom as Record<string, any>)[c.component];
    if (!Visual) {
      // As the app's wireframe does, a component without a native drawing is drawn through its contents.
      const kids = Object.entries(c).filter(([k]) => k !== "id" && k !== "component").flatMap(([, v]) => (Array.isArray(v) ? v : [v])).filter((v) => typeof v === "string" && byId.has(v));
      return createElement("div", { key: id, "data-wireframe": c.component }, ...kids.map((k) => build(k as string)));
    }
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) if (k !== "id" && k !== "component") props[k] = k === "action" ? () => {} : v;
    return createElement(Visual, { key: id, props, buildChild: build, context: { componentModel: { id }, dataContext: { path: "/" } } });
  };
  return renderToStaticMarkup(createElement("div", null, build(rootId)));
}

/** shadcn/ui's treatment from the classes drawn. */
function treatment(cls: string): string {
  if (/\bunderline-offset-4\b/.test(cls)) return "link";
  if (/\bbg-destructive\b/.test(cls)) return "destructive";
  if (/\bbg-primary\b/.test(cls)) return "primary";
  if (/\bbg-secondary\b/.test(cls)) return "secondary";
  if (/\bborder-input\b|\bborder\b/.test(cls)) return "outline";
  if (/hover:bg-accent/.test(cls)) return "ghost";
  return `?(${cls.slice(0, 40)})`;
}

const named = (v: unknown): string => (v === undefined || v === "default" ? "primary" : String(v));

/**
 * What shadcn/ui 3.2.0 draws for a source node. A confirm's emphasis is the one its alert-dialog declares
 * (`actionVariant`, F2-L1): upstream it reaches AlertDialogAction as className={buttonVariants({ variant })}.
 */
function expected(n: Node): string {
  if (n.component === "alert-dialog-cancel") return "outline"; // buttonVariants({ variant: "outline" })
  if (n.component === "dialog-close") return "(none given)"; // Radix Close, unstyled; the example gives no Button
  if (n.component === "alert-dialog-action") return named(n.actionVariant); // buttonVariants() when none is declared
  return named(n.props?.variant);
}

it("every shadcn/ui button on the reference surfaces is drawn as shadcn/ui draws it, at both A2UI versions", () => {
  const lines: string[] = [];
  let total = 0, unfaithful = 0, outsideF2 = 0;
  for (const v of ["0.9.1", "1.0"] as const) {
    lines.push(`\nA2UI ${v}`);
    lines.push("example | source component | source variant | shadcn/ui draws | emitted | drawn | faithful");
    for (const ex of contract.examples) {
      if (!ex.surface) continue;
      const rows: Node[] = [];
      (function walk(n: Node, parent: string, actionVariant: unknown) {
        if (n.component === "alert-dialog") actionVariant = n.props?.actionVariant;
        if (["button", "alert-dialog-action", "alert-dialog-cancel", "dialog-close"].includes(n.component)) rows.push({ ...n, parent, actionVariant });
        (n.children ?? []).forEach((c) => walk(c, n.component, actionVariant));
      })(ex.surface.root, "", undefined);
      if (rows.length === 0) continue;
      let html = "", byId = new Map<string, any>(), emitted = true;
      try {
        const { messages } = emitSurface(ex.surface, contract, { profile, a2uiVersion: v });
        let rootId = "";
        for (const m of messages as any[]) for (const c of m.updateComponents?.components ?? []) { byId.set(c.id, c); rootId ||= c.id; }
        html = render(byId, rootId);
      } catch (e) {
        if (!(e instanceof EmitSurfaceError)) throw e;
        emitted = false;
      }
      const drawn = [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].map((m) => ({ cls: m[1], text: m[2].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() }));
      const seen = new Map<string, number>();
      const comps = [...byId.values()];
      const textId = (label: string) => comps.filter((t) => t.component === "Text" && (t.text === label || t.text?.literalString === label)).map((t) => t.id);
      for (const n of rows) {
        const label = textOf(n).trim();
        const exp = expected(n);
        if (!emitted) { lines.push(`${ex.id} | ${n.component} in ${n.parent ?? "-"} | ${n.props?.variant ?? "-"} | ${exp} | (example not emitted under the profile) | - | n/a`); continue; }
        const k = seen.get(label) ?? 0;
        seen.set(label, k + 1);
        const hit = drawn.filter((d) => d.text === label)[k];
        let emittedAs: string;
        const dlg = comps.find((c) => ["Dialog", "AlertDialog", "Sheet"].includes(c.component) && Object.values(c).includes(label));
        if ((n.parent ?? "").endsWith("-trigger") && dlg && dlg.triggerLabel === label) emittedAs = `${dlg.component}.triggerLabel` + (dlg.triggerVariant ? `, triggerVariant ${dlg.triggerVariant}` : ", no emphasis");
        else if (n.component === "alert-dialog-action" && dlg) emittedAs = "AlertDialog.confirmLabel" + (dlg.confirmVariant ? `, confirmVariant ${dlg.confirmVariant}` : ", no emphasis");
        else if (n.component === "alert-dialog-cancel" && dlg) emittedAs = "AlertDialog.cancelLabel";
        else if (n.component === "dialog-close" && dlg) emittedAs = "Dialog.closeLabel";
        else {
          const ids = textId(label);
          const btn = comps.filter((c) => c.component === "Button" && ids.includes(c.child))[0];
          emittedAs = btn ? `Button.variant ${btn.variant ?? "(omitted)"}` : "(not emitted as a button: flattened)";
        }
        const got = hit ? treatment(hit.cls) : dlg?.component === "Sheet" ? "(Sheet wireframe: label only)" : "(not drawn as a button)";
        // Outside F2: a Sheet is not drawn natively, and an Alert's action is a documented casualty of the profile.
        const outside = dlg?.component === "Sheet" || n.parent === "alert-action";
        const verdict = exp === "(none given)" ? "n/a, no treatment in the source" : got === exp ? "yes" : outside ? "NO (outside F2)" : "NO";
        if (verdict === "NO (outside F2)") outsideF2++;
        total++; if (verdict === "NO") unfaithful++;
        const stated = n.component === "alert-dialog-action" ? (n.actionVariant === undefined ? "-" : `${String(n.actionVariant)} (the dialog's actionVariant)`) : (n.props?.variant ?? "-");
        lines.push(`${ex.id} | ${n.component} in ${n.parent} | ${stated} | ${exp} | ${emittedAs} | ${got} | ${verdict}`);
      }
    }
  }
  lines.push(`\n${total} measured rows over both versions (examples not emitted excluded): ${unfaithful} unfaithful in F2's scope, ${outsideF2} unfaithful outside it`);
  if (process.env.F2_MEASURE_OUT) writeFileSync(process.env.F2_MEASURE_OUT, lines.join("\n") + "\n");
  expect(lines.filter((l) => l.endsWith("| NO")), "unfaithful in F2's scope").toEqual([]);
  // The two known rows outside F2, at each version: the Sheet's trigger and the Alert's action.
  expect(outsideF2).toBe(4);
  expect(total).toBeGreaterThan(30);
});
