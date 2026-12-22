# why.py <playwright list output>...: each failed test and the first assertion that failed.
import re,sys
from collections import defaultdict
for f in sys.argv[1:]:
    t=open(f).read(); d=defaultdict(list)
    for m in re.finditer(r"\n  \d+\) [^\n]*?› ([XPMC]\d [^(\n]*)\([^\n]*\n(.*?)(?=\n  \d+\) [^\n]*›|\n  \d+ failed|\Z)",t,re.S):
        e=re.search(r"(?:Error|error): ([^\n]*)",m[2]); r=re.search(r"Received: +([^\n]*)",m[2]); d[(m[1][:2],e[1][:120] if e else '?')].append(m[1][3:].strip())
    print("#",f.split('/')[-1], sum(map(len,d.values())),"failed")
    for (k,e),v in sorted(d.items()): print(f"{k} | {e} | {len(v)}: {', '.join(v)}")
