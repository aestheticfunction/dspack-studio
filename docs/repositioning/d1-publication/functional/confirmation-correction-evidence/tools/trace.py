# trace.py <trace.jsonl>: each placement considered, and the one taken
import json,sys
for l in open(sys.argv[1]):
    r=json.loads(l)
    for g in r['log'][-1:]:
        p=g['pressed']; a=g['at']; f=[s for s in g['shapes'] if s['form']==a['form']][0]
        side=max(f['acting']['left']-p['right'],p['left']-f['acting']['right'])
        print(f"{r['size']} canvas scrolled {r['at']:>3}: pressed x {p['left']:.0f}-{p['right']:.0f} y {p['top']:.0f}-{p['bottom']:.0f}; room y {g['room']['top']:.0f}-{g['room']['foot']:.0f} ({g['room']['foot']-g['room']['top']:.0f} high); row {g['row']['left']:.0f}-{g['row']['right']:.0f}; taken: {a['form']}, tier {a['tier']}, {'BESIDE by %.0f'%side if side>0 else 'SHARES by %.0f'%-side}")
        if '-v' in sys.argv: print('      '+'; '.join(f"{s['form']}: {s['height']:.0f} high, acting x {s['acting']['left']:.0f}-{s['acting']['right']:.0f}, y {s['acting']['top']:.0f}-{s['acting']['bottom']:.0f}" for s in g['shapes']))
