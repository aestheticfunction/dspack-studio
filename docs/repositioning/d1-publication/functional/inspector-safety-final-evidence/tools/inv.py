# inv.py <dir>: the inventory's measurements, one line a control and size: places pressed, how many share a place with the acting button, the px shared across and down at the closest (negative: apart), and what a second press there did.
import json,sys,glob,os
D=sys.argv[1]
for f in ("inventory-0.9.1","project-0.9.1","inventory-1.0","default","local"):
    print("##",f+".jsonl")
    for x in sorted(map(json.loads,open(os.path.join(D,f+".jsonl"))),key=lambda x:(x["case"],int(x["size"].split("x")[0]))):
        if x["places"]==0: print(f"{x['case'][:58]:59}{x['size']:10}not pressable at the opening position (see project-0.9.1)"); continue
        t=x.get("at100ms"); print(f"{x['case'][:58]:59}{x['size']:10}places {x['places']:3} share {x['share']:3}  across {x['columns']:8} down {x['rows']:8}  second press: {'acted' if t is True else 'did not act' if t is False else t or '-'}")
