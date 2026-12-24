"""What the tests of three to ten presses (D15, D16) recorded: places tried, places where a press reached another control or something stored changed, and where those are.
A press on Export is recorded twice: the button, and the nameless link it clicks to download the file; the link is left out here.
Usage: python3 -I sum-observations.py <observations.jsonl>..."""
import collections, json, sys
for f in sys.argv[1:]:
    print("#", f.split("/")[-1]); total = collections.Counter()
    for l in open(f):
        o = json.loads(l)
        if o["p"] not in ("D15", "D16"): continue
        w = o["wrong"]
        kind = lambda r: "Duplicate" if "duplicate" in r else "Export" if "export" in r else "Rename" if "rename" in r else "Open" if "open" in r else r
        reached = collections.Counter(k for x in w for k in {kind(r) for r in x["reached"] if r})
        at = sorted({x.get("below", x.get("down")) for x in w})
        changed = sum(not x["unchanged"] for x in w)
        total[o["p"] + " places"] += o["tried"]; total[o["p"] + " wrong"] += len(w); total[o["p"] + " stored changed"] += changed
        where = f"; {'px below the bar' if o['p'] == 'D15' else 'of the height of what is seen'}: {at}" if w else ""
        print(f"{o['p']} {o['size']:9}{' pinched to ' + str(o['scale']) if 'scale' in o else ' ' + o['how']}: {len(w)} of {o['tried']} places{' ' + str(dict(reached)) if w else ''}{'; stored records changed after ' + str(changed) if w else ''}{where}")
    print("total", dict(total))
