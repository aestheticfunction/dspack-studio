#!/usr/bin/env python3
"""Review: the pinch probe's observations summed, by artifact. Usage: summarise-pinch.py <observations.jsonl>..."""
import json, sys, collections, re
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
placed = [o for o in rows if 'unplaced' not in o]; un = [o for o in rows if 'unplaced' in o]
for art in sorted(set(o['artifact'] for o in rows)):
    P = [o for o in placed if o['artifact'] == art]; A = [o for o in P if o['asked']]
    sizes = sorted(set(o['size'] for o in P)); scales = sorted(set(o['scale'] for o in P))
    print(f"== {art}: {len(P)} sequences placed ({len([o for o in un if o['artifact'] == art])} places the page could not reach), {len(A)} asked; sizes {', '.join(sizes)}; scales {min(scales)} to {max(scales)}")
    print(f"   projects removed by two presses: {sum(o['removedByTwo'] for o in P)} (in {sum(o['removedByTwo'] > 0 for o in P)} sequences); by six presses: {sum(o['removed'] for o in P)} (in {sum(o['removed'] > 0 for o in P)} sequences)")
    side = [o for o in A if abs(o['pan']) >= 1]
    print(f"   on asking, what is seen moved sideways in {len(side)} of {len(A)}" + (f", by {min(abs(o['pan']) for o in side)} to {max(abs(o['pan']) for o in side)} px of the screen" if side else "") + f"; up or down in {sum(abs(o['panDown']) >= 1 for o in A)}, by up to {max([abs(o['panDown']) for o in A] or [0])} px")
    asides = [o['aside'] for o in A if o['aside'] is not None]
    if asides: print(f"   the removing button after the first press: to the side of the finger by at least {min(asides)} px of the screen; within 16 px of the finger in {sum(o['reach'] is not None and o['reach'] < 16 for o in A)} sequences; in the finger's columns (0 px to the side) in {sum(a == 0 for a in asides)}")
    print(f"   after the second press, what is seen moved sideways in {sum(abs(o['panAfterSecond']) >= 1 for o in A)} sequences, by up to {max([abs(o['panAfterSecond']) for o in A] or [0])} px of the screen")
    print(f"   storage differed afterwards in {sum(bool(o['changed']) for o in P)} sequences ({sum(bool(o['changed']) and not o['removed'] for o in P)} of them with no project removed)")
    under = collections.Counter(o['underFinger'] if not (o['underFinger'] or '').startswith('project-delete-confirm') else 'THE REMOVING BUTTON' for o in A)
    print("   under the finger after the first press: " + '; '.join(f"{k} x{v}" for k, v in under.most_common()))
    # Taps three to six: whether any reached a control other than Remove and the question's own (the card's hidden row of
    # buttons, the card and the page are no controls).
    name = lambda x: re.sub(r'^project-(\w+)-.*', r'\1', x).replace('button:', '')
    ctl = lambda c: c in ('duplicate', 'export', 'open', 'build', 'rename', 'import') or (c not in ('delete', 'Keep it', 'Remove it', 'rv', 'grid') and not c.startswith(('div:', 'p:', 'span:', 'h3:', 'a:', 'project-rv', 'projects-', 'main', 'html', 'body', 'strong:')))
    T = [o for o in P if o['kind'] == 'tap']; H = [o for o in T if any(ctl(name(c)) for c in o['clicks'])]
    what = collections.Counter(c for o in H for c in set(name(x) for x in o['clicks']) if ctl(c))
    first = collections.Counter(next(i for i, c in enumerate(o['clicks']) if ctl(name(c))) + 1 for o in H)
    print(f"   of {len(T)} sequences of six taps, a tap reached a control other than Remove and the question's own in {len(H)}" + (f": {', '.join(f'{k} in {v}' for k, v in what.most_common())}; first at tap {', '.join(f'{k} (x{v})' for k, v in sorted(first.items()))}; by place down: {dict(collections.Counter(o['down'] for o in H))}; by size and scale: {dict(sorted(collections.Counter(o['size'] + ' at ' + str(o['scale']) for o in H).items()))}; \"Remove it\" reached in {sum(any(c.startswith('project-delete-confirm') for c in o['clicks']) for o in T)}" if H else ""))
    by = collections.defaultdict(lambda: [0, 0, 0, 0])
    for o in P:
        k = (o['kind'], o['across']); by[k][0] += 1; by[k][1] += o['asked']; by[k][2] += o['removedByTwo'] > 0; by[k][3] += abs(o['pan']) >= 1 if o['asked'] else 0
    print("   by kind and place (sequences, asked, removed by two, moved sideways):")
    for k in sorted(by): print(f"      {k[0]:13} {k[1]:22} {by[k][0]:5} {by[k][1]:5} {by[k][2]:5} {by[k][3]:5}")
    bys = collections.defaultdict(lambda: [0, 0, 0])
    for o in P: k = (o['size'], o['scale']); bys[k][0] += 1; bys[k][1] += o['removedByTwo'] > 0; bys[k][2] += (abs(o['pan']) >= 1) if o['asked'] else 0
    print("   by size and scale (sequences, removed by two, moved sideways): " + '; '.join(f"{k[0]} at {k[1]}: {v[0]}/{v[1]}/{v[2]}" for k, v in sorted(bys.items())))
