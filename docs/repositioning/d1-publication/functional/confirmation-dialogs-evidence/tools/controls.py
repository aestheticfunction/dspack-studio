"""controls.py <name> <checkout> | list | grep <name>: one part of the shared dialog taken away again, in a scratch checkout; fails if the text is not there exactly once. As CSA-1's."""
import sys
X = "apps/composer/experimental/"
D, PD, PL, Q, L = X + "confirm/dialog.tsx", X + "confirm/put-dialog.ts", X + "confirm/dialog-place.ts", X + "confirm/question.tsx", X + "workspace/library.tsx"
C = {
 "middle": ("SD-D3; S2", "Every dialog in the middle of the window, as before", [(PD, "  let to = place();\n", "  let to = place();\n  if (seen.right > 0) return void (unputDialog(d), focusStill(safe));\n")], "M1 (Approve, the Checks|Remove from|Remove what).*390x844"),
 "opens-in-the-middle": ("SD-D5; S4", "Opened where the browser would open it: a pinched page moves", [(D, "openDialog(d);", "d.showModal();")], "M2 (Approve, the bar|Remove from)"),
 "not-said": ("SD-D5; section 5", "Not said where an acting button outside what is seen is", [(PD, "    where.hidden = false;\n", "")], "M2 Approve, the Checks tab 390x844 pinched to 3"),
 "focus-on-act": ("SD-D9; S8", "The focus starts on the acting button", [(PD, "  focusStill(safe);\n", "  focusStill(acting);\n")], "M3 (Discard|Remove from).*390x844"),
 "keys-heard-behind": ("SD-D8", "What is behind the dialog hears Escape and Tab", [(D, "      e.stopPropagation();\n      if (e.key === \"Escape\")", "      if (e.key === \"Escape\")")], "M3 Approve (, the Checks|a draft).*390x844|M3 Approve, the Checks.*390x844"),
 "tab-leaves": ("SD-D8", "Tab does not go round in it", [(D, "      e.preventDefault();\n      stops.at(e.shiftKey ? -1 : 0)?.focus();\n", "")], "M3 Discard.*390x844"),
 "nothing-said": ("SD-D6; S6", "Nothing holds the acting button's place once it has acted", [(D, "      sayOver(answer.current);\n    };", "    };"), (D, "      if (was && isSaid(was)) sayOver(answer.current);\n", "")], "M4 (Remove…|Remove what|Remove from|Approve a draft).*390x844 tap"),
 "buttons-scroll": ("SD-D4", "A tall dialog is as tall as its words, and leaves the window", [(PL, "const tall = Math.min(s.tall, under >= s.least ? under : foot - most.top);", "const tall = s.tall;")], "M[13] .*(568x320|360x320)"),
 "back-to-the-button": ("SD-D9; S8", "After an approval, the focus goes to the button that is the next step now", [(L, "returnTo(acted ? null : approveOpener.current, byKey);", "returnTo(approveOpener.current, byKey);")], "M4 Approve, the bar.*Enter"),
 "asked-again": ("SD-D9; S8", "Closed, the focus goes back to what asked until its owner moves it", [(D, "      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();\n", "")], "M4 Approve.*Enter held"),
 "not-held": ("CF-D13; S4", "The browser's own scroll anchoring stays on while a dialog stands", [(D, "  useSeenHeld();\n", "")], "M7 Remove….*of five"),
 "page-moved-after": ("SD-D9; S4", "After a press that acts, the focus may move the page", [("apps/composer/experimental/shell/projects-home.tsx", "{ frames: 1, preventScroll: !byKey }", "{ frames: 1 }"), ("apps/composer/experimental/confirm/put.ts", "(byKey ? el?.focus() : focusStill(el))", "el?.focus()")], "M7 (Remove…|Discard)"),
 "answered-again": ("SD-D6; S1", "Pressed again while it runs, it acts again (the local-only build)", [(D, "    if (answer.current) return; // answered already\n", ""), (D, "disabled={busy || act.unready}", "disabled={act.unready}")], "L2 .* tap"),
 "another-question-stays": ("S7", "A question already open stays under it", [(D, "    alone();\n", "")], "M5"),
}
if __name__ == "__main__":
    if sys.argv[1] == "list": print(" ".join(C)); sys.exit()
    if sys.argv[1] == "grep": print(C[sys.argv[2]][3]); sys.exit()
    name, root = sys.argv[1:3]
    for f, a, b in C[name][2]:
        s = open(f"{root}/{f}").read()
        if s.count(a) != 1: sys.exit(f"{name}: found {s.count(a)} times in {f}: {a[:70]!r}")
        open(f"{root}/{f}", "w").write(s.replace(a, b))
