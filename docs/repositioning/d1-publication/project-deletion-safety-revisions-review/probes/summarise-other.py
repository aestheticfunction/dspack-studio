#!/usr/bin/env python3
"""Second review: probe 8 with something else open when Remove is first pressed (PDS-RL-10), summed.
A Rename field that is closed by pressing elsewhere is saved, which changes the project list's record whatever is pressed
next: that is the probe's own setup, at every build, and is not counted here. Counted: copies made (a new project's
records added), files downloaded, projects removed, and every later press that reached a control which is neither Remove
nor the question's own. And where Remove stood after the first cancel, against where it was first pressed: lower (the
pressed place is then nearer the row of buttons above Remove) or higher (nearer what is below it).
Usage: summarise-other.py <label>=<observations.jsonl>[,<observations.jsonl>...] ..."""
import json, sys, collections
copies = lambda o: sum(1 for c in o.get("changed", []) if ".flows." in c and c.endswith("added"))
def first_off(o):
    for s in o["steps"][1:]:
        if not s["open"] and s.get("off") is not None: return s["off"]
    return None
AIM = {"c": "Remove's middle", "in:0.5:0.1": "3 px inside Remove's top edge", "in:0.5:0.9": "3 px inside Remove's bottom edge", "above:2:0.5": "2 px above Remove", "above:4:0.5": "4 px above Remove, the middle of the gap"}
for arg in sys.argv[1:]:
    label, paths = arg.split("=", 1)
    R = [json.loads(l) for p in paths.split(",") for l in open(p)]
    U = [o for o in R if o.get("unplaced")]; R = [o for o in R if not o.get("unplaced")]
    A = [o for o in R if o["asked"]]
    print(f"== {label}: {len(R)} sequences of six presses ({len(U)} more could not be placed); sizes {sorted(set(o['size'] for o in R), key=lambda s: tuple(map(int, s.split('x'))))}; {len(A)} whose first press asked")
    print(f"   projects removed: {sum(o['removed'] for o in R)}")
    bad = [o for o in A if o["others"]]
    print(f"   after asking, a later press reached another control in {len(bad)}: {dict(collections.Counter(x for o in bad for x in set(o['others'])))}; copies made in {sum(1 for o in A if copies(o))} ({sum(copies(o) for o in A)} copies); a file downloaded in {sum(1 for o in A if o['downloads'])}")
    for what in sorted(set(o["other"] for o in R)):
        for aim in sorted(set(o["aim"] for o in R)):
            for mode in ("touch16", "touch1", "mouse"):
                S_ = [o for o in A if o["other"] == what and o["aim"] == aim and o["mode"] == mode]
                if not S_: continue
                b = [o for o in S_ if o["others"]]
                offs = [first_off(o) for o in S_]; offs = [x for x in offs if x is not None]
                low = [x for x in offs if x > 1]; high = [x for x in offs if x < -1]
                print(f"      {what:14} {AIM.get(aim, aim):40} {mode:7}: asked {len(S_):3}; a later press reached another control in {len(b):2}" + (f" ({', '.join(sorted(set(x for o in b for x in o['others'])))})" if b else "") + f"; after the first cancel Remove stood lower in {len(low):2}" + (f" (by up to {max(low):g} px)" if low else "") + f", higher in {len(high):2}" + (f" (by up to {-min(high):g} px)" if high else ""))
    print("   of the sequences whose first press asked, by where Remove was pressed and what was open:")
    inside = lambda o: o["aim"] in ("c",) or o["aim"].startswith("in:")
    for where, name in ((inside, "inside Remove      "), (lambda o: not inside(o), "in the gap above it")):
        for what in ("question", "rename"):
            for mode in ("mouse", "touch1", "touch16"):
                S_ = [o for o in A if where(o) and o["other"].startswith(what) and o["mode"] == mode]
                print(f"      {name} {what:8} {mode:7}: asked {len(S_):4}; a later press reached another control in {sum(1 for o in S_ if o['others']):3}; copies in {sum(1 for o in S_ if copies(o)):3}; a file downloaded in {sum(1 for o in S_ if o['downloads']):3}")
    low = [o for o in A if first_off(o) is not None and 3 <= first_off(o) <= 7]
    print(f"   Remove stood 3 to 7 px lower after the first cancel in {len(low)} of them, with open: {dict(collections.Counter(o['other'].split(':')[0] for o in low))}; pressed inside Remove {sum(1 for o in low if inside(o))}, of which reached another control {sum(1 for o in low if inside(o) and o['others'])}; tapped in the gap {sum(1 for o in low if not inside(o))}, of which reached another control {sum(1 for o in low if not inside(o) and o['others'])}")
    offs = {w: [first_off(o) for o in A if o["other"].startswith(w) and first_off(o) is not None] for w in ("question", "rename")}
    for w, v in offs.items():
        if v: print(f"   with a {w} open, Remove after the first cancel, from where it was pressed (lower is positive): from {min(v):g} to {max(v):g} px")
    N = [o for o in R if not o["asked"]]
    first = collections.Counter()
    for o in N:
        r = o["steps"][0]["reached"]; last = r[-1] if r else "nothing"
        kind = last.split("-")[1] if last.startswith("project-") and last.split("-")[1] in ("open", "rename", "duplicate", "export", "delete", "build") else "no control"
        first[(o["aim"], kind, bool(copies(o) or o["downloads"]))] += 1
    print(f"   first press did not ask in {len(N)}:")
    for (aim, kind, ch), v in sorted(first.items()): print(f"      {AIM.get(aim, aim):40} given to {kind:10}: {v:3}" + ("; a copy was made or a file downloaded" if ch else ""))
    for o in bad[:6]:
        print(f"   e.g. {o['size']} {o['mode']} card {o['card']} with {o['other']} open, Remove at {o['place']}, pressed at {AIM.get(o['aim'], o['aim'])}: " + " > ".join((s["reached"][-1] if s["reached"] else "nothing").replace("project-", "").split("-")[0][:14] + (f"[{s['off']:+g}]" if s.get("off") is not None and not s["open"] else "") for s in o["steps"]))
