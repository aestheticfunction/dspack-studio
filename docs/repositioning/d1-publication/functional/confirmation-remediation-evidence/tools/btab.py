import json,sys,collections
for t in sys.argv[1:]:
    for r in map(json.loads,open(f'/tmp/claude-0/s/651311929823/scratchpad/cfr/notes/{t}.jsonl')):
        c=collections.Counter(f'{a[1]} {a[2]:+d}' if a[1]!='centre' else 'centre' for a in r['acted'])
        print(t,r['size'],'+%g'%r['wider'],'second press restored',len(r['acted']),'of',r['openings'],dict(c),'skipped',r['skipped'],'least to the side %.1f'%r['side'],'moved by itself',r['itself'])
