#!/usr/bin/env python3
"""Review: the removing button pressed again and again, summed by artifact. Usage: summarise-twice.py <observations.jsonl>..."""
import json, sys, collections, re
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
for art in sorted(set(o['artifact'] for o in rows)):
    R = [o for o in rows if o['artifact'] == art and 'steps' in o]
    print(f"== {art}: {len(R)} sequences at {len(set(o['size'] for o in R))} sizes")
    for mode in ('mouse', 'touch', 'keys'):
        M = [o for o in R if o['mode'] == mode]
        if not M: continue
        print(f"   {mode:5}: {len(M)} sequences; removed exactly the project aimed at: {sum(o['removed'] == 1 for o in M)}; more than one: {sum(o['removed'] > 1 for o in M)} (most {max(o['removed'] for o in M)}); a file downloaded in {sum(o['downloads'] > 0 for o in M)} (most downloads in one sequence {max(o['downloads'] for o in M)}); a project opened in {sum(o['opened'] for o in M)}")
    # What the second and later presses reached, generalised.
    def lab(x):
        x = re.sub(r'rv-(one|two|three|four|five)', '<card>', x)
        return x
    second = collections.Counter(); later = collections.Counter(); keys = collections.Counter()
    for o in R:
        for k in o['keysChangedBesidesItsOwn']: keys[re.sub(r'rv-(one|two|three|four|five)', '<another project>', k)] += 1
        if o['mode'] == 'keys': continue
        s = o['steps']
        if len(s) > 1: second[lab(s[1]['reached']) or 'nothing'] += 1
        for st in s[2:]: later[lab(st['reached']) or 'nothing'] += 1
    print("   the second press reached: " + '; '.join(f"{k} x{v}" for k, v in second.most_common()))
    print("   the third to tenth presses reached: " + '; '.join(f"{k} x{v}" for k, v in later.most_common(14)))
    print(f"   stored keys that differed afterwards in the {len(R)} sequences, beside the records under the removed project's id: " + ('; '.join(f"{k} x{v}" for k, v in keys.most_common()) or 'none'))
    op = collections.Counter((o['size']) for o in R if o['opened']); ex = collections.Counter(o['size'] for o in R if o['downloads'])
    print("   sizes at which a project was opened: " + (', '.join(f"{k} x{v}" for k, v in sorted(op.items(), key=lambda kv: tuple(map(int, kv[0].split('x'))))) or 'none'))
    print("   sizes at which a file was downloaded: " + (', '.join(f"{k} x{v}" for k, v in sorted(ex.items(), key=lambda kv: tuple(map(int, kv[0].split('x'))))) or 'none'))
