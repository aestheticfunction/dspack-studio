import json,sys
for t in sys.argv[1:]:
    rs=[r for r in map(json.loads,open(f'/tmp/claude-0/s/651311929823/scratchpad/cfr/notes/{t}.jsonl')) if r['p']=='W']
    n=sum(1 for r in rs for q in r['seq'] if 'clicks' in q)
    print('##',t,'routes',len({r['route'] for r in rs}),'tests',len(rs),'sequences of six',n,'acted',sum(len(r['acts']) for r in rs),'lost',[(r['route'],r['lost']) for r in rs if r['lost']])
    for r in rs:
        m=[(q['place'],q['how'],q['moved'][:3]) for q in r['seq'] if q.get('moved')]
        if m or r['acts']: print('  ',r['route'],r['size'],r['wider'],'acts',[(a['place'],a['how']) for a in r['acts']],'moved in',len(m),m[:3])
