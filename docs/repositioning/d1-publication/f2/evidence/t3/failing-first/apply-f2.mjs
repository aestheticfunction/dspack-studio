// F2 (decision L1): the contract and profile edits, applied to the authored pair. Run from apps/composer/shadcn-v3-project.
import { readFileSync, writeFileSync } from "node:fs";
const roundTrips = (file) => { const raw = readFileSync(file, "utf8"); const same = JSON.stringify(JSON.parse(raw), null, 2) + "\n" === raw; if (!same) throw new Error(`${file} is not 2-space JSON with a final newline`); return JSON.parse(raw); };
const write = (file, doc) => writeFileSync(file, JSON.stringify(doc, null, 2) + "\n");

const contract = roundTrips("shadcn-ui.dspack.json");
const ad = contract.components["alert-dialog"];
const DRIFT = "shadcn/ui 3.2.0's AlertDialog takes no such prop: AlertDialogAction is styled with className={buttonVariants({ variant })}. DSPack declares that variant on the compound because a sub-component carries no properties.";
ad.props = { ...ad.props, actionVariant: { ...structuredClone(contract.components.button.props.variant), description: "Emphasis of the confirm action (alert-dialog-action), stated by the designer. Use destructive for irreversible actions.", "x-drift": DRIFT } };
const action = ad.composition.subComponents.find((s) => s.id === "alert-dialog-action") ?? ad.composition.subComponents["alert-dialog-action"];
if (action.description !== "The button that confirms the destructive action.") throw new Error("unexpected action description: " + action.description);
action.description = "The button that confirms the action.";
const walk = (n, visit) => { visit(n); for (const c of n.children ?? []) walk(c, visit); };
for (const id of ["ex.delete-project-confirmation", "ex.delete-account-confirmation"]) {
  let n = 0;
  walk(contract.examples.find((e) => e.id === id).surface.root, (node) => {
    if (node.component !== "alert-dialog") return;
    n++;
    // Keep `props` where a reader expects it: after `component`, before children.
    const { component, props, ...rest } = node;
    for (const k of Object.keys(node)) delete node[k];
    Object.assign(node, { component, props: { ...(props ?? {}), actionVariant: "destructive" }, ...rest });
  });
  if (n !== 1) throw new Error(`${id}: ${n} alert-dialogs`);
}
write("shadcn-ui.dspack.json", contract);

const profile = roundTrips("shadcn-v3.profile.json");
const plan = (id) => profile.components.find((c) => c.dspackId === id);
const SIX = ["primary", "secondary", "outline", "destructive", "ghost", "link"];
const VMAP = { default: "primary", secondary: "secondary", outline: "outline", destructive: "destructive", ghost: "ghost", link: "link" };
const slot = (description) => ({ schema: { type: "string", enum: SIX }, description, synthNote: "F2: the design's emphasis, not data" });
Object.assign(plan("button").propMap.variant, { targetEnum: SIX, valueMap: VMAP, default: "primary", description: "Button emphasis: shadcn/ui's six variants, one to one (shadcn's default is named primary)." });
const a = plan("alert-dialog");
a.structural.confirmLabel.description = "Label of the confirm action.";
a.structural.action.description = "Event dispatched when the user confirms.";
a.structural.triggerVariant = slot("Emphasis of the trigger, from the Button inside alert-dialog-trigger.");
a.structural.confirmVariant = slot("Emphasis of the confirm action, from the compound's declared actionVariant.");
a.surface.routes.push(
  { from: ["sub(alert-dialog-trigger).label.props.variant"], to: "prop:triggerVariant", valueMap: VMAP, default: "primary" },
  { from: ["self.props.actionVariant"], to: "prop:confirmVariant", valueMap: VMAP, default: "primary", requires: "sub(alert-dialog-action)" },
);
const d = plan("dialog");
d.structural.triggerVariant = slot("Emphasis of the trigger, from the Button inside dialog-trigger.");
d.surface.routes.push({ from: ["sub(dialog-trigger).label.props.variant"], to: "prop:triggerVariant", valueMap: VMAP, default: "primary" });
write("shadcn-v3.profile.json", profile);
console.log("applied");
