import re,sys,glob,os
def failed(f):
    t=re.sub(r"\x1b\[[0-9;]*m","",open(f,errors="replace").read())
    return {re.sub(r"[ ─]+$","",b.split("\n")[0].split(" › ")[-1]):(re.findall(r"^\s+Error: (.+)$",b,re.M) or ["?"])[0][:160] for b in re.split(r"\n  \d+\) ",t)[1:]}
E=sys.argv[1]
for f in sorted(glob.glob("/tmp/claude-0/s/388941644046/scratchpad/tr/ev/nc-c*.txt")):
    n=os.path.basename(f)[3:-4]
    if not re.search(r"^\s+\d+ passed",re.sub(r"\x1b\[[0-9;]*m","",open(f,errors="replace").read()),re.M): continue
    a,b=failed(f"{E}/controls/{n}.txt"),failed(f)
    print(n,len(a),len(b),"same tests" if set(a)==set(b) else "")
    for t in sorted(set(a)-set(b)): print("   only then:",t[:150],"|",a[t])
    for t in sorted(set(b)-set(a)): print("   only now: ",t[:150],"|",b[t])
