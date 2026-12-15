import re,sys,collections
def lits(p):
    s=open(p,encoding="utf-8").read()
    return collections.Counter(m.group(0) for m in re.finditer(r'"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|\'(?:[^\'\\\n]|\\.)*\'',s))
a=lits(sys.argv[1]); b=lits(sys.argv[2])
print("ADDED:")
for k in (b-a): print("  ",(b-a)[k],k[:400])
print("REMOVED:")
for k in (a-b): print("  ",(a-b)[k],k[:400])
