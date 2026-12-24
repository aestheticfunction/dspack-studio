# Negative controls of the revision (PROJECT-DELETION-SAFETY.md, section 25): each one change to the corrected source, named for what it takes away.
# n01 to n08 are the revision's own; m1 and m2 the review's; c01 to c22 are ../../project-deletion-safety-evidence/tools/controls.py's, carried over to the
# source as it now is (c09, c10, c13, c15 to c17, c21 and c22 name lines that moved; what each takes away is the same).
# The source is 00bf1b1's. n09 is not here: it is 00bf1b1 itself against 8029ce9, which took away the card's lift.
# controls.py list | controls.py <name> <file>
import sys
FIRST='''        <button
          className="st-btn"
          style={{ borderColor: "var(--err-line)", color: "var(--err)", justifySelf: "start", maxWidth: "100%", overflowWrap: "anywhere" }}
          onClick={onRemove}
          data-testid={`project-delete-confirm-${id}`}
          data-compositions={compositions}
        >
          Remove it
        </button>
'''
LAST='''        <button ref={keep} className="st-btn" style={{ minWidth: REMOVE_AND_REACH }} onClick={onKeep}>
          Keep it
        </button>
'''
FOCUS='    keep.current?.focus({ preventScroll: true });\n'
CLICK='onClick={onRemove}'
OPENED='  const keep = useRef<HTMLButtonElement>(null);\n'
WAIT=[(OPENED,OPENED+'  const opened = useRef(Date.now());\n'),(CLICK,'onClick={() => Date.now() - opened.current > 500 && onRemove()}')]
BACK='    if (c.focus) a.remove.focus({ preventScroll: true }); // it is shown again, and can take the focus\n'
MOVE='    bringIntoView(question.current!);\n'
PUT='    if (!c.scrolled) window.scrollBy({ top: standsAt(a.card) - a.at, behavior: "instant" });\n'
THEN='    else if (c.focus) bringIntoView(a.remove);\n'
BY='  const by = above < 0 ? Math.min(0, Math.max(above, below)) : Math.max(0, Math.min(above, below));\n'
C={
 # the revision (PDS-D9 to D11)
 "n01-page-not-put-back":[(PUT+THEN,'    if (c.scrolled && c.focus) bringIntoView(a.remove);\n')],
 "n02-focus-scrolls-when-given-back":[(BACK,'    if (c.focus) a.remove.focus();\n')],
 "n03-put-back-by-a-sum":[(PUT,'    if (!c.scrolled) window.scrollBy({ top: a.then - a.at, behavior: "instant" });\n')],
 "n04-put-back-though-the-person-scrolled":[('scrolled: Math.abs(standsAt(card) - then) > 1 }','scrolled: Math.abs(standsAt(card) - then) > 1e6 }')],
 "n05-put-back-however-it-is-left":[('(bare ? cancel(false) : setConfirmDelete((id) => (id === p.id ? null : id)))','(bare ? cancel(false) : cancel(false))')],
 "n06-not-put-back-by-a-bare-press":[('(bare ? cancel(false) : setConfirmDelete((id) => (id === p.id ? null : id)))','(bare && Date.now() < 0 ? cancel(false) : setConfirmDelete((id) => (id === p.id ? null : id)))')],
 "n07-not-brought-into-view-after-a-scroll":[(THEN,'')],
 "n08-by-the-window-not-what-is-seen":[('-(window.visualViewport?.pageTop ?? window.scrollY)','-window.scrollY')],
 # held by no test at 172449a (the review, 9.3)
 "m1-focus-scrolls-on-asking":[(FOCUS,'    keep.current?.focus();\n')],
 "m2-the-window-not-what-is-seen":[('  const seen = window.visualViewport ?? { offsetTop: 0, height: window.innerHeight };\n','  const seen = { offsetTop: 0, height: window.innerHeight };\n')],
 # placement (PDS-D1, D2)
 "c01-remove-not-at-the-end":[('                      style={{ marginInlineStart: "auto" }}\n','')],
 "c02-no-reach":[('const REMOVE_AND_REACH = "calc(4em + 62px)";','const REMOVE_AND_REACH = "auto";')],
 "c03-half-the-reach":[('const REMOVE_AND_REACH = "calc(4em + 62px)";','const REMOVE_AND_REACH = "calc(4em + 44px)";')],
 "c04-in-px-not-em":[('const REMOVE_AND_REACH = "calc(4em + 62px)";','const REMOVE_AND_REACH = "110px";')],
 "c05-columns-swapped":[(FIRST+LAST,LAST+FIRST),('"minmax(0,1fr) auto"','"auto minmax(0,1fr)"'),('justifySelf: "start"','justifySelf: "end"')],
 "c06-swapped-with-a-delay":[(FIRST+LAST,LAST+FIRST),('"minmax(0,1fr) auto"','"auto minmax(0,1fr)"'),('justifySelf: "start"','justifySelf: "end"')]+WAIT,
 # the keyboard and the focus (PDS-D3, D5)
 "c07-focus-on-remove-it":[(FOCUS,'    (question.current?.querySelector("button") as HTMLButtonElement).focus({ preventScroll: true });\n')],
 "c08-focus-not-moved":[(FOCUS,'')],
 "c09-focus-not-given-back":[(BACK,'')],
 "c10-focus-given-back-too-soon":[(BACK,''),('    setConfirmDelete(null);\n  };\n','    if (focus) asked.current!.remove.focus({ preventScroll: true });\n    setConfirmDelete(null);\n  };\n')],
 "c11-no-escape":[('      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n','')],
 # no delay (PDS-D4)
 "c12-a-delay-as-well":WAIT,
 # leaving (PDS-D5, D7)
 "c13-leaving-does-not-cancel":[('contains(at)) onLeave(','contains(at) && Date.now() < 0) onLeave(')],
 "c14-leaving-when-a-press-starts":[('document.addEventListener("click", elsewhere, true);','document.addEventListener("mousedown", elsewhere);'),('document.addEventListener("keyup", elsewhere, true);','document.addEventListener("focusin", elsewhere);'),('document.removeEventListener("click", elsewhere, true);','document.removeEventListener("mousedown", elsewhere);'),('document.removeEventListener("keyup", elsewhere, true);','document.removeEventListener("focusin", elsewhere);')],
 "c15-leaving-when-the-focus-is-lost":[('      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n','      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onLeave(false)}\n')],
 # what it shows (PDS-D5, D6)
 "c16-not-brought-into-view":[(MOVE,'')],
 "c17-moved-further-than-it-takes":[(BY,'  const by = (above + below) / 2;\n')],
 "c18-buttons-still-there":[('visibility: confirmDelete === p.id ? "hidden" : undefined','visibility: undefined')],
 "c19-below-the-buttons":[('style={{ gridArea: "1 / 1", alignSelf: "end" }}','style={{ gridArea: "2 / 1", alignSelf: "end" }}')],
 "c20-does-not-say-it-is-final":[(' This cannot be undone.\n','\n')],
 "c21-by-scroll-into-view":[(MOVE,'    question.current!.scrollIntoView({ block: "nearest", behavior: "instant" });\n')],
 "c22-under-the-application-bar":[('  const bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;\n','  const bar = 0;\n')],
}
if sys.argv[1]=="list": print("\n".join(C))
else:
    F=sys.argv[2]
    s=open(F,encoding="utf-8").read()
    for a,b in C[sys.argv[1]]:
        if s.count(a)!=1: sys.exit(f"{sys.argv[1]}: expected one occurrence of {a[:60]!r}, found {s.count(a)}")
        s=s.replace(a,b)
    open(F,"w",encoding="utf-8").write(s)
