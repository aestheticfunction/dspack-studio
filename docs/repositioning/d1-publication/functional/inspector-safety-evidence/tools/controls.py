# Negative controls (INSPECTOR-SAFETY.md section 12): each one change to the head's source, named for what it takes away.
# controls.py list | controls.py <name> (applies it to the working tree; controls-build.sh restores from git).
import sys
D="apps/composer/experimental/workspace/"; SE=D+"state-editor.tsx"; LI=D+"library.tsx"; SC=D+"sticky-clearance.ts"
F="S1 (320x568|360x640|1440x900)|S2 (320x568|360x640) |S3 390x844"
R="T1 (390x844|844x390|1024x768|1440x900)|T2 390x844|T3 360x800|T4 (390x844|1440x900)|T5 (390x844|844x390)|T6 "
C={
 "f1-buttons-in-a-row":(SE,[('<div className="cl-states__confirm">','<div className="cl-tt__actions">')],F),
 "f2-remove-not-at-the-end":(LI,[('.cl-states__remove { margin-inline-start: auto; }\n','')],F),
 "f3-last-column-narrower":(LI,[('grid-template-columns: minmax(0, 1fr) minmax(6.5em, auto); gap: 8px; align-items','grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items')],F),
 "r1-no-step":(SC,[('    if (arriving && !bar?.contains(el)) clearTabs(el);\n','    void arriving;\n    void clearTabs;\n')],R),
 "r2-only-with-a-bar":(SC,[('    if (arriving && !bar?.contains(el)) clearTabs(el);\n','    if (bar && arriving && !bar.contains(el)) clearTabs(el);\n')],R),
 "r3-pointer-too":(SC,[('    arrived = keyed;\n','    arrived = true;\n')],R),
 "r4-scroll-padding-instead":(SC,[('    if (arriving && !bar?.contains(el)) clearTabs(el);\n','    void arriving;\n    void clearTabs;\n'),('    if (panel.style.scrollPaddingBottom !== value) panel.style.scrollPaddingBottom = value;\n','    if (panel.style.scrollPaddingBottom !== value) panel.style.scrollPaddingBottom = value;\n    panel.style.scrollPaddingTop = `${Math.ceil(tabsOf(panel)?.getBoundingClientRect().height ?? 0) + GAP}px`;\n')],R),
 "r5-tall-always-moved":(SC,[('Math.max(room, lifted ?','Math.max(room, lifted || true ?')],R),
 "r6-tall-never-moved":(SC,[('Math.max(room, lifted ?','Math.max(room, lifted && false ?')],R),
}
if sys.argv[1]=="list":
    for k,(f,_,p) in C.items(): print(f"{k}\t{f}\t{p}")
else:
    f,pairs,_=C[sys.argv[1]]; s=open(f,encoding="utf-8").read()
    for a,b in pairs:
        if s.count(a)!=1: sys.exit(f"{sys.argv[1]}: expected one occurrence, found {s.count(a)}")
        s=s.replace(a,b)
    open(f,"w",encoding="utf-8").write(s)
