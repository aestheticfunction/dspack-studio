# tab.py <tag prefix>: the all-round probe, by case
import json,glob,sys,collections
for f in sorted(glob.glob('/tmp/claude-0/s/651311929823/scratchpad/cfr/notes/'+sys.argv[1]+'*.jsonl')):
    rs=[json.loads(l) for l in open(f)]; rs=[r for r in rs if r['p']=='A']
    for k in sorted({(r['size'],r['wider'],r['how'],r['v']) for r in rs}):
        q=[r for r in rs if (r['size'],r['wider'],r['how'],r['v'])==k and 'skipped' not in r]
        c=collections.Counter()
        for r in q:
            for l in r['log']:
                if l[0]=='scrolled by script' and l[3]!='refusal-restore' : c[(l[1],l[3])]+=1
        print(f.split('/')[-1][:-6],*k,'| opened',len(q),'restored',sum(r['did'] for r in q),[(r['where'],r['down']) for r in q if r['did']],'| moved',[(r['where'],r['down'],r['moved']) for r in q if r['moved'] not in (None,0,'gone') ],'| gone',[(r['where'],r['down']) for r in q if r['moved']=='gone'],'| least clear %.2f'%min(r['clear'] for r in q))
