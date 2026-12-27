import json,sys
for t in sys.argv[1:]:
    print("=====",t)
    for l in open(t+".jsonl"):
        o=json.loads(l)
        if o["p"]=="G1":
            if "skipped" in o: continue
            print(f"  G1 {o['size']} wider {o['wider']} down {o['down']}: pressedW {o['pressedW']:.2f} clear {o['clear']:.3f} side {o['side']:.2f} away {o['away']:.2f} overlapped {o['overlapped']} atPoint {o['atPoint']}")
        elif o["p"]=="G2":
            acts=[(t_["down"],t_["dx"],t_["how"],t_["gap"],t_["clicks"]) for t_ in o["tried"] if t_["did"] or "restore-confirm-button" in t_["clicks"]]
            print(f"  G2 {o['size']} wider {o['wider']}: {len(o['tried'])} sequences, acted {len(acts)}: {acts}")
        elif o["p"]=="G3":
            r=[(x["down"],x["dx"],x["by"]) for x in o["reached"] if x.get("did") or x.get("under")]
            sk=[x for x in o["reached"] if "skipped" in x]
            print(f"  G3 {o['size']} wider {o['wider']}: openings {o['openings']} reached {len(r)} {r} skipped {len(sk)}")
        elif o["p"]=="G4": print(f"  G4 {o['size']} wider {o['wider']}: delta {o['delta']}")
        elif o["p"]=="G6": print(f"  G6 {o['size']}: standing {o['standing']} withdrawals {o['withdrawals']} inView {o['actingWhollyInViewWhenAimedAt']}")
