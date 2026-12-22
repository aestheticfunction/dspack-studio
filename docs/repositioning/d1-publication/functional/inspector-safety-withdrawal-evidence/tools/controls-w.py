# Negative controls for IS-RL-1 (INSPECTOR-SAFETY.md section 24): each one change to the head's library.tsx.
# controls-w.py list | controls-w.py <name> (applies it to the working tree; controls-w-build.sh restores from git).
import sys
F="apps/composer/experimental/workspace/library.tsx"
C={
 "w1-buttons-in-a-row":[('<div className="cl-withdraw__confirm">','<div className="cl-bar__actions">')],
 "w2-control-not-at-the-end":[('.cl-withdraw { display: flex; width: fit-content; margin-inline-start: auto; }\n','')],
 "w3-last-column-narrower":[('minmax(12em, auto); gap: 8px; align-items: start; font-size: 13px; }','auto; gap: 8px; align-items: start; font-size: 13px; }')],
}
if sys.argv[1]=="list": print("\n".join(C))
else:
    s=open(F,encoding="utf-8").read()
    for a,b in C[sys.argv[1]]:
        if s.count(a)!=1: sys.exit(f"{sys.argv[1]}: expected one occurrence, found {s.count(a)}")
        s=s.replace(a,b)
    open(F,"w",encoding="utf-8").write(s)
