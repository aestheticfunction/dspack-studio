import sys
MUT = {
 "M1": ("packages/shadcn-renderers/src/components/DialogRender.tsx", "{props.footer ? buildChild(props.footer) : null}", "{null}", "no footer: the dialog's actions are not built"),
 "M2": ("packages/shadcn-renderers/src/components/DialogRender.tsx", "    if (!hasTrigger) return;\n    moveFocus.current = \"trigger\";", "    return;\n    moveFocus.current = \"trigger\";", "never dismissed: the close control and Escape do nothing"),
 "M3": ("packages/shadcn-renderers/src/components/DialogRender.tsx", "    if (open) return focusPanel();", "    if (open) return;", "the trigger of an open dialog leaves focus where it is"),
 "M4": ("packages/shadcn-renderers/src/components/ButtonRender.tsx", "  default: \"outline\",", "  default: \"default\",", "a `default` button drawn as the primary one again"),
 "M6": ("packages/shadcn-renderers/src/components/DialogRender.tsx", "    if (to === \"trigger\") trigger.current?.focus();\n", "", "dismissing leaves focus nowhere: it is not returned to the trigger"),
 "M5": ("packages/shadcn-renderers/src/components/DialogRender.tsx", "aria-describedby={hasDescription ? descriptionId : undefined}", "aria-describedby={undefined}", "the description is not the dialog's accessible description"),
}
name = sys.argv[1]
path, old, new, why = MUT[name]
s = open(path).read()
assert s.count(old) == 1, (name, s.count(old))
open(path, "w").write(s.replace(old, new))
print(f"{name}: {why}. Replaced in {path.split('/')[-1]}: {old.strip()}")
