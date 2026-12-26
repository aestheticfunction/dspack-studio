import json,sys,collections
for t in sys.argv[1:]:
    c=collections.Counter(); ex=[]; moved=0
    for l in open(t+".jsonl"):
        o=json.loads(l)
        if o.get("p")!="D": continue
        c["cases"]+=1
        if o["restored"]: c["restored"]+=1; ex.append((o["size"],o["out"],o["gap"],o["down"]))
        if any(s.get("click")=="restore-confirm-button" for s in o.get("trail",[])): c["reached the acting button"]+=1
        boxes=[tuple(s["box"]) for s in o.get("trail",[]) if s.get("box")]
    print(t,dict(c),ex)
