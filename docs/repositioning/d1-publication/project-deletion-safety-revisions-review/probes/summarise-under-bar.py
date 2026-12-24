#!/usr/bin/env python3
"""Review: probe 7 summed. Usage: summarise-under-bar.py <observations.jsonl>..."""
import json, sys, collections, re
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
key = lambda s: tuple(map(int, s.split("x")))
for art in sorted(set(o['artifact'] for o in rows)):
    R = [o for o in rows if o['artifact'] == art]
    print(f"== {art}: {len(R)} sequences of six presses at {len(set(o['size'] for o in R))} sizes; projects removed {sum(o['removed'] for o in R)}; stored records differed after {sum(bool(o['changed']) for o in R)}; a press reached a control other than Remove and the question's own in {sum(bool(o['others']) for o in R)}")
    for mode in ('touch16', 'touch1', 'mouse'):
        M = [o for o in R if o['mode'] == mode]; H = [o for o in M if o['others']]
        what = collections.Counter(x for o in H for x in set(o['others']) if x != 'a:')
        print(f"   {mode:8}: {len(M)} sequences; another control reached in {len(H)}" + (f": {', '.join(f'{k} in {v}' for k, v in what.most_common())}; stored records differed after {sum(bool(o['changed']) for o in M)}" if H else ""))
    H = [o for o in R if o['others']]
    by = collections.defaultdict(list)
    for o in H: by[o['size']].append(o)
    for size in sorted(by, key=key):
        L = by[size]; first = collections.Counter()
        for o in L:
            c = [re.sub(r'^project-(\w+)-.*', r'\1', x).replace('button:', '') for x in o['clicks']]
            i = next(i for i, x in enumerate(c) if x in o['others'])
            first[f"press {i + 1} reached {c[i]} after " + ' > '.join(c[:i])] += 1
        print(f"   {size:9}: {len(L)} sequences, with Remove's top {min(o['below'] for o in L)} to {max(o['below'] for o in L)} px below the bar's foot; the page had moved by {min(abs(o['moved'][0]) for o in L)} to {max(abs(o['moved'][0]) for o in L)} px on asking and stood {min(abs(o['moved'][1]) for o in L)} to {max(abs(o['moved'][1]) for o in L)} px from where it began after the second press; " + '; '.join(f"{k} x{v}" for k, v in first.most_common()))
    # What the stored difference is, where there is one.
    ch = collections.Counter()
    for o in R:
        for c in o['changed']: ch[re.sub(r'[0-9a-f]{8}-[0-9a-f-]{27}', '<a new id>', c)] += 1
    print("   stored differences: " + ('; '.join(f"{k} x{v}" for k, v in ch.most_common()) or 'none'))
    quiet = [o for o in R if not o['others']]
    moved = [o for o in quiet if any(o['moved'])]
    print(f"   of the {len(quiet)} sequences that reached no other control, the page moved in {len(moved)}; in every one of them each press reached Remove, the question's own buttons or words, or no control")
