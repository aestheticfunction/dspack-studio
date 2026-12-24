#!/usr/bin/env python3
"""Second review: probe 8 summed. Usage: summarise-again.py <label>=<observations.jsonl>...
Per run, and within it per kind of press, per place and per what else was open: sequences whose first press asked;
projects removed; sequences in which a later press reached a control that is neither Remove nor the question's own;
sequences after which a stored record differed; downloads; and, each time Remove was shown again after a cancel, how far
it stood from where it was first pressed."""
import json, sys, collections
key = lambda s: tuple(map(int, s.split("x")))
for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    R = [json.loads(l) for l in open(path)]
    U = [o for o in R if o.get("unplaced")]; R = [o for o in R if not o.get("unplaced")]
    A = [o for o in R if o["asked"]]
    print(f"== {label}: {len(R)} sequences ({len(U)} more could not be placed), {len(A)} whose first press asked; sizes {sorted(set(o['size'] for o in R), key=key)}; motion {sorted(set(o['motion'] for o in R))}; CSS zoom {sorted(set(o['cssZoom'] for o in R))}; browser zoom {sorted(set(o['browserZoom'] for o in R))}; nudge {sorted(set(o.get('nudge', 0) for o in R))}")
    def line(name, S):
        S = [o for o in S if o["asked"]]
        if not S: return
        oth = [o for o in S if o["others"]]; what = collections.Counter(x for o in oth for x in set(o["others"]))
        away = [o for o in S if o["far"] > 1]; lifted = sum(1 for o in S if any(s["lift"] for s in o["steps"]))
        cancels = sum(1 for o in S for i, s in enumerate(o["steps"]) if i > 0 and not s["open"] and s["off"] is not None)
        back = sum(1 for o in S for i, s in enumerate(o["steps"]) if i > 0 and not s["open"] and s["off"] is not None and abs(s["off"]) <= 1)
        print(f"   {name:28}: asked {len(S):4}; removed {sum(o['removed'] for o in S)}; another control reached in {len(oth)}" + (f" ({', '.join(f'{k} in {v}' for k, v in what.most_common())})" if oth else "") + f"; stored differed after {sum(1 for o in S if o['changed'])}; downloads {sum(o['downloads'] for o in S)}; Remove shown again {cancels} times, within 1 px of where it was pressed in {back}" + (f", further in {cancels - back} (in {len(away)} sequences, at most {max(o['far'] for o in away)} px)" if away else "") + f"; the card was lifted at some press in {lifted}")
    line("all", R)
    for m in sorted(set(o["mode"] for o in R)): line(m, [o for o in R if o["mode"] == m])
    if len(set(o["place"] for o in R)) > 1:
        for p in sorted(set(o["place"] for o in R)): line(f"place {p}", [o for o in R if o["place"] == p])
    if len(set(o["aim"] for o in R)) > 1:
        for a in sorted(set(o["aim"] for o in R)): line(f"aim {a}", [o for o in R if o["aim"] == a])
    if len(set(o["other"] for o in R)) > 1:
        for a in sorted(set(o["other"] for o in R)): line(f"open: {a}", [o for o in R if o["other"] == a])
    if any(o.get("nudge") for o in R):
        n = [s["steps"][0].get("nudged") for s in A if s["steps"][0].get("nudged") is not None]
        if n: print(f"   the page moved under the hand by {min(n)} to {max(n)} px ({sum(1 for x in n if abs(x) > 1)} of {len(n)} by more than 1 px)")
    not_first = [o for o in R if not o["asked"]]
    if not_first:
        c = collections.Counter(((o["steps"][0]["reached"] or ["nothing"])[0].split("-rv-")[0][:28]) for o in not_first)
        ch = sum(1 for o in not_first if o["changed"])
        print(f"   first press did not ask in {len(not_first)} (it reached: {dict(c.most_common(6))}); of those, stored records differed after {ch}; projects removed {sum(o['removed'] for o in not_first)}")
    worst = sorted([o for o in A if o["others"] or o["far"] > 1 or o["removed"]], key=lambda o: (-len(o["others"]), -o["far"]))[:5]
    for o in worst:
        print(f"      e.g. {o['size']} {o['mode']} card {o['card']} {o['other']} {o['place']} {o['aim']}: reached {[ (s['reached'] or ['-'])[0].replace('project-','')[:22] for s in o['steps']]}; Remove off by {[s['off'] for s in o['steps']]}; page {[s['moved'] for s in o['steps']]}; changed {o['changed'][:2]}")
