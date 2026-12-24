# Negative controls (PROJECT-DELETION-SAFETY.md): each one change to the head's source, named for what it takes away.
# controls.py list | controls.py <name> (applies it to the working tree; controls-build.sh restores the file from git).
import sys
F="apps/composer/app/views/projects-view.tsx"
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
BACK='    if (kept.current) removePressed.current?.focus();\n'
MOVE='    if (by) window.scrollBy({ top: by, behavior: "instant" });\n'
BY='    const by = above < 0 ? Math.min(0, Math.max(above, below)) : Math.max(0, Math.min(above, below));\n'
C={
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
 "c10-focus-given-back-too-soon":[('                        kept.current = true;\n','                        removePressed.current?.focus();\n')],
 "c11-no-escape":[('      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n','')],
 # no delay (PDS-D4)
 "c12-a-delay-as-well":WAIT,
 # leaving (PDS-D5, D7)
 "c13-leaving-does-not-cancel":[('contains(e.target as Node)) onLeave();','contains(e.target as Node)) void onLeave;')],
 "c14-leaving-when-a-press-starts":[('document.addEventListener("click", elsewhere, true);','document.addEventListener("mousedown", elsewhere);'),('document.addEventListener("keyup", elsewhere, true);','document.addEventListener("focusin", elsewhere);'),('document.removeEventListener("click", elsewhere, true);','document.removeEventListener("mousedown", elsewhere);'),('document.removeEventListener("keyup", elsewhere, true);','document.removeEventListener("focusin", elsewhere);')],
 "c15-leaving-when-the-focus-is-lost":[('      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n','      onKeyDown={(e) => e.key === "Escape" && onKeep()}\n      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onLeave()}\n')],
 # what it shows (PDS-D5, D6)
 "c16-not-brought-into-view":[(MOVE,'')],
 "c17-moved-further-than-it-takes":[(BY,'    const by = (above + below) / 2;\n')],
 "c18-buttons-still-there":[('visibility: confirmDelete === p.id ? "hidden" : undefined','visibility: undefined')],
 "c19-below-the-buttons":[('style={{ gridArea: "1 / 1", alignSelf: "end" }}','style={{ gridArea: "2 / 1", alignSelf: "end" }}')],
 "c20-does-not-say-it-is-final":[(' This cannot be undone.\n','\n')],
 "c21-by-scroll-into-view":[(MOVE,'    question.current!.scrollIntoView({ block: "nearest", behavior: "instant" });\n')],
 "c22-under-the-application-bar":[('    const bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;\n','    const bar = 0;\n')],
}
if sys.argv[1]=="list": print("\n".join(C))
else:
    s=open(F,encoding="utf-8").read()
    for a,b in C[sys.argv[1]]:
        if s.count(a)!=1: sys.exit(f"{sys.argv[1]}: expected one occurrence of {a[:60]!r}, found {s.count(a)}")
        s=s.replace(a,b)
    open(F,"w",encoding="utf-8").write(s)
