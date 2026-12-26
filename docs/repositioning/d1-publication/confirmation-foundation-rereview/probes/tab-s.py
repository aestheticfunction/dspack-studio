import json,sys
def load(t):
    d={}
    for l in open(t+".jsonl"):
        o=json.loads(l); d[o["size"]]=o["rows"]
    return d
new,old=load(sys.argv[1]),load(sys.argv[2])
for size in new:
    n,o=new[size],old.get(size,[])
    print("==",size,"things that can take the focus:",len(n),"(reviewed build:",len(o),")")
    diff=[(a,b) for a,b in zip(n,o) if (a["what"],a["scrollBy"],a["coveredByQuestion"],a["took"])!=(b["what"],b["scrollBy"],b["coveredByQuestion"],b["took"])]
    print("   rows that differ between the builds:",len(diff))
    for a,b in diff: print("     corrected",{k:a[k] for k in("what","isPanel","scrollBy","actingMovedBy","took")},"| reviewed",{k:b[k] for k in("what","scrollBy","actingMovedBy","took")})
    print("   scrolled for a real control (corrected):",sum(1 for a in n if a["scrollBy"] and not a["isPanel"]),"; covered by the question after the focus:",[a["what"] for a in n if a["coveredByQuestion"]][:6])
    print("   the panel's own row:",[ {k:a[k] for k in("scrollBy","actingMovedBy","took")} for a in n if a["isPanel"]])
