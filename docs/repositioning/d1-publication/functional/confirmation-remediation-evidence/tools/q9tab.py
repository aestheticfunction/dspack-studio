import json,sys
for t in sys.argv[1:]:
    print('##',t)
    for l in open(f'/tmp/claude-0/s/651311929823/scratchpad/cfr/obs-{t}.jsonl'):
        r=json.loads(l)
        if r.get('q')!='Q9': continue
        print('  ',r['size'],r['how'],'pressed',r['tried'],'least %.2f'%r['least'],'wrong',len(r['wrong']),'restored',[(w['wider'],w['down'],w['edge'] or 'centre',w['out'],w['n']) for w in r['wrong'] if w['changed']],'moved',sum(1 for w in r['wrong'] if w['moved']),'near',sum(1 for w in r['wrong'] if w['clear']<35.99))
