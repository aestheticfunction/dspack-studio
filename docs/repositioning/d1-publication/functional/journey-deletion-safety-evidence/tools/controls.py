"""controls.py <name> <preview-view.tsx>: one part of PJS-D1 to D9 taken away again, in a scratch copy; fails if the text is not there once"""
import sys
C = {
 # D1: "Keep it" stands beside the pressed place, not on it
 "d1-keep-elsewhere": [('visibility: asking ? undefined : "hidden" }}', 'visibility: asking ? undefined : "hidden", position: "relative", left: -200 }}')],
 # D1: the pressed place holds the button that deletes
 "d1-act-at-the-place": [('onClick={keepFlow}', 'onClick={() => confirmDelete(currentFlow)}')],
 # D1, D5: the page is not moved to keep the pressed place where it was
 "d5-place-moves": [('window.scrollBy({ top: cell.getBoundingClientRect().top - pressed.current.at, behavior: "instant" });', '')],
 # D5: a part of a pixel adds up
 "d5-drifts": [('asking && Math.abs(top - at) <= 1 ? at : top', 'top')],
 # D2: "Delete it" stands at the question's end
 "d2-act-at-the-end": [('maxWidth: BESIDE_KEEP, color', 'alignSelf: "flex-end", color')],
 # D2: "delete" stands after "edit", wherever the row puts it
 "d2-delete-in-the-row": [('marginInlineStart: "auto", order: 2', 'order: 2')],
 # D3: the focus on "Delete it"
 "d3-focus-on-act": [("if (outside !== placed.outside) return", 'box.querySelector("button")!.focus({ preventScroll: true });\n      if (outside !== placed.outside) return')],
 # D3: Escape does nothing
 "d3-no-escape": [('if (!asking || e.key !== "Escape") return;', 'return;')],
 # D3: the focus is not given back
 "d3-focus-lost": [('(cell.children[asking ? 1 : 0] as HTMLElement).focus({ preventScroll: true });', 'if (asking) (cell.children[1] as HTMLElement).focus({ preventScroll: true });')],
 # D5: brought into view as browsers do it, sideways too
 "d5-scroll-into-view": [('pressed.current.hold = false;', 'if (asking) box?.scrollIntoView({ block: "nearest", behavior: "instant" });\n    pressed.current.hold = false;')],
 # D5: always below, in view or not
 "d5-always-below": [('above: q.height + 8 > seen.bottom - at.bottom && at.top - seen.top > seen.bottom - at.bottom', 'above: false')],
 # D6: neither the question's place nor the page's height is held
 "d6-place-not-held": [('    holdPlace();\n    setDeletion({ id: flow.id', '    setDeletion({ id: flow.id')],
 # D6: the page's own height is not held
 "d6-page-not-held": [('    page.style.minHeight', '    if (page.isConnected) return;\n    page.style.minHeight')],
 # D6: no focus on what was done
 "d6-no-focus": [('if (deletion?.over === "deleting" && deletion.issue === undefined) box?.focus({ preventScroll: true });', '')],
 # D7: a surface chosen, and the place not held
 "d7-place-not-held": [('if (asking) holdPlace();', '')],
 # D7: the question comes back when its flow is chosen again
 "d7-comes-back": [('if (deletion && !deletion.over && !asking) setDeletion({ ...deletion, over: "kept" }); // something else was chosen', '')],
 # D8: not said where "Delete it" is
 "d8-not-said": [('{placed?.outside && (', '{placed?.outside === "nowhere" && (')],
 # D9: another flow goes
 "d9-another-goes": [('void deleteFlow(flow.id);', 'void deleteFlow(flows.find((f) => f.id !== flow.id)?.id ?? flow.id);')],
 # PJS-AC8: the name as it was when asked, whatever it is now
 "ac8-old-name": [('Delete “{nameOf(currentFlow)}”?', 'Delete “{deletion.name}”?')],
 # PJS-AC1: no question at all
 "ac1-at-once": [('onClick={() => askToDelete(currentFlow)}', 'onClick={() => void deleteFlow(currentFlow.id)}')],
 # The warning, never and always
 "warn-never": [('draft?.id === currentFlow.id && JSON.stringify(draft) !== JSON.stringify(draftFrom(currentFlow))', 'false')],
 "warn-always": [('draft?.id === currentFlow.id && JSON.stringify(draft) !== JSON.stringify(draftFrom(currentFlow))', 'draft !== null')],
}
name, path = sys.argv[1:3]
if name == "list": print(" ".join(C)); sys.exit()
s = open(path).read()
for a, b in C[name]:
    if s.count(a) != 1: sys.exit(f"{name}: found {s.count(a)} times")
    s = s.replace(a, b)
open(path, "w").write(s)
