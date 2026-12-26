import json,sys
for t in sys.argv[1:]:
    rs=[json.loads(l) for l in open(f'/tmp/claude-0/s/651311929823/scratchpad/cfr/notes/{t}.jsonl')]
    for w in (0,1):
        g=[r for r in rs if r['p']=='G1' and r['wider']==w and 'skipped' not in r]
        if not g: continue
        g2=[x for r in rs if r['p']=='G2' and r['wider']==w for x in r['tried']]; g4=[r['delta'] for r in rs if r['p']=='G4' and r['wider']==w]
        print(t,'+%d'%w,'openings',len(g),'least clear %.3f'%min(r['clear'] for r in g),'overlap',sum(r['overlapped'] for r in g),'clipped',sum(r['actingClipped'] or r['safeClipped'] for r in g),'overflow',max(r['pageOverflow'] for r in g),'| six presses acted',sum(x['did'] for x in g2),'of',len(g2),'| key against pointer',g4)
