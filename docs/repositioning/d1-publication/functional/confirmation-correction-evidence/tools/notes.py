import json,sys
for f in sys.argv[1:]:
    print('==',f.split('/')[-1])
    for l in open(f):
        r=json.loads(l)
        if r['p']!='E3': continue
        print('  ',r['size'],r['v'],' '.join(f"{k}: sideways {min(v):.0f}..{max(v):.0f}, clear {min(r['clear'][k]):.0f}" for k,v in r['aside'].items()))
