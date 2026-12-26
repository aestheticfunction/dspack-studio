import json,sys
def load(t): return {(r['size'],r['wider'],r['down']):r for r in map(json.loads,open(f'/tmp/claude-0/s/651311929823/scratchpad/cfr/notes/{t}.jsonl')) if r['p']=='N'}
a,b=load(sys.argv[1]),load(sys.argv[2]); k=sorted(set(a)&set(b))
print(sys.argv[1:],'cases',len(k),'| below 36:',sum(a[x]['clear']<36 for x in k),'->',sum(b[x]['clear']<36 for x in k),'| least %.3f -> %.3f'%(min(a[x]['clear'] for x in k),min(b[x]['clear'] for x in k)),'| least side %.1f -> %.1f'%(min(a[x]['side'] for x in k),min(b[x]['side'] for x in k)))
for f in ('underTabs','underFoot','overflow'): print('  ',f,'most %.1f -> %.1f'%(max(a[x][f] for x in k),max(b[x][f] for x in k)), 'cases',sum(a[x][f]>0.6 for x in k),'->',sum(b[x][f]>0.6 for x in k))
print('   clipped',sum(a[x]['clipped'] for x in k),'->',sum(b[x]['clipped'] for x in k),'form changed',[x for x in k if a[x]['form']!=b[x]['form']])
print('   moved by',sorted({round(b[x]['top']-a[x]['top'],2) for x in k}))
