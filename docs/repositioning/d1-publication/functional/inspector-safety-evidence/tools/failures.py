# What each failed test of a Playwright list log failed on: the title, and the first lines of each error.
import re,sys
t=re.sub(r'\x1b\[[0-9;]*m','',open(sys.argv[1]).read()); n=int(sys.argv[2]) if len(sys.argv)>2 else 300
for b in re.split(r'\n(?=  \d+\) \[)',t)[1:]:
    print('##',b.split('›')[-1].split('\n')[0].strip()[:90].rstrip('─ '))
    for e in re.findall(r'\n    (Error: .*?)(?=\n\s+(?:at |\d+ \||> \d+))',b,re.S): print('    ',' | '.join(x.strip() for x in e.split('\n') if x.strip())[:n])
