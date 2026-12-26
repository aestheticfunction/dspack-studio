import json,sys,collections
for t in sys.argv[1:]:
    print("=====",t)
    R={};K={};A={}
    for l in open(t+".jsonl"):
        o=json.loads(l); k=(o["route"],o["size"])
        {"R":R,"R-keys":K,"R-act":A}[o["p"]][k]=o
    tot=collections.Counter()
    for k,o in sorted(R.items()):
        ran=[s for s in o["seq"] if "clicks" in s]; ins=[s for s in ran if "-out-" not in s["place"]]; outs=[s for s in ran if "-out-" in s["place"]]
        sk=[s for s in o["seq"] if "skipped" in s]
        tot["ran"]+=len(ran); tot["out"]+=len(outs); tot["acted"]+=len(o["acts"]); tot["skipped"]+=len(sk)
        kk=K.get(k); aa=A.get(k)
        ks=""
        if kk: ks=" keys="+json.dumps(kk.get("keys"),ensure_ascii=False)[:230]+" esc="+json.dumps(kk.get("esc"),ensure_ascii=False)[:160]
        as_=""
        if aa: as_=" | act: q="+json.dumps(aa.get("question"),ensure_ascii=False)[:260]+" after="+json.dumps(aa.get("clicksAfterTheAct"))[:120]+" focus="+json.dumps(aa.get("focusAfter"),ensure_ascii=False)[:120]+" storedChanged="+json.dumps(aa.get("storedChanged"),ensure_ascii=False)[:200]
        print(f"{k[0]:28s} {k[1]:8s} in={len(ins)} out={len(outs)} skipped={len(sk)} acted={len(o['acts'])} lost={o['lost']!r}")
        if "-v" in sys.argv[0:1] or True:
            if kk and k[1]==sorted(set(x[1] for x in R))[0]: print("    ",ks)
            if aa and k[1]==sorted(set(x[1] for x in R))[0]: print("    ",as_)
    print(dict(tot))
