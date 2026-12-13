/**
 * F2 TEST 1: EVERY BUTTON ON THE SHADCN/UI REFERENCE SURFACES. What the source says, what the emitter sends and what
 * the registry draws, at both A2UI versions, as one table, and every row in F2's scope faithful.
 *
 * The table is measured, not written down: it walks the shipped contract's examples, emits each through the shipped
 * profile and draws it through the registry the product uses. Measured on main at 07b6cdf it had 40 rows over the two
 * versions, 10 of them unfaithful in F2's scope (five buttons, twice): both delete confirmations' destructive
 * triggers, order detail's secondary button, Invite people's primary trigger, and the customer sheet's secondary
 * button (docs/repositioning/d1-publication/f2/evidence/button-table-07b6cdf.txt).
 *
 * Two kinds of row stay outside F2 and are counted apart, not hidden: a Sheet is not drawn natively, and an Alert's
 * action is a declared casualty of the profile.
 *
 * Set F2_MEASURE_OUT to a file to keep the table.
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

type Node = { component: string; props?: Record<string, unknown>; text?: string; children?: Node[] };
type Row = Node & { parent: string; dialogActionVariant?: unknown };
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

/** shadcn/ui's treatment, from the classes drawn. */
function treatment(cls: string): string {
  if (/\bunderline-offset-4\b/.test(cls)) return "link";
  if (/(^|\s)bg-destructive(\s|$)/.test(cls)) return "destructive";
  if (/(^|\s)bg-primary(\s|$)/.test(cls)) return "primary";
  if (/(^|\s)bg-secondary(\s|$)/.test(cls)) return "secondary";
  if (/(^|\s)border-input(\s|$)/.test(cls)) return "outline";
  if (/hover:bg-accent/.test(cls)) return "ghost";
  return `?(${cls.slice(0, 40)})`;
}

/** What shadcn/ui 3.2.0 draws for a source node. */
function expected(n: Row): string {
  if (n.component === "alert-dialog-cancel") return "outline"; // buttonVariants({ variant: "outline" })
  if (n.component === "dialog-close") return "(none given)"; // Radix Close, unstyled; the example gives no Button
  // F2-L (L1): the confirm's emphasis is the alert dialog's own declared `actionVariant`; undeclared is
  // buttonVariants(), shadcn/ui's default, which the catalog calls primary.
  const v = (n.component === "alert-dialog-action" ? n.dialogActionVariant : n.props?.variant) as string | undefined;
  return v === undefined || v === "default" ? "primary" : v;
}

it("every button on the shadcn/ui reference surfaces is drawn with the emphasis its source declares, at both A2UI versions", () => {
  const lines: string[] = [];
  const unfaithfulRows: string[] = [];
  let total = 0, outsideF2 = 0;
  for (const v of ["0.9.1", "1.0"] as const) {
    lines.push(`\nA2UI ${v}`);
    lines.push("example | source component | source variant | shadcn/ui draws | emitted | drawn | faithful");
    for (const ex of contract.examples) {
      if (!ex.surface) continue;
      const rows: Row[] = [];
      (function walk(n: Node, parent: string, dialogActionVariant: unknown) {
        const av = n.component === "alert-dialog" ? n.props?.actionVariant : dialogActionVariant;
        if (["button", "alert-dialog-action", "alert-dialog-cancel", "dialog-close"].includes(n.component)) rows.push({ ...n, parent, dialogActionVariant: av });
        (n.children ?? []).forEach((c) => walk(c, n.component, av));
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
      const drawn = [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].map((m) => ({ cls: m[1]!, text: m[2]!.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() }));
      const seen = new Map<string, number>();
      const comps = [...byId.values()];
      const textId = (label: string) => comps.filter((t) => t.component === "Text" && (t.text === label || t.text?.literalString === label)).map((t) => t.id);
      for (const n of rows) {
        const label = textOf(n).trim();
        const exp = expected(n);
        const source = n.component === "alert-dialog-action" ? `${n.dialogActionVariant ?? "-"} (alert-dialog.actionVariant)` : String(n.props?.variant ?? "-");
        if (!emitted) { lines.push(`${ex.id} | ${n.component} in ${n.parent} | ${source} | ${exp} | (example not emitted under the profile) | - | n/a`); continue; }
        const k = seen.get(label) ?? 0;
        seen.set(label, k + 1);
        const hit = drawn.filter((d) => d.text === label)[k];
        let emittedAs: string;
        const dlg = comps.find((c) => ["Dialog", "AlertDialog", "Sheet"].includes(c.component) && Object.values(c).includes(label));
        if (n.parent.endsWith("-trigger") && dlg && dlg.triggerLabel === label) emittedAs = `${dlg.component}.triggerLabel` + (dlg.triggerVariant ? `, triggerVariant ${dlg.triggerVariant}` : ", no emphasis");
        else if (n.component === "alert-dialog-action" && dlg) emittedAs = "AlertDialog.confirmLabel" + (dlg.confirmVariant ? `, confirmVariant ${dlg.confirmVariant}` : ", no emphasis");
        else if (n.component === "alert-dialog-cancel" && dlg) emittedAs = "AlertDialog.cancelLabel";
        else if (n.component === "dialog-close" && dlg) emittedAs = "Dialog.closeLabel";
        else {
          const ids = textId(label);
          const btn = comps.filter((c) => c.component === "Button" && ids.includes(c.child))[0];
          emittedAs = btn ? `Button.variant ${btn.variant ?? "(omitted)"}` : "(not emitted as a button: flattened)";
        }
        const got = hit ? treatment(hit.cls) : dlg?.component === "Sheet" ? "(Sheet wireframe: label only)" : "(not drawn as a button)";
        // Outside F2: a Sheet is not drawn natively, and an Alert's action is a declared casualty of the profile.
        const outside = dlg?.component === "Sheet" || n.parent === "alert-action";
        const verdict = exp === "(none given)" ? "n/a, no treatment in the source" : got === exp ? "yes" : outside ? "NO (outside F2)" : "NO";
        const line = `${ex.id} | ${n.component} in ${n.parent} | ${source} | ${exp} | ${emittedAs} | ${got} | ${verdict}`;
        if (verdict === "NO (outside F2)") outsideF2++;
        if (verdict === "NO") unfaithfulRows.push(`A2UI ${v}: ${line}`);
        total++;
        lines.push(line);
      }
    }
  }
  lines.push(`\n${total} measured rows over both versions (examples not emitted excluded): ${unfaithfulRows.length} unfaithful in F2's scope, ${outsideF2} unfaithful outside it`);
  if (process.env.F2_MEASURE_OUT) writeFileSync(process.env.F2_MEASURE_OUT, lines.join("\n") + "\n");

  // The same buttons as on main: none appeared or went missing with the change.
  expect(total).toBe(40);
  // The Sheet's trigger and the Alert's action, at each version: named, and not F2's.
  expect(outsideF2).toBe(4);
  expect(unfaithfulRows).toEqual([]);
});
