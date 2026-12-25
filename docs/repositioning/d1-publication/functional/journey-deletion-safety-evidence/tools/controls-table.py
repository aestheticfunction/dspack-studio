"""controls-table.py: the negative controls' table and summary.txt, from nc/<name>.txt"""
import re, subprocess
S='/tmp/claude-0/s/764485269694/scratchpad'
SAID={
 "ac1-at-once":("PJS-AC1","\"delete\" deletes at once, as at `main`"),
 "d1-keep-elsewhere":("PJS-D1","\"Keep it\" beside the pressed place, not on it"),
 "d1-act-at-the-place":("PJS-D1","The button at the pressed place deletes"),
 "d2-act-at-the-end":("PJS-D2","\"Delete it\" at the question's end"),
 "d2-delete-in-the-row":("PJS-D2","\"delete\" after \"edit\", wherever the row puts it"),
 "d3-focus-on-act":("PJS-D3","The focus on \"Delete it\""),
 "d3-no-escape":("PJS-D3","Escape does nothing"),
 "d3-focus-lost":("PJS-D3","A cancel does not give the focus back"),
 "d5-place-moves":("PJS-D5","The page is not moved to keep the pressed place still"),
 "d5-drifts":("PJS-D5","Parts of a pixel are left to add up"),
 "d5-scroll-into-view":("PJS-D5","The browser brings the question into view"),
 "d5-always-below":("PJS-D5","The question always opens below"),
 "d6-place-not-held":("PJS-D6","The question's place is not held after \"Delete it\""),
 "d6-page-not-held":("PJS-D6","The page's height is not held"),
 "d6-no-focus":("PJS-D6","No focus on what was done"),
 "d7-place-not-held":("PJS-D7","A surface chosen, and the place not held"),
 "d7-comes-back":("PJS-D7","The question comes back when its journey is chosen again"),
 "d8-not-said":("PJS-D8","Not said where \"Delete it\" is"),
 "d9-another-goes":("PJS-D9","Another journey is removed"),
 "ac8-old-name":("PJS-AC8","The name as it was when asked"),
 "warn-never":("PJS-AC8","Never warns of unsaved edits"),
 "warn-always":("PJS-AC8","Warns whenever an editor is open"),
}
rows=[]; summ=[]
for n,(d,t) in SAID.items():
    try: L=open(f'{S}/nc/{n}.txt').read().split('\n')
    except FileNotFoundError: rows.append(f'| {d} | {t} | NOT RUN |'); continue
    f=[re.match(r'FAILED\s+(J\d+)',l).group(1) for l in L if l.startswith('FAILED')]
    c={k:f.count(k) for k in sorted(set(f),key=lambda x:int(x[1:]))}
    m=re.search(r"'expected': (\d+), 'unexpected': (\d+)",L[1]); 
    rows.append(f'| {d} | {t} | {m.group(2)} of {int(m.group(1))+int(m.group(2))}: '+', '.join(c)+' |' if f else f'| {d} | {t} | **not caught** |')
    summ.append(f'{n}: {m.group(2)} of {int(m.group(1))+int(m.group(2))} tests failed: '+', '.join(f'{k} x{v}' for k,v in c.items()))
open(f'{S}/nc/summary.txt','w').write('\n'.join(summ)+'\n')
print('\n'.join(r for r in rows))
