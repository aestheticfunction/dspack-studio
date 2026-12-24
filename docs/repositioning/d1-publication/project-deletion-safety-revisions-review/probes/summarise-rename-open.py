#!/usr/bin/env python3
"""Second review: probe 12 (a Rename field left open, then Remove pressed six times at one place, inside it), summed.
Usage: summarise-rename-open.py <label>=<observations.jsonl>[,<more>...] ..."""
import json, sys, collections
def band(s):
    if s is None: return "Remove not shown again"
    if abs(s) <= 1: return "did not move"
    return ("lower" if s > 0 else "higher") + " by " + ("up to 6 px" if abs(s) <= 6 else "6 to 30 px" if abs(s) <= 30 else "more than 30 px")
for arg in sys.argv[1:]:
    label, paths = arg.split("=", 1)
    R = [json.loads(l) for p in paths.split(",") for l in open(p)]
    U = [o for o in R if o.get("unplaced")]; R = [o for o in R if not o.get("unplaced")]
    # A removal is counted from the press that reached the removing button ("Really remove?" at main, "Remove it" since):
    # the probe's own `removed` field was always 0 in these runs (see the probe's comment on that line).
    for o in R: o["removed"] = int(any("delete-confirm" in t for s in o["steps"] for t in s["reached"]))
    hurt = lambda o: o["copies"] or o["removed"] or o["downloads"] or o["opened"]
    print(f"== {label}: {len(R)} sequences of six presses inside Remove ({len(U)} more could not be placed), at {sorted(set(o['size'] for o in R), key=lambda s: int(s.split('x')[0]))}")
    print(f"   projects removed in {sum(1 for o in R if o['removed'])} sequences ({sum(o['removed'] for o in R)} projects); copies made in {sum(1 for o in R if o['copies'])} ({sum(o['copies'] for o in R)} copies); a file downloaded in {sum(1 for o in R if o['downloads'])}; a project opened in {sum(1 for o in R if o['opened'])}; none of these in {sum(1 for o in R if not hurt(o))}")
    for asked in (True, False):
        S_ = [o for o in R if o["asked"] == asked]
        print(f"   the first press {'asked' if asked else 'did not ask'}: {len(S_)}")
        t = collections.defaultdict(lambda: [0, 0, 0, 0, 0])
        for o in S_:
            v = t[band(o["shift"])]; v[0] += 1; v[1] += bool(o["copies"]); v[2] += bool(o["removed"]); v[3] += bool(o["opened"]); v[4] += bool(o["downloads"])
        for k, v in sorted(t.items()): print(f"      Remove {k:28}: {v[0]:4} sequences; copies in {v[1]:3}; a project removed in {v[2]:3}; a project opened in {v[3]:3}; a file downloaded in {v[4]:3}")
    for mode in sorted(set(o["mode"] for o in R)):
        for on in ("same", "before"):
            S_ = [o for o in R if o["mode"] == mode and o["on"] == on]
            print(f"   {mode:7} field on the {'same card  ' if on == 'same' else 'card before'}: {len(S_):3} sequences; asked {sum(o['asked'] for o in S_):3}; copies in {sum(1 for o in S_ if o['copies']):3}; removed in {sum(1 for o in S_ if o['removed']):3}; opened in {sum(1 for o in S_ if o['opened']):3}; after asking, another control reached in {sum(1 for o in S_ if o['asked'] and o['others']):3}")
    N = [o for o in R if not o["asked"]]
    print(f"   where the first press did not ask ({len(N)}), the later presses reached: " + ", ".join(f"{k} in {v}" for k, v in sorted(collections.Counter(x for o in N for x in (set(o["others"]) or {"no other control"})).items())))
    print(f"   movements of Remove met (px, lower is positive): {dict(sorted(collections.Counter(round(o['shift']) for o in R if o['shift'] is not None).items()))}")
    ex = [o for o in R if o["asked"] and (o["copies"] or o["others"]) and not o["removed"]][:2] + [o for o in R if o["removed"]][:2] + [o for o in R if not o["asked"] and o["copies"]][:2]
    for o in ex:
        print(f"   e.g. {o['size']} {o['mode']} field on the {o['on']} card, Remove of {o['card']} at {o['place']}, pressed at its {o['aim']}: {'asked' if o['asked'] else 'did not ask'}, Remove moved {o['shift']} px: " + " > ".join(("+".join(t.replace('project-', '').split('-')[0][:12] for t in s["reached"]) or "nothing") + ("?" if s["asking"] else "") for s in o["steps"]) + f" | copies {o['copies']}")
