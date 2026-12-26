"""controls.py <name> <checkout> | list: one part of the correction taken away again, in a scratch checkout; fails if the text is not there exactly once"""
import sys
X = "apps/composer/experimental/"
Q, P, PL = X + "confirm/question.tsx", X + "confirm/put.ts", X + "confirm/place.ts"
C = {
 "f7-focus-scrolls": ("CF-D7; S4", "Giving the focus may scroll the page again", [(P, "el?.focus({ preventScroll: true });", "el?.focus();")]),
 "s2-eight-px": ("CF-D3; S2", "The acting button 8 px from the pressed place, as before", [(PL, "export const GAP = 2 * TAP_REACH + 4;", "export const GAP = 8;")]),
 "s3-acts-at-the-place": ("CF-D2; S3", "The button at the pressed place acts", [(Q, "onClick={q.keep} data-testid={keep.testId}", "onClick={(e) => q.own.act(e.currentTarget, e.detail === 0, act.run, act.doing, { focus: !act.focusElsewhere, leaves: !!act.leaves })} data-testid={keep.testId}")]),
 "s3-another-control-comes": ("CF-D4; S3", "Under a control that stays, the page is moved by the least that shows the question, whatever comes to the pressed place", [(PL, "if ((!stays && !covers) || !clear", "if (!clear")]),
 "s4-scroll-into-view": ("CF-D4; S4", "The browser brings the question into view", [(P, "  focusStill(safe);\n  return { scroller", "  q.scrollIntoView({ block: \"center\", inline: \"center\" });\n  focusStill(safe);\n  return { scroller")]),
 "s5-page-not-returned": ("CF-D5; S5", "A cancel leaves the page where the question put it", [(Q, "    if (to.put) {\n", "    if (to.put && to.put.was < 0) {\n")]),
 "s5-scrolls-back-anyway": ("CF-D5; S5", "A cancel scrolls back even where the person has scrolled", [(Q, "put: put && Math.abs(put.scroller.scrollTop - put.now) <= 1 ? put : null", "put")]),
 "s6-no-words-held": ("CF-D6; S6", "Nothing holds the acting button's place once it has acted", [(Q, "  return answer ? <Held", "  return answer && answer.id === \"\" ? <Held")]),
 "s6-no-words-over": ("CF-D6; S6", "Nor where the act takes that part of the page with it", [(Q, "  if (!answer) return null;\n  const { top, left", "  if (!answer || answer.at) return null;\n  const { top, left")]),
 "s7-two-at-once": ("CF-D8; S7", "Asking a second question leaves the first open", [(Q, "    if (open !== me.current) open?.close();\n", "")]),
 "s8-focus-on-act": ("CF-D5; S8", "The focus on the acting button", [(P, "  focusStill(safe);\n  return { scroller", "  focusStill(acting);\n  return { scroller")]),
 "s8-focus-lost": ("CF-D5; S8", "A cancel does not give the focus back", [(Q, "    focusStill(opener);\n  }, [now]);", "  }, [now]);")]),
 "s8-no-escape": ("CS-4; CF-D5; S8", "Escape does nothing in a question", [(Q, 'if (e.key !== "Escape" || e.defaultPrevented) return;\n      // From', 'if (e.key !== "" || e.defaultPrevented) return;\n      // From')]),
 "s8-playground-escape": ("CS-4; CF-D11", "Nor in the Playground's withdrawal", [(Q, 'if (e.key !== "Escape" || e.defaultPrevented || (at', 'if (e.key !== "" || e.defaultPrevented || (at')]),
 "s9-not-said": ("CSA-AC12; section 5", "Not said where an acting button outside what is seen is", [(P, "  if (away()) {\n", "  if (away() === \"nowhere\") {\n")]),
 "s12-discard-at-once": ("CF-D10; S12", "Discarding an outline asks nothing", [(X + "shell/journeys/outline.tsx", '{...question.asks("outline", "instead")} disabled={busy}', 'onClick={onDiscard} disabled={busy}')]),
 "answered-late": ("CF-D6; answered once", "The question stays until its act has finished", [(Q, "        over();\n        const mine", "        const mine"), (Q, "        void Promise.resolve(run(byKey)).then((result) => {\n", "        void Promise.resolve(run(byKey)).then((result) => {\n          over();\n")]),
 "another-goes": ("CF-D9", "Another state than the one asked about is removed", [(X + "workspace/state-editor.tsx", "run: () => removeNow(current.id, depLines.length > 0),", "run: () => removeNow(definition.states.at(-1)!.id, depLines.length > 0),")]),
 "s4-browser-anchors": ("CF-D13; S4", "The browser's own scroll anchoring stays on while a question stands", [(P, "  if (!holds++) root.style.setProperty(\"overflow-anchor\", \"none\");\n", "  holds++;\n")]),
 "s11-from-where-it-moved": ("CF-D13; S3", "Placed again, the question starts from where the last try had moved the page", [(P, "      if (scroller.scrollTop !== was) scroller.scrollTop = was;\n", "")]),
 "s3-bar-not-stopped": ("CF-D13; S3", "A bar at the top of what is seen is taken to have stopped there", [(P, "  let [top, foot] = [box.top, box.bottom];\n", "  let [top, foot] = [Math.max(seen.top, box.top), Math.min(seen.bottom, box.bottom)];\n")]),
 "s3-bar-stops-there": ("CF-D13; S3", "The question is brought over the place though a bar's other controls will stop there", [(PL, " && bar + TAP_REACH <= pressed.top;", ";")]),
}
if __name__ == "__main__":
    if sys.argv[1] == "list": print(" ".join(C)); sys.exit()
    name, root = sys.argv[1:3]
    for f, a, b in C[name][2]:
        s = open(f"{root}/{f}").read()
        if s.count(a) != 1: sys.exit(f"{name}: found {s.count(a)} times in {f}: {a[:70]!r}")
        open(f"{root}/{f}", "w").write(s.replace(a, b))
